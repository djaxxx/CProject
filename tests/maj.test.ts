import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { alertes, champs, lireIndice, majComposants, majMemoire, nomsCatalogue, SourceInvalide } from '../lib/maj'
import type { Marche } from '../lib/types'

const csv = fs.readFileSync('tests/donnees/indice.csv', 'utf8')
const memoire = fs.readFileSync('tests/donnees/memoire.json', 'utf8')
const marche = (): Marche => JSON.parse(fs.readFileSync('tests/donnees/marche.json', 'utf8'))
const noms = (f: string) => (JSON.parse(fs.readFileSync(`public/donnees/${f}.json`, 'utf8')) as { nom: string }[]).map((x) => x.nom)
const catalogue = { gpu: noms('gpu'), cpu: noms('cpu') }
const JOUR = '2026-12-22'
const maj = (texte: string, avant = marche().composants, jour = JOUR) => majComposants(avant, texte, catalogue, jour)
/** Remplace la valeur de décembre d'un modèle. */
const avec = (libelle: string, prix: number) =>
  csv.replace(new RegExp(`(,${libelle},[^,]*,2026-12,)[\\d.]+`), `$1${prix}`)

test('relevé réel : relire les mêmes données ne change rien', () => {
  assert.deepEqual(maj(csv).donnees, marche().composants)
  assert.deepEqual(maj(csv).notes, [])
  assert.deepEqual(majMemoire(marche().memoire, memoire, JOUR).donnees, marche().memoire)
})

test('les prix à une seule annonce sont écartés', () => {
  // RTX 3090 à 82 € et RTX 4060 à 2 300 € : une annonce chacun dans le fichier réel.
  const { neufs } = maj(csv).donnees
  for (const n of ['RTX 3090', 'RTX 4060', 'RTX 4070', 'RTX 4080']) assert.equal(neufs[n], undefined, n)
  assert.equal(neufs['RTX 5070'].prix, 938)
})

test('un format inattendu est refusé en bloc', () => {
  for (const mauvais of [
    '', '<!DOCTYPE html><html></html>', csv.replace('valeur', 'montant'), csv.split('\n').slice(0, 6).join('\n'),
    csv.replaceAll(',EUR,', ',USD,'), csv.replace('938.00', 'n/a'), csv.replaceAll('août 2026', 'janvier 2027'),
    csv.replace(/^indice.*\n/gm, ''),
  ]) assert.throws(() => maj(mauvais), SourceInvalide, mauvais.slice(0, 60))
})

test("un saut de l'indice général est refusé", () => {
  assert.throws(() => maj(csv.replace('2026-12,148.2', '2026-12,310')), /varie de \+109/)
  assert.throws(() => maj(csv.replace('2026-12,148.2', '2026-12,48.2')), /varie de −67/)
  assert.doesNotThrow(() => maj(csv.replace('2026-12,148.2', '2026-12,160')))
  // Après deux mois de panne, une hausse de 40 % redevient plausible.
  const vieux = { ...marche().composants, maj: '2026-10-22' }
  assert.doesNotThrow(() => maj(csv.replace('2026-12,148.2', '2026-12,207'), vieux))
})

