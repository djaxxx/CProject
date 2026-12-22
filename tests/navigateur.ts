// Parcours complet dans un vrai navigateur, sur le site construit dans out/.
// Usage : npm run build && npm run test:navigateur
// Utilise Google Chrome, ou le navigateur indiqué par CHROME. CAPTURES=dossier enregistre des captures.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import test, { after, before } from 'node:test'
import { chromium, type Browser, type Page } from 'playwright-core'

const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' }
const serveur = http.createServer((req, res) => {
  let f = path.join('out', path.normalize(decodeURIComponent(new URL(req.url!, 'http://x').pathname)))
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html')
  if (!fs.existsSync(f)) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] ?? 'application/octet-stream' }).end(fs.readFileSync(f))
})

let navigateur: Browser, base: string
before(async () => {
  await new Promise<void>((r) => serveur.listen(0, '127.0.0.1', r))
  base = `http://127.0.0.1:${(serveur.address() as { port: number }).port}`
  navigateur = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' })
})
after(async () => { await navigateur?.close(); serveur.closeAllConnections(); serveur.close() })

async function ouvrir(largeur: number) {
  const page = await navigateur.newPage({ viewport: { width: largeur, height: 900 }, deviceScaleFactor: 2 })
  page.setDefaultTimeout(10_000)
  const erreurs: string[] = []
  page.on('pageerror', (e) => erreurs.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()) })
  return { page, erreurs }
}
const capturer = async (page: Page, nom: string) => {
  if (process.env.CAPTURES) await page.screenshot({ path: path.join(process.env.CAPTURES, `${nom}.png`), fullPage: true })
}
const deborde = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
const choisir = async (page: Page, champ: string, texte: string) => {
  await page.getByRole('combobox', { name: champ }).fill(texte)
  await page.getByRole('listbox', { name: champ }).getByRole('option').first().waitFor()
  await page.keyboard.press('Enter')
}

for (const [nom, largeur] of [['ordinateur', 1280], ['mobile', 375]] as const) {
  test(`estimer, vérifier, partager : ${nom}`, async () => {
    const { page, erreurs } = await ouvrir(largeur)
    const section = (titre: string) => page.getByRole('region', { name: titre })
    await page.goto(base)
    await page.getByRole('button', { name: 'Voir un exemple' }).click()

    const valeur = section('Sa valeur à la revente'), compat = section('Compatibilité')
    await valeur.getByText(/^\d.*€ à \d.*€$/).first().waitFor()
    await valeur.getByText(/depuis août 2026/).waitFor()

    await choisir(page, 'Carte mère', 'b650 tomahawk')
    await compat.getByText('Incompatible').first().waitFor()
    await choisir(page, 'Carte mère', 'b450 tomahawk')
    await compat.getByText(/BIOS doit être récent/).waitFor()
    assert.equal(await compat.getByText('Incompatible').count(), 0)
    await choisir(page, 'Boîtier', 'meshify c')
    await valeur.getByText("1 pièce sans prix n'est pas comptée.").waitFor()

    const ram = valeur.getByRole('listitem').filter({ hasText: 'DDR4 32 Go' })
    await ram.getByText('Voir les sources ou affiner').click()
    await ram.getByText('Cotes publiées utilisées').waitFor()
    await ram.getByRole('textbox').fill('150, 170, 160')
    await ram.getByText('Médiane de 3 prix relevés').waitFor()

    const propositions = section("Trouver une pièce d'occasion")
    assert.ok(await propositions.getByRole('heading', { level: 3 }).count() >= 1)
    await propositions.getByRole('button', { name: 'Processeur' }).click()
    await propositions.getByRole('heading', { level: 3, name: /Ryzen/ }).first().waitFor()
    await capturer(page, `${nom}-pc`)
    assert.ok(await deborde(page) <= 0, 'débordement horizontal')

    // Le lien partagé rouvre le même PC dans un navigateur vierge, et la visite suivante le retrouve.
    const lien = page.url()
    const vierge = await navigateur.newContext()
    const autre = await vierge.newPage()
    autre.setDefaultTimeout(10_000)
    await autre.goto(lien)
    await autre.getByText(/Meshify C\b/).first().waitFor()
    await autre.goto('about:blank')
    await autre.goto(base)
    assert.match(await autre.getByRole('combobox', { name: 'Carte graphique' }).inputValue(), /RTX 3070/)
    await vierge.close()

    await page.getByRole('button', { name: 'Tout effacer' }).click()
    await valeur.getByText('Ajoute une première pièce').waitFor()
    assert.deepEqual(erreurs, [])
    await page.close()
  })

  test(`pages de prix et mentions : ${nom}`, async () => {
    const { page, erreurs } = await ouvrir(largeur)
    await page.goto(`${base}/cotes/`)
    assert.ok(await page.getByRole('row').count() > 70)
    await capturer(page, `${nom}-cotes`)
    assert.ok(await deborde(page) <= 0)
    await page.getByRole('link', { name: 'AMD Ryzen 5 5600X' }).click()
    await page.getByRole('heading', { level: 1, name: /5600X/ }).waitFor()
    await page.getByText(/B550/).first().waitFor()
    await capturer(page, `${nom}-fiche`)
    assert.ok(await deborde(page) <= 0)
    await page.getByRole('link', { name: 'Estimer un PC avec cette pièce' }).click()
    await page.getByRole('combobox', { name: 'Processeur' }).waitFor()
    assert.match(await page.getByRole('combobox', { name: 'Processeur' }).inputValue(), /5600X/)
    await page.goto(`${base}/mentions/`)
    await page.getByRole('heading', { name: 'Vie privée' }).waitFor()
    await capturer(page, `${nom}-mentions`)
    assert.ok(await deborde(page) <= 0)
    assert.deepEqual(erreurs, [])
    await page.close()
  })
}

test('des prix trop vieux préviennent le visiteur', async () => {
  const { page } = await ouvrir(1280)
  await page.clock.setFixedTime(Date.now() + 90 * 864e5)
  await page.goto(`${base}/#gpu=GeForce+RTX+3070`)
  await page.getByText(/Le dernier relevé de prix date du/).waitFor()
  await page.close()
})
