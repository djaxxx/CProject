export type Cpu = { nom: string; socket: string | null; tdp: number | null; ram: string[]; arch: string | null }
export type CarteMere = {
  nom: string; socket: string | null; ram: string | null; format: string | null
  chipset: string | null; ramMax: number | null
}
export type Gpu = { nom: string; memoire: number | null; tdp: number | null; longueurMin: number | null; longueurMax: number | null }
export type Boitier = { nom: string; longueurGpu: number | null; formats: string[] }

export type Catalogue = { cpu: Cpu[]; cm: CarteMere[]; gpu: Gpu[]; boitier: Boitier[] }

/** Le PC saisi. Un champ absent signifie « non renseigné ». */
export type Pc = {
  cpu?: Cpu
  cm?: CarteMere
  gpu?: Gpu
  boitier?: Boitier
  ramType?: string
  ramGo?: number
  ssdType?: string
  ssdGo?: number
  alim?: number
  /** Prix demandé par le vendeur, pour juger une annonce. */
  prix?: number
}

export const PIECES = ['gpu', 'cpu', 'cm', 'ram', 'ssd', 'alim', 'boitier'] as const
export type Piece = (typeof PIECES)[number]

/** Prix d'annonces relevés par l'utilisateur, par pièce. */
export type Releves = Partial<Record<Piece, number[]>>

/** Valeur par mois, clé « AAAA-MM ». */
export type ParMois = Record<string, number>

export type PrixNeuf = { type: 'gpu' | 'cpu'; noms: string[]; prix: number; fiches: number; mois: string }

/** Contenu de public/donnees/marche.json, écrit chaque jour par scripts/maj-prix.ts. */
export type Marche = {
  composants: {
    maj: string
    indices: { gpu: ParMois; cpu: ParMois }
    neufs: Record<string, PrixNeuf>
    /** Variations trop fortes, retenues seulement si elles se confirment. */
    attente: Record<string, { prix: number; depuis: string }>
  }
  memoire: { maj: string; indices: { DDR4: ParMois; DDR5: ParMois } }
}
