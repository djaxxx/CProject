import { mediane } from './calcul'
import { lire } from './lecture'
import { valeur, valeurAlim, valeurCm, valeurRam, valeurSsd, REMISE_ANNONCE, type Cote, type TypeCote } from './prix'
import type { Catalogue } from './types'

/**
 * Ajout de cotes depuis un ticket GitHub (voir .github/workflows/cotes.yml).
 * Le texte vient d'un formulaire : tout y est contrôlé avant d'entrer dans lib/cotes.json.
 */
export type Fichier = { sources: Record<string, { nom: string; url: string; nature: string }>; cotes: Cote[] }
export type Bilan = { fichier: Fichier; acceptees: string[]; refusees: string[] }

const capacite = (n: string, unite: string) => Number(n.replace(',', '.')) * (/^t/i.test(unite) ? 1000 : 1)

/** Nom tapé à la main vers une entrée de cotes.json. Une erreur explique quoi préciser. */
export function identifier(texte: string, catalogue: Catalogue): { type: TypeCote; nom: string } | { erreur: string } {
  const t = texte.trim().replace(/\s+/g, ' ')
  const ram = /^(?:ram |mémoire )?ddr ?([45])\D+(\d+) ?(?:go|gb)$/i.exec(t)
  if (ram) return { type: 'ram', nom: `DDR${ram[1]} ${ram[2]} Go` }
  const ssd = /^(?:ssd )?(nvme|sata)(?: ssd)? (\d+(?:,\d)?) ?(go|gb|to|tb)$/i.exec(t)
  if (ssd) {
    const go = capacite(ssd[2], ssd[3])
    return { type: 'ssd', nom: `${ssd[1].toLowerCase() === 'nvme' ? 'NVMe' : 'SATA'} ${[250, 500, 1000, 2000, 4000].find((c) => Math.abs(c - go) / c <= 0.05) ?? go} Go` }
  }
  const alim = /^(?:alim(?:entation)? )?(\d{3,4}) ?w$/i.exec(t)
  if (alim) return { type: 'alim', nom: alim[1] }
  const chipset = /^(?:cm |carte mère )?([a-z]{1,3}\d{2,3}[a-z]?)$/i.exec(t)?.[1].toUpperCase()
  if (chipset && catalogue.cm.some((x) => x.chipset === chipset)) return { type: 'cm', nom: chipset }

  const { pc, doutes } = lire(t, catalogue)
  if (pc.gpu && pc.cpu) return { erreur: 'deux pièces sur la même ligne' }
  if (!pc.gpu && !pc.cpu) return { erreur: 'pièce introuvable au catalogue' }
  const precision = doutes.find((d) => /mémoire de la|variante exacte/i.test(d))
  if (precision) return { erreur: precision.replace(/ (Version|Le plus proche).*$/, ' Précise-le.') }
  return pc.gpu ? { type: 'gpu', nom: pc.gpu.nom } : { type: 'cpu', nom: pc.cpu!.nom }
}

/** Estimation actuelle, ramenée à ce qu'afficherait la source. */
function repere(type: TypeCote, nom: string, nature: string): number | null {
  const [a, b] = nom.split(' ')
  const v = type === 'ram' ? valeurRam(a, Number(b)) : type === 'ssd' ? valeurSsd(a, Number(b)) : type === 'alim' ? valeurAlim(Number(nom)) : type === 'cm' ? valeurCm(nom) : valeur(type, nom)
  return v && v.centre / (nature === 'annonces' ? REMISE_ANNONCE[type] ?? 1 : 1)
}

