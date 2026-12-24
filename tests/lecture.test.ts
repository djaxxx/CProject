import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { lire, lirePrixDemande, lireRendu } from '../lib/lecture'
import type { Catalogue, Pc } from '../lib/types'

const charger = (f: string) => JSON.parse(fs.readFileSync(`public/donnees/${f}.json`, 'utf8'))
const cat: Catalogue = { cpu: charger('cpu'), cm: charger('cm'), gpu: charger('gpu'), boitier: charger('boitier') }

/** Résumé court et comparable d'un PC lu. */
const resume = (pc: Pc) => [
  pc.gpu?.nom.replace(/^(GeForce|Radeon) /, ''), pc.cpu?.nom.replace(/^(AMD|Intel) (Core )?/, ''), pc.cm?.chipset,
  pc.ramGo && `${pc.ramType ?? '?'} ${pc.ramGo}`, pc.ssdGo && `${pc.ssdType} ${pc.ssdGo}`, pc.alim && `${pc.alim} W`, pc.prix && `${pc.prix} €`,
].map((x) => x || '-').join(' ; ')

// Textes écrits pour ce test, dans les styles courants des annonces.
const ANNONCES: [string, string][] = [
  [`PC Gamer RTX 3070 / Ryzen 5 5600X / 32Go RAM\n850 €\nBonjour, je vends mon PC :\n- Carte graphique : MSI RTX 3070 Gaming X Trio 8 Go\n- Processeur : AMD Ryzen 5 5600X\n- Carte mère : MSI B550 Tomahawk\n- RAM : 2x16 Go DDR4 3600 MHz Corsair Vengeance\n- SSD NVMe 1 To Samsung 980\n- Alimentation Corsair RM750x 750W Gold\n- Boîtier Fractal Design Meshify C\nAcheté 1800 € en 2021.`,
    'RTX 3070 ; Ryzen 5 5600X ; B550 ; DDR4 32 ; NVMe 1000 ; 750 W ; 850 €'],
  ['pc gamer i5 12400f 4060ti 16gb 32 go ddr5 1to nvme 650w 900 euros', 'RTX 4060 Ti 16 Go ; i5-12400F ; - ; DDR5 32 ; NVMe 1000 ; 650 W ; 900 €'],
  ['Tour gaming RTX3060 12Go, Ryzen 7 5700X, 16Go DDR4, SSD 500Go + HDD 1To, alim 600W. Prix : 1 050 €', 'RTX 3060 12 Go ; Ryzen 7 5700X ; - ; DDR4 16 ; NVMe 500 ; 600 W ; 1050 €'],
  ['Vends PC fixe :\nCPU i7-9700K\nGPU GTX 1080Ti\nCM ASUS ROG STRIX Z390-F GAMING\nRam 16 Go (2x8Go) 3200mhz\nSSD 1To Crucial MX500 SATA\nJoue à tout en 1080p et 1440p', 'GTX 1080 Ti ; i7-9700K ; Z390 ; DDR4 16 ; SATA 1000 ; - ; -'],
  ['Config : 7800X3D, 4070 super, B650 Aorus Elite AX, 2 x 16 Go DDR5 6000, 2 To SSD NVMe Gen4, Corsair RM850e, NZXT H7 Flow. 1650€ non négociable, valeur neuf 2400€', 'RTX 4070 SUPER ; Ryzen 7 7800X3D ; B650 ; DDR5 32 ; NVMe 2000 ; 850 W ; 1650 €'],
  ['PC gaming AMD RX 6700 XT 12Go + Ryzen 5 5600 + 16Go de RAM + SSD 1To', 'RX 6700 XT ; Ryzen 5 5600 ; - ; DDR4 16 ; NVMe 1000 ; - ; -'],
  ['pc complet r5 3600 rx 5700xt 16 go ram 512 go ssd boitier NZXT H510 watercooling corsair H100i', 'RX 5700 XT ; Ryzen 5 3600 ; - ; DDR4 16 ; NVMe 500 ; - ; -'],
  ['Processeur Intel Core i5-13600KF | Carte graphique ASUS TUF RTX 4070 Ti SUPER 16 Go | Carte mère Gigabyte Z790 AORUS ELITE AX DDR5 | 64 Go DDR5 (2x32) | SSD M.2 2 To + SSD M.2 1 To | 1000W Platinum', 'RTX 4070 Ti SUPER ; i5-13600KF ; Z790 ; DDR5 64 ; NVMe 3000 ; 1000 W ; -'],
  ['Unité centrale : Ryzen 9 5900X, RTX 3080 10Go, X570, 4 barrettes de 8 Go DDR4, 1 To SSD 4 To HDD, 850 watts, 1.150 €', 'RTX 3080 10 Go ; Ryzen 9 5900X ; X570 ; DDR4 32 ; NVMe 1000 ; 850 W ; 1150 €'],
  ['Carte graphique RTX 3060 Ti Founders Edition, jamais minée, 230€ + livraison 12€', 'RTX 3060 Ti ; - ; - ; - ; - ; - ; 230 €'],
  ['PC Intel Core Ultra 7 265K, RTX 5070 Ti, Z890, 32GB DDR5, 2TB SSD', 'RTX 5070 Ti ; Ultra 7 265K ; Z890 ; DDR5 32 ; NVMe 2000 ; - ; -'],
  ['Bonjour, je vends mon ordinateur de bureau. Il fonctionne bien. 200 €', '- ; - ; - ; - ; - ; - ; 200 €'],
  ['Ryzen 5 7600 (AM5), Radeon RX 7800 XT 16 Go, ASRock B650M Pro RS, 32 Go DDR5-6000 CL30, SSD Kingston 1 To, be quiet! Pure Power 12 M 750 W', 'RX 7800 XT ; Ryzen 5 7600 ; B650 ; DDR5 32 ; NVMe 1000 ; 750 W ; -'],
]
ANNONCES.push(
  ['Vend pc gamer\nCarte mère : Asus prime b450 plus\nProcesseur : amd ryzen 7 2700x\nRam : corsair vengeance rgb pro 2*8 go 3200\nCarte graphique : gigabyte gaming oc rtx 2070 super\nAlim : corsair cx650m\nBoitier : corsair icue 220t\nStockage : ssd m2 500go et hdd 2to\nPrix : 550€ à débattre', 'RTX 2070 SUPER ; Ryzen 7 2700X ; B450 ; DDR4 16 ; NVMe 500 ; 650 W ; 550 €'],
  ['Ryzen 7 5800X\nRadeon RX 6800XT Red Devil 16gb\nAsus TUF Gaming X570-Plus\n32gb ddr4 3600 cl16 g.skill\nSamsung 970 evo plus 1tb\nSeasonic focus gx-850\nLian Li Lancool II mesh', 'RX 6800 XT ; Ryzen 7 5800X ; X570 ; DDR4 32 ; NVMe 1000 ; 850 W ; -'],
  ['Core i7 8700k 3.7ghz gtx1070 8go 16go ram ssd 240go hdd 1to z370 gaming pro carbon alimentation 750w', 'GTX 1070 ; i7-8700K ; Z370 ; DDR4 16 ; NVMe 250 ; 750 W ; -'],
  ['Config : écran 27 pouces 165hz. ryzen 5 7600x / rx 7700 xt / 32 go ddr5 / 1 to / b650m gaming wifi', 'RX 7700 XT ; Ryzen 5 7600X ; B650 ; DDR5 32 ; NVMe 1000 ; - ; -'],
  ['Écran 24 pouces 144 Hz et clavier RGB, 80 €', '- ; - ; - ; - ; - ; - ; 80 €'],
)
// Listes de pièces tirées de vraies annonces et de vrais forums, réduites aux composants.
ANNONCES.push(
  ['CPU Ryzen 5600, ventirad AMD Wraith Prism\nCorsair Vengeance 2*8Go 3600MHz CL18\nCM Asus X470-PRO\nRTX 2070 Super Dual OC EVO\nAlimentation Corsair CX500\nBoîtier Fractal Design R5\nSSD 120go', 'RTX 2070 SUPER ; Ryzen 5 5600 ; X470 ; DDR4 16 ; NVMe 120 ; 500 W ; -'],
  ['Processeur : RYZEN 7 3700x\nAlimentation : Corsair RM550 Modulaire\nRam : Corsair Vengeance LPX 32Go (4x8Go) DDR4 3200MHz C16\nDisque dur : SSD 250go\nCarte mère : ASUS TUF B450 GAMING PLUS\nBoitier : silent base 800\nCarte graphique : Rtx 2070 EVGA', 'RTX 2070 ; Ryzen 7 3700X ; B450 ; DDR4 32 ; NVMe 250 ; 550 W ; -'],
  ['Samsung 980 PRO MZ-V8P500BW | Disque SSD Interne NVMe M.2, PCIe 4.0, 500 Go\nWD Blue SN550 1TB M.2 PCIe NVME SSD\nRyzen 5 5600x\nCrucial Ballistix 3600 MHz, DDR4, DRAM, Mémoire Kit pour PC de Gamer, 16Go (8Go x2), CL16, Blanc\nCorsair RM750, RM Series Alimentation PC (Entièrement Modulaire ATX, 80 Plus Gold, 750 Watt)', '- ; Ryzen 5 5600X ; - ; DDR4 16 ; NVMe 1500 ; 750 W ; -'],
  ['Carte graphique : Gigabyte Radeon RX 6700 XT GAMING OC 12G (439€)\nProcesseur : Intel Core i5 13400F (180€)\nCarte mère : Asus ROG STRIX B760-G GAMING WI-FI D4 (200€)\nBoîtier : NZXT H7 Flow (120€)\nAlimentation : Textorm TX500+ - 500W (40€)\nRAM : Corsair Vengeance LPX 16 Go DDR4-3200 (45€)\nStockage : SSD NVMe Crucial 1 To (100€)', 'RX 6700 XT ; i5-13400F ; B760 ; DDR4 16 ; NVMe 1000 ; 500 W ; -'],
  ['CG : Nvidia GeForce RTX 3080 Ti 12 Go Zotac AMP Extreme Holo (01/22 sous garantie)\nCPU : i7-4790K Intel Core\nRAM : 32 Go Corsair 4 x 8 Go (10/20)\nAlim modulaire : 850 W 80+ Gold Thermaltake Toughpower\nSSD : 500 Go NVMe Crucial P2 + 256 Go Samsung 850 Pro\nCM : Asus Z97-A\nPrix 1 500 €', 'RTX 3080 Ti ; i7-4790K ; Z97 ; DDR3 32 ; NVMe 750 ; 850 W ; 1500 €'],
  ['• Processeur : AMD Ryzen 7 7700, 8x 3800 MHz\n• Refroidisseur de processeur : MSI MAG CORELIQUID A13 240 Watercooling AIO\n• Carte graphique : Palit GeForce RTX 4070 SUPER • Carte mère : Gigabyte A620M H\n• Mémoire vive : 32 Go DDR5-RAM, Dual Channel (2x 16 Go) Kingston Fury\n• Disque dur : 2000 Go M.2 PCle 4.0 SSD Kingston KC3000 lecture/ écriture: max. 7000 Mo/s', 'RTX 4070 SUPER ; Ryzen 7 7700 ; A620 ; DDR5 32 ; NVMe 2000 ; - ; -'],
  ['Processeur - INTEL - Core i5-12600K - 10 cœurs 3.7 Ghz\nCORSAIR Bloc d\'alimentation RM Series RM850 - 850W\nCG GIGABYTE RTX 3080 12GO\nCarte mère Asus PRIME Z690-P WIFI D4\nSSD Samsung 970 EVO Plus 2TO\nDisque dur Toshiba N300 4 To\nRAM Corsair Vengeance RGB PRO 32Go (2x16)\n1250 euros', 'RTX 3080 12 Go ; i5-12600K ; Z690 ; DDR4 32 ; NVMe 2000 ; 850 W ; 1250 €'],
  ['PC GAMER RTX 5080 ROG ASTRAL OC / R9 9950 3D Garantie\n4 000 €', 'RTX 5080 ; Ryzen 9 9950X3D ; - ; - ; - ; - ; 4000 €'],
  ['Rtx 3060 12gb | intel i12 12400f 4.4hz 750 €', 'RTX 3060 12 Go ; i5-12400F ; - ; - ; - ; - ; 750 €'],
)

