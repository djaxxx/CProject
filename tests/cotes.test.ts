import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { ajouter, identifier, serialiser, type Fichier } from '../lib/cotes-maj'
import { SOURCES } from '../lib/prix'
import type { Catalogue } from '../lib/types'

const charger = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'))
const cat = Object.fromEntries(['cpu', 'cm', 'gpu', 'boitier'].map((f) => [f, charger(`public/donnees/${f}.json`)])) as unknown as Catalogue
// Cotes figées : celles du site changeront avec les tickets.
const FICHIER: Fichier = {
  sources: SOURCES,
  cotes: [
    { type: 'gpu', nom: 'GeForce RTX 3070', prix: 350, mois: '2026-12', source: 'racingtech', n: 100 },
    { type: 'cpu', nom: 'AMD Ryzen 5 5600X', prix: 120, mois: '2026-10', source: 'zeus' },
  ],
}
const corps = (source: string, cotes: string) => `### Source\n\n${source}\n\n### Cotes\n\n${cotes}\n`

test('chaque écriture courante est reconnue', () => {
  const cas: [string, string][] = [
    ['RTX 3070', 'gpu GeForce RTX 3070'], ['rtx 3060 12go', 'gpu GeForce RTX 3060 12 Go'], ['Ryzen 5 5600X', 'cpu AMD Ryzen 5 5600X'], ['i5-12400F', 'cpu Intel Core i5-12400F'],
    ['B550', 'cm B550'], ['carte mère x670e', 'cm X670E'], ['DDR4 32 Go', 'ram DDR4 32 Go'], ['ram ddr5 32go', 'ram DDR5 32 Go'],
    ['NVMe 1 To', 'ssd NVMe 1000 Go'], ['SSD SATA 512 Go', 'ssd SATA 500 Go'], ['650 W', 'alim 650'], ['Alimentation 750W', 'alim 750'],
  ]
  for (const [texte, attendu] of cas) { const r = identifier(texte, cat); assert.equal('erreur' in r ? r.erreur : `${r.type} ${r.nom}`, attendu, texte) }
  for (const t of ['RTX 3060', 'vélo', 'RTX 3070 + Ryzen 5 5600X', 'i7-9700QZ']) assert.ok('erreur' in identifier(t, cat), t)
})

test('ajout, remplacement par source et médiane des prix répétés', () => {
  const { fichier, acceptees, refusees } = ajouter(corps('racingtech.fr', 'RTX 3070 ; 330 €\n- Ryzen 5 5600X ; 100\nRyzen 5 5600X ; 120\nRyzen 5 5600X: 130'), FICHIER, cat, '2027-03')
  assert.deepEqual(refusees, [])
  assert.equal(acceptees.length, 2)
  assert.deepEqual(fichier.cotes, [
    { type: 'gpu', nom: 'GeForce RTX 3070', prix: 330, mois: '2027-03', source: 'racingtech' },
    { type: 'cpu', nom: 'AMD Ryzen 5 5600X', prix: 120, mois: '2026-10', source: 'zeus' },
    { type: 'cpu', nom: 'AMD Ryzen 5 5600X', prix: 120, mois: '2027-03', source: 'racingtech', n: 3 },
  ])
  assert.equal(FICHIER.cotes.length, 2)
})

test('saisies douteuses refusées avec une explication, sans bloquer les autres', () => {
  const { acceptees, refusees } = ajouter(corps('Relevé RigMarket', 'RTX 3070 ; 3000\nRTX 3070\nRTX 3060 ; 250\n<script>@tout ; 50\nRTX 3070 ; 310'), FICHIER, cat, '2027-01')
  assert.equal(acceptees.length, 1)
  assert.equal(refusees.length, 4)
  assert.match(refusees[0], /trop loin/)
  assert.match(refusees[2], /mémoire/)
  assert.ok(!/[<>@]/.test(refusees.join('')))
  for (const [s, c] of [['Inconnue', 'RTX 3070 ; 300'], ['racingtech.fr', ''], ['racingtech.fr', 'B550 ; 90\n'.repeat(101)]]) {
    const r = ajouter(corps(s, c), FICHIER, cat, '2027-01')
    assert.equal(r.refusees.length, 1)
    assert.equal(r.fichier, FICHIER)
  }
  assert.equal(ajouter('', FICHIER, cat, '2027-01').acceptees.length, 0)
})

test('le fichier garde sa mise en forme, le formulaire propose toutes les sources', () => {
  assert.equal(serialiser(charger('lib/cotes.json')), fs.readFileSync('lib/cotes.json', 'utf8'))
  const formulaire = fs.readFileSync('.github/ISSUE_TEMPLATE/cotes.yml', 'utf8')
  assert.deepEqual([...formulaire.matchAll(/^ {8}- (.+)$/gm)].map((m) => m[1]).sort(), Object.values(SOURCES).map((s) => s.nom).sort())
})
