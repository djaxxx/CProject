import { juger, nomCourt, type Jugement } from './annonce'
import { estimer, nomPiece, type Fourchette } from './estimation'
import { inventaire } from './lecture'
import { depuisAdresse, versAdresse } from './partage'
import type { Catalogue, Pc } from './types'

/** Un PC gardé pour comparer. Il ne quitte pas le navigateur. */
export type Gardee = { nom: string; adresse: string }
export const MAX = 30

/** Relit la liste enregistrée. Une entrée abîmée est ignorée. */
export function lireGardees(texte: string | null): Gardee[] {
  try {
    const l: unknown = JSON.parse(texte ?? '[]')
    if (!Array.isArray(l)) return []
    return l.flatMap((x) => (typeof x?.nom === 'string' && typeof x?.adresse === 'string' ? [{ nom: x.nom.slice(0, 80), adresse: x.adresse.slice(0, 2000) }] : [])).slice(0, MAX)
  } catch {
    return []
  }
}

/** « RTX 3070, Ryzen 5 5600X », à défaut la première pièce connue. */
export function nommer(pc: Pc): string {
  const noms = (['gpu', 'cpu'] as const).flatMap((p) => { const n = nomPiece(pc, p); return n ? [n.replace(/^(GeForce|Radeon|AMD|Intel Core|Intel) /, '')] : [] })
  if (noms.length) return noms.join(', ')
  const autre = (['cm', 'ram', 'ssd', 'alim', 'boitier'] as const).map((p) => nomPiece(pc, p)).find(Boolean)
  return autre ? nomCourt(autre) : 'PC'
}

export const garder = (liste: Gardee[], pc: Pc): Gardee[] => {
  const adresse = versAdresse(pc)
  return !adresse || liste.some((g) => g.adresse === adresse) ? liste : [{ nom: nommer(pc), adresse }, ...liste].slice(0, MAX)
}

export type Comparee = Gardee & {
  prix?: number; valeur: Pick<Fourchette, 'bas' | 'haut'>; jugement: Jugement | null
  /** Prix demandé rapporté au milieu de la fourchette : 0,8 veut dire 20 % moins cher que la valeur estimée. */
  rapport: number | null
  /** Pièces inconnues, qui empêchent une comparaison juste. */
  absentes: string[]
}

/** Chaque PC gardé avec sa valeur du jour, la meilleure affaire en premier. */
export function comparer(liste: Gardee[], catalogue: Catalogue): Comparee[] {
  return liste.map((g) => {
    const pc = depuisAdresse(g.adresse, catalogue)
    const { bas, haut } = estimer(pc, {})
    const jugement = pc.prix ? juger(pc.prix, { bas, haut }) : null
    return { ...g, prix: pc.prix, valeur: { bas, haut }, jugement, rapport: jugement ? pc.prix! / ((bas + haut) / 2) : null, absentes: inventaire(pc).absentes }
  }).sort((a, b) => (a.rapport ?? Infinity) - (b.rapport ?? Infinity))
}
