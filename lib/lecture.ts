import { grouper } from './calcul'
import { TYPES_RAM } from './partage'
import { COTES } from './prix'
import type { Catalogue, CarteMere, Cpu, Gpu, Pc, Piece } from './types'

/**
 * Retrouve les pièces d'un PC dans un texte libre : annonce, liste de pièces, copie de la fenêtre
 * « Informations système » de Windows ou fichier DxDiag. Tout se passe dans le navigateur.
 */
export type Lecture = {
  pc: Pc
  /** Points déduits ou approximatifs, à confirmer par l'utilisateur. */
  doutes: string[]
  portable: boolean
}

/** `colle` : aucun espace avant ce morceau. Le séparateur « | » remplace ponctuation et sauts de ligne (`ligne`). */
type Jeton = { t: string; colle: boolean; ligne?: boolean; pris?: boolean }

const UNITES: Record<string, number> = { go: 1, gb: 1, gio: 1, gib: 1, to: 1000, tb: 1000, tio: 1000, tib: 1000 }
const LIMITE = 20_000

export function decouper(texte: string): Jeton[] {
  const propre = texte.slice(0, LIMITE).replace(/\((?:r|tm|c)\)|[®™©]/gi, ' ').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/(\d+)[.,](\d+)\s*(go|gb|gio|gib|to|tb|tio|tib)\b/g, (_, a, b, u) => `${Math.round(Number(`${a}.${b}`) * UNITES[u])} go`)
    .replace(/(\d{4,7})\s*(?:mb|mo)\s+ram/g, (_, n) => `${Math.round(Number(n) / 1024)} go ram`)
    // « 9950 3D », « 7800 X 3D » : l'écriture exacte est 9950X3D.
    .replace(/\b(\d{4})\s*x?\s*3d\b/g, '$1x3d')
    .replace(/[*×]/g, ' x ').replace(/\bicue\b/g, ' ').replace(/\bm\.?2\b/g, 'nvme').replace(/\bwi-fi\b/g, 'wifi')
    .replace(/€/g, ' eur ').replace(/ +[-–—] +/g, ' | ')
  const jetons: Jeton[] = []
  let fin = -1
  for (const m of propre.matchAll(/[a-z]+|\d+|[,;/|•·+\n]/g)) {
    const t = /[a-z\d]/.test(m[0]) ? m[0] : '|'
    jetons.push({ t, colle: m.index === fin, ...(/[•\n]/.test(m[0]) && { ligne: true }) })
    fin = m.index + m[0].length
  }
  return jetons
}
const mots = (nom: string) => decouper(nom).map((j) => j.t).filter((t) => t !== '|')

type Cle<T> = { x: T; cle: string[] }
type Trouvaille<T> = { x: T; debut: number; fin: number; approx: boolean }

/** Première position où une clé apparaît, puis clé la plus longue à cet endroit. */
function reperer<T>(jetons: Jeton[], cles: Cle<T>[], permis: (debut: number, fin: number) => boolean = () => true): Trouvaille<T> | null {
  const parDebut = grouper(cles, (c) => c.cle[0])
  for (let i = 0; i < jetons.length; i++) {
    const ici = (parDebut.get(jetons[i].t) ?? []).filter(({ cle }) =>
      cle.every((t, k) => jetons[i + k]?.t === t && !jetons[i + k].pris) && permis(i, i + cle.length))
    if (!ici.length) continue
    const { x, cle } = ici.reduce((a, b) => (b.cle.length > a.cle.length ? b : a))
    const fin = i + cle.length
    for (let k = i; k < fin; k++) jetons[k].pris = true
    // « 9700KF » reconnu comme « 9700 » : la variante exacte n'est pas au catalogue.
    const suite = jetons[fin]
    return { x, debut: i, fin, approx: Boolean(suite?.colle && /^[a-z]{1,3}$/.test(suite.t) && !UNITES[suite.t]) }
  }
  return null
}

