import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { COTES, evolution, modelesCotes, REMISE_ANNONCE, SOURCES, valeur, valeurAlim, valeurCm, valeurRam, valeurSsd, type Cote, type TypeCote } from '../lib/prix'
import type { Marche } from '../lib/types'

// Le marché et les cotes sont figés au 22 décembre 2026 : ces tests jugent la méthode, pas les prix du jour.
const FIGE: Marche = JSON.parse(fs.readFileSync('tests/donnees/marche.json', 'utf8'))
const COTES_FIGEES: Cote[] = JSON.parse(fs.readFileSync('tests/donnees/cotes.json', 'utf8'))
const noms = (f: string) => new Set((JSON.parse(fs.readFileSync(`public/donnees/${f}.json`, 'utf8')) as { nom: string }[]).map((x) => x.nom))
const catalogue = { gpu: noms('gpu'), cpu: noms('cpu') }
const vente = (type: TypeCote, prix: number) => prix * (REMISE_ANNONCE[type] ?? 1)

test('chaque cote est complète, datée et présente au catalogue', () => {
  const chipsets = new Set((JSON.parse(fs.readFileSync('public/donnees/cm.json', 'utf8')) as { chipset: string }[]).map((x) => x.chipset))
  for (const c of COTES) {
    assert.ok(SOURCES[c.source], c.nom)
    assert.match(c.mois, /^20\d\d-(0[1-9]|1[0-2])$/)
    assert.ok(c.prix > 0 && c.prix < 10000, c.nom)
    if (c.type === 'gpu' || c.type === 'cpu') assert.ok(catalogue[c.type].has(c.nom), `${c.nom} absent du catalogue`)
    if (c.type === 'cm') assert.ok(chipsets.has(c.nom), c.nom)
    if (c.type === 'ram') assert.match(c.nom, /^DDR[45] \d+ Go$/)
    if (c.type === 'ssd') assert.match(c.nom, /^(NVMe|SATA) \d+ Go$/)
  }
  assert.equal(new Set(COTES.map((c) => `${c.type}|${c.nom}|${c.source}|${c.mois}`)).size, COTES.length, 'cote en double')
})

test("l'occasion suit l'indice : hausse d'octobre à décembre 2026 retrouvée sur six cartes", () => {
  // Moyenne des annonces en octobre puis en décembre, même source à chaque fois (FlipDeal, racingtech.fr).
  const series: [string, number, number][] = [
    ['RTX 3060', 277, 322], ['RTX 3080', 422, 506], ['RTX 5070', 807, 870], ['RX 6700 XT', 305, 353], ['RTX 3070', 286, 350], ['RTX 4070 SUPER', 620, 694],
  ]
  const ecarts = series.map(([nom, octobre, decembre]) => {
    const e = octobre * evolution('gpu', '2026-10', '2026-12', FIGE) / decembre - 1
    assert.ok(Math.abs(e) < 0.1, `${nom} : ${Math.round(e * 100)} %`)
    return e
  })
  assert.ok(Math.abs(ecarts.reduce((a, b) => a + b) / ecarts.length) < 0.02, 'biais moyen')
})

test('les cotes témoins, jamais utilisées dans le calcul, tombent dans la fourchette', () => {
  const temoins: [TypeCote, string, number, Cote['source']][] = [
    ['gpu', 'GeForce RTX 3060 12 Go', 302, 'flipdeal'], ['gpu', 'GeForce RTX 3080 10 Go', 494, 'flipdeal'], ['gpu', 'GeForce RTX 5070', 839, 'flipdeal'],
    ['gpu', 'Radeon RX 6700 XT', 345, 'flipdeal'], ['gpu', 'GeForce GTX 1660 SUPER', 115, 'flipdeal'], ['gpu', 'Radeon RX 7600', 300, 'racingtech'],
    ['cpu', 'AMD Ryzen 5 5600X', 100, 'racingtech'], ['cpu', 'AMD Ryzen 7 5800X', 160, 'racingtech'], ['cpu', 'AMD Ryzen 5 7600X', 97, 'racingtech'],
    ['cpu', 'AMD Ryzen 7 7800X3D', 230, 'racingtech'], ['cpu', 'Intel Core i5-12400F', 92, 'racingtech'], ['cpu', 'Intel Core i7-9700K', 105, 'racingtech'],
  ]
  for (const [type, nom, prix] of temoins) {
    const v = valeur(type, nom, FIGE, COTES_FIGEES)!, p = vente(type, prix)
    assert.ok(p >= v.bas * 0.97 && p <= v.haut * 1.03, `${nom} : ${Math.round(p)} hors de ${Math.round(v.bas)}-${Math.round(v.haut)}`)
  }
  for (const [type, go, prix] of [['DDR4', 16, 80], ['DDR4', 64, 360], ['DDR5', 16, 215], ['DDR5', 64, 800]] as const) {
    const v = valeurRam(type, go, FIGE, COTES_FIGEES)!
    assert.ok(prix >= v.bas && prix <= v.haut, `${type} ${go} Go`)
  }
})

