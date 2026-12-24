import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { adresseCloudflare, changerSite, changerVercel, lireAdresse } from '../lib/bascule'
import { politique, proteger, securityTxt } from '../lib/securite'
import { SITE } from '../lib/site'

const PAGE = '<!DOCTYPE html><html><head><meta charSet="utf-8"/><script src="/a.js" async=""></script></head><body><script>f(1)</script><script type="application/ld+json">{}</script></body></html>'

test('chaque page n\'autorise que ses propres scripts', () => {
  const p = politique(PAGE)
  assert.equal(p.match(/'sha256-/g)!.length, 1)
  assert.ok(p.includes(`'sha256-${createHash('sha256').update('f(1)').digest('base64')}'`))
  assert.doesNotMatch(p, /script-src[^;]*unsafe/)
  const protegee = proteger(PAGE)
  assert.ok(protegee.indexOf('charSet') < protegee.indexOf('Content-Security-Policy'))
  assert.ok(protegee.indexOf('Content-Security-Policy') < protegee.indexOf('<script'))
  assert.equal(proteger(protegee), protegee)
  assert.throws(() => proteger('<p>rien</p>'))
})

test('mêmes en-têtes de sécurité chez les deux hébergeurs', () => {
  const cloudflare = fs.readFileSync('public/_headers', 'utf8').split('\n\n')[0].split('\n').slice(1).map((l) => l.trim())
  const vercel = (JSON.parse(fs.readFileSync('vercel.json', 'utf8')).headers[0].headers as { key: string; value: string }[]).map((h) => `${h.key}: ${h.value}`)
  assert.deepEqual(cloudflare, vercel)
})

test('security.txt : contact et date limite à venir, sous un an', () => {
  const t = securityTxt(SITE.contact, SITE.url, new Date('2026-12-24T10:00:00Z'))
  assert.match(t, /^Contact: https:\/\/github\.com\//)
  assert.match(t, /\nExpires: 2027-06-22T10:00:00Z\n/)
})

test("passage à Cloudflare : l'adresse vient du compte rendu, sans le préfixe de la version", () => {
  const compteRendu = '<table><tr><td><strong>Latest commit:</strong></td><td><code>37d7fd0</code></td></tr><tr><td><strong>Preview URL:</strong></td><td><a href=\'https://373f31e2.rigmarket-fr.pages.dev\'>https://373f31e2.rigmarket-fr.pages.dev</a></td></tr></table>'
  assert.equal(adresseCloudflare(compteRendu), 'https://rigmarket-fr.pages.dev')
  assert.equal(adresseCloudflare('https://rigmarket-fr.pages.dev'), 'https://rigmarket-fr.pages.dev')
  assert.equal(adresseCloudflare('https://pages.dev.exemple.fr https://dash.cloudflare.com/x'), null)
  for (const [saisie, adresse] of [['rigmarket-fr.pages.dev', 'https://rigmarket-fr.pages.dev'], [' https://RigMarket.fr/ ', 'https://rigmarket.fr']]) assert.equal(lireAdresse(saisie), adresse)
  for (const x of ['http://a.fr', 'a.fr/x', '127.0.0.1', 'localhost', 'a.fr:80', "a.fr'+x", '']) assert.throws(() => lireAdresse(x), x)
})

test('passage à Cloudflare : les deux fichiers changent ensemble', () => {
  const source = fs.readFileSync('lib/site.ts', 'utf8')
  const nouvelle = 'https://exemple.pages.dev'
  const change = changerSite(source, SITE.url, nouvelle)
  assert.ok(change.includes(`url: '${nouvelle}'`) && !change.includes(SITE.url))
  assert.throws(() => changerSite(source, 'https://absente.fr', nouvelle))
  const vercel = JSON.parse(changerVercel(fs.readFileSync('vercel.json', 'utf8'), nouvelle))
  assert.deepEqual(vercel.redirects, [{ source: '/(.*)', destination: `${nouvelle}/$1`, permanent: true }])
  assert.ok(vercel.headers.length)
})
