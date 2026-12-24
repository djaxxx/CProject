import marcheJson from '../public/donnees/marche.json'
import { mediane, moisEntre } from './calcul'
import cotesJson from './cotes.json'
import { PERFORMANCES, predire, type Ancre } from './modele'
import { alimNeuve, NEUFS, PART_OCCASION, VOISINS_CM } from './reperes'
import type { Marche, ParMois } from './types'

/**
 * Prix d'une pièce d'occasion, à partir de trois ingrédients :
 *  - des cotes publiées et datées (cotes.json), ajoutées à la main ;
 *  - l'évolution du marché du neuf depuis cette date (marche.json), relevée chaque jour ;
 *  - pour les modèles sans cote, un calcul d'après la performance et les modèles voisins (modele.ts).
 */
export const MARCHE = marcheJson as Marche
export const SOURCES = cotesJson.sources
export const SOURCES_MARCHE = {
  composants: { nom: 'Indice LaBonneConfig des prix', url: 'https://labonneconfig.fr/indice-prix-gpu-cpu' },
  memoire: { nom: 'Baromètre RamRadar', url: 'https://www.ramradar.fr/barometre-prix-ram' },
  performances: { nom: 'Blender Open Data', url: 'https://opendata.blender.org/' },
}
type Source = keyof typeof SOURCES
export type TypeCote = 'gpu' | 'cpu' | 'ram' | 'ssd' | 'cm' | 'alim'
/** `nature` précise une cote qui s'écarte de l'habitude de sa source. */
export type Cote = { type: TypeCote; nom: string; prix: number; mois: string; source: Source; n?: number; nature?: string }
export const COTES = cotesJson.cotes as Cote[]

export type Fiabilite = 'bonne' | 'moyenne' | 'faible'
export type Valeur = {
  bas: number; haut: number; centre: number; fiabilite: Fiabilite
  /** Cotes utilisées, ou prix neuf quand aucune cote n'existe. */
  cotes: Cote[]; neuf?: { prix: number; mois: string }
  /** Explique une valeur déduite d'une pièce voisine. */
  deduit?: string
  /** Le calcul fait sans la cote arrive au même prix. */
  confirmee?: boolean
  /** Modèles comparables dont le prix a servi au calcul, faute de cote. */
  voisins?: string[]
  /** Part d'un prix neuf courant, pour une pièce que personne ne cote. */
  repere?: boolean
}

type Famille = 'gpu' | 'cpu' | 'DDR4' | 'DDR5'

/**
 * Part de la variation du neuf que suit l'occasion. Celle des cartes graphiques réagit un peu moins :
 * 0,8, constaté entre octobre et décembre 2026.
 */
export const SENSIBILITE: Record<Famille, number> = { gpu: 0.8, cpu: 1, DDR4: 1, DDR5: 1 }
/** Une carte graphique se vend en moyenne 12 % sous le prix des annonces. Aucun écart net pour le reste. */
export const REMISE_ANNONCE: Partial<Record<TypeCote, number>> = { gpu: 0.88 }
/** Occasion rapportée au neuf, pour une pièce encore en rayon et sans cote. */
export const PART_DU_NEUF = { gpu: 0.8, cpu: 0.74 }
const LARGEUR: Record<Fiabilite, number> = { bonne: 0.1, moyenne: 0.15, faible: 0.25 }
/** Au-delà, les cotes projetées se contredisent. */
const ECART_MAX = 1.35

function indices(famille: Famille, marche: Marche): ParMois {
  return famille === 'gpu' || famille === 'cpu' ? marche.composants.indices[famille] : marche.memoire.indices[famille]
}
export const moisConnus = (famille: Famille, marche = MARCHE) => Object.keys(indices(famille, marche)).sort()

/** Évolution du prix d'occasion entre deux mois. Un mois inconnu prend le plus proche connu. */
export function evolution(famille: Famille, debut: string, fin: string, marche = MARCHE): number {
  const serie = indices(famille, marche)
  const lire = (mois: string) => {
    const proche = Object.keys(serie).sort((a, b) => Math.abs(moisEntre(a, mois)) - Math.abs(moisEntre(b, mois)))[0]
    return serie[proche]
  }
  return (lire(fin) / lire(debut)) ** SENSIBILITE[famille]
}

export function famille(type: TypeCote, nom: string): Famille | null {
  if (type === 'gpu' || type === 'cpu') return type
  if (type === 'ram') return nom.startsWith('DDR4') ? 'DDR4' : nom.startsWith('DDR5') ? 'DDR5' : null
  return null
}

/** Générations encore vendues neuves : leur prix d'occasion suit de près celui du neuf. */
const EN_RAYON = /^(GeForce RTX [5-9]0\d\d|Radeon RX 9\d{3}|Arc B\d)/

function prixNeuf(type: TypeCote, nom: string, marche: Marche) {
  return type === 'gpu' || type === 'cpu' ? Object.values(marche.composants.neufs).find((n) => n.type === type && n.noms.includes(nom)) : undefined
}