/** Rubriques d'un formulaire GitHub : « ### Titre », puis la réponse. */
function rubrique(corps: string, titre: string): string {
  const parties = corps.replace(/\r/g, '').split(/^### +/m)
  return parties.find((p) => p.split('\n')[0].trim() === titre)?.split('\n').slice(1).join('\n').trim() ?? ''
}

const LIGNES_MAX = 100

/** `mois` : clé « AAAA-MM » du relevé. Une cote remplace la précédente de la même source. */
export function ajouter(corps: string, fichier: Fichier, catalogue: Catalogue, mois: string): Bilan {
  const nomSource = rubrique(corps, 'Source')
  const source = Object.keys(fichier.sources).find((k) => fichier.sources[k].nom === nomSource)
  if (!source) return { fichier, acceptees: [], refusees: ['Source inconnue. Choisis-la dans la liste du formulaire.'] }
  const { nature } = fichier.sources[source]

  const lignes = rubrique(corps, 'Cotes').split('\n').map((l) => l.replace(/^[-*`\s]+/, '').trim()).filter(Boolean)
  if (!lignes.length) return { fichier, acceptees: [], refusees: ['Aucune cote dans le formulaire.'] }
  if (lignes.length > LIGNES_MAX) return { fichier, acceptees: [], refusees: [`Pas plus de ${LIGNES_MAX} lignes à la fois.`] }

  const lues = new Map<string, { cote: Cote; prix: number[] }>()
  const refusees: string[] = []
  for (const ligne of lignes) {
    const refuser = (raison: string) => { refusees.push(`« ${ligne.slice(0, 80).replace(/[`<>@[\]]/g, '')} » : ${raison}`) }
    const m = /^(.+?)\s*[;:=\t|]\s*(\d[\d \u00a0\u202f]*)(?:[.,]\d+)?\s*€?\s*$/.exec(ligne)
    if (!m) { refuser('écris « nom ; prix », par exemple « RTX 3070 ; 300 »'); continue }
    const prix = Number(m[2].replace(/\D/g, ''))
    if (prix < 5 || prix > 9000) { refuser('prix hors limites'); continue }
    const piece = identifier(m[1], catalogue)
    if ('erreur' in piece) { refuser(piece.erreur); continue }
    const actuel = repere(piece.type, piece.nom, nature)
    // Alimentations et cartes mères partent souvent d'un simple repère : il ne doit pas écarter un vrai relevé.
    const marge = piece.type === 'alim' || piece.type === 'cm' ? 3 : 2
    if (actuel && (prix < actuel / marge || prix > actuel * marge)) { refuser(`trop loin de l'estimation actuelle, environ ${Math.round(actuel)} €. Vérifie le modèle et le prix`); continue }
    const cle = `${piece.type}|${piece.nom}`
    const deja = lues.get(cle)
    if (deja) deja.prix.push(prix)
    else lues.set(cle, { cote: { ...piece, prix, mois, source: source as Cote['source'] }, prix: [prix] })
  }

  const cotes = [...fichier.cotes]
  const acceptees = [...lues.values()].map(({ cote, prix }) => {
    // Plusieurs prix pour une même pièce : la médiane compte pour une seule cote.
    const nouvelle: Cote = { ...cote, prix: Math.round(mediane(prix)), ...(prix.length > 1 ? { n: prix.length } : {}) }
    const i = cotes.findIndex((c) => c.type === cote.type && c.nom === cote.nom && c.source === source)
    if (i >= 0) cotes[i] = nouvelle
    else {
      const voisine = cotes.findLastIndex((c) => c.type === cote.type)
      cotes.splice(voisine < 0 ? cotes.length : voisine + 1, 0, nouvelle)
    }
    return `${nouvelle.nom}${cote.type === 'alim' ? ' W' : ''} : ${nouvelle.prix} €${i >= 0 ? `, à la place de ${fichier.cotes.find((c) => c.type === cote.type && c.nom === cote.nom && c.source === source)!.prix} €` : ''}`
  })
  return { fichier: { ...fichier, cotes }, acceptees, refusees }
}

/** Une cote par ligne, pour des différences lisibles dans l'historique. */
export function serialiser({ sources, cotes }: Fichier): string {
  const ligne = (c: Cote) => `    {${Object.entries(c).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ')}}`
  return `{\n  "sources": ${JSON.stringify(sources, null, 2).replace(/\n/g, '\n  ')},\n  "cotes": [\n${cotes.map(ligne).join(',\n')}\n  ]\n}\n`
}
