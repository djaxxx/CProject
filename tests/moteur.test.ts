import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { mediane } from '../lib/calcul'
import { verifier, puissanceConseillee } from '../lib/compatibilite'
import { generationIntel, verifierGeneration } from '../lib/generations'
import { estimer, historique, lirePrix, manques, proposer } from '../lib/estimation'
import { chercher, indexer } from '../lib/recherche'
import { depuisAdresse, versAdresse } from '../lib/partage'
import { juger, nomCourt, prixDeVente, rediger } from '../lib/annonce'
import { cartesGeneriques } from '../lib/lecture'
import type { Catalogue, Pc } from '../lib/types'

const lire = (f: string) => JSON.parse(fs.readFileSync(`public/donnees/${f}.json`, 'utf8'))
const cat: Catalogue = { cpu: lire('cpu'), cm: lire('cm'), gpu: lire('gpu'), boitier: lire('boitier') }
const trouver = <T extends { nom: string }>(liste: T[], n: string) => { const x = liste.find((x) => x.nom === n); assert.ok(x, n); return x }
const cpu = (n: string) => trouver(cat.cpu, n)
const gpu = (n: string) => trouver(cat.gpu, n)
const cm = (chipset: string, ram?: string) => { const x = cat.cm.find((x) => x.chipset === chipset && (!ram || x.ram === ram)); assert.ok(x, chipset); return x }
const pire = (pc: Pc) => verifier(pc).map((c) => c.niveau)

test('DDR5 refusée sur toutes les cartes mères DDR4 du catalogue', () => {
  const ddr4 = cat.cm.filter((x) => x.ram === 'DDR4')
  assert.ok(ddr4.length > 1000)
  for (const c of ddr4) assert.deepEqual(pire({ cm: c, ramType: 'DDR5' }), ['incompatible'])
  assert.deepEqual(pire({ cm: ddr4[0], ramType: 'DDR4' }), ['ok'])
})

test('générations : tableaux d\'AMD et d\'Intel', () => {
  const cas: [string, string, string][] = [
    // AM4
    ['AMD Ryzen 5 5600X', 'B550', 'ok'], ['AMD Ryzen 5 3600', 'B550', 'ok'], ['AMD Ryzen 5 2600', 'B550', 'incompatible'], ['AMD Ryzen 5 3400G', 'B550', 'incompatible'], ['AMD Ryzen 5 2600', 'A520', 'incompatible'],
    ['AMD Ryzen 7 1700', 'X570', 'incompatible'], ['AMD Ryzen 5 1600', 'X570', 'incompatible'], ['AMD Ryzen 5 2600', 'X570', 'ok'],
    ['AMD Ryzen 5 5600X', 'B450', 'attention'], ['AMD Ryzen 5 3600', 'B450', 'ok'], ['AMD Ryzen 7 1700', 'X470', 'ok'],
    ['AMD Ryzen 7 5800X3D', 'B350', 'attention'], ['AMD Ryzen 5 3600', 'A320', 'attention'], ['AMD Ryzen 7 1700', 'B350', 'ok'],
    // AM5
    ['AMD Ryzen 5 7600X', 'B650', 'ok'], ['AMD Ryzen 7 9800X3D', 'B650', 'attention'], ['AMD Ryzen 7 9800X3D', 'B850', 'ok'], ['AMD Ryzen 7 8700G', 'A620', 'attention'],
    // Intel
    ['Intel Core i7-7700K', 'Z270', 'ok'], ['Intel Core i7-7700K', 'Z170', 'attention'], ['Intel Core i7-7700K', 'Z390', 'incompatible'],
    ['Intel Core i7-8700K', 'Z270', 'incompatible'], ['Intel Core i7-8700K', 'Z370', 'ok'], ['Intel Core i9-9900K', 'Z370', 'attention'], ['Intel Core i9-9900K', 'Z390', 'ok'],
    ['Intel Core i5-10400F', 'B460', 'ok'], ['Intel Core i5-11400F', 'B460', 'incompatible'], ['Intel Core i5-11400F', 'Z490', 'attention'], ['Intel Core i5-11400F', 'B560', 'ok'],
    ['Intel Core i5-12400F', 'B660', 'ok'], ['Intel Core i5-13600K', 'Z690', 'attention'], ['Intel Core i5-13600K', 'Z790', 'ok'], ['Intel Core i7-14700K', 'B760', 'attention'],
  ]
  for (const [c, chipset, attendu] of cas) assert.equal(verifierGeneration(cpu(c), cm(chipset))?.niveau, attendu, `${c} sur ${chipset}`)
  assert.equal(generationIntel(cpu('Intel Core i7-12700K')), 12)
})

test('sockets différents refusés, génération inconnue jamais déclarée compatible en LGA 1151', () => {
  assert.deepEqual(pire({ cpu: cpu('AMD Ryzen 5 7600X'), cm: cm('B550') }), ['incompatible'])
  assert.deepEqual(pire({ cpu: { ...cpu('Intel Core i7-8700K'), nom: 'Inconnu', arch: null }, cm: cm('Z390') }), ['attention'])
  for (const c of cat.cpu.filter((x) => x.socket === 'LGA 1151')) assert.ok(generationIntel(c), c.nom)
})