const chiffre = (t?: string) => t !== undefined && /^\d+$/.test(t)
/** Distance au mot-clé le plus proche dans la même portion de phrase, ou null. */
function distance(jetons: Jeton[], debut: number, fin: number, motif: RegExp, portee = 5): { d: number; avant: boolean } | null {
  for (let d = 1; d <= portee; d++) {
    const [a, b] = [jetons.slice(debut - d < 0 ? 0 : debut - d, debut), jetons.slice(fin, fin + d)]
    if (b.length === d && motif.test(b[d - 1].t) && !b.some((j) => j.t === '|')) return { d, avant: false }
    if (a.length === d && motif.test(a[0].t) && !a.some((j) => j.t === '|')) return { d, avant: true }
  }
  return null
}

/** Morceaux de la ligne où se trouve la position donnée. */
function ligneDe(jetons: Jeton[], i: number): Jeton[] {
  let [a, b] = [i, i]
  while (a > 0 && !jetons[a - 1].ligne) a--
  while (b < jetons.length && !jetons[b].ligne) b++
  return jetons.slice(a, b)
}

// --- Carte graphique --------------------------------------------------------------------------

type CleGpu = { nom: string; variantes: Gpu[] }
/** Les versions d'un même modèle ne diffèrent que par la mémoire : « RTX 3060 8 Go » et « 12 Go ». */
function clesGpu(liste: Gpu[]) {
  const modeles = grouper(liste, (g) => g.nom.replace(/ \d+ Go$/, ''))
  const pleines: Cle<CleGpu>[] = [], courtes: Cle<CleGpu>[] = []
  for (const [nom, variantes] of modeles) {
    const x = { nom, variantes }
    const cle = mots(nom).filter((t) => t !== 'geforce' && t !== 'radeon')
    pleines.push({ x, cle: cle.length > 1 ? cle : mots(nom) })
    if (cle[1] === 'vega') pleines.push({ x, cle: cle.slice(1) })
    // « 3060 Ti » ou « 6700 XT » sans préfixe.
    if (/^GeForce [GR]TX [1-9]\d{3}\b/.test(nom) || /^Radeon RX \d{4} (XTX?|GRE)$/.test(nom)) courtes.push({ x, cle: cle.slice(1) })
  }
  return { pleines, courtes }
}

function choisirVersion(jetons: Jeton[], t: Trouvaille<CleGpu>): { gpu: Gpu; doute?: string } {
  const { variantes, nom } = t.x
  if (variantes.length === 1) return { gpu: variantes[0] }
  for (let i = t.fin; i < Math.min(t.fin + 8, jetons.length - 1); i++) {
    if (/^(ram|ddr|ssd)$/.test(jetons[i + 2]?.t ?? '') || UNITES[jetons[i + 1].t] !== 1) continue
    const v = variantes.find((g) => g.nom.endsWith(` ${jetons[i].t} Go`))
    if (v) return { gpu: v }
  }
  // La version la plus courante est celle que les sources citent le plus.
  const citations = (g: Gpu) => COTES.filter((c) => c.nom === g.nom).length
  const gpu = variantes.reduce((a, b) => (citations(b) > citations(a) ? b : a))
  return { gpu, doute: `La mémoire de la ${nom.replace(/^(GeForce|Radeon) /, '')} n'est pas précisée. Version ${gpu.nom.match(/\d+ Go$/)?.[0]} retenue.` }
}

const VARIANTE = (nom: string) => `La variante exacte du modèle n'est pas au catalogue. Le plus proche est retenu : ${nom}.`

