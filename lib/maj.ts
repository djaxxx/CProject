import { mediane, moisEntre } from './calcul'
import { SITE } from './site'
import type { Marche, ParMois, PrixNeuf } from './types'

/**
 * Lecture et contrôle des relevés quotidiens. Aucune entrée-sortie ici : tout est testable.
 * Règle générale : au moindre doute, on garde les anciens prix et on le dit.
 */
export class SourceInvalide extends Error {}
function exiger(condition: unknown, message: string): asserts condition {
  if (!condition) throw new SourceInvalide(message)
}

const MOIS = /^20\d\d-(0[1-9]|1[0-2])$/
const COLONNES = ['type', 'famille', 'serie', 'libelle', 'mois', 'valeur', 'unite', 'fiches_ou_modeles']
const BORNES = { gpu: [30, 20000], cpu: [15, 5000] } as const

/** Découpe une ligne CSV, guillemets compris. */
export function champs(ligne: string): string[] {
  const sortie: string[] = []
  let champ = '', cite = false
  for (let i = 0; i < ligne.length; i++) {
    const c = ligne[i]
    if (cite) {
      if (c !== '"') champ += c
      else if (ligne[i + 1] === '"') { champ += '"'; i++ } else cite = false
    } else if (c === '"') cite = true
    else if (c === ',') { sortie.push(champ); champ = '' } else champ += c
  }
  return [...sortie, champ]
}

type Releve = { indices: { gpu: ParMois; cpu: ParMois }; modeles: { type: 'gpu' | 'cpu'; libelle: string; prix: number; fiches: number; mois: string }[] }

export function lireIndice(csv: string): Releve {
  const [entete, ...lignes] = csv.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim())
  exiger(entete, 'Le fichier de prix est vide.')
  const noms = champs(entete)
  const absentes = COLONNES.filter((c) => !noms.includes(c))
  exiger(!absentes.length, `Colonnes absentes du fichier de prix : ${absentes.join(', ')}.`)

  const releve: Releve = { indices: { gpu: {}, cpu: {} }, modeles: [] }
  const derniers = new Map<string, Releve['modeles'][number]>()
  for (const ligne of lignes) {
    const valeurs = champs(ligne)
    exiger(valeurs.length === noms.length, `Ligne illisible dans le fichier de prix : ${ligne.slice(0, 80)}`)
    const x = Object.fromEntries(noms.map((n, i) => [n, valeurs[i]]))
    const type = x.famille
    if (type !== 'gpu' && type !== 'cpu') continue
    const valeur = Number(x.valeur)
    exiger(MOIS.test(x.mois) && Number.isFinite(valeur) && valeur > 0, `Valeur illisible pour ${x.libelle} (${x.mois}).`)
    if (x.type === 'indice') {
      exiger(x.unite.startsWith('base 100 = août 2026'), `L'indice a changé de base : « ${x.unite} ».`)
      releve.indices[type][x.mois] = valeur
    } else if (x.type === 'plancher') {
      exiger(x.unite === 'EUR', `Prix de ${x.libelle} en ${x.unite}, euros attendus.`)
      const [min, max] = BORNES[type]
      if (valeur < min || valeur > max) continue
      const deja = derniers.get(x.serie)
      if (!deja || deja.mois < x.mois) derniers.set(x.serie, { type, libelle: x.libelle, prix: valeur, fiches: Number(x.fiches_ou_modeles) || 0, mois: x.mois })
    }
  }
  releve.modeles = [...derniers.values()]
  exiger(Object.keys(releve.indices.gpu).length && Object.keys(releve.indices.cpu).length, "L'indice général est absent du fichier de prix.")
  exiger(releve.modeles.length >= 10, `Seulement ${releve.modeles.length} modèles dans le fichier de prix.`)
  return releve
}