test('chaque chipset courant du catalogue a une règle', () => {
  const temoin: Record<string, string> = { AM4: 'AMD Ryzen 5 3600', AM5: 'AMD Ryzen 5 7600X', 'LGA 1151': 'Intel Core i7-8700K', 'LGA 1200': 'Intel Core i5-10400F', 'LGA 1700': 'Intel Core i5-12400F' }
  for (const [socket, nom] of Object.entries(temoin)) {
    const cartes = cat.cm.filter((x) => x.socket === socket)
    const sansRegle = cartes.filter((x) => !verifierGeneration(cpu(nom), x))
    assert.ok(sansRegle.length / cartes.length < 0.01, `${socket} : ${[...new Set(sansRegle.map((x) => x.chipset))]}`)
  }
})

test('une donnée inconnue ne produit aucun verdict', () => {
  assert.deepEqual(verifier({}), [])
  assert.deepEqual(verifier({ cpu: { nom: 'x', socket: null, tdp: null, ram: [], arch: null }, cm: cm('B550') }), [])
})

test('alimentation, longueur de carte et mémoire maximale', () => {
  const pc: Pc = { cpu: cpu('AMD Ryzen 5 5600X'), gpu: gpu('GeForce RTX 5090'), alim: 500, boitier: { nom: 'petit', longueurGpu: 200, formats: [] } }
  assert.ok(puissanceConseillee(pc)! >= 1000)
  assert.deepEqual(pire(pc), ['attention', 'incompatible'])
  assert.deepEqual(pire({ cm: { ...cm('H110'), ramMax: 32 }, ramGo: 64 }), ['attention'])
})

test('lecture des prix saisis et médiane', () => {
  assert.deepEqual(lirePrix('250, 270 ; 300 €'), [250, 270, 300])
  assert.deepEqual(lirePrix('1 200 €\n49,99'), [1200, 49.99])
  assert.deepEqual(lirePrix('250,270,300'), [250, 270, 300])
  assert.deepEqual(lirePrix('abc 0'), [])
  assert.equal(mediane([300, 250, 270]), 270)
  assert.equal(mediane([100, 200]), 150)
})

test('un PC courant est chiffré en entier, une pièce sans prix est signalée', () => {
  const pc: Pc = { gpu: gpu('GeForce RTX 3070'), cpu: cpu('AMD Ryzen 5 5600X'), cm: cm('B550'), ramType: 'DDR4', ramGo: 32, alim: 650 }
  const e = estimer(pc, {})
  assert.equal(e.sansPrix, 0)
  assert.ok(e.bas > 0 && e.bas < e.haut)
  const f = estimer({ ...pc, boitier: cat.boitier[42] }, {})
  assert.equal(f.sansPrix, 1)
  assert.equal(f.bas, e.bas)
  const g = estimer({ ...pc, boitier: cat.boitier[42] }, { boitier: [30, 50, 40] })
  assert.equal(g.bas - e.bas, 40)
  assert.equal(g.lignes.find((l) => l.piece === 'boitier')!.valeur!.releves, 3)
})

test('historique : le dernier mois vaut le milieu de la fourchette', () => {
  const { lignes, bas, haut } = estimer({ gpu: gpu('GeForce RTX 3070'), cpu: cpu('AMD Ryzen 5 5600X'), ramType: 'DDR4', ramGo: 32, alim: 650 }, {})
  const h = historique(lignes)
  assert.ok(h.length >= 5)
  assert.ok(Math.abs(h.at(-1)!.valeur - (bas + haut) / 2) <= 1)
  assert.deepEqual(historique(estimer({ alim: 650 }, {}).lignes), [])
})

test('propositions : socket, génération et budget respectés', () => {
  const pc: Pc = { cpu: cpu('Intel Core i7-7700K'), cm: cm('Z270') }
  for (const x of proposer('cpu', pc, 2000, cat)) assert.ok(generationIntel(cpu(x.nom))! <= 7, x.nom)
  const am4: Pc = { cpu: cpu('AMD Ryzen 5 2600'), cm: cm('B450') }
  const p = proposer('cpu', am4, 200, cat)
  assert.ok(p.length > 3)
  for (const x of p) { assert.equal(cpu(x.nom).socket, 'AM4'); assert.ok((x.valeur.bas + x.valeur.haut) / 2 <= 200) }
  assert.deepEqual(proposer('cpu', {}, 500, cat), [])
  assert.ok(proposer('gpu', {}, 5000, cat).length >= 40)
  assert.equal(manques('gpu', {}).length, 2)
  assert.deepEqual(manques('cpu', am4), [])
  // Mémoire incompatible et carte graphique trop longue : sans effet sur le choix d'un processeur.
  const bancal: Pc = { ...am4, ramType: 'DDR5', gpu: gpu('GeForce RTX 5090'), boitier: { nom: 'petit', longueurGpu: 320, formats: [] } }
  assert.deepEqual(proposer('cpu', bancal, 200, cat).map((x) => x.nom), p.map((x) => x.nom))
  for (const x of proposer('cpu', bancal, 200, cat)) assert.ok(!x.reserves.some((r) => r.texte.includes('mm')), x.nom)
})