test('annonces floues ou contradictoires : le visiteur est prévenu', () => {
  const doutes = (t: string) => lire(t, cat).doutes.join(' ')
  assert.match(doutes('PC Gamer AMD Ryzen 5 5600 - RX 6700\nProcesseur : AMD Ryzen 5 5500\nCarte graphique : RX 6700'), /cite aussi AMD Ryzen 5 5500/)
  assert.match(doutes('PC Gamer RX 9070 XT 16 Go – Ryzen 7 – 32 Go RAM'), /par sa gamme, « Ryzen 7 »/)
  assert.doesNotMatch(doutes('RTX 3070 et Ryzen 5 5600X. La RTX 3070 fait 8 Go, le Ryzen 5 5600X a 6 cœurs.'), /cite aussi|par sa gamme/)
})

test('annonces : pièces et prix retrouvés', () => {
  for (const [texte, attendu] of ANNONCES) assert.equal(resume(lire(texte, cat).pc), attendu, texte.slice(0, 70))
})

test('carte mère et boîtier : le bon modèle quand il est nommé', () => {
  const cm = (t: string) => lire(t, cat).pc.cm?.nom ?? ''
  assert.equal(cm('Carte mère : MSI B550 Tomahawk'), 'MSI MAG B550 TOMAHAWK')
  assert.match(cm('CM ASUS ROG STRIX Z390-F GAMING'), /STRIX.*Z390-?F/i)
  assert.match(cm('Gigabyte B650 Aorus Elite AX'), /B650 AORUS ELITE AX( |$)/)
  assert.match(cm('Baseboard ASRock B450M Pro4'), /ASRock B450M? ?.*Pro4/i)
  assert.equal(cm('carte mère B550'), 'Carte mère B550')
  assert.equal(cm('watercooling Corsair H110i et boîtier NZXT H510'), '')
  assert.match(lire('Boîtier Fractal Design Meshify C', cat).pc.boitier!.nom, /^Fractal Design Meshify C ATX/)
  assert.match(lire('boitier nzxt h510', cat).pc.boitier!.nom, /^NZXT H510 ATX/)
  assert.match(lire('tour Corsair 4000D Airflow blanche', cat).pc.boitier!.nom, /^Corsair 4000D Airflow/i)
})