/** Prix appuyé sur une cote ou sur le prix neuf de la pièce elle-même. */
function valeurDirecte(type: TypeCote, nom: string, marche: Marche, cotes: Cote[]): Valeur | null {
  const f = famille(type, nom)
  const siennes = cotes.filter((c) => c.type === type && c.nom === nom)
  const neuf = prixNeuf(type, nom, marche)
  const repereNeuf = neuf && { prix: neuf.prix, mois: neuf.mois }

  if (!siennes.length) {
    if (!neuf || (type === 'gpu' && !EN_RAYON.test(nom))) return null
    const centre = neuf.prix * PART_DU_NEUF[type as 'gpu' | 'cpu']
    return { centre, bas: centre * 0.8, haut: Math.min(centre * 1.2, neuf.prix * 0.95), fiabilite: neuf.fiches >= 5 ? 'moyenne' : 'faible', cotes: [], neuf: repereNeuf }
  }

  const actuel = f ? moisConnus(f, marche).at(-1)! : marche.composants.maj.slice(0, 7)
  const projetees = siennes.map((c) => c.prix
    * ((c.nature ?? SOURCES[c.source].nature) === 'annonces' ? REMISE_ANNONCE[type] ?? 1 : 1)
    * (f ? evolution(f, c.mois, actuel, marche) : 1)).sort((a, b) => a - b)
  // À partir de quatre cotes, les deux extrêmes sont écartées.
  const utiles = projetees.length >= 4 ? projetees.slice(1, -1) : projetees
  const [min, max] = [utiles[0], utiles.at(-1)!]
  const age = Math.max(0, moisEntre(siennes.map((c) => c.mois).sort().at(-1)!, actuel))
  const parGroupe = type === 'cm' || type === 'alim'
  // Moins de la moitié du neuf pour une carte encore en rayon : l'un des deux prix est douteux.
  const suspect = neuf && type === 'gpu' && EN_RAYON.test(nom) && mediane(utiles) < neuf.prix / 2

  const fiabilite: Fiabilite = parGroupe || suspect || max / min > ECART_MAX || age > 12 ? 'faible'
    : new Set(siennes.map((c) => c.source)).size >= 2 && age <= 6 ? 'bonne' : 'moyenne'
  const largeur = LARGEUR[fiabilite] + 0.01 * Math.max(0, age - 3)

  // Une occasion ne vaut jamais plus que la même pièce neuve.
  const plafond = neuf ? neuf.prix * 0.95 : Infinity
  const centre = Math.min(mediane(utiles), plafond * 0.95)
  return {
    centre, bas: Math.min(centre * (1 - largeur), min), haut: Math.min(Math.max(centre * (1 + largeur), max), plafond),
    fiabilite, cotes: siennes, neuf: repereNeuf,
  }
}

/** Écart au-delà duquel le calcul ne confirme plus une cote. */
const ACCORD = 0.2

const memoire = new WeakMap<Marche, WeakMap<Cote[], Partial<Record<'gpu' | 'cpu', Ancre[]>>>>()
/** Tous les modèles dont le prix est connu directement : ils servent de points d'appui au calcul. */
function ancres(type: 'gpu' | 'cpu', marche: Marche, cotes: Cote[]): Ancre[] {
  const parCotes = memoire.get(marche) ?? new WeakMap()
  memoire.set(marche, parCotes)
  const connues = parCotes.get(cotes) ?? {}
  parCotes.set(cotes, connues)
  return connues[type] ??= nomsDirects(type, marche, cotes).map((nom) => ({ nom, prix: valeurDirecte(type, nom, marche, cotes)!.centre }))
}
const nomsDirects = (type: 'gpu' | 'cpu', marche: Marche, cotes: Cote[]) => [...new Set([
  ...cotes.filter((c) => c.type === type).map((c) => c.nom),
  ...Object.values(marche.composants.neufs).filter((n) => n.type === type).flatMap((n) => n.noms),
])].filter((nom) => valeurDirecte(type, nom, marche, cotes))

export function valeur(type: TypeCote, nom: string, marche = MARCHE, cotes = COTES): Valeur | null {
  const directe = valeurDirecte(type, nom, marche, cotes)
  if (type !== 'gpu' && type !== 'cpu') return directe
  // Une cote récente et seule devient fiable si le calcul, fait sans elle, arrive au même prix.
  if (directe && (directe.fiabilite !== 'moyenne' || !directe.cotes.length)) return directe
  const p = predire(type, nom, ancres(type, marche, cotes))
  if (directe) {
    const recente = moisEntre(directe.cotes.map((c) => c.mois).sort().at(-1)!, moisConnus(type, marche).at(-1)!) <= 6
    return p && p.appui >= 1 && recente && Math.abs(p.centre / directe.centre - 1) <= ACCORD ? { ...directe, fiabilite: 'bonne', confirmee: true } : directe
  }
  // Un Core « F » est le même processeur sans partie graphique : il suit la cote de son jumeau.
  const jumeau = type === 'cpu' && nom.startsWith('Intel') && !nom.endsWith('KS') ? (nom.endsWith('F') ? nom.slice(0, -1) : `${nom}F`) : null
  const j = jumeau && valeurDirecte(type, jumeau, marche, cotes)
  if (j && j.cotes.length) return { ...j, bas: j.bas * 0.9, fiabilite: 'moyenne', deduit: `Même puce que le ${jumeau!.replace(/^Intel Core /, '')}, ${nom.endsWith('F') ? 'sans' : 'avec'} partie graphique.` }
  if (!p) return null
  // Calcul vérifié sur les modèles cotés : voir « le calcul retrouve les cotes » dans tests/prix.test.ts.
  const fiabilite: Fiabilite = type === 'gpu' && p.appui >= 1 ? 'moyenne' : 'faible'
  const largeur = fiabilite === 'moyenne' ? 0.2 : 0.28
  const neuf = prixNeuf(type, nom, marche)
  const plafond = neuf ? neuf.prix * 0.95 : Infinity
  const centre = Math.min(p.centre, plafond * 0.9)
  return { centre, bas: centre * (1 - largeur), haut: Math.min(centre * (1 + largeur), plafond), fiabilite, cotes: [], neuf: neuf && { prix: neuf.prix, mois: neuf.mois }, voisins: p.voisins }
}

