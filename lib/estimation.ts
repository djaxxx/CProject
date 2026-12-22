import { mediane } from './calcul'
import { verifier, type Constat } from './compatibilite'
import { evolution, famille, modelesCotes, moisConnus, valeur, valeurAlim, valeurCm, valeurRam, valeurSsd, type Valeur } from './prix'
import { PIECES, type Catalogue, type Pc, type Piece, type Releves } from './types'

export type Fourchette = {
  bas: number; haut: number
  /** Prix saisis par l'utilisateur. Sinon, l'estimation du site. */
  releves?: number; estimation?: Valeur
}

const arrondir = (n: number) => Math.max(5, Math.round(n / 5) * 5)
export const enFourchette = (v: Valeur): Fourchette => ({ bas: arrondir(v.bas), haut: arrondir(v.haut), estimation: v })

/** Lit « 250, 270 ; 300 € » et ignore ce qui n'est pas un prix plausible. */
export function lirePrix(texte: string): number[] {
  return (texte.replace(/(\d)[\s\u00a0\u202f](?=\d{3}(?!\d))/g, '$1').match(/\d+(?:[.,]\d{1,2}(?!\d))?/g) ?? [])
    .map((n) => Number(n.replace(',', '.'))).filter((n) => n > 0 && n <= 20000)
}

/** 500 donne « 500 Go », 1500 donne « 1,5 To ». */
export const capacite = (go: number) => (go >= 1000 ? `${String(Math.round(go / 100) / 10).replace('.', ',')} To` : `${go} Go`)

export function nomPiece(pc: Pc, piece: Piece): string | null {
  switch (piece) {
    case 'ram': return pc.ramType && pc.ramGo ? `${pc.ramType} ${pc.ramGo} Go` : null
    case 'ssd': return pc.ssdType && pc.ssdGo ? `SSD ${pc.ssdType} ${capacite(pc.ssdGo)}` : null
    case 'alim': return pc.alim ? `Alimentation ${pc.alim} W` : null
    default: return pc[piece]?.nom ?? null
  }
}

function estimerPiece(pc: Pc, piece: Piece): Valeur | null {
  switch (piece) {
    case 'gpu': case 'cpu': return valeur(piece, pc[piece]!.nom)
    case 'ram': return valeurRam(pc.ramType!, pc.ramGo!)
    case 'ssd': return valeurSsd(pc.ssdType!, pc.ssdGo!)
    case 'alim': return valeurAlim(pc.alim!)
    case 'cm': return valeurCm(pc.cm!.chipset)
    case 'boitier': return null
  }
}

export type Ligne = { piece: Piece; nom: string; valeur: Fourchette | null }

export function estimer(pc: Pc, releves: Releves) {
  const lignes: Ligne[] = PIECES.flatMap((piece) => {
    const nom = nomPiece(pc, piece)
    if (!nom) return []
    const prix = releves[piece] ?? []
    if (prix.length) {
      const m = Math.round(mediane(prix))
      return [{ piece, nom, valeur: { bas: m, haut: m, releves: prix.length } }]
    }
    const v = estimerPiece(pc, piece)
    return [{ piece, nom, valeur: v && enFourchette(v) }]
  })
  const chiffrees = lignes.flatMap((l) => (l.valeur ? [l.valeur] : []))
  return {
    lignes,
    bas: chiffrees.reduce((s, v) => s + v.bas, 0),
    haut: chiffrees.reduce((s, v) => s + v.haut, 0),
    sansPrix: lignes.length - chiffrees.length,
  }
}

