import type { CarteMere, Cpu } from './types'
import type { Constat } from './compatibilite'

/**
 * Processeurs acceptés par chipset, d'après les tableaux d'AMD et d'Intel :
 *  - AM4 : https://www.amd.com/en/products/processors/chipsets/am4.html
 *  - AM5 : https://www.amd.com/en/products/processors/chipsets/am5.html
 *  - LGA 1151 et 1200 : https://www.intel.com/content/www/us/en/support/articles/000056574.html
 *  - LGA 1200, 11e génération : https://www.intel.com/content/www/us/en/support/articles/000058324.html
 *  - LGA 1700, série 600 : https://compatibleproducts.intel.com/FeaturedLinks/BIOSUpdate.html
 */
type Verdict = { niveau: Constat['niveau']; raison: string }

const oui = (raison = 'Vérifie aussi la version du BIOS.'): Verdict => ({ niveau: 'ok', raison })
const bios = (raison = 'Une mise à jour du BIOS peut être nécessaire avant de monter le processeur.'): Verdict => ({ niveau: 'attention', raison })
const non = (raison: string): Verdict => ({ niveau: 'incompatible', raison })

const ARCHI_INTEL: Record<string, number> = {
  'Sandy Bridge': 2, 'Ivy Bridge': 3, Haswell: 4, 'Haswell Refresh': 4, Broadwell: 5, Skylake: 6, 'Kaby Lake': 7,
  'Coffee Lake': 8, 'Coffee Lake Refresh': 9, 'Comet Lake': 10, 'Rocket Lake': 11, 'Alder Lake': 12, 'Raptor Lake': 13, 'Raptor Lake Refresh': 14,
}

/** « i5-9600K » donne 9, « i7-12700 » donne 12. Sinon, la génération vient de l'architecture. */
export function generationIntel(cpu: Pick<Cpu, 'nom' | 'arch'>): number | null {
  const n = /\bi[3579]-(\d{4,5})/.exec(cpu.nom)?.[1]
  if (n) return Number(n.slice(0, n.length - 3))
  return ARCHI_INTEL[cpu.arch ?? ''] ?? null
}

/** Zen, Zen+, Zen 2… Les Ryzen 1000 sont toujours traités en Zen, même dans leur révision 12 nm. */
export function architectureAmd(cpu: Cpu): string | null {
  if (/Ryzen \d 1\d{3}X?$/.test(cpu.nom)) return 'Zen'
  return cpu.arch
}

function am4(chipset: string, cpu: Cpu): Verdict | null {
  const arch = architectureAmd(cpu)
  if (!arch) return null
  const ancien = ['Excavator', 'Zen', 'Zen+'].includes(arch)
  switch (chipset) {
    case 'B550': case 'A520':
      return ancien ? non(`Le chipset ${chipset} n'accepte pas les Ryzen antérieurs à l'architecture Zen 2.`) : oui()
    case 'X570':
      return ['Excavator', 'Zen'].includes(arch) ? non("Le chipset X570 n'accepte pas les Ryzen de première génération.") : oui()
    case 'X470': case 'B450':
      if (arch === 'Zen 3') return bios('Le BIOS doit être récent pour un Ryzen 5000. Mets-le à jour avant de changer de processeur.')
      if (arch === 'Excavator' || (arch === 'Zen' && chipset === 'B450')) return bios('AMD ne cite pas cette génération pour ce chipset. Vérifie la liste du fabricant de la carte.')
      return oui()
    case 'X370': case 'B350': case 'A320':
      if (chipset === 'A320' && arch === 'Zen 2') return bios("AMD n'annonce pas cette génération sur A320. Seules certaines cartes l'acceptent, vérifie la liste du fabricant.")
      if (arch === 'Zen 2' || arch === 'Zen 3') return bios("Il faut un BIOS spécifique, qui n'existe pas pour toutes les cartes. Vérifie la liste du fabricant.")
      return oui()
    default: return null
  }
}

function am5(chipset: string, cpu: Cpu): Verdict | null {
  if (/^(A620|B650|X670)/.test(chipset))
    return architectureAmd(cpu) === 'Zen 5' || /Ryzen \d 8\d{3}/.test(cpu.nom) ? bios() : oui()
  return /^(B8|X8)/.test(chipset) ? oui() : null
}

function lga1151(chipset: string, gen: number): Verdict | null {
  const serie = { H110: 100, B150: 100, H170: 100, Z170: 100, Q150: 100, Q170: 100, C232: 100, C236: 100, B250: 200, H270: 200, Z270: 200, Q250: 200, Q270: 200, H310: 300, B360: 300, B365: 300, H370: 300, Z370: 300, Z390: 300, Q370: 300, C242: 300, C246: 300 }[chipset]
  if (!serie) return null
  if (serie === 300) return gen < 8 ? non(`Le chipset ${chipset} n'accepte que les 8e et 9e générations.`) : gen === 9 && !['Z390', 'B365'].includes(chipset) ? bios() : oui()
  if (gen > 7) return non(`Le chipset ${chipset} s'arrête à la 7e génération, malgré un socket de même nom.`)
  return serie === 100 && gen === 7 ? bios() : oui()
}

function lga1200(chipset: string, gen: number): Verdict | null {
  if (/^(H410|B460)$/.test(chipset) && gen === 11) return non(`Le chipset ${chipset} n'accepte pas la 11e génération.`)
  if (/^(Z490|H470|Q470|W480)$/.test(chipset)) return gen === 11 ? bios() : oui()
  return /^(H410|B460|H510|B560|H570|Z590|Q570|W580)$/.test(chipset) ? oui() : null
}

function lga1700(chipset: string, gen: number): Verdict | null {
  if (/^(H610|B660|H670|Z690|Q670|W680)$/.test(chipset)) return gen >= 13 ? bios() : oui()
  return /^(B760|H770|Z790)$/.test(chipset) ? (gen === 14 ? bios() : oui()) : null
}

function lga1150(chipset: string, gen: number): Verdict | null {
  if (/^[ZH]97$/.test(chipset)) return oui()
  return /^(H81|B85|H87|Z87|Q85|Q87|C22\d)$/.test(chipset) ? (gen === 5 ? non(`Le chipset ${chipset} n'accepte pas la 5e génération.`) : oui()) : null
}

function lga1155(chipset: string, gen: number): Verdict | null {
  if (/^(H61|B65|H67|P67|Q65|Q67|Z68)$/.test(chipset)) return gen === 3 ? bios() : oui()
  return /^(B75|Q75|Q77|H77|Z75|Z77)$/.test(chipset) ? oui() : null
}

const INTEL: Record<string, (chipset: string, gen: number) => Verdict | null> = {
  'LGA 1155': lga1155, 'LGA 1150': lga1150, 'LGA 1151': lga1151, 'LGA 1200': lga1200, 'LGA 1700': lga1700,
}

/** Null quand le socket, le chipset ou la génération ne suffisent pas à trancher. */
export function verifierGeneration(cpu: Cpu, cm: CarteMere): Verdict | null {
  if (!cm.chipset || cpu.socket !== cm.socket) return null
  if (cm.socket === 'AM4') return am4(cm.chipset, cpu)
  if (cm.socket === 'AM5') return am5(cm.chipset, cpu)
  const gen = generationIntel(cpu)
  return gen ? INTEL[cm.socket ?? '']?.(cm.chipset, gen) ?? null : null
}
