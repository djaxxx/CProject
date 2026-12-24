import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { messageVendeur } from '../lib/annonce'
import { comparer, garder, lireGardees, MAX, nommer, type Gardee } from '../lib/annonces'
import { exemplePc } from '../lib/exemple'
import { verifier } from '../lib/compatibilite'
import { estimer } from '../lib/estimation'
import { RANGS } from '../lib/guides'
import { cartesGeneriques } from '../lib/lecture'
import { depuisAdresse, versAdresse } from '../lib/partage'
import type { Catalogue } from '../lib/types'

const lire = (f: string) => JSON.parse(fs.readFileSync(`public/donnees/${f}.json`, 'utf8'))
const cat: Catalogue = { cpu: lire('cpu'), cm: cartesGeneriques(lire('cm')), gpu: lire('gpu'), boitier: lire('boitier') }
const adresse = (prix: number | '', gpu = 'GeForce RTX 3070') => `cpu=AMD+Ryzen+5+5600X&gpu=${gpu.replace(/ /g, '+')}${prix && `&prix=${prix}`}`

test('annonces gardées : la moins chère pour sa valeur passe devant, sans prix à la fin', () => {
  const liste: Gardee[] = [{ nom: 'sans prix', adresse: adresse('') }, { nom: 'chère', adresse: adresse(900) }, { nom: 'bonne', adresse: adresse(330) }]
  const c = comparer(liste, cat)
  assert.deepEqual(c.map((x) => x.nom), ['bonne', 'chère', 'sans prix'])
  assert.equal(c[1].jugement!.niveau, 'cher')
  assert.equal(c[2].jugement, null)
  assert.ok(c[0].absentes.includes('alimentation'))
})

test('annonces gardées : ni doublon, ni entrée abîmée, ni liste sans fin', () => {
  const pc = depuisAdresse(adresse(500), cat)
  assert.equal(nommer(pc), 'RTX 3070, Ryzen 5 5600X')
  assert.equal(nommer({ alim: 650 }), '650 W')
  const une = garder([], pc)
  assert.equal(garder(une, pc), une)
  assert.deepEqual(garder([], {}), [])
  let l: Gardee[] = []
  for (let prix = 1; prix <= MAX + 5; prix++) l = garder(l, { ...pc, prix })
  assert.equal(l.length, MAX)
  assert.match(l[0].adresse, new RegExp(`prix=${MAX + 5}$`))
  assert.deepEqual(lireGardees(JSON.stringify(une)), une)
  for (const x of [null, '', '{', '{}', '[1,null,{"nom":3}]', '[{"nom":"x"}]']) assert.deepEqual(lireGardees(x), [])
})

test('message au vendeur : demande ce qui manque et propose un prix seulement s\'il est trop haut', () => {
  const m = messageVendeur(['carte mère', 'alimentation'], 650)
  assert.match(m, /modèle exact de la carte mère et de l'alimentation \?/)
  assert.match(m, /propose 650 €/)
  assert.doesNotMatch(messageVendeur([], null), /propose|modèle exact/)
})

test('exemple de PC : complet, compatible et partageable pour chaque carte graphique', () => {
  // Les prix du jour décident du processeur choisi : une carte peut rester sans exemple, pas la plupart.
  const cartes = RANGS.filter((x) => x.type === 'gpu')
  const exemples = cartes.flatMap((r) => { const e = exemplePc(cat.gpu.find((g) => g.nom === r.nom)!, r.milieu, cat.cpu, RANGS); return e ? [{ r, e }] : [] })
  assert.ok(exemples.length > cartes.length * 0.7)
  for (const { r, e } of exemples) {
    assert.ok(verifier(e.pc).every((c) => c.niveau === 'ok'), r.nom)
    assert.ok(e.total.bas > r.prix.bas && e.total.haut > r.prix.haut, r.nom)
    // Le lien « Adapter ces pièces » rouvre exactement le même PC.
    const rouvert = depuisAdresse(versAdresse(e.pc), cat)
    assert.equal(versAdresse(rouvert), versAdresse(e.pc))
    assert.deepEqual(estimer(rouvert, {}).lignes.length, 6)
  }
})