function lireGpu(jetons: Jeton[], liste: Gpu[], suite: (complet: boolean) => void): { gpu?: Gpu; fin: number; doutes: string[] } {
  const { pleines, courtes } = clesGpu(liste)
  let t = reperer(jetons, pleines)
  suite(true)
  // Un nombre nu peut être une définition d'écran, une fréquence ou un prix.
  t ??= reperer(jetons, courtes, (d, f) => !/^(p|i|w|mhz|eur|euros?|go|gb|rpm)$/.test(jetons[f]?.t ?? '') && !/^(ryzen|i|r|x)$/.test(jetons[d - 1]?.t ?? '') && !(chiffre(jetons[d - 1]?.t) && /^(ryzen|i|r|ultra)$/.test(jetons[d - 2]?.t ?? '')))
  if (!t) return { fin: -1, doutes: [] }
  const { gpu, doute } = choisirVersion(jetons, t)
  return { gpu, fin: t.fin, doutes: [...(doute ? [doute] : []), ...(t.approx ? [VARIANTE(gpu.nom)] : [])] }
}

// --- Processeur -------------------------------------------------------------------------------

function clesCpu(liste: Cpu[]) {
  const pleines: Cle<Cpu>[] = [], courtes: Cle<Cpu>[] = []
  for (const x of liste) {
    const cle = mots(x.nom).filter((t) => !['amd', 'intel', 'core', 'series'].includes(t))
    pleines.push({ x, cle })
    if (/Ryzen [3579] \d{4}/.test(x.nom)) pleines.push({ x, cle: ['r', ...cle.slice(1)] }, { x, cle: ['ryzen', ...cle.slice(2)] })
    // « 5600X » ou « 12400F » : sans suffixe, un nombre nu serait trop ambigu.
    if (/(Ryzen|Core i)[ \d-]*\d{4,5}[A-Z]/.test(x.nom)) courtes.push({ x, cle: cle.slice(2) })
  }
  return { pleines, courtes }
}

// --- Carte mère -------------------------------------------------------------------------------

const estGenerique = (x: CarteMere) => x.nom.startsWith('Carte mère ')
/** Pour un modèle inconnu, le chipset suffit au prix et à une bonne part des contrôles. */
export function cartesGeneriques(liste: CarteMere[]): CarteMere[] {
  return [...grouper(liste.filter((x) => /^[A-Z]{1,3}\d{2,3}[A-Z]?$/.test(x.chipset ?? '')), (x) => x.chipset!)].flatMap(([chipset, cartes]) => {
    const seul = <K extends 'socket' | 'ram'>(k: K) => { const v = new Set(cartes.map((c) => c[k])); return v.size === 1 ? [...v][0] : null }
    return cartes.length >= 5 ? [{ nom: `Carte mère ${chipset}`, socket: seul('socket') ?? majoritaire(cartes.map((c) => c.socket)), ram: seul('ram'), format: null, chipset, ramMax: null }] : []
  })
}
/** Quelques fiches du catalogue ont un socket erroné : au-delà de 90 %, l'accord est retenu. */
function majoritaire<T>(valeurs: (T | null)[]): T | null {
  const [v, l] = [...grouper(valeurs, (x) => x)].sort((a, b) => b[1].length - a[1].length)[0]
  return l.length >= valeurs.length * 0.9 ? v : null
}

const MARQUES_CM: Record<string, string> = { msi: 'msi', micro: 'msi', asus: 'asus', asustek: 'asus', rog: 'asus', gigabyte: 'gigabyte', aorus: 'gigabyte', asrock: 'asrock', biostar: 'biostar', nzxt: 'nzxt', evga: 'evga' }
/** Mots absents de beaucoup d'annonces : leur absence n'écarte pas un modèle. */
const FAIBLES = new Set(['mag', 'mpg', 'meg', 'rog', 'tuf', 'prime', 'gaming', 'strix', 'amd', 'intel', 'ga', 'rev'])
const BRUIT = new Set(['ddr', 'atx', 'micro', 'mini', 'itx', 'dtx', 'matx', 'eatx', 'lga', 'am', 'motherboard', 'sata', 'gb', 's', 'usb', 'hdmi', 'narrow'])