/** « RTX 5060 Ti 16 Go » ou « Core i5-14600K / KF » vers les noms du catalogue. Vide si rien ne correspond. */
export function nomsCatalogue(type: 'gpu' | 'cpu', libelle: string, catalogue: string[]): string[] {
  const connus = new Map(catalogue.map((n) => [n.toLowerCase(), n]))
  const trouver = (n: string) => connus.get(n.toLowerCase())
  if (type === 'gpu') {
    for (const marque of ['GeForce', 'Radeon', 'Intel', '']) {
      const nom = `${marque} ${libelle}`.trim()
      const exact = trouver(nom)
      if (exact) return [exact]
      // Mémoire non précisée : le prix vaut pour toutes les variantes.
      const variantes = catalogue.filter((n) => n.toLowerCase().startsWith(`${nom.toLowerCase()} `) && /^\d+ Go$/.test(n.slice(nom.length + 1)))
      if (variantes.length) return variantes
    }
    return []
  }
  const [premier, ...suite] = libelle.split(' / ')
  const marque = /^(Ryzen|Athlon)/.test(premier) ? 'AMD' : 'Intel'
  const base = `${marque} ${premier}`
  const autres = suite.map((s) => (/^\d/.test(s) ? base.replace(/\d{3,5}\w*$/, s) : base.replace(/(\d)[A-Z]+$/, `$1${s}`)))
  return [base, ...autres].flatMap((n) => trouver(n) ?? [])
}

const dernier = (serie: ParMois) => Object.keys(serie).sort().at(-1)
const saut = (avant: number, apres: number) => Math.abs(apres / avant - 1)
const jours = (debut: string, fin: string) => Math.round((Date.parse(fin) - Date.parse(debut)) / 864e5)
const pourcent = (avant: number, apres: number) => `${apres >= avant ? '+' : '−'}${Math.round(saut(avant, apres) * 100)} %`

export const SEUILS = {
  /** Une moyenne de marché ne bouge pas de 25 % d'un relevé à l'autre. */
  indice: 0.25,
  /** Un modèle isolé peut bouger fort : au-delà de 40 %, on attend confirmation. */
  modele: 0.4,
  confirmation: 7,
  couverture: 0.7,
  /** Sous deux annonces, un prix n'est pas représentatif d'une carte graphique. */
  fichesGpu: 2,
}

function fusionnerIndice(nom: string, avant: ParMois, apres: ParMois, aujourdhui: string, maj: string): ParMois {
  const a = dernier(avant), b = dernier(apres)
  exiger(b, `L'indice ${nom} est vide.`)
  exiger(b <= aujourdhui.slice(0, 7), `L'indice ${nom} contient un mois futur (${b}).`)
  if (a) {
    exiger(b >= a, `L'indice ${nom} s'arrête en ${b}, alors que ${a} est déjà connu.`)
    // Après une longue panne, un écart plus grand est normal.
    const tolere = SEUILS.indice * (1 + Math.max(0, jours(maj, aujourdhui)) / 30)
    exiger(saut(avant[a], apres[b]) <= tolere, `L'indice ${nom} varie de ${pourcent(avant[a], apres[b])} d'un relevé à l'autre.`)
  }
  // Les mois retirés par la source sont conservés.
  return Object.fromEntries(Object.entries({ ...avant, ...apres }).sort(([x], [y]) => x.localeCompare(y)))
}

export type Resultat<T> = { donnees: T; notes: string[] }

export function majComposants(avant: Marche['composants'], csv: string, catalogue: { gpu: string[]; cpu: string[] }, aujourdhui: string): Resultat<Marche['composants']> {
  const releve = lireIndice(csv)
  const notes: string[] = []
  const indices = {
    gpu: fusionnerIndice('des cartes graphiques', avant.indices.gpu, releve.indices.gpu, aujourdhui, avant.maj),
    cpu: fusionnerIndice('des processeurs', avant.indices.cpu, releve.indices.cpu, aujourdhui, avant.maj),
  }
  const courant = dernier(releve.indices.gpu)!
  // En début de mois, tous les modèles n'ont pas encore de prix : celui du mois précédent reste bon une semaine.
  const retard = Number(aujourdhui.slice(8)) <= 7 ? 1 : 0
  const suivis = releve.modeles.filter((m) => moisEntre(m.mois, courant) <= retard && !(m.type === 'gpu' && m.fiches < SEUILS.fichesGpu))
  const connus = Object.values(avant.neufs).length
  exiger(suivis.length >= connus * SEUILS.couverture, `Seulement ${suivis.length} modèles relevés ce mois-ci, contre ${connus} auparavant.`)

  const neufs: Record<string, PrixNeuf> = {}
  const attente: Marche['composants']['attente'] = {}
  for (const m of suivis) {
    const noms = nomsCatalogue(m.type, m.libelle, catalogue[m.type])
    if (!noms.length) { notes.push(`${m.libelle} : absent du catalogue, prix ignoré.`); continue }
    const ancien = avant.neufs[m.libelle]
    const nouveau: PrixNeuf = { type: m.type, noms, prix: m.prix, fiches: m.fiches, mois: m.mois }
    if (!ancien || saut(ancien.prix, m.prix) <= SEUILS.modele) { neufs[m.libelle] = nouveau; continue }

    const enAttente = avant.attente[m.libelle]
    const stable = enAttente && saut(enAttente.prix, m.prix) <= 0.1
    const depuis = stable ? enAttente.depuis : aujourdhui
    if (jours(depuis, aujourdhui) >= SEUILS.confirmation) {
      neufs[m.libelle] = nouveau
      notes.push(`${m.libelle} : ${pourcent(ancien.prix, m.prix)} confirmé après ${SEUILS.confirmation} jours, prix adopté.`)
    } else {
      neufs[m.libelle] = ancien
      attente[m.libelle] = { prix: m.prix, depuis }
      notes.push(`${m.libelle} : ${pourcent(ancien.prix, m.prix)}, en attente de confirmation depuis le ${depuis}.`)
    }
  }
  for (const nom of Object.keys(avant.neufs)) if (!neufs[nom]) notes.push(`${nom} : plus de prix neuf fiable, retiré.`)
  return { donnees: { maj: aujourdhui, indices, neufs, attente }, notes }
}