test('prix demandé : chaque bord de la fourchette', () => {
  const v = { bas: 500, haut: 700 }
  const niveau = (p: number) => juger(p, v)?.niveau
  assert.deepEqual([299, 300, 499, 500, 700, 701, 805, 806].map(niveau), ['suspect', 'bon', 'bon', 'normal', 'normal', 'haut', 'haut', 'cher'])
  assert.deepEqual(juger(850, v), { niveau: 'cher', ecart: 150, offre: 600 })
  assert.deepEqual(juger(450, v), { niveau: 'bon', ecart: -50, offre: null })
  assert.equal(juger(0, v), null)
  assert.equal(juger(100, { bas: 0, haut: 0 }), null)
  assert.deepEqual(prixDeVente({ bas: 503, haut: 698 }), { affiche: 700, plancher: 500 })
})

test('annonce de vente : pièces exactes, inconnues entre crochets, titre court', () => {
  const pc: Pc = { gpu: gpu('GeForce RTX 3070'), cpu: cpu('AMD Ryzen 5 5600X'), cm: trouver(cat.cm, 'MSI B450 TOMAHAWK AM4 DDR4 ATX'), ramType: 'DDR4', ramGo: 32, ssdType: 'NVMe', ssdGo: 1500, alim: 650 }
  const { titre, texte } = rediger(pc, 720)
  assert.equal(titre, 'PC gamer RTX 3070, Ryzen 5 5600X, 32 Go')
  for (const l of ['- Carte mère : MSI B450 TOMAHAWK\n', '- Mémoire : DDR4 32 Go', '- Stockage : SSD NVMe 1,5 To', '- Alimentation : 650 W', 'Prix : 720 €', '[ville]']) assert.ok(texte.includes(l), l)
  assert.equal(rediger({ gpu: gpu('GeForce RTX 3070') }, 300).titre, 'Carte graphique RTX 3070')
  assert.ok(!rediger({ gpu: gpu('GeForce RTX 3070') }, 300).texte.includes('mon PC'))
  assert.equal(nomCourt('NZXT H510 ATX Mid Tower Black Tempered Glass Side Panel'), 'NZXT H510')
  assert.equal(nomCourt('Carte mère B550'), 'B550')
  for (const x of [...cat.gpu, ...cat.cpu]) assert.ok(rediger({ gpu: gpu('GeForce RTX 4070 Ti SUPER'), cpu: cat.cpu.find((c) => c === x) }, 1).titre.length <= 50)
})

test('carte mère générique : chipset seul, socket et mémoire quand ils sont sûrs', () => {
  const g = cartesGeneriques(cat.cm)
  const de = (c: string) => g.find((x) => x.nom === `Carte mère ${c}`)
  assert.deepEqual([de('B550')?.socket, de('B550')?.ram], ['AM4', 'DDR4'])
  assert.deepEqual([de('B760')?.socket, de('B760')?.ram], ['LGA 1700', null])
  assert.deepEqual(pire({ cpu: cpu('AMD Ryzen 5 2600'), cm: de('B550') }), ['incompatible'])
  const complet = { ...cat, cm: [...g, ...cat.cm] }
  assert.deepEqual(depuisAdresse('#' + versAdresse({ cm: de('B550') }), complet).cm, de('B550'))
})

test("aller-retour par l'adresse, valeurs invalides ignorées", () => {
  const pc: Pc = { cpu: cpu('AMD Ryzen 5 5600X'), cm: cm('B550'), gpu: gpu('GeForce RTX 3070'), boitier: cat.boitier[42], ramType: 'DDR4', ramGo: 32, ssdType: 'SATA', ssdGo: 1500, alim: 650, prix: 850 }
  assert.deepEqual(depuisAdresse('#' + versAdresse(pc), cat), pc)
  assert.ok(Object.values(depuisAdresse('#cpu=<script>&w=-5&go=7&ram=XX', cat)).every((v) => v === undefined))
})

test('la recherche place le bon modèle en tête', () => {
  const premier = (liste: { nom: string }[], texte: string) => chercher(indexer(liste), texte)[0]?.nom ?? ''
  assert.equal(premier(cat.gpu, 'rtx 3070'), 'GeForce RTX 3070')
  assert.equal(premier(cat.gpu, '3060ti'), 'GeForce RTX 3060 Ti')
  assert.equal(premier(cat.gpu, 'rx6700xt'), 'Radeon RX 6700 XT')
  assert.equal(premier(cat.cpu, '5600x'), 'AMD Ryzen 5 5600X')
  assert.equal(premier(cat.cpu, 'i5 12400f'), 'Intel Core i5-12400F')
  assert.equal(premier(cat.cpu, 'i512400f'), 'Intel Core i5-12400F')
  assert.match(premier(cat.boitier, 'meshify c'), /Meshify C\b/)
  assert.match(premier(cat.cm, 'b550 tomahawk'), /B550.*Tomahawk/i)
  assert.deepEqual(chercher(indexer(cat.gpu), '   '), [])
})