function cleCm(x: CarteMere, chipset: string[]): string[] {
  const brut = mots(x.nom)
  const utile: string[] = []
  for (let i = 0; i < brut.length; i++) {
    const t = brut[i]
    if (['ddr', 'lga', 'am'].includes(t) && chiffre(brut[i + 1])) { i++; continue }
    if (t === chipset[0] && brut[i + 1] === chipset[1]) { i++; continue }
    if (t === '1' && brut[i + 1] === '0') { i++; continue }
    if (BRUIT.has(t) || MARQUES_CM[t] && t !== 'rog' && t !== 'aorus') continue
    utile.push(t)
  }
  return [...new Set(utile)]
}

function lireCm(jetons: Jeton[], cartes: CarteMere[], cpu?: Cpu): CarteMere | undefined {
  const liste = cartes.filter((x) => !estGenerique(x))
  const generiques = cartes.length > liste.length ? cartes.filter(estGenerique) : cartesGeneriques(liste)
  const parChipset = new Map(generiques.map((g) => [g.chipset!.toLowerCase(), g]))
  const candidats: { i: number; g: CarteMere; points: number }[] = []
  for (let i = 0; i < jetons.length - 1; i++) {
    if (jetons[i].pris || !jetons[i + 1].colle) continue
    const suite = jetons[i + 2]
    // « X670E » et « X670 » sont deux chipsets différents.
    const nom = jetons[i].t + jetons[i + 1].t
    const g = (suite?.colle && parChipset.get(nom + suite.t)) || parChipset.get(nom)
    // Les watercoolings Corsair H55, H110i et H170i portent des noms de chipset.
    if (!g || jetons.slice(Math.max(0, i - 3), i).some((j) => /^(corsair|hydro|watercooling|aio|nzxt)$/.test(j.t))) continue
    const annonce = distance(jetons, i, i + 2, /^(mere|motherboard|base|mobo|baseboard|product|produit|cm)$/, 6)
    candidats.push({ i, g, points: (annonce ? 2 : 0) + (cpu?.socket && cpu.socket === g.socket ? 3 : 0) })
  }
  const meilleur = candidats.sort((a, b) => b.points - a.points || a.i - b.i)[0]
  if (!meilleur) return undefined
  const { i, g } = meilleur

  let [a, b] = [i, i + 2]
  while (a > 0 && jetons[a - 1].t !== '|' && i - a < 5) a--
  while (b < jetons.length && jetons[b].t !== '|' && b - i < 12 && !jetons[b].pris) b++
  const fenetre = new Set(jetons.slice(a, b).map((j) => j.t))
  const marque = [...fenetre].map((t) => MARQUES_CM[t]).find(Boolean) ?? jetons.map((j) => MARQUES_CM[j.t]).find((m) => m && m !== 'nzxt')
  const chipset = mots(g.chipset!).slice(0, 2)

  const notes = liste.filter((x) => x.chipset === g.chipset).flatMap((x) => {
    const cle = cleCm(x, chipset)
    const forts = cle.filter((t) => !FAIBLES.has(t))
    if (!forts.length || !forts.every((t) => fenetre.has(t))) return []
    const sienne = MARQUES_CM[mots(x.nom)[0]]
    if (marque && sienne !== marque) return []
    const presents = cle.filter((t) => fenetre.has(t)).length
    return [{ x, note: presents * 2 - (cle.length - presents) + forts.length }]
  }).sort((p, q) => q.note - p.note || p.x.nom.length - q.x.nom.length)
  for (let k = i; k < b; k++) if (fenetre.has(jetons[k].t)) jetons[k].pris = k < i + 2 || jetons[k].pris
  return notes[0]?.x ?? g
}

// --- Boîtier ----------------------------------------------------------------------------------

