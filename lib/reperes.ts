/**
 * Ordres de grandeur pour les pièces dont personne ne publie la cote d'occasion.
 * Ces chiffres sont des choix du site, pas des mesures : le visiteur voit « Fiabilité faible ».
 */

/** Prix neuf médian, lu en rayon chez Cybertek. À relire une ou deux fois par an. */
export const NEUFS = {
  mois: '2026-12', nom: 'Cybertek', url: 'https://www.cybertek.fr/',
  /** Watts et prix. Les puissances intermédiaires sont calculées entre les deux voisines. */
  alim: [[550, 45], [650, 65], [750, 82], [850, 104], [1000, 115]] as [number, number][],
  boitier: 85,
}
/** Part du neuf que garde une alimentation ou un boîtier d'occasion : bas, centre, haut. */
export const PART_OCCASION = [0.35, 0.5, 0.65] as const

export function alimNeuve(watts: number): number {
  const [debut, fin] = [NEUFS.alim[0], NEUFS.alim.at(-1)!]
  if (watts <= debut[0]) return debut[1]
  if (watts >= fin[0]) return fin[1]
  const i = NEUFS.alim.findIndex(([w]) => w >= watts)
  const [[w0, p0], [w1, p1]] = [NEUFS.alim[i - 1], NEUFS.alim[i]]
  return p0 + ((watts - w0) / (w1 - w0)) * (p1 - p0)
}

/**
 * Chipsets sans cote : un chipset coté de la même marque et la part de son prix à retenir.
 * Les cartes d'avant 2017 n'ont pas de repère, leur prix dépend trop du modèle.
 */
export const VOISINS_CM: Record<string, [string, number]> = {
  B450: ['B550', 0.8], X570: ['B550', 1.2], X470: ['B550', 0.95], X370: ['B550', 0.75], B350: ['B550', 0.65], A320: ['A520', 0.8],
  A620: ['B650', 0.75], B650E: ['B650', 1.25], X670: ['B650', 1.35], X670E: ['B650', 1.6], B840: ['B850', 0.85], X870: ['B850', 1.4], X870E: ['B850', 1.9],
  B660: ['B760', 0.8], H610: ['B760', 0.7], H670: ['B760', 0.95], H770: ['B760', 1.1], Z690: ['Z790', 0.8],
  H810: ['B760', 0.95], B860: ['B760', 1.35], Z890: ['Z790', 1],
  B560: ['B760', 0.8], B460: ['B760', 0.7], H410: ['B760', 0.55], H510: ['B760', 0.6], H470: ['B760', 0.75], H570: ['B760', 0.8], Z490: ['Z790', 0.5], Z590: ['Z790', 0.55],
  H310: ['B760', 0.5], B360: ['B760', 0.6], B365: ['B760', 0.6], H370: ['B760', 0.65], Z370: ['Z790', 0.4], Z390: ['Z790', 0.45],
}
