import type { Pc } from './types'

export type Niveau = 'ok' | 'attention' | 'incompatible'
export type Constat = { niveau: Niveau; texte: string }

const normaliser = (socket: string) => socket.toLowerCase().replace(/\s/g, '').replace('str4', 'tr4')

/** Sockets proches : même famille, mais compatibilité à confirmer au cas par cas. */
const FAMILLES = [['lga1151', 'lga1151v2'], ['am3', 'am3+'], ['fm2', 'fm2+']]

function comparerSockets(cpu: string, cm: string): Constat {
  const [a, b] = [normaliser(cpu), normaliser(cm)]
  if (FAMILLES.some((f) => f.includes(a) && f.includes(b)))
    return { niveau: 'attention', texte: `Socket ${cm} : plusieurs générations existent, vérifie la liste des processeurs acceptés par la carte mère.` }
  if (a !== b)
    return { niveau: 'incompatible', texte: `Le processeur est en ${cpu}, la carte mère en ${cm}.` }
  return { niveau: 'ok', texte: `Processeur et carte mère partagent le socket ${cm}. Vérifie aussi la version du BIOS.` }
}

/** Estimation prudente, arrondie aux 50 W supérieurs. Null si une consommation est inconnue. */
export function puissanceConseillee(pc: Pc): number | null {
  if (!pc.cpu?.tdp || !pc.gpu?.tdp) return null
  return Math.ceil(((pc.cpu.tdp * 1.5 + pc.gpu.tdp + 75) * 1.4) / 50) * 50
}

/** Ne renvoie que ce qui a pu être vérifié : une donnée manquante ne vaut jamais « compatible ». */
export function verifier(pc: Pc): Constat[] {
  const constats: Constat[] = []
  const { cpu, cm, gpu, boitier, ramType, alim } = pc

  if (cpu?.socket && cm?.socket) constats.push(comparerSockets(cpu.socket, cm.socket))

  if (ramType && cm?.ram)
    constats.push(ramType === cm.ram
      ? { niveau: 'ok', texte: `Mémoire et carte mère sont en ${cm.ram}.` }
      : { niveau: 'incompatible', texte: `La mémoire est en ${ramType}, la carte mère n'accepte que la ${cm.ram}.` })
  else if (ramType && cpu?.ram.length && !cpu.ram.includes(ramType))
    constats.push({ niveau: 'incompatible', texte: `Ce processeur accepte la ${cpu.ram.join(' ou ')}, pas la ${ramType}.` })

  const conseil = puissanceConseillee(pc)
  if (conseil && alim)
    constats.push(alim >= conseil
      ? { niveau: 'ok', texte: `Alimentation de ${alim} W pour environ ${conseil} W conseillés.` }
      : { niveau: 'attention', texte: `Alimentation de ${alim} W, environ ${conseil} W conseillés. Vérifie la recommandation du fabricant de la carte graphique.` })

  if (gpu?.longueurMin && gpu.longueurMax && boitier?.longueurGpu) {
    const place = boitier.longueurGpu
    constats.push(gpu.longueurMax <= place
      ? { niveau: 'ok', texte: `Le boîtier accepte les cartes jusqu'à ${place} mm.` }
      : gpu.longueurMin > place
        ? { niveau: 'incompatible', texte: `Le boîtier accepte ${place} mm, la plus courte de ces cartes mesure ${gpu.longueurMin} mm.` }
        : { niveau: 'attention', texte: `Le boîtier accepte ${place} mm, et cette carte mesure de ${gpu.longueurMin} à ${gpu.longueurMax} mm selon le modèle.` })
  }

  if (cm?.format && boitier?.formats.length)
    constats.push(boitier.formats.includes(cm.format)
      ? { niveau: 'ok', texte: `Le boîtier accepte le format ${cm.format}.` }
      : { niveau: 'attention', texte: `Le format ${cm.format} n'est pas dans la liste du boîtier, vérifie sa fiche.` })

  return constats
}