const MARQUES_BOITIER = ['cooler master', 'lian li', 'fractal design', 'be quiet', 'in win', 'geometric future', 'mars gaming', 'nzxt', 'corsair', 'phanteks', 'antec', 'aerocool', 'bitfenix', 'cougar', 'deepcool', 'thermaltake', 'silverstone', 'sharkoon', 'zalman', 'jonsbo', 'hyte', 'montech', 'kolink', 'gamemax', 'msi', 'asus', 'enermax', 'rosewill', 'inwin', 'streacom', 'darkflash', 'fractal', 'ncase']
const FIN_MODELE = /^(atx|itx|eatx|matx|microatx|tempered|computer|case|pc|w|with|black|white|tower|mid|full|acrylic|desktop|cube)$/

function cleBoitier(nom: string): { marque: string[]; cle: string[] } | null {
  const m = mots(nom)
  const marque = MARQUES_BOITIER.map((x) => x.split(' ')).find((x) => x.every((t, i) => m[i] === t))
  if (!marque) return null
  const reste = m.slice(marque.length).filter((t, i) => !(i === 0 && /^(pc|frame|carbide)$/.test(t)))
  const stop = reste.findIndex((t, i) => FIN_MODELE.test(t) || (/^(mini|micro|e)$/.test(t) && /^(itx|atx|tower|dtx)$/.test(reste[i + 1] ?? '')))
  const cle = stop < 0 ? reste : reste.slice(0, stop)
  return cle.some((t) => !FAIBLES.has(t)) ? { marque, cle } : null
}

function lireBoitier(jetons: Jeton[], liste: Catalogue['boitier']) {
  const parCle = new Map<string, { x: Catalogue['boitier'][number]; marque: string[]; cle: string[] }>()
  const preference = (nom: string) => (/w\/\s*\d+/i.test(nom) ? 1000 : 0) + (/black/i.test(nom) ? 0 : 200) + nom.length
  for (const x of liste) {
    const c = cleBoitier(x.nom)
    if (!c) continue
    const k = [...c.marque, '|', ...c.cle].join(' ')
    const deja = parCle.get(k)
    if (!deja || preference(x.nom) < preference(deja.x.nom)) parCle.set(k, { x, ...c })
  }
  const cles = [...parCle.values()].flatMap(({ x, marque, cle }) => [
    { x, cle: [...marque, ...cle] },
    ...(marque.length > 1 && marque[0] === 'fractal' ? [{ x, cle: ['fractal', ...cle] }] : []),
    // « Fractal Design R5 », « Cooler Master NR200P » : la gamme est souvent omise.
    ...(cle.length > 1 && /^(define|masterbox|mastercase)$/.test(cle[0]) ? [{ x, cle: [...marque, ...cle.slice(1)] }] : []),
    ...(cle.length > 1 ? [{ x, cle, seul: true }] : []),
  ])
  const annonce = (d: number, f: number) => Boolean(distance(jetons, d, f, /^(boitier|case|chassis|tour)$/, 6))
  return reperer(jetons, cles.filter((c) => !('seul' in c)))?.x ?? reperer(jetons, cles, (d, f) => annonce(d, f))?.x
}

// --- Mémoire, stockage, alimentation ----------------------------------------------------------

const MOT_RAM = /^(ram|ddr|memoire|barrettes?|vengeance|trident|ripjaws|fury|dimm|sodimm)$/
const MOT_SSD = /^(ssd|nvme)$/
const MARQUE_SSD = /^(evo|sn|mx|samsung|crucial|kingston|wd|sabrent|lexar)$/
const MOT_HDD = /^(hdd|dur|mecanique|barracuda|tr)$/
const COURANTES = [250, 500, 1000, 2000, 4000]

