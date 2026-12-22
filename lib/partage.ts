import type { Catalogue, Pc } from './types'

const COMPOSANTS = ['cpu', 'cm', 'gpu', 'boitier'] as const

/** Le PC tient dans l'adresse : ni compte, ni base de données. */
export function versAdresse(pc: Pc): string {
  const p = new URLSearchParams()
  for (const c of COMPOSANTS) if (pc[c]) p.set(c, pc[c].nom)
  if (pc.ramType) p.set('ram', pc.ramType)
  if (pc.ramGo) p.set('go', String(pc.ramGo))
  if (pc.alim) p.set('w', String(pc.alim))
  return p.toString()
}

export const TYPES_RAM = ['DDR3', 'DDR4', 'DDR5']
export const CAPACITES = [8, 16, 24, 32, 48, 64, 96, 128]

export function depuisAdresse(texte: string, catalogue: Catalogue): Pc {
  const p = new URLSearchParams(texte.replace(/^#/, ''))
  const trouver = <T extends { nom: string }>(liste: T[], cle: string) => liste.find((x) => x.nom === p.get(cle))
  const go = Number(p.get('go')), w = Number(p.get('w'))
  return {
    cpu: trouver(catalogue.cpu, 'cpu'), cm: trouver(catalogue.cm, 'cm'),
    gpu: trouver(catalogue.gpu, 'gpu'), boitier: trouver(catalogue.boitier, 'boitier'),
    ramType: TYPES_RAM.find((t) => t === p.get('ram')),
    ramGo: CAPACITES.find((c) => c === go),
    alim: Number.isInteger(w) && w >= 200 && w <= 3000 ? w : undefined,
  }
}