/** Prix moyen du Go neuf, par mois. */
export function majMemoire(avant: Marche['memoire'], json: string, aujourdhui: string): Resultat<Marche['memoire']> {
  let d: { updated_at?: string; currency?: string; history?: { date?: string; ddr4_avg?: unknown; ddr5_avg?: unknown }[] }
  try { d = JSON.parse(json) } catch { throw new SourceInvalide('Le baromètre de la mémoire ne renvoie pas du JSON.') }
  exiger(d?.currency === 'EUR', "Le baromètre de la mémoire n'est plus en euros.")
  exiger(Array.isArray(d.history) && d.history.length, "L'historique de la mémoire est absent.")
  const recent = d.history.map((h) => String(h.date)).sort().at(-1)!
  exiger(/^\d{4}-\d\d-\d\d$/.test(recent) && jours(recent, aujourdhui) <= 7, `Le baromètre de la mémoire s'est arrêté le ${recent}.`)

  const lire = (cle: 'ddr4_avg' | 'ddr5_avg') => {
    const mois: Record<string, number[]> = {}
    for (const h of d.history!) {
      const v = Number(h[cle]), m = String(h.date).slice(0, 7)
      exiger(MOIS.test(m) && v > 0.5 && v < 200, `Prix de la mémoire illisible le ${h.date}.`)
      ;(mois[m] ??= []).push(v)
    }
    return Object.fromEntries(Object.entries(mois).map(([m, v]) => [m, Math.round(mediane(v) * 100) / 100]))
  }
  return {
    donnees: {
      maj: aujourdhui,
      indices: {
        DDR4: fusionnerIndice('de la DDR4', avant.indices.DDR4, lire('ddr4_avg'), aujourdhui, avant.maj),
        DDR5: fusionnerIndice('de la DDR5', avant.indices.DDR5, lire('ddr5_avg'), aujourdhui, avant.maj),
      },
    },
    notes: [],
  }
}

/** Ce qui demande l'attention d'un humain. Un simple raté d'un jour ou deux n'en fait pas partie. */
export function alertes(marche: Marche, derniereCote: string, aujourdhui: string, erreurs: Partial<Record<'composants' | 'memoire', string>> = {}): string[] {
  const liste: string[] = []
  for (const [cle, nom] of [['composants', 'cartes graphiques et processeurs'], ['memoire', 'mémoire']] as const) {
    const age = jours(marche[cle].maj, aujourdhui)
    if (age >= 3) liste.push(`Prix ${nom} : pas de relevé valable depuis ${age} jours. ${erreurs[cle] ?? ''}`.trim())
  }
  const age = jours(`${derniereCote}-15`, aujourdhui)
  if (age > 150) liste.push(`Cotes d'occasion : la plus récente date de ${derniereCote}. Ajoute quelques prix récents avec [ce formulaire](${SITE.contact}/new?template=cotes.yml) pour recaler les estimations.`)
  return liste
}