function lireCapacites(jetons: Jeton[], finGpu: number) {
  const ram: { go: number; sur: boolean }[] = [], ssd: { go: number; type?: string }[] = []
  let hdd = false
  let sens: boolean | null = null
  for (let i = 0; i < jetons.length - 1; i++) {
    const unite = UNITES[jetons[i + 1].t]
    // « 2x16 » sans unité, à côté de « DDR4 ».
    const kitNu = !unite && chiffre(jetons[i].t) && jetons[i + 1].t === 'x' && chiffre(jetons[i + 2]?.t) && !UNITES[jetons[i + 3]?.t ?? '']
    if (kitNu && distance(jetons, i, i + 3, MOT_RAM)) {
      const go = Number(jetons[i].t) * Number(jetons[i + 2].t)
      if (Number(jetons[i].t) <= 8 && go >= 8 && go <= 128) ram.push({ go, sur: true })
    }
    if (!unite || !chiffre(jetons[i].t)) continue
    let go = Number(jetons[i].t) * unite, debut = i, fin = i + 2
    const n = (k: number) => (chiffre(jetons[k]?.t) && Number(jetons[k].t) <= 8 ? Number(jetons[k].t) : 0)
    if (jetons[i - 1]?.t === 'x' && n(i - 2)) { go *= n(i - 2); debut = i - 2 }
    else if (/^barrettes?$/.test(jetons[i - 2]?.t ?? '') && n(i - 3)) { go *= n(i - 3); debut = i - 3 }
    else if (jetons[fin]?.t === 'x' && n(fin + 1) && !UNITES[jetons[fin + 2]?.t ?? '']) { go *= n(fin + 1); fin += 2 }

    const [r, sProche, hProche, v] = [MOT_RAM, MOT_SSD, MOT_HDD, /^(vram|gddr)$/].map((m) => distance(jetons, debut, fin, m))
    let [s, h] = [sProche, hProche]
    // « Disque dur : 2000 Go M.2 SSD » ou « SSD NVMe, PCIe 4.0, 500 Go » : une seule capacité sur la ligne, et c'est un SSD.
    const ligne = ligneDe(jetons, i)
    const seule = ligne.filter((j, k) => UNITES[ligne[k + 1]?.t ?? ''] && Number(j.t) * UNITES[ligne[k + 1].t] >= 120).length === 1
    if (go >= 120 && seule && ligne.some((j) => MOT_SSD.test(j.t)) && !ligne.some((j) => /^(hdd|mecanique|barracuda|tr)$/.test(j.t))) { s ??= { d: 3, avant: true }; h = null }
    if (v && (!r || v.d < r.d)) continue
    // Capacité accolée à la carte graphique : sa mémoire vidéo.
    if (i === finGpu && go <= 32 && !(r && !r.avant && r.d <= 2)) continue

    if (unite === 1 && go <= 128 && (r ? r.d <= Math.min(s?.d ?? 9, h?.d ?? 9) || (go <= 96 && r.d <= 2) : !s && !h && [8, 16, 32, 64].includes(go))) { ram.push({ go, sur: Boolean(r) }); continue }
    if (go < 120 || go > 16_000) continue
    // « SSD 1 To HDD 2 To » ou « 1 To SSD 2 To HDD » : le premier couple donne le sens de lecture.
    if (sens === null && (s || h)) sens = [s, h].some((x) => x?.avant && x.d <= 2)
    const dur = h && (!s || h.d < s.d || (h.d === s.d && h.avant === sens))
    if (dur) { hdd = true; continue }
    // Un nombre de To seul est un SSD dans presque toutes les annonces. En Go, il faut un indice.
    if (!s && unite === 1 && !distance(jetons, debut, fin, MARQUE_SSD) && !distance(jetons, debut, fin, /^(stockage|disque|sata)$/)) continue
    const proche = [...jetons.slice(Math.max(0, debut - 6), debut), ...jetons.slice(fin, fin + 6)]
    const bornes = proche.map((j) => j.t)
    ssd.push({
      go: COURANTES.find((c) => Math.abs(c - go) / c <= 0.05) ?? go,
      type: bornes.includes('nvme') ? 'NVMe' : bornes.includes('sata') ? 'SATA' : undefined,
    })
  }
  return { ram: ram.sort((a, b) => Number(b.sur) - Number(a.sur))[0]?.go, ssd, hdd }
}

