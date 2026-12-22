import type { Catalogue, Pc } from './types'

const COMPOSANTS = ['cpu', 'cm', 'gpu', 'boitier'] as const

/** Le PC tient dans l'adresse : ni compte, ni base de données. */
export function versAdresse(pc: Pc): string {
  const p = new URLSearchParams()
  for (const c of COMPOSANTS) if (pc[c]) p.set(c, pc[c].nom)
  if (pc.ramType) p.set('ram', pc.ramType)
  if (pc.ramGo) p.set('go', String(pc.ramGo))
  if (pc.ssdType) p.set('ssd', pc.ssdType)
  if (pc.ssdGo) p.set('disque', String(pc.ssdGo))
  if (pc.alim) p.set('w', String(pc.alim))
  if (pc.prix) p.set('prix', String(pc.prix))
  return p.toString()
}

export const TYPES_RAM = ['DDR3', 'DDR4', 'DDR5']
export const CAPACITES = [8, 16, 24, 32, 48, 64, 96, 128]
export const TYPES_SSD = ['NVMe', 'SATA']
export const CAPACITES_SSD = [250, 500, 1000, 1500, 2000, 3000, 4000]

const entier = (texte: string | null, min: number, max: number) => {
  const n = Number(texte)
  return texte && Number.isInteger(n) && n >= min && n <= max ? n : undefined
}

export function depuisAdresse(texte: string, catalogue: Catalogue): Pc {
  const p = new URLSearchParams(texte.replace(/^#/, ''))
  const go = entier(p.get('go'), 2, 512)
  const trouver = <T extends { nom: string }>(liste: T[], cle: string) => liste.find((x) => x.nom === p.get(cle))
  return {
    cpu: trouver(catalogue.cpu, 'cpu'), cm: trouver(catalogue.cm, 'cm'),
    gpu: trouver(catalogue.gpu, 'gpu'), boitier: trouver(catalogue.boitier, 'boitier'),
    ramType: TYPES_RAM.find((t) => t === p.get('ram')),
    ramGo: go && go % 2 === 0 ? go : undefined,
    ssdType: TYPES_SSD.find((t) => t === p.get('ssd')),
    ssdGo: entier(p.get('disque'), 100, 20_000),
    alim: entier(p.get('w'), 200, 3000),
    prix: entier(p.get('prix'), 1, 20_000),
  }
}
