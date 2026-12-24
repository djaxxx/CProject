import { puissanceConseillee, verifier } from './compatibilite'
import { estimer, type Fourchette } from './estimation'
import type { Rang } from './guides'
import type { CarteMere, Cpu, Gpu, Pc } from './types'

/** Plateformes courantes d'occasion, avec leur carte mère la plus répandue. */
const PLATEFORMES = [
  { socket: 'AM4', chipset: 'B550', ramType: 'DDR4' },
  { socket: 'LGA 1700', chipset: 'B760', ramType: 'DDR4' },
  { socket: 'AM5', chipset: 'B650', ramType: 'DDR5' },
]
const PUISSANCES = [550, 650, 750, 850, 1000, 1200]

/** Un PC équilibré autour d'une carte graphique : le processeur vaut à peu près la moitié de la carte. */
export function exemplePc(gpu: Gpu, prixGpu: number, cpus: Cpu[], rangs: Rang[]): { pc: Pc; total: Fourchette } | null {
  const cible = Math.min(Math.max(prixGpu * 0.45, 60), 330)
  // La DDR5 coûte cher : elle ne se justifie qu'avec une carte haut de gamme.
  const plateformes = PLATEFORMES.filter((p) => (p.ramType === 'DDR5') === (prixGpu >= 700))
  const candidats = rangs.flatMap((r) => {
    const cpu = r.type === 'cpu' ? cpus.find((c) => c.nom === r.nom) : undefined
    const p = cpu && plateformes.find((x) => x.socket === cpu.socket)
    return p && r.prix.estimation!.fiabilite !== 'faible' ? [{ cpu, p, ecart: Math.abs(Math.log(r.milieu / cible)) }] : []
  }).sort((a, b) => a.ecart - b.ecart)

  for (const { cpu, p } of candidats) {
    // Le nom de la carte mère générique du catalogue : le lien doit la retrouver.
    const cm: CarteMere = { nom: `Carte mère ${p.chipset}`, chipset: p.chipset, socket: p.socket, ram: p.ramType, format: null, ramMax: null }
    const pc: Pc = { gpu, cpu, cm, ramType: p.ramType, ramGo: prixGpu >= 200 ? 32 : 16, ssdType: 'NVMe', ssdGo: prixGpu >= 200 ? 1000 : 500 }
    const besoin = puissanceConseillee(pc) ?? 550
    pc.alim = PUISSANCES.find((w) => w >= besoin) ?? PUISSANCES.at(-1)
    if (verifier(pc).some((c) => c.niveau !== 'ok')) continue
    const { bas, haut } = estimer(pc, {})
    return { pc, total: { bas, haut } }
  }
  return null
}