test('chaque source, prise seule, retrouve les autres', () => {
  const erreurs: number[] = []
  for (const c of COTES_FIGEES.filter((c) => c.type === 'gpu')) {
    const autres = COTES_FIGEES.filter((x) => x.source !== c.source)
    if (!autres.some((x) => x.type === c.type && x.nom === c.nom)) continue
    const attendu = valeur(c.type, c.nom, FIGE, autres)!.centre
    const obtenu = valeur(c.type, c.nom, FIGE, [c])!.centre
    erreurs.push(Math.abs(obtenu / attendu - 1))
  }
  erreurs.sort((a, b) => a - b)
  assert.ok(erreurs.length >= 20)
  assert.ok(erreurs[erreurs.length >> 1] < 0.12, `erreur médiane ${erreurs[erreurs.length >> 1]}`)
})

test('la fourchette reste ordonnée, positive et sous le prix neuf', () => {
  for (const type of ['gpu', 'cpu'] as const) for (const nom of modelesCotes(type)) {
    const v = valeur(type, nom)!
    assert.ok(v.bas > 0 && v.bas <= v.centre && v.centre <= v.haut, nom)
    if (v.neuf) assert.ok(v.haut <= v.neuf.prix, nom)
  }
  assert.ok(modelesCotes('gpu').length >= 50)
  assert.ok(modelesCotes('cpu').length >= 25)
})

test('des cotes contradictoires ou anciennes baissent la fiabilité', () => {
  assert.equal(valeur('gpu', 'GeForce RTX 3070', FIGE, COTES_FIGEES)!.fiabilite, 'bonne')
  assert.equal(valeur('gpu', 'GeForce RTX 4090', FIGE, COTES_FIGEES)!.fiabilite, 'faible')
  const plusTard: Marche = structuredClone(FIGE)
  plusTard.composants.indices.gpu['2027-12'] = 148.2
  const [avant, apres] = [valeur('gpu', 'GeForce RTX 3060 12 Go', FIGE, COTES_FIGEES)!, valeur('gpu', 'GeForce RTX 3060 12 Go', plusTard, COTES_FIGEES)!]
  assert.notEqual(apres.fiabilite, 'bonne')
  assert.ok(apres.haut - apres.bas > avant.haut - avant.bas)
})

test('rien n\'est inventé sans source', () => {
  assert.equal(valeur('gpu', 'GeForce GTX 970', FIGE, COTES_FIGEES), null)
  assert.equal(valeurRam('DDR3', 16, FIGE, COTES_FIGEES), null)
  assert.equal(valeurSsd('SCSI', 1000), null)
  assert.equal(valeurAlim(450, COTES_FIGEES), null)
  assert.equal(valeurCm('Z999'), null)
  assert.equal(valeurCm(null), null)
  assert.ok(valeurAlim(700, COTES_FIGEES)!.centre === valeurAlim(650, COTES_FIGEES)!.centre)
})

test('SSD : cotes directes, capacités intermédiaires, fiabilité qui baisse avec le temps', () => {
  const ssd = (go: number, marche = FIGE) => valeurSsd('NVMe', go, marche, COTES_FIGEES)!
  assert.equal(ssd(1000).fiabilite, 'bonne')
  assert.ok(ssd(1000).centre < ssd(1500).centre && ssd(1500).centre < ssd(2000).centre)
  const plusTard: Marche = structuredClone(FIGE)
  plusTard.composants.maj = '2027-12-22'
  assert.equal(ssd(1000, plusTard).fiabilite, 'moyenne')
})
