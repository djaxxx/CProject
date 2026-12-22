import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { cartesPour, cpuPour, GUIDES, memePrix, RANGS, SOCKETS } from '../lib/guides'
import { verifierGeneration } from '../lib/generations'
import { lienEbay, REMUNERE } from '../lib/marchands'
import { controler, editeur, hebergeur, SITE } from '../lib/site'
import type { Cpu } from '../lib/types'

const cpus: Cpu[] = JSON.parse(fs.readFileSync('public/donnees/cpu.json', 'utf8'))
const complet = { EBAY_CAMPAGNE: '5330000000', EDITEUR_NOM: 'Exemple EI', EDITEUR_ADRESSE: '1 rue du Test', EDITEUR_TELEPHONE: '01', EDITEUR_COURRIEL: 'a@exemple.fr', EDITEUR_SIREN: '000000000' }

test('liens eBay : ordinaires sans compte, rémunérés avec un numéro de campagne', () => {
  assert.equal(REMUNERE, false)
  assert.equal(lienEbay('GeForce RTX 3070', 'x'), 'https://www.ebay.fr/sch/i.html?_nkw=RTX%203070')
  const p = new URL(lienEbay('GeForce RTX 3070', 'rtx-3070', '5330000000')).searchParams
  assert.equal(p.get('_nkw'), 'RTX 3070')
  assert.deepEqual(['mkevt', 'mkcid', 'mkrid', 'campid', 'toolid', 'customid'].map((k) => p.get(k)), ['1', '1', '709-53476-19255-0', '5330000000', '10001', 'rtx-3070'])
})

test('un site rémunéré ne se construit ni chez Vercel, ni sans mentions légales', () => {
  controler({})
  controler({ VERCEL: '1' })
  controler({ ...complet, CF_PAGES: '1' })
  assert.throws(() => controler({ ...complet, VERCEL: '1' }), /Cloudflare/)
  assert.throws(() => controler({ ...complet, EDITEUR_SIREN: ' ' }), /EDITEUR_SIREN/)
  assert.throws(() => controler({ ...complet, EBAY_CAMPAGNE: 'abc' }), /chiffres/)
  assert.equal(editeur({ ...complet, EDITEUR_NOM: '' }), null)
  assert.equal(editeur(complet)!.EDITEUR_NOM, 'Exemple EI')
  assert.match(hebergeur({ CF_PAGES: '1' }), /^Cloudflare/)
  assert.match(hebergeur({}), /^Vercel/)
})

test("une fois l'adresse changée, l'ancien site redirige vers le nouveau", () => {
  const { redirects = [] } = JSON.parse(fs.readFileSync('vercel.json', 'utf8')) as { redirects?: { destination: string }[] }
  if (SITE.url.endsWith('.vercel.app')) assert.deepEqual(redirects, [])
  else assert.ok(redirects.some((r) => r.destination.startsWith(`${SITE.url}/`)))
  assert.doesNotMatch(SITE.url, /\/$/)
})

test('guides : assez de modèles, dans le budget ou au bon socket', () => {
  assert.equal(new Set(GUIDES.map((g) => g.slug)).size, GUIDES.length)
  for (const g of GUIDES) {
    if (g.type === 'budget') for (const m of ['NVIDIA', 'AMD'] as const) for (const r of cartesPour(g.budget, m)) assert.ok(r.milieu <= g.budget, `${r.nom} dépasse ${g.budget} €`)
    else assert.ok(cpuPour(g.socket).length >= 3, g.slug)
  }
  // Les chipsets cités dans les conseils acceptent bien les processeurs listés.
  const verdict = (cpu: string, socket: string, chipset: string) => verifierGeneration(cpus.find((c) => c.nom === cpu)!, { nom: '', socket, chipset, ram: null, format: null, ramMax: null })!.niveau
  for (const r of cpuPour(SOCKETS.find((s) => s.socket === 'AM4')!)) assert.equal(verdict(r.nom, 'AM4', 'B550'), 'ok', r.nom)
  for (const r of cpuPour(SOCKETS.find((s) => s.socket === 'LGA 1151')!)) assert.equal(verdict(r.nom, 'LGA 1151', 'Z390'), 'ok', r.nom)
})

test('au même prix : modèles du même type, sans la pièce elle-même', () => {
  const l = memePrix('GeForce RTX 3070', RANGS)
  assert.equal(l.length, 4)
  assert.ok(l.every((r) => r.type === 'gpu' && r.nom !== 'GeForce RTX 3070'))
})
