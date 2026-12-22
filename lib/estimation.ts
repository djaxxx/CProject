import donnees from './prix.json'
import { verifier, type Constat } from './compatibilite'
import { PIECES, type Catalogue, type Pc, type Piece, type Releves } from './types'

export type Fourchette = { bas: number; haut: number; origine: 'repere' | 'releves'; nombre?: number }
type Gamme = 'actuelle' | 'ancienne' | 'processeur'

export const SOURCE_PRIX = donnees

/**
 * Part du prix neuf généralement demandée en occasion.
 * Calée sur des cotes publiées d'octobre à décembre 2026 (voir README). À revoir à chaque relevé.
 */
export const PARTS: Record<Gamme, [number, number]> = {
  actuelle: [0.6, 0.8],
  ancienne: [0.32, 0.5],
  processeur: [0.65, 0.85],
}

const arrondir = (n: number) => Math.round(n / 5) * 5

export function repere(nom: string): Fourchette | null {
  const ligne = donnees.prix.find((p) => p.nom === nom)
  if (!ligne) return null
  const [bas, haut] = PARTS[ligne.gamme as Gamme]
  return { bas: arrondir(ligne.neuf * bas), haut: arrondir(ligne.neuf * haut), origine: 'repere' }
}

export function mediane(valeurs: number[]): number {
  const v = [...valeurs].sort((a, b) => a - b)
  const m = Math.floor(v.length / 2)
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}

/** Lit « 250, 270 ; 300 € » et ignore ce qui n'est pas un prix plausible. */
export function lirePrix(texte: string): number[] {
  return (texte.replace(/(\d)[\s\u00a0\u202f](?=\d{3}(?!\d))/g, '$1').match(/\d+(?:[.,]\d{1,2}(?!\d))?/g) ?? [])
    .map((n) => Number(n.replace(',', '.'))).filter((n) => n > 0 && n <= 20000)
}

export function nomPiece(pc: Pc, piece: Piece): string | null {
  switch (piece) {
    case 'ram': return pc.ramType && pc.ramGo ? `${pc.ramType} ${pc.ramGo} Go` : null
    case 'alim': return pc.alim ? `Alimentation ${pc.alim} W` : null
    default: return pc[piece]?.nom ?? null
  }
}

export type Ligne = { piece: Piece; nom: string; valeur: Fourchette | null }

export function estimer(pc: Pc, releves: Releves) {
  const lignes: Ligne[] = PIECES.flatMap((piece) => {
    const nom = nomPiece(pc, piece)
    if (!nom) return []
    const prix = releves[piece] ?? []
    const valeur: Fourchette | null = prix.length
      ? { bas: Math.round(mediane(prix)), haut: Math.round(mediane(prix)), origine: 'releves', nombre: prix.length }
      : repere(nom)
    return [{ piece, nom, valeur }]
  })
  const chiffrees = lignes.flatMap((l) => (l.valeur ? [l.valeur] : []))
  return {
    lignes,
    bas: chiffrees.reduce((s, v) => s + v.bas, 0),
    haut: chiffrees.reduce((s, v) => s + v.haut, 0),
    sansPrix: lignes.length - chiffrees.length,
  }
}

export type Proposition = { nom: string; valeur: Fourchette; reserves: Constat[] }

const milieu = (f: Fourchette) => (f.bas + f.haut) / 2

/** Pièces du relevé qui entrent dans le budget et que rien ne rend incompatibles avec le PC. */
export function proposer(type: 'gpu' | 'cpu', pc: Pc, budget: number, catalogue: Catalogue, actuel?: Fourchette | null): Proposition[] {
  // Sans socket connu, impossible de conseiller un processeur.
  const socket = pc.cm?.socket ?? pc.cpu?.socket
  if (type === 'cpu' && !socket) return []

  return donnees.prix.filter((p) => p.type === type && p.nom !== pc[type]?.nom).flatMap((p) => {
    const valeur = repere(p.nom)!
    const article = catalogue[type].find((x) => x.nom === p.nom)
    if (!article || milieu(valeur) > budget || (actuel && milieu(valeur) <= milieu(actuel))) return []
    const essai: Pc = { ...pc, [type]: article }
    // Carte mère inconnue : on la suppose identique au socket du processeur actuel.
    if (type === 'cpu' && !pc.cm) essai.cm = { nom: '', socket: socket!, ram: null, format: null }
    const constats = verifier(essai)
    if (constats.some((c) => c.niveau === 'incompatible')) return []
    return [{ nom: p.nom, valeur, reserves: constats.filter((c) => c.niveau === 'attention') }]
  }).sort((a, b) => milieu(b.valeur) - milieu(a.valeur))
}

const requete = (nom: string) => encodeURIComponent(nom.replace(/^(AMD|Intel|GeForce|Radeon) /, '').replace(' GB', ' Go'))
export const liens = (nom: string) => ({
  leboncoin: `https://www.leboncoin.fr/recherche?text=${requete(nom)}`,
  ebay: `https://www.ebay.fr/sch/i.html?_nkw=${requete(nom)}`,
  ebayVendus: `https://www.ebay.fr/sch/i.html?_nkw=${requete(nom)}&LH_Sold=1&LH_Complete=1`,
})

/** Ce qui manque pour contrôler complètement une future pièce de ce type. */
export function manques(type: 'gpu' | 'cpu', pc: Pc): string[] {
  if (type === 'cpu') return pc.cm ? (pc.cm.socket ? [] : ['Le socket de ta carte mère est absent du catalogue.']) : ['Ajoute ta carte mère pour confirmer le socket.']
  const m: string[] = []
  if (!pc.cpu || !pc.alim) m.push('Ajoute ton processeur et ton alimentation pour contrôler la puissance.')
  else if (!pc.cpu.tdp) m.push('La consommation de ton processeur est inconnue, la puissance n\'est pas contrôlée.')
  if (!pc.boitier) m.push('Ajoute ton boîtier pour contrôler la longueur de la carte.')
  else if (!pc.boitier.longueurGpu) m.push('La longueur acceptée par ton boîtier est inconnue. Mesure la place disponible avant d\'acheter.')
  return m
}