/** Valeur du PC mois par mois, à pièces égales. Vide si aucune pièce ne suit un indice. */
export function historique(lignes: Ligne[]): { mois: string; valeur: number }[] {
  const suivies = lignes.flatMap(({ piece, nom, valeur: v }) => {
    const f = piece === 'boitier' || piece === 'ssd' ? null : famille(piece, nom)
    return f && v ? [{ f, milieu: (v.bas + v.haut) / 2 }] : []
  })
  if (!suivies.length) return []
  const fixe = lignes.reduce((s, l) => s + (l.valeur ? (l.valeur.bas + l.valeur.haut) / 2 : 0), 0) - suivies.reduce((s, x) => s + x.milieu, 0)
  // Seuls les mois connus de tous les indices concernés sont comparables.
  const communs = suivies.map((x) => moisConnus(x.f)).reduce((a, b) => a.filter((m) => b.includes(m)))
  return communs.map((mois) => ({
    mois, valeur: Math.round(fixe + suivies.reduce((s, x) => s + x.milieu * evolution(x.f, moisConnus(x.f).at(-1)!, mois), 0)),
  }))
}

export type Proposition = { nom: string; valeur: Fourchette; reserves: Constat[] }

const milieu = (f: Fourchette) => (f.bas + f.haut) / 2

/** Pièces cotées qui entrent dans le budget et que rien ne rend incompatibles avec le PC. */
export function proposer(type: 'gpu' | 'cpu', pc: Pc, budget: number, catalogue: Catalogue, actuel?: Fourchette | null): Proposition[] {
  // Sans socket connu, impossible de conseiller un processeur.
  const socket = pc.cm?.socket ?? pc.cpu?.socket
  if (type === 'cpu' && !socket) return []

  return modelesCotes(type).filter((nom) => nom !== pc[type]?.nom).flatMap((nom) => {
    const v = enFourchette(valeur(type, nom)!)
    const article = catalogue[type].find((x) => x.nom === nom)
    if (!article || milieu(v) > budget || (actuel && milieu(v) <= milieu(actuel))) return []
    const essai: Pc = { ...pc, [type]: article }
    // Carte mère inconnue : on la suppose identique au socket du processeur actuel.
    if (type === 'cpu' && !pc.cm) essai.cm = { nom: '', socket: socket!, ram: null, format: null, chipset: null, ramMax: null }
    // Un défaut déjà présent ailleurs dans le PC ne concerne pas la pièce proposée.
    const constats = verifier(essai).filter((c) => c.pieces.includes(type))
    if (constats.some((c) => c.niveau === 'incompatible')) return []
    return [{ nom, valeur: v, reserves: constats.filter((c) => c.niveau === 'attention') }]
  }).sort((a, b) => milieu(b.valeur) - milieu(a.valeur))
}

const requete = (nom: string) => encodeURIComponent(nom.replace(/^(AMD|Intel|GeForce|Radeon) /, ''))
export const liens = (nom: string) => ({
  leboncoin: `https://www.leboncoin.fr/recherche?text=${requete(nom)}`,
  ebay: `https://www.ebay.fr/sch/i.html?_nkw=${requete(nom)}`,
  ebayVendus: `https://www.ebay.fr/sch/i.html?_nkw=${requete(nom)}&LH_Sold=1&LH_Complete=1`,
})

/** Ce qui manque pour contrôler complètement une future pièce de ce type. */
export function manques(type: 'gpu' | 'cpu', pc: Pc): string[] {
  if (type === 'cpu') return pc.cm ? (pc.cm.socket ? [] : ['Le socket de ta carte mère est absent du catalogue.']) : ['Ajoute ta carte mère pour confirmer la compatibilité.']
  const m: string[] = []
  if (!pc.cpu || !pc.alim) m.push('Ajoute ton processeur et ton alimentation pour contrôler la puissance.')
  else if (!pc.cpu.tdp) m.push('La consommation de ton processeur est inconnue, la puissance n\'est pas contrôlée.')
  if (!pc.boitier) m.push('Ajoute ton boîtier pour contrôler la longueur de la carte.')
  else if (!pc.boitier.longueurGpu) m.push('La longueur acceptée par ton boîtier est inconnue. Mesure la place disponible avant d\'acheter.')
  return m
}