test('Informations système de Windows, en français et en anglais', () => {
  const fr = `Nom du système d’exploitation\tMicrosoft Windows 11 Famille\nVersion\t10.0.26100 Build 26100\nNom du système\tPC-SALON\nFabricant\tMicro-Star International Co., Ltd.\nModèle\tMS-7C91\nProcesseur\tAMD Ryzen 7 5800X3D 8-Core Processor, 3401 MHz, 8 cœur(s), 16 processeur(s) logique(s)\nVersion du BIOS/Date\tAmerican Megatrends International, LLC. A.F0, 11/10/2023\nFabricant de la carte de base\tMicro-Star International Co., Ltd.\nProduit de la carte de base\tMAG B550 TOMAHAWK (MS-7C91)\nMémoire physique (RAM) installée\t32,0 Go\nMémoire physique totale\t31,9 Go\nMémoire physique disponible\t16,0 Go\nMémoire virtuelle totale\t36,7 Go\nEspace pour le fichier d’échange\t4,75 Go`
  assert.equal(resume(lire(fr, cat).pc), '- ; Ryzen 7 5800X3D ; B550 ; DDR4 32 ; - ; - ; -')
  assert.equal(lire(fr, cat).pc.cm!.nom, 'MSI MAG B550 TOMAHAWK')
  const en = `OS Name\tMicrosoft Windows 10 Home\nProcessor\tIntel(R) Core(TM) i5-10400F CPU @ 2.90GHz, 2904 Mhz, 6 Core(s), 12 Logical Processor(s)\nBaseBoard Manufacturer\tASUSTeK COMPUTER INC.\nBaseBoard Product\tPRIME B460M-A\nInstalled Physical Memory (RAM)\t16.0 GB\nTotal Physical Memory\t15.9 GB\nPage File Space\t8.00 GB`
  assert.equal(resume(lire(en, cat).pc), '- ; i5-10400F ; B460 ; DDR4 16 ; - ; - ; -')
  assert.match(lire(en, cat).pc.cm!.nom, /B460.*M-A/i)
})