function lireAlim(jetons: Jeton[]): number | undefined {
  const trouves: { w: number; sur: boolean }[] = []
  for (let i = 0; i < jetons.length; i++) {
    const w = Number(jetons[i].t)
    if (!chiffre(jetons[i].t) || w < 300 || w > 2000 || w % 10 || jetons[i].pris) continue
    const unite = /^(w|watts?)$/.test(jetons[i + 1]?.t ?? '')
    const annonce = distance(jetons, i, i + 1, /^(alimentation|alim|psu|gold|bronze|platinum|titanium)$/)
    const serie = w % 50 === 0 && w >= 450 && w <= 1600 && /^(rm|cx|cv|hx|ax|sf|tx|gx|px)$/.test(jetons[i - 1]?.t ?? '')
    if (unite || serie || (annonce && w % 50 === 0 && !/^(mhz|go|gb|eur)$/.test(jetons[i + 1]?.t ?? ''))) trouves.push({ w, sur: Boolean(annonce) || serie })
  }
  return trouves.sort((a, b) => Number(b.sur) - Number(a.sur))[0]?.w
}

/** Prix demandé. Les montants d'achat, de livraison ou de facture sont ignorés. */
export function lirePrixDemande(texte: string): number | undefined {
  for (const m of texte.slice(0, LIMITE).matchAll(/(?<![\d.,])(\d{1,3}(?:[ \u00a0\u202f.]\d{3})+|\d{2,5})(?:,\d{1,2})?\s*(?:€|euros?\b|eur\b)/gi)) {
    const avant = texte.slice(Math.max(0, m.index - 40), m.index).split(/[\n.;,!?€]/).at(-1)!
    // « (439€) » après une pièce est son prix d'achat, pas celui du PC.
    if (texte[m.index - 1] === '(' && texte[m.index + m[0].length] === ')') continue
    const n = Number(m[1].replace(/\D/g, ''))
    if (n >= 30 && n <= 20_000 && !/achet|neuf|neuve|valeur|pay[ée]|factur|livraison|port\b|au lieu|garantie/i.test(avant)) return n
  }
  return undefined
}

/** Autre modèle nommé en entier dans le texte, quand il diffère de celui retenu. */
function contradiction<T extends { nom: string }>(jetons: Jeton[], cles: Cle<T>[], retenu?: T): string | null {
  if (!retenu) return null
  const base = (nom: string) => nom.replace(/ \d+ Go$/, '')
  let reste = jetons.slice(0, 4000).map((j) => ({ ...j }))
  for (let t = reperer(reste, cles); t; t = reperer(reste, cles)) {
    if (base(t.x.nom) !== base(retenu.nom)) return base(t.x.nom)
    reste = reste.slice(t.fin)
  }
  return null
}

// --- Ensemble ---------------------------------------------------------------------------------

