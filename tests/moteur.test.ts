import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { verifier, puissanceConseillee } from '../lib/compatibilite'
import { estimer, lirePrix, manques, mediane, proposer, repere, SOURCE_PRIX } from '../lib/estimation'
import { depuisAdresse, versAdresse } from '../lib/partage'
import type { Catalogue, Pc } from '../lib/types'

const lire = (f: string) => JSON.parse(fs.readFileSync(`public/donnees/${f}.json`, 'utf8'))
const cat: Catalogue = { cpu: lire('cpu'), cm: lire('cm'), gpu: lire('gpu'), boitier: lire('boitier') }
const cpu = (n: string) => cat.cpu.find((x) => x.nom === n)!
const gpu = (n: string) => cat.gpu.find((x) => x.nom === n)!
const cm = (socket: string, ram: string) => cat.cm.find((x) => x.socket === socket && x.ram === ram)!
const pire = (pc: Pc) => verifier(pc).map((c) => c.niveau)

test('DDR5 refusée sur toutes les cartes mères DDR4 du catalogue', () => {
  const ddr4 = cat.cm.filter((x) => x.ram === 'DDR4')
  assert.ok(ddr4.length > 1000)
  for (const c of ddr4) assert.deepEqual(pire({ cm: c, ramType: 'DDR5' }), ['incompatible'])
  assert.deepEqual(pire({ cm: ddr4[0], ramType: 'DDR4' }), ['ok'])
})
test('sockets : différent refusé, identique accepté, LGA 1151 à vérifier', () => {
  assert.deepEqual(pire({ cpu: cpu('AMD Ryzen 5 7600X'), cm: cm('AM4', 'DDR4') }), ['incompatible'])
  assert.deepEqual(pire({ cpu: cpu('AMD Ryzen 5 5600X'), cm: cm('AM4', 'DDR4') }), ['ok'])
  assert.deepEqual(pire({ cpu: cpu('Intel Pentium Gold G5600'), cm: cm('LGA 1151', 'DDR4') }), ['attention'])
})
test('une donnée inconnue ne produit aucun verdict', () => {
  assert.deepEqual(verifier({}), [])
  assert.deepEqual(verifier({ cpu: { nom: 'x', socket: null, tdp: null, ram: [] }, cm: cm('AM4', 'DDR4') }), [])
})
test('alimentation et longueur de carte', () => {
  const pc: Pc = { cpu: cpu('AMD Ryzen 5 5600X'), gpu: gpu('GeForce RTX 5090'), alim: 500, boitier: { nom: 'petit', longueurGpu: 200, formats: [] } }
  assert.ok(puissanceConseillee(pc)! >= 1000)
  assert.deepEqual(pire(pc), ['attention', 'incompatible'])
})
test('chaque prix du relevé correspond à une pièce du catalogue', () => {
  for (const p of SOURCE_PRIX.prix) assert.ok(cat[p.type as 'gpu' | 'cpu'].some((x) => x.nom === p.nom), p.nom)
})
test('les repères recoupent les cotes publiées indépendantes', () => {
  // zeus-pc.com, octobre 2026, et okaz-ia.fr, décembre 2026 (tolérance 10 %).
  const cotes: [string, number][] = [
    ['GeForce RTX 3070', 250], ['GeForce RTX 3070', 382], ['GeForce RTX 3080 10 GB', 370], ['GeForce RTX 3080 10 GB', 523],
    ['GeForce RTX 3060 12 GB', 220], ['GeForce RTX 5060', 340], ['GeForce RTX 5070', 750], ['Radeon RX 9070 XT', 730],
    ['AMD Ryzen 5 5600', 90], ['AMD Ryzen 5 5600X', 120], ['AMD Ryzen 7 5800X', 150], ['AMD Ryzen 5 7600X', 100], ['AMD Ryzen 7 7800X3D', 235],
  ]
  for (const [nom, cote] of cotes) {
    const r = repere(nom)!
    assert.ok(cote >= r.bas * 0.9 && cote <= r.haut * 1.1, `${nom} : ${cote} hors de ${r.bas}-${r.haut}`)
  }
})
test('lecture des prix saisis et médiane', () => {
  assert.deepEqual(lirePrix('250, 270 ; 300 €'), [250, 270, 300])
  assert.deepEqual(lirePrix('1 200 €\n49,99'), [1200, 49.99])
  assert.deepEqual(lirePrix('250,270,300'), [250, 270, 300])
  assert.deepEqual(lirePrix('abc 0'), [])
  assert.equal(mediane([300, 250, 270]), 270)
  assert.equal(mediane([100, 200]), 150)
})
test('une pièce sans prix est signalée, jamais comptée', () => {
  const pc: Pc = { gpu: gpu('GeForce RTX 3070'), ramType: 'DDR4', ramGo: 32 }
  const e = estimer(pc, {})
  assert.equal(e.sansPrix, 1)
  assert.equal(e.bas, repere('GeForce RTX 3070')!.bas)
  const f = estimer(pc, { ram: [150, 170, 160] })
  assert.equal(f.sansPrix, 0)
  assert.equal(f.bas - e.bas, 160)
})
test('propositions : socket et budget respectés', () => {
  const pc: Pc = { cpu: cpu('AMD Ryzen 5 5600X'), cm: cm('AM4', 'DDR4') }
  const p = proposer('cpu', pc, 200, cat)
  assert.ok(p.length > 0)
  for (const x of p) { assert.equal(cpu(x.nom).socket, 'AM4'); assert.ok((x.valeur.bas + x.valeur.haut) / 2 <= 200) }
  assert.deepEqual(proposer('cpu', {}, 500, cat), [])
  assert.equal(manques('gpu', {}).length, 2)
  assert.deepEqual(manques('cpu', pc), [])
})
test("aller-retour par l'adresse, valeurs invalides ignorées", () => {
  const pc: Pc = { cpu: cpu('AMD Ryzen 5 5600X'), cm: cm('AM4', 'DDR4'), gpu: gpu('GeForce RTX 3070'), boitier: cat.boitier[42], ramType: 'DDR4', ramGo: 32, alim: 650 }
  assert.deepEqual(depuisAdresse('#' + versAdresse(pc), cat), pc)
  assert.ok(Object.values(depuisAdresse('#cpu=<script>&w=-5&go=7&ram=XX', cat)).every((v) => v === undefined))
})
