import { generationIntel } from './generations'
import { enFourchette, type Fourchette } from './estimation'
import { FICHES, type Fiche } from './fiches'
import { PERFORMANCES } from './modele'
import { valeur } from './prix'

export type Rang = Fiche & { prix: Fourchette; milieu: number; /** Vitesse de rendu 3D dans Blender, 100 pour le modèle de référence. */ indice: number | null }

/** Un score ne se compare qu'entre cartes d'une même marque, et ne dit pas la vitesse en jeu : Blender avantage les cartes récentes. */
const REFERENCE = { NVIDIA: 'GeForce RTX 3060 12 Go', AMD: 'Radeon RX 6600' }
export const REFERENCE_CPU = 'AMD Ryzen 5 3600'
export type Marque = keyof typeof REFERENCE
export const referenceDe = (marque: Marque) => REFERENCE[marque].replace(/^(GeForce|Radeon) | 12 Go$/g, '')
export const marqueDe = (nom: string): Marque | null => (nom.startsWith('GeForce') ? 'NVIDIA' : nom.startsWith('Radeon') ? 'AMD' : null)

function ranger(f: Fiche): Rang {
  const prix = enFourchette(valeur(f.type, f.nom)!)
  const marque = marqueDe(f.nom)
  const reference = f.type === 'cpu' ? REFERENCE_CPU : marque && REFERENCE[marque]
  const mesure = PERFORMANCES[f.type][f.nom]
  return { ...f, prix, milieu: (prix.bas + prix.haut) / 2, indice: mesure && reference ? Math.round((mesure[0] / PERFORMANCES[f.type][reference][0]) * 100) : null }
}
export const RANGS = FICHES.map(ranger)

export const BUDGETS = [100, 150, 200, 300, 400, 600]
/** Cartes dont le prix courant tient dans le budget, sans descendre dans des gammes bien moins chères. */
export const cartesPour = (budget: number, marque: Marque) => RANGS
  .filter((r) => r.type === 'gpu' && marqueDe(r.nom) === marque && r.milieu <= budget && r.milieu > budget * 0.4)
  .sort((a, b) => b.milieu - a.milieu)

export type Socket = {
  socket: string; slug: string; titre: string
  /** Processeurs concernés, quand un même socket cache deux versions. */
  garder?: (nom: string) => boolean
  conseils: string[]
}
export const SOCKETS: Socket[] = [
  {
    socket: 'AM4', slug: 'processeur-am4-occasion', titre: 'Quel processeur AM4 d\'occasion choisir ?',
    // Ni les deux premières générations, ni les 3200G et 3400G, qui en reprennent l'architecture.
    garder: (nom) => /Ryzen \d [3-5]\d{3}/.test(nom) && !/3[24]00G/.test(nom),
    conseils: [
      'Toutes les cartes mères AM4 utilisent de la mémoire DDR4.',
      'B550, X570 et A520 acceptent les Ryzen 3000 et 5000. B450 et X470 les acceptent aussi, avec un BIOS récent pour les Ryzen 5000.',
      'Sur A320, B350 et X370, un BIOS spécifique est nécessaire et n\'existe pas pour toutes les cartes.',
      'Mets le BIOS à jour avant de retirer l\'ancien processeur : sans cela, le PC peut ne plus démarrer.',
    ],
  },
  {
    socket: 'AM5', slug: 'processeur-am5-occasion', titre: 'Quel processeur AM5 d\'occasion choisir ?',
    conseils: [
      'L\'AM5 n\'accepte que la mémoire DDR5. Compte son prix si tu viens d\'un PC en DDR4.',
      'Sur A620, B650 et X670, un BIOS récent est nécessaire pour les Ryzen 8000 et 9000.',
      'Les contacts sont sur la carte mère. Demande une photo du socket et de l\'arrière du processeur.',
    ],
  },
  {
    socket: 'LGA 1151', slug: 'processeur-lga-1151-occasion', titre: 'Quel processeur LGA 1151 d\'occasion choisir ?',
    garder: (nom) => (generationIntel({ nom, arch: null }) ?? 0) >= 8,
    conseils: [
      'Le LGA 1151 existe en deux versions incompatibles. Les modèles listés ici, de 8e et 9e génération, demandent un chipset H310, B360, B365, H370, Z370 ou Z390.',
      'Une carte H110, B150, B250, Z170 ou Z270 s\'arrête à la 7e génération, malgré un socket de même nom.',
      'Pour la 9e génération, vérifie la version du BIOS.',
    ],
  },
  {
    socket: 'LGA 1200', slug: 'processeur-lga-1200-occasion', titre: 'Quel processeur LGA 1200 d\'occasion choisir ?',
    conseils: [
      'Les chipsets H410 et B460 n\'acceptent pas la 11e génération.',
      'Les chipsets H510, B560, H570 et Z590 acceptent les 10e et 11e générations. Sur Z490 et H470, la 11e demande un BIOS récent.',
      'Toutes ces cartes utilisent de la mémoire DDR4.',
    ],
  },
  {
    socket: 'LGA 1700', slug: 'processeur-lga-1700-occasion', titre: 'Quel processeur LGA 1700 d\'occasion choisir ?',
    conseils: [
      'Selon la carte mère, la mémoire est en DDR4 ou en DDR5, jamais les deux. Vérifie avant de garder tes barrettes.',
      'Sur H610, B660 et Z690, les 13e et 14e générations demandent un BIOS récent.',
      'Des Core i5, i7 et i9 de 13e et 14e génération souffrent d\'instabilité. Intel a publié des correctifs par BIOS, mais une puce déjà abîmée le reste : demande un essai sous charge avant de payer.',
    ],
  },
]

export const cpuPour = (s: Socket) => RANGS
  .filter((r) => r.type === 'cpu' && PERFORMANCES.cpu[r.nom]?.[2] === s.socket && (s.garder?.(r.nom) ?? true))
  .sort((a, b) => (b.indice ?? 0) - (a.indice ?? 0))

export type Guide = { slug: string; titre: string; court: string } & ({ type: 'budget'; budget: number } | { type: 'socket'; socket: Socket })
/** Un guide de moins de trois modèles n'aiderait personne. */
const MODELES_MIN = 3
export const GUIDES: Guide[] = [
  ...BUDGETS.filter((b) => cartesPour(b, 'NVIDIA').length + cartesPour(b, 'AMD').length >= MODELES_MIN).map((budget): Guide => ({
    type: 'budget', budget, slug: `carte-graphique-occasion-moins-de-${budget}-euros`,
    titre: `Carte graphique d'occasion à moins de ${budget}\u00a0€`, court: `Carte graphique, moins de ${budget}\u00a0€`,
  })),
  ...SOCKETS.filter((s) => cpuPour(s).length >= MODELES_MIN).map((socket): Guide => ({ type: 'socket', socket, slug: socket.slug, titre: socket.titre, court: `Processeur ${socket.socket}` })),
]

/** Pièces du même type au prix le plus proche, pour comparer. */
export function memePrix(nom: string, candidats: Rang[], n = 4): Rang[] {
  const moi = RANGS.find((r) => r.nom === nom)!
  return candidats.filter((r) => r.type === moi.type && r.nom !== nom)
    .sort((a, b) => Math.abs(Math.log(a.milieu / moi.milieu)) - Math.abs(Math.log(b.milieu / moi.milieu))).slice(0, n)
    .sort((a, b) => a.milieu - b.milieu)
}
