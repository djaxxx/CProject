// Réduit les mesures publiques de Blender Open Data (licence CC0) à lib/performances.json.
// Usage : npm run performances [-- dossier]   Le dossier contient des réponses déjà enregistrées : GPU-4.5.0.json…
import fs from 'node:fs'
import path from 'node:path'
import { grouper, mediane } from '../lib/calcul'
import { lire, lireRendu } from '../lib/lecture'
import type { Catalogue } from '../lib/types'

const VERSIONS = ['4.5.0', '4.4.0', '4.3.0', '4.2.0', '4.0.0', '3.6.0']
const CALCULS = { GPU: ['OPTIX', 'CUDA', 'HIP', 'ONEAPI'], CPU: ['CPU'] }
/** En dessous, un score dépend trop de quelques machines. */
const MESURES_MIN = 20
/** Sockets grand public, les seuls dont le prix d'occasion se laisse estimer. */
const SOCKETS = ['AM4', 'AM5', 'LGA 1151', 'LGA 1200', 'LGA 1700', 'LGA 1851']

const lireFichier = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'))
const catalogue: Catalogue = { cpu: lireFichier('public/donnees/cpu.json'), gpu: lireFichier('public/donnees/gpu.json'), cm: [], boitier: [] }
const dossier = process.argv[2]

async function mesures(type: 'GPU' | 'CPU', version: string): Promise<[nom: string, score: number, n: number][]> {
  if (dossier) return lireFichier(path.join(dossier, `${type}-${version}.json`)).rows
  const calculs = CALCULS[type].map((c) => `compute_type=${c}`).join('&')
  const r = await fetch(`https://opendata.blender.org/benchmarks/query/?${calculs}&group_by=device_name&blender_version=${version}&response_type=datatables`, { signal: AbortSignal.timeout(60_000) })
  if (!r.ok) throw new Error(`Blender ${version} : réponse ${r.status}`)
  return (await r.json()).rows
}

/** Nom de l'appareil vers le catalogue. Les portables et les variantes absentes sont écartés. */
function reconnaitre(type: 'GPU' | 'CPU', appareil: string): string | undefined {
  if (type === 'GPU') { const { gpu, doutes } = lireRendu(appareil, catalogue.gpu); return doutes.some((d) => d.includes('variante')) ? undefined : gpu?.nom }
  const { pc, doutes } = lire(appareil, catalogue)
  return doutes.length || !SOCKETS.includes(pc.cpu?.socket ?? '') ? undefined : pc.cpu!.nom
}

async function reduire(type: 'GPU' | 'CPU') {
  const versions = await Promise.all(VERSIONS.map(async (v) => new Map((await mesures(type, v)).map(([nom, score, n]) => [nom, { score, n }]))))
  // Chaque version de Blender a sa vitesse : on la ramène à la plus récente grâce aux appareils communs.
  const echelles = versions.map((m) => mediane([...m].flatMap(([nom, x]) => { const r = versions[0].get(nom); return r && r.n >= 5 && x.n >= 5 ? [x.score / r.score] : [] })))
  const lignes = versions.flatMap((m, i) => [...m].flatMap(([appareil, { score, n }]) => { const nom = reconnaitre(type, appareil); return nom ? [{ nom, appareil, score: score / echelles[i], n }] : [] }))
  return Object.fromEntries([...grouper(lignes, (l) => l.nom)].map(([nom, l]) => {
    // Un même modèle porte parfois deux noms : le plus mesuré fait foi.
    const appareils = [...grouper(l, (x) => x.appareil).values()].map((x) => ({ n: x.reduce((s, y) => s + y.n, 0), score: x.reduce((s, y) => s + y.score * y.n, 0) / x.reduce((s, y) => s + y.n, 0) }))
    const { score, n } = appareils.sort((a, b) => b.n - a.n)[0]
    const x = type === 'GPU' ? catalogue.gpu.find((g) => g.nom === nom)!.memoire : catalogue.cpu.find((c) => c.nom === nom)!.socket
    return [nom, [Math.round(score), n, x]] as const
  }).filter(([nom, [, n]]) => n >= MESURES_MIN && (type === 'CPU' || /^(GeForce [GR]TX \d|Radeon RX|Arc [AB]\d)/.test(nom))).sort(([, a], [, b]) => b[0] - a[0]))
}

const [gpu, cpu] = await Promise.all([reduire('GPU'), reduire('CPU')])
const bloc = (o: Record<string, unknown>) => Object.entries(o).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')
fs.writeFileSync('lib/performances.json', `{\n  "gpu": {\n${bloc(gpu)}\n  },\n  "cpu": {\n${bloc(cpu)}\n  }\n}\n`)
console.log(`${Object.keys(gpu).length} cartes graphiques, ${Object.keys(cpu).length} processeurs`)