test('un fichier qui recule dans le temps ou annonce le futur est refusé', () => {
  assert.throws(() => maj(csv.split('\n').filter((l) => !l.includes('2026-12,')).join('\n')), /s'arrête en 2026-11/)
  assert.throws(() => maj(csv, marche().composants, '2026-11-30'), /mois futur/)
})

test('un fichier amputé de la moitié des modèles est refusé', () => {
  let n = 0
  const ampute = csv.split('\n').filter((l) => !(l.startsWith('plancher') && l.includes('2026-12,') && n++ % 2)).join('\n')
  assert.throws(() => maj(ampute), /modèles relevés ce mois-ci/)
})

test('un modèle qui bondit attend sept jours de confirmation', () => {
  const bond = avec('RTX 5070', 1500)
  const jour1 = maj(bond)
  assert.equal(jour1.donnees.neufs['RTX 5070'].prix, 938)
  assert.deepEqual(jour1.donnees.attente['RTX 5070'], { prix: 1500, depuis: JOUR })
  assert.match(jour1.notes[0], /RTX 5070 : \+60 %/)
  const jour4 = maj(bond, jour1.donnees, '2026-12-26')
  assert.equal(jour4.donnees.neufs['RTX 5070'].prix, 938)
  assert.equal(jour4.donnees.attente['RTX 5070'].depuis, JOUR)
  const jour8 = maj(bond, jour4.donnees, '2026-12-29')
  assert.equal(jour8.donnees.neufs['RTX 5070'].prix, 1500)
  assert.equal(jour8.donnees.attente['RTX 5070'], undefined)
  // Un retour à la normale efface l'attente.
  assert.deepEqual(maj(csv, jour4.donnees, '2026-12-27').donnees.attente, {})
})

test('début de mois : le mois précédent reste valable une semaine', () => {
  const janvier = csv + 'indice,gpu,indice-gpu,Indice,,2027-01,151,base 100 = août 2026,,,1,16,non,x\nindice,cpu,indice-cpu,Indice,,2027-01,94,base 100 = août 2026,,,1,14,non,x\n'
  const r = maj(janvier, marche().composants, '2027-01-02').donnees
  assert.equal(r.indices.gpu['2027-01'], 151)
  assert.equal(r.indices.gpu['2026-08'], 100)
  assert.equal(r.neufs['RTX 5070'].prix, 938)
  assert.throws(() => maj(janvier, marche().composants, '2027-01-15'), /modèles relevés/)
})

test('les mois retirés par la source sont conservés', () => {
  const court = csv.split('\n').filter((l) => !/2026-0[789],/.test(l)).join('\n')
  assert.equal(maj(court).donnees.indices.gpu['2026-08'], 100)
})

test('mémoire : panne, monnaie, arrêt et saut détectés', () => {
  const avant = marche().memoire, d = JSON.parse(memoire)
  const essai = (x: unknown, jour = JOUR) => () => majMemoire(avant, typeof x === 'string' ? x : JSON.stringify(x), jour)
  assert.throws(essai('<html>'), /pas du JSON/)
  assert.throws(essai({ ...d, currency: 'USD' }), /euros/)
  assert.throws(essai({ ...d, history: [] }), /absent/)
  assert.throws(essai(d, '2027-01-15'), /arrêté le 2026-12-22/)
  assert.throws(essai({ ...d, history: d.history.map((h: object) => ({ ...h, ddr4_avg: 0 })) }), /illisible/)
  assert.throws(essai({ ...d, history: d.history.map((h: { ddr5_avg: number }) => ({ ...h, ddr5_avg: h.ddr5_avg * 2 })) }), /DDR5 varie/)
})

test('correspondance automatique avec le catalogue', () => {
  const gpu = (l: string) => nomsCatalogue('gpu', l, catalogue.gpu), cpu = (l: string) => nomsCatalogue('cpu', l, catalogue.cpu)
  assert.deepEqual(gpu('RTX 5060 Ti 16 Go'), ['GeForce RTX 5060 Ti 16 Go'])
  assert.deepEqual(gpu('RTX 3080'), ['GeForce RTX 3080 10 Go', 'GeForce RTX 3080 12 Go'])
  assert.deepEqual(gpu('RTX 5070'), ['GeForce RTX 5070'])
  assert.deepEqual(gpu('RX 9070 XT'), ['Radeon RX 9070 XT'])
  assert.deepEqual(gpu('RTX 9999'), [])
  assert.deepEqual(cpu('Core i5-14600K / KF'), ['Intel Core i5-14600K', 'Intel Core i5-14600KF'])
  assert.deepEqual(cpu('Core i5-14400 / 14400F'), ['Intel Core i5-14400', 'Intel Core i5-14400F'])
  assert.deepEqual(cpu('Core Ultra 7 265K / KF'), ['Intel Core Ultra 7 265K', 'Intel Core Ultra 7 265KF'])
  assert.deepEqual(cpu('Ryzen 7 9800X3D'), ['AMD Ryzen 7 9800X3D'])
  for (const m of lireIndice(csv).modeles) assert.ok(nomsCatalogue(m.type, m.libelle, catalogue[m.type]).length, m.libelle)
})

test('alertes : silence sur un raté passager, signal sur une vraie panne', () => {
  const m = marche()
  assert.deepEqual(alertes(m, '2026-12', JOUR), [])
  assert.deepEqual(alertes(m, '2026-12', '2026-12-24', { composants: 'réponse 503' }), [])
  const panne = alertes(m, '2026-12', '2026-12-26', { composants: 'réponse 503' })
  assert.equal(panne.length, 2)
  assert.match(panne[0], /4 jours\. réponse 503/)
  assert.match(alertes(m, '2026-07', JOUR)[0], /template=cotes\.yml/)
})

test('CSV : guillemets et virgules', () => {
  assert.deepEqual(champs('a,"b, ""c""",,d'), ['a', 'b, "c"', '', 'd'])
})
