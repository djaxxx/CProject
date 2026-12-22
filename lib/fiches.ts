import { verifierGeneration } from './generations'
import { modelesCotes } from './prix'
import type { CarteMere, Cpu } from './types'

/** « GeForce RTX 3070 » devient « rtx-3070 ». */
export const slug = (nom: string) => nom.replace(/^(GeForce|Radeon|AMD|Intel) /, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')

export type Fiche = { type: 'gpu' | 'cpu'; nom: string; slug: string }
export const FICHES: Fiche[] = (['gpu', 'cpu'] as const).flatMap((type) => modelesCotes(type).map((nom) => ({ type, nom, slug: slug(nom) })))

export type Chipsets = { ok: string[]; attention: string[]; incompatible: string[] }

/** Chipsets du même socket, rangés selon qu'ils acceptent ou non ce processeur. */
export function chipsetsPour(cpu: Cpu, cartes: CarteMere[]): Chipsets {
  const tri: Chipsets = { ok: [], attention: [], incompatible: [] }
  const vus = new Set<string>()
  for (const cm of cartes) {
    if (cm.socket !== cpu.socket || !cm.chipset || vus.has(cm.chipset)) continue
    vus.add(cm.chipset)
    const v = verifierGeneration(cpu, cm)
    if (v) tri[v.niveau].push(cm.chipset)
  }
  for (const l of Object.values(tri)) l.sort()
  return tri
}
