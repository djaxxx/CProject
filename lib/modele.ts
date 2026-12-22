import performances from './performances.json'

/**
 * Prix d'une pièce sans cote, calculé d'après les pièces comparables qui en ont une.
 * Le prix suit la performance mesurée par Blender Open Data (CC0), la marque et la mémoire,
 * puis il est corrigé par l'écart constaté sur les modèles voisins.
 */
type Mesure = [score: number, mesures: number, detail: number | string]
export const PERFORMANCES = performances as unknown as Record<'gpu' | 'cpu', Record<string, Mesure>>
export type Ancre = { nom: string; prix: number }
export type Prediction = {
  centre: number
  /** Poids des modèles comparables proches. À partir de 1, au moins un voisin direct. */
  appui: number
  voisins: string[]
}

type Type = 'gpu' | 'cpu'
/** Une pièce n'est comparée qu'à sa famille : les scores ne se valent pas d'une architecture à l'autre. */
export function familleDe(type: Type, nom: string): string | null {
  if (type === 'gpu') return /^GeForce GTX/.test(nom) ? 'GTX' : /^GeForce RTX/.test(nom) ? 'RTX' : /^Radeon RX/.test(nom) ? 'Radeon' : null
  const socket = PERFORMANCES.cpu[nom]?.[2]
  return socket === 'LGA 1151' || socket === 'LGA 1200' ? 'Intel ancien' : typeof socket === 'string' ? socket : null
}

const REGLAGES = {
  // `hors` : jusqu'où sortir de l'intervalle de performance des ancres de la famille.
  gpu: { repere: 2000, largeur: 0.5, hors: [0.6, 1.2], penalites: [0, 0, 0, 0.05, 0.1] },
  cpu: { repere: 200, largeur: 0.3, hors: [0.85, 1.1], penalites: [0, 0, 0] },
} as const
const AMORTI = 0.3
const AUTRE_FAMILLE = 0.15

function traits(type: Type, nom: string): number[] {
  const [score, , detail] = PERFORMANCES[type][nom]
  const base = [1, Math.log(score / REGLAGES[type].repere)]
  return type === 'gpu'
    ? [...base, Number(nom.startsWith('Radeon')), Math.log((Number(detail) || 8) / 8), Number(nom.startsWith('GeForce GTX'))]
    : [...base, Number(nom.includes('X3D'))]
}

/** Moindres carrés, par élimination de Gauss. Les pénalités évitent un système sans solution. */
function ajuster(lignes: number[][], cible: number[], penalites: readonly number[]): number[] {
  const k = penalites.length
  const m = Array.from({ length: k }, (_, i) => [
    ...Array.from({ length: k }, (_, j) => lignes.reduce((s, l) => s + l[i] * l[j], i === j ? penalites[i] + 1e-9 : 0)),
    lignes.reduce((s, l, n) => s + l[i] * cible[n], 0),
  ])
  for (let c = 0; c < k; c++) {
    const pivot = m.reduce((p, l, i) => (i >= c && Math.abs(l[c]) > Math.abs(m[p][c]) ? i : p), c)
    ;[m[c], m[pivot]] = [m[pivot], m[c]]
    for (let i = 0; i < k; i++) if (i !== c) { const f = m[i][c] / m[c][c]; for (let j = c; j <= k; j++) m[i][j] -= f * m[c][j] }
  }
  return m.map((l, i) => l[k] / l[i])
}
const produit = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0)

export function predire(type: Type, nom: string, ancres: Ancre[]): Prediction | null {
  const famille = familleDe(type, nom)
  if (!famille || !PERFORMANCES[type][nom]) return null
  const utiles = ancres.filter((a) => a.nom !== nom && PERFORMANCES[type][a.nom] && familleDe(type, a.nom))
  const score = PERFORMANCES[type][nom][0]
  const { hors, largeur, penalites } = REGLAGES[type]
  // Un X3D se paie plus cher que sa vitesse de calcul : il ne sert de repère qu'aux autres X3D.
  const siennes = utiles.filter((a) => familleDe(type, a.nom) === famille && a.nom.includes('X3D') === nom.includes('X3D'))
  const scores = siennes.map((a) => PERFORMANCES[type][a.nom][0])
  if (siennes.length < 2 || utiles.length <= penalites.length + 2 || score < Math.min(...scores) * hors[0] || score > Math.max(...scores) * hors[1]) return null
  // En AM4, les X3D gardent une cote à part, et les deux premières générations se vendent bien sous leur performance.
  if (type === 'cpu' && famille === 'AM4' && /X3D|Ryzen \d [12]\d{3}/.test(nom)) return null

  const lignes = utiles.map((a) => traits(type, a.nom)), cibles = utiles.map((a) => Math.log(a.prix))
  const poids = ajuster(lignes, cibles, penalites)
  const proches = utiles.map((a, i) => {
    const d = Math.log(PERFORMANCES[type][a.nom][0] / score) / largeur
    const meme = familleDe(type, a.nom) === famille
    return { nom: a.nom, meme, w: Math.exp(-d * d / 2) * (meme ? 1 : AUTRE_FAMILLE), reste: cibles[i] - produit(lignes[i], poids) }
  })
  const total = proches.reduce((s, p) => s + p.w, 0)
  const correction = proches.reduce((s, p) => s + p.w * p.reste, 0) / (total + AMORTI)
  return {
    centre: Math.exp(produit(traits(type, nom), poids) + correction),
    appui: proches.reduce((s, p) => s + (p.meme ? p.w : 0), 0),
    voisins: proches.filter((p) => p.meme).sort((a, b) => b.w - a.w).slice(0, 3).map((p) => p.nom),
  }
}
