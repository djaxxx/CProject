import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { COTES, evolution, modelesCotes, SOURCES, valeur, valeurAlim, valeurBoitier, valeurCm, valeurRam, valeurSsd, type Cote, type TypeCote } from '../lib/prix'
import { VOISINS_CM } from '../lib/reperes'
import type { Marche } from '../lib/types'

// Le marché et les cotes sont figés au 22 décembre 2026 : ces tests jugent la méthode, pas les prix du jour.
const FIGE: Marche = JSON.parse(fs.readFileSync('tests/donnees/marche.json', 'utf8'))
const COTES_FIGEES: Cote[] = JSON.parse(fs.readFileSync('tests/donnees/cotes.json', 'utf8'))
const noms = (f: string) => new Set((JSON.parse(fs.readFileSync(`public/donnees/${f}.json`, 'utf8')) as { nom: string }[]).map((x) => x.nom))
const chipsets = new Set((JSON.parse(fs.readFileSync('public/donnees/cm.json', 'utf8')) as { chipset: string }[]).map((x) => x.chipset))
const catalogue = { gpu: noms('gpu'), cpu: noms('cpu') }

test('chaque cote est complète, datée et présente au catalogue', () => {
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

test("l'occasion suit l'indice du neuf, amortie pour les cartes graphiques", () => {
  const m: Marche = structuredClone(FIGE)
  m.composants.indices = { gpu: { '2026-10': 100, '2026-12': 120 }, cpu: { '2026-10': 100, '2026-12': 90 } }
  assert.ok(Math.abs(evolution('gpu', '2026-10', '2026-12', m) - 1.2 ** 0.8) < 1e-9)
  assert.ok(Math.abs(evolution('cpu', '2026-10', '2026-12', m) - 0.9) < 1e-9)
  assert.equal(evolution('gpu', '2026-12', '2026-12', m), 1)
})

test('le calcul retrouve les cotes : chaque modèle coté est estimé sans sa propre cote', () => {
  for (const [type, mediane, large, minimum] of [['gpu', 0.15, 0.25, 15], ['cpu', 0.2, 0.35, 12]] as const) {
    const erreurs = modelesCotes(type, FIGE, COTES_FIGEES).flatMap((nom) => {
      const connue = valeur(type, nom, FIGE, COTES_FIGEES)!
      if (connue.voisins || connue.deduit) return []
      const marche = structuredClone(FIGE)
      for (const [k, n] of Object.entries(marche.composants.neufs)) if (n.noms.includes(nom)) delete marche.composants.neufs[k]
      const v = valeur(type, nom, marche, COTES_FIGEES.filter((c) => c.nom !== nom))
      return v?.voisins ? [Math.abs(v.centre / connue.centre - 1)] : []
    }).sort((a, b) => a - b)
    assert.ok(erreurs.length >= minimum, `${type} : ${erreurs.length} modèles`)
    assert.ok(erreurs[erreurs.length >> 1] < mediane, `${type}, médiane ${erreurs[erreurs.length >> 1]}`)
    assert.ok(erreurs[Math.floor(erreurs.length * 0.8)] < large, `${type}, 80 % : ${erreurs[Math.floor(erreurs.length * 0.8)]}`)
  }
})

test('le calcul reste cohérent : ordre des gammes, hors-champ refusé', () => {
  const centre = (nom: string) => valeur('gpu', nom, FIGE, COTES_FIGEES)!.centre
  for (const [moins, plus] of [['GeForce RTX 3060 Ti', 'GeForce RTX 3080 Ti'], ['GeForce RTX 4060', 'GeForce RTX 4070 SUPER'], ['Radeon RX 6600', 'Radeon RX 6800 XT'], ['GeForce GTX 1070', 'GeForce GTX 1080 Ti']]) assert.ok(centre(moins) < centre(plus), `${moins} < ${plus}`)
  for (const nom of ['GeForce GT 1030', 'Quadro P2000', 'GeForce GTX 750 Ti 2 Go']) assert.equal(valeur('gpu', nom, FIGE, COTES_FIGEES), null, nom)
  assert.equal(valeur('cpu', 'AMD Ryzen 5 1600', FIGE, COTES_FIGEES), null)
  // Même puce, sans partie graphique : la cote du jumeau s'applique.
  assert.match(valeur('cpu', 'Intel Core i9-9900KF', FIGE, COTES_FIGEES)!.deduit!, /9900K/)
  // Rien à quoi se comparer : pas de prix inventé.
  const sansNeuf = structuredClone(FIGE)
  sansNeuf.composants.neufs = {}
  assert.equal(valeur('gpu', 'GeForce RTX 3070', sansNeuf, COTES_FIGEES.filter((c) => c.type !== 'gpu')), null)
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
  const double: Cote[] = [...COTES_FIGEES, { type: 'gpu', nom: 'GeForce RTX 3070', prix: 700, mois: '2026-12', source: 'rigmarket' }]
  assert.equal(valeur('gpu', 'GeForce RTX 3070', FIGE, double)!.fiabilite, 'faible')
  const plusTard: Marche = structuredClone(FIGE)
  plusTard.composants.indices.gpu['2027-12'] = 148.2
  const [avant, apres] = [valeur('gpu', 'GeForce RTX 3060 12 Go', FIGE, COTES_FIGEES)!, valeur('gpu', 'GeForce RTX 3060 12 Go', plusTard, COTES_FIGEES)!]
  assert.notEqual(apres.fiabilite, 'bonne')
  assert.ok(apres.haut - apres.bas > avant.haut - avant.bas)
})

test('rien n\'est inventé sans source', () => {
  assert.equal(valeur('gpu', 'GeForce GTX 750', FIGE, COTES_FIGEES), null)
  assert.equal(valeurRam('DDR3', 16, FIGE, COTES_FIGEES), null)
  assert.equal(valeurSsd('SCSI', 1000), null)
  assert.equal(valeurCm('Z999'), null)
  assert.equal(valeurCm(null), null)
})

test('alimentations, boîtiers et chipsets sans cote : un repère large, annoncé comme tel', () => {
  for (const v of [valeurAlim(650, COTES_FIGEES), valeurBoitier(), valeurCm('B450')!, valeurCm('Z390')!]) {
    assert.equal(v.fiabilite, 'faible')
    assert.ok(v.haut / v.bas >= 1.5)
    assert.ok(v.deduit)
  }
  const watts = [400, 550, 600, 750, 1000, 1600].map((w) => valeurAlim(w, COTES_FIGEES).centre)
  assert.deepEqual(watts, [...watts].sort((a, b) => a - b))
  assert.match(valeurCm('B450')!.deduit!, /20 % sous la B550/)
  for (const [chipset, [voisin]] of Object.entries(VOISINS_CM)) {
    assert.ok(chipsets.has(chipset), chipset)
    assert.ok(valeurCm(voisin)!.cotes.length)
  }
  // Une vraie cote remplace le repère.
  const alims: Cote[] = [{ type: 'alim', nom: '650', prix: 40, mois: '2026-12', source: 'rigmarket' }]
  assert.equal(valeurAlim(700, alims).centre, 40)
  assert.ok(valeurAlim(550, alims).repere)
})

test("SSD : cotes directes, capacités intermédiaires, fourchette qui s'élargit avec le temps", () => {
  const ssd = (go: number, marche = FIGE) => valeurSsd('NVMe', go, marche, COTES_FIGEES)!
  assert.equal(ssd(1000).fiabilite, 'moyenne')
  assert.ok(ssd(1000).centre < ssd(1500).centre && ssd(1500).centre < ssd(2000).centre)
  const plusTard: Marche = structuredClone(FIGE)
  plusTard.composants.maj = '2027-12-22'
  assert.ok(ssd(1000, plusTard).haut > ssd(1000).haut)
})
