export type Cpu = { nom: string; socket: string | null; tdp: number | null; ram: string[] }
export type CarteMere = { nom: string; socket: string | null; ram: string | null; format: string | null }
export type Gpu = { nom: string; tdp: number | null; longueurMin: number | null; longueurMax: number | null }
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
  alim?: number
}

export const PIECES = ['gpu', 'cpu', 'cm', 'ram', 'alim', 'boitier'] as const
export type Piece = (typeof PIECES)[number]

/** Prix d'annonces relevés par l'utilisateur, par pièce. */
export type Releves = Partial<Record<Piece, number[]>>