export function lire(texte: string, catalogue: Catalogue): Lecture {
  const jetons = decouper(texte)
  const doutes: string[] = []
  const pc: Pc = {}

  const cles = clesCpu(catalogue.cpu)
  let cpu: Trouvaille<Cpu> | null = null
  // Les noms complets passent d'abord, pour que « 5600 XT » et « 5600X » ne se confondent pas.
  const g = lireGpu(jetons, catalogue.gpu, () => { cpu = reperer(jetons, cles.pleines) })
  cpu ??= reperer(jetons, cles.courtes)
  pc.gpu = g.gpu
  doutes.push(...g.doutes)
  if (cpu) {
    const c: Trouvaille<Cpu> = cpu
    pc.cpu = c.x
    if (c.approx) doutes.push(VARIANTE(c.x.nom))
  } else {
    const gamme = texte.match(/\b(ryzen\s?[3579]|(?:core\s?)?i[3579]|core ultra\s?[579])\b/i)?.[0]
    if (gamme) doutes.push(`Le processeur n'est cité que par sa gamme, « ${gamme} ». Demande le modèle exact au vendeur.`)
  }
  // Un titre et une description qui se contredisent : à éclaircir avant de payer.
  const autres = [contradiction(jetons, cles.pleines, pc.cpu), contradiction(jetons, clesGpu(catalogue.gpu).pleines.map(({ x, cle }) => ({ x: x.variantes[0], cle })), pc.gpu)]
  for (const x of autres) if (x) doutes.push(`L'annonce cite aussi ${x}. Demande au vendeur quel modèle est monté.`)

  pc.boitier = lireBoitier(jetons, catalogue.boitier)
  pc.cm = lireCm(jetons, catalogue.cm, pc.cpu)
  if (pc.cm && estGenerique(pc.cm)) doutes.push(`Seul le chipset ${pc.cm.chipset} de la carte mère est reconnu.`)

  const { ram, ssd, hdd } = lireCapacites(jetons, g.fin)
  pc.ramGo = ram
  pc.ramType = jetons.flatMap((j, i) => (j.t === 'ddr' && jetons[i + 1] ? TYPES_RAM.filter((t) => t === `DDR${jetons[i + 1].t}`) : []))[0]
  if (!pc.ramType && ram) {
    const possible = pc.cm?.ram ?? (pc.cpu?.ram.length === 1 ? pc.cpu.ram[0] : undefined)
    pc.ramType = TYPES_RAM.find((t) => t === possible)
    if (pc.ramType) doutes.push(`Mémoire ${pc.ramType} déduite ${pc.cm?.ram ? 'de la carte mère' : 'du processeur'}.`)
  }
  if (ssd.length) {
    // « 1 To (SSD 1 To) » cite deux fois le même disque : seules les capacités distinctes s'additionnent.
    const uniques = [...new Map(ssd.map((d) => [d.go, d])).values()]
    pc.ssdGo = uniques.reduce((s, d) => s + d.go, 0)
    pc.ssdType = uniques.find((d) => d.type)?.type ?? 'NVMe'
    if (!uniques.some((d) => d.type)) doutes.push('Le type du SSD n\'est pas précisé. NVMe est retenu.')
  }
  if (hdd) doutes.push('Le disque dur n\'est pas compté.')
  pc.alim = lireAlim(jetons)
  pc.prix = lirePrixDemande(texte)

  return { pc: Object.fromEntries(Object.entries(pc).filter(([, v]) => v !== undefined)) as Pc, doutes, portable: /\b(pc|ordinateur) portable\b|\blaptop\b|\bnotebook\b|\bmacbook\b/i.test(texte) }
}

/** Modèle annoncé par le navigateur, par exemple « ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Direct3D11…) ». */
export function lireRendu(rendu: string, liste: Gpu[]): { gpu?: Gpu; doutes: string[]; raison?: 'masque' | 'portable' | 'inconnu' } {
  // Firefox remplace le vrai modèle par une carte de la même famille.
  if (/or similar/i.test(rendu)) return { doutes: [], raison: 'masque' }
  if (/laptop|max-q|mobile/i.test(rendu)) return { doutes: [], raison: 'portable' }
  const { gpu, doutes } = lireGpu(decouper(rendu), liste, () => {})
  return gpu ? { gpu, doutes } : { doutes: [], raison: 'inconnu' }
}

export const NOMS: Record<Piece, string> = { gpu: 'carte graphique', cpu: 'processeur', cm: 'carte mère', ram: 'mémoire', ssd: 'SSD', alim: 'alimentation', boitier: 'boîtier' }
const present = (pc: Pc, p: Piece) => (p === 'ram' ? pc.ramGo && pc.ramType : p === 'ssd' ? pc.ssdGo && pc.ssdType : pc[p])
export const inventaire = (pc: Pc) => {
  const pieces = Object.keys(NOMS) as Piece[]
  return { trouvees: pieces.filter((p) => present(pc, p)).map((p) => NOMS[p]), absentes: pieces.filter((p) => !present(pc, p)).map((p) => NOMS[p]) }
}