test('fichier DxDiag', () => {
  const t = `------------------\nSystem Information\n------------------\n   System Manufacturer: Gigabyte Technology Co., Ltd.\n          System Model: B450 AORUS ELITE\n             Processor: AMD Ryzen 5 3600 6-Core Processor               (12 CPUs), ~3.6GHz\n                Memory: 16384MB RAM\n   Available OS Memory: 16334MB RAM\n             Page File: 9500MB used, 9265MB available\n---------------\nDisplay Devices\n---------------\n           Card name: NVIDIA GeForce GTX 1660 SUPER\n        Manufacturer: NVIDIA\n      Display Memory: 14094 MB\n    Dedicated Memory: 5966 MB\n        Current Mode: 1920 x 1080 (32 bit) (144Hz)`
  assert.equal(resume(lire(t, cat).pc), 'GTX 1660 SUPER ; Ryzen 5 3600 ; B450 ; DDR4 16 ; - ; - ; -')
})

test('chaque processeur et chaque carte graphique du catalogue se relit sous son propre nom', () => {
  const rates = [...cat.cpu, ...cat.gpu].filter(({ nom }) => {
    const { pc } = lire(nom, cat)
    const lu = (pc.cpu ?? pc.gpu)?.nom ?? ''
    const plat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '').replace('series', '')
    return plat(lu) !== plat(nom)
  }).map((x) => x.nom)
  assert.ok(rates.length <= 5, rates.join(' | '))
})

