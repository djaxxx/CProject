import { verifierGeneration } from './generations'
import type { CarteMere, Cpu, Pc, Piece } from './types'

export type Niveau = 'ok' | 'attention' | 'incompatible'
/** `pieces` : celles que le constat met en cause. */
export type Constat = { niveau: Niveau; texte: string; pieces: Piece[] }
type Verdict = Omit<Constat, 'pieces'>

const normaliser = (socket: string) => socket.toLowerCase().replace(/\s/g, '').replace('str4', 'tr4')

/** Sockets proches : même famille, mais compatibilité à confirmer au cas par cas. */
const FAMILLES = [['am3', 'am3+'], ['fm2', 'fm2+']]

function comparerSockets(cpu: Cpu, cm: CarteMere): Verdict {
  const [a, b] = [normaliser(cpu.socket!), normaliser(cm.socket!)]
  if (FAMILLES.some((f) => f.includes(a) && f.includes(b)))
    return { niveau: 'attention', texte: `Socket ${cm.socket} : plusieurs générations existent, vérifie la liste des processeurs acceptés par la carte mère.` }
  if (a !== b)
    return { niveau: 'incompatible', texte: `Le processeur est en ${cpu.socket}, la carte mère en ${cm.socket}.` }

  const generation = verifierGeneration(cpu, cm)
  if (generation)
    return { niveau: generation.niveau, texte: generation.niveau === 'incompatible' ? generation.raison : `Processeur et carte mère ${cm.chipset} partagent le socket ${cm.socket}. ${generation.raison}` }
  // Même socket, mais génération ou chipset inconnus : le LGA 1151 a eu deux versions incompatibles.
  return b === 'lga1151'
    ? { niveau: 'attention', texte: 'Le socket LGA 1151 existe en deux versions incompatibles, vérifie la liste des processeurs acceptés par la carte mère.' }
    : { niveau: 'ok', texte: `Processeur et carte mère partagent le socket ${cm.socket}. Vérifie aussi la version du BIOS.` }
}

/** Estimation prudente, arrondie aux 50 W supérieurs. Null si une consommation est inconnue. */
export function puissanceConseillee(pc: Pc): number | null {
  if (!pc.cpu?.tdp || !pc.gpu?.tdp) return null
  return Math.ceil(((pc.cpu.tdp * 1.5 + pc.gpu.tdp + 75) * 1.4) / 50) * 50
}

/** Ne renvoie que ce qui a pu être vérifié : une donnée manquante ne vaut jamais « compatible ». */
export function verifier(pc: Pc): Constat[] {
  const constats: Constat[] = []
  const noter = (pieces: Piece[], v: Verdict) => { constats.push({ ...v, pieces }) }
  const { cpu, cm, gpu, boitier, ramType, ramGo, alim } = pc

  if (cpu?.socket && cm?.socket) noter(['cpu', 'cm'], comparerSockets(cpu, cm))

  if (ramType && cm?.ram)
    noter(['ram', 'cm'], ramType === cm.ram
      ? { niveau: 'ok', texte: `Mémoire et carte mère sont en ${cm.ram}.` }
      : { niveau: 'incompatible', texte: `La mémoire est en ${ramType}, la carte mère n'accepte que la ${cm.ram}.` })
  else if (ramType && cpu?.ram.length && !cpu.ram.includes(ramType))
    noter(['ram', 'cpu'], { niveau: 'incompatible', texte: `Ce processeur accepte la ${cpu.ram.join(' ou ')}, pas la ${ramType}.` })

  if (ramGo && cm?.ramMax && ramGo > cm.ramMax)
    noter(['ram', 'cm'], { niveau: 'attention', texte: `La fiche de la carte mère annonce ${cm.ramMax} Go au maximum. Un BIOS récent relève parfois cette limite.` })

  const conseil = puissanceConseillee(pc)
  if (conseil && alim)
    noter(['alim', 'gpu', 'cpu'], alim >= conseil
      ? { niveau: 'ok', texte: `Alimentation de ${alim} W pour environ ${conseil} W conseillés.` }
      : { niveau: 'attention', texte: `Alimentation de ${alim} W, environ ${conseil} W conseillés. Vérifie la recommandation du fabricant de la carte graphique.` })

  if (gpu?.longueurMin && gpu.longueurMax && boitier?.longueurGpu) {
    const place = boitier.longueurGpu
    noter(['gpu', 'boitier'], gpu.longueurMax <= place
      ? { niveau: 'ok', texte: `Le boîtier accepte les cartes jusqu'à ${place} mm.` }
      : gpu.longueurMin > place
        ? { niveau: 'incompatible', texte: `Le boîtier accepte ${place} mm, la plus courte de ces cartes mesure ${gpu.longueurMin} mm.` }
        : { niveau: 'attention', texte: `Le boîtier accepte ${place} mm, et cette carte mesure de ${gpu.longueurMin} à ${gpu.longueurMax} mm selon le modèle.` })
  }

  if (cm?.format && boitier?.formats.length)
    noter(['cm', 'boitier'], boitier.formats.includes(cm.format)
      ? { niveau: 'ok', texte: `Le boîtier accepte le format ${cm.format}.` }
      : { niveau: 'attention', texte: `Le format ${cm.format} n'est pas dans la liste du boîtier, vérifie sa fiche.` })

  return constats
}