const inferieure = (valeurs: number[], cible: number) => valeurs.filter((v) => v <= cible).sort((a, b) => b - a)[0]

/** Mémoire et SSD : au gigaoctet près, d'après la capacité cotée la plus proche en dessous. */
function auGo(piece: 'ram' | 'ssd', type: string, go: number, marche: Marche, cotes: Cote[]): Valeur | null {
  const directe = valeur(piece, `${type} ${go} Go`, marche, cotes)
  if (directe) return directe
  const cotees = cotes.filter((c) => c.type === piece && c.nom.startsWith(`${type} `)).map((c) => Number(c.nom.split(' ')[1]))
  if (!cotees.length) return null
  const base = inferieure(cotees, go) ?? Math.min(...cotees)
  const v = valeur(piece, `${type} ${base} Go`, marche, cotes)!
  const k = go / base
  const fiabilite = v.fiabilite === 'bonne' ? 'moyenne' : v.fiabilite
  return { ...v, centre: v.centre * k, bas: v.centre * k * 0.82, haut: v.centre * k * 1.18, fiabilite, deduit: `Déduit du prix au Go d'${piece === 'ram' ? 'une mémoire' : 'un SSD'} ${type} de ${base} Go.` }
}
export const valeurRam = (type: string, go: number, marche = MARCHE, cotes = COTES) => auGo('ram', type, go, marche, cotes)
export const valeurSsd = (type: string, go: number, marche = MARCHE, cotes = COTES) => auGo('ssd', type, go, marche, cotes)

/** Une part du prix neuf courant, faute de toute cote d'occasion. */
function partDuNeuf(neuf: number, quoi: string): Valeur {
  const [bas, centre, haut] = PART_OCCASION.map((p) => p * neuf)
  return {
    bas, centre, haut, fiabilite: 'faible', cotes: [], repere: true,
    deduit: `Personne ne publie de cote pour cette pièce. Le site retient la moitié du prix neuf courant : ${Math.round(neuf)} € pour ${quoi}, relevé chez ${NEUFS.nom}.`,
  }
}

/** Alimentation : la puissance cotée la plus proche en dessous, sinon une part du neuf. */
export function valeurAlim(watts: number, cotes = COTES): Valeur {
  const base = inferieure(cotes.filter((c) => c.type === 'alim').map((c) => Number(c.nom)), watts)
  if (!base) return partDuNeuf(alimNeuve(watts), `une alimentation de ${watts} W`)
  return { ...valeur('alim', String(base), MARCHE, cotes)!, deduit: `Prix courant d'une alimentation de ${base} W, toutes marques confondues.` }
}

/** Le même repère pour tous les boîtiers : leur prix d'occasion dépend surtout de l'état. */
export const valeurBoitier = (): Valeur => partDuNeuf(NEUFS.boitier, 'un boîtier moyenne tour, toutes marques confondues')

export function valeurCm(chipset: string | null): Valeur | null {
  const v = chipset ? valeur('cm', chipset) : null
  if (v) return { ...v, deduit: `Prix courant d'une carte mère ${chipset}, tous modèles confondus.` }
  const [voisin, part] = VOISINS_CM[chipset ?? ''] ?? []
  const s = voisin && valeur('cm', voisin)
  if (!s) return null
  const ecart = Math.round((part! - 1) * 100)
  return {
    ...s, centre: s.centre * part!, bas: s.centre * part! * 0.7, haut: s.centre * part! * 1.3, fiabilite: 'faible',
    deduit: `Pas de cote pour ce chipset. Le site l'estime ${ecart ? `${Math.abs(ecart)} % ${ecart < 0 ? 'sous' : 'au-dessus de'}` : 'au même prix que'} la ${voisin}.`,
  }
}

/** Tous les modèles qui ont un prix, pour les propositions et les pages de cotes. */
export function modelesCotes(type: 'gpu' | 'cpu', marche = MARCHE, cotes = COTES): string[] {
  return [...new Set([...nomsDirects(type, marche, cotes), ...Object.keys(PERFORMANCES[type])])].filter((n) => valeur(type, n, marche, cotes))
}