test('variante absente du catalogue, ordinateur portable et doutes signalés', () => {
  assert.ok(lire('i7-9700QZ', cat).doutes.some((d) => d.includes('variante exacte')))
  assert.ok(lire('RTX 3060', cat).doutes.some((d) => d.includes('12 Go')))
  assert.ok(lire('PC portable Asus RTX 4060', cat).portable)
  assert.ok(!lire('PC fixe RTX 4060', cat).portable)
  assert.deepEqual(lire('', cat).pc, {})
})

test('prix demandé : achat, neuf et livraison ignorés', () => {
  assert.equal(lirePrixDemande('Acheté 1 800 €, je le laisse à 950 €'), 950)
  assert.equal(lirePrixDemande('Prix neuf 1200€. Vendu 700€'), 700)
  assert.equal(lirePrixDemande('1 250,00 €'), 1250)
  assert.equal(lirePrixDemande('livraison 15 €'), undefined)
})

test('modèle annoncé par le navigateur', () => {
  const lu = (r: string) => { const x = lireRendu(r, cat.gpu); return x.gpu?.nom ?? x.raison }
  assert.equal(lu('ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 (0x00002484) Direct3D11 vs_5_0 ps_5_0, D3D11)'), 'GeForce RTX 3070')
  assert.equal(lu('ANGLE (AMD, AMD Radeon RX 6700 XT (0x000073DF) Direct3D11 vs_5_0 ps_5_0, D3D11)'), 'Radeon RX 6700 XT')
  assert.equal(lu('ANGLE (NVIDIA, NVIDIA GeForce GTX 1060 6GB (0x00001C03) Direct3D11 vs_5_0 ps_5_0, D3D11)'), 'GeForce GTX 1060 6 Go')
  assert.equal(lu('ANGLE (NVIDIA, NVIDIA GeForce GTX 980 Direct3D11 vs_5_0 ps_5_0), or similar'), 'masque')
  assert.equal(lu('ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU (0x000028E0) Direct3D11 vs_5_0 ps_5_0, D3D11)'), 'portable')
  assert.equal(lu('ANGLE (Intel, Intel(R) UHD Graphics 630 (0x00003E92) Direct3D11 vs_5_0 ps_5_0, D3D11)'), 'inconnu')
  assert.equal(lu('Adreno (TM) 740'), 'inconnu')
})
