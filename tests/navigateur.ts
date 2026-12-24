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
  res.writeHead(200, { ...ENTETES, 'Content-Type': TYPES[path.extname(f)] ?? 'application/octet-stream' }).end(fs.readFileSync(f))
})
/** En-têtes de sécurité envoyés sur toutes les pages en ligne. */
const ENTETES = Object.fromEntries(fs.readFileSync('public/_headers', 'utf8').split('\n\n')[0].split('\n').slice(1).map((l) => l.trim().split(/: (.*)/).slice(0, 2)))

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
    await valeur.getByRole('listitem').filter({ hasText: 'Meshify C' }).getByText('Fiabilité faible').waitFor()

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
    await autre.getByRole('button', { name: 'Tout effacer' }).waitFor()
    assert.match(await autre.getByRole('combobox', { name: 'Carte graphique' }).inputValue(), /RTX 3070/)
    await vierge.close()

    await page.getByRole('button', { name: 'Tout effacer' }).click()
    await valeur.getByText(/ajoute une première pièce/).waitFor()
    assert.deepEqual(erreurs, [])
    await page.close()
  })

  test(`coller une annonce, juger son prix, vendre : ${nom}`, async () => {
    const { page, erreurs } = await ouvrir(largeur)
    const section = (titre: string) => page.getByRole('region', { name: titre })
    await page.goto(base)
    await page.getByRole('button', { name: 'Coller une annonce' }).click()
    await page.getByRole('textbox', { name: /Texte de l'annonce/ }).fill('PC gamer\nCarte graphique : MSI RTX 3070 8 Go\nProcesseur : Ryzen 5 5600X\nCarte mère : MSI B550 Tomahawk\n2x16 Go DDR4\nSSD NVMe 1 To\nAlim 650W\nPrix : 2 500 €')
    await page.getByRole('button', { name: 'Remplir les pièces' }).click()
    await page.getByRole('status').getByText(/À compléter si tu les connais : boîtier/).waitFor()
    assert.match(await page.getByRole('combobox', { name: 'Carte mère' }).inputValue(), /B550 TOMAHAWK/)
    assert.equal(await page.getByRole('combobox', { name: 'Capacité SSD totale' }).inputValue(), '1000')

    const valeur = section('Sa valeur à la revente')
    await valeur.getByText('Trop cher').waitFor()
    await valeur.getByText(/Propose plutôt/).waitFor()
    await capturer(page, `${nom}-annonce`)
    assert.ok(await deborde(page) <= 0, 'débordement horizontal')
    assert.equal(await section('Le vendre').count(), 0)
    await valeur.getByRole('textbox', { name: /Prix demandé/ }).fill('20')
    await valeur.getByText('Anormalement bas').waitFor()

    // Un texte sans pièce ne vide rien.
    await page.getByRole('button', { name: 'Lire un autre texte' }).click()
    await page.getByRole('textbox', { name: /Texte de l'annonce/ }).fill('Bonjour, je vends un vélo')
    await page.getByRole('button', { name: 'Remplir les pièces' }).click()
    await page.getByText(/Aucune pièce reconnue/).waitFor()
    assert.match(await page.getByRole('combobox', { name: 'Processeur' }).inputValue(), /5600X/)

    // Message au vendeur, puis comparaison avec une seconde annonce.
    await valeur.getByRole('textbox', { name: /Prix demandé/ }).fill('2500')
    await valeur.getByText('Voir le message à envoyer au vendeur').click()
    assert.match(await valeur.getByRole('textbox', { name: /Message, à adapter/ }).inputValue(), /modèle exact du boîtier[\s\S]*je vous en propose \d+ €/)
    await valeur.getByRole('button', { name: 'Garder pour comparer' }).click()
    await valeur.getByRole('button', { name: 'Voir la comparaison' }).waitFor()
    await valeur.getByRole('textbox', { name: /Prix demandé/ }).fill('600')
    await valeur.getByRole('button', { name: 'Garder pour comparer' }).click()
    const comparaison = section('Comparaison')
    await comparaison.getByRole('listitem').first().getByText('Meilleure affaire').waitFor()
    assert.match(await comparaison.getByRole('listitem').first().innerText(), /600\s€ demandés/)
    await comparaison.getByRole('textbox').first().fill('Annonce de Lyon')
    await capturer(page, `${nom}-comparaison`)
    assert.ok(await deborde(page) <= 0, 'débordement horizontal')
    await page.reload()
    await comparaison.waitFor()
    assert.equal(await comparaison.getByRole('textbox').first().inputValue(), 'Annonce de Lyon')
    await comparaison.getByRole('button', { name: 'Ouvrir' }).last().click()
    await valeur.getByText('Trop cher').waitFor()
    await comparaison.getByRole('button', { name: 'Tout retirer' }).click()
    await comparaison.waitFor({ state: 'detached' })

    // Sur téléphone, le prix reste visible tant qu'il est plus bas dans la page.
    const barre = page.getByRole('button', { name: /^Sa valeur/ })
    await page.evaluate(() => scrollTo(0, 0))
    if (nom === 'mobile') { await barre.click(); await barre.waitFor({ state: 'detached' }) } else assert.equal(await barre.isVisible(), false)

    await valeur.getByRole('textbox', { name: /Prix demandé/ }).fill('')
    await section('Le vendre').getByText("Voir l'annonce prête à publier").click()
    assert.match(await section('Le vendre').getByRole('textbox', { name: 'Titre' }).inputValue(), /^PC gamer RTX 3070, Ryzen 5 5600X/)
    assert.match(await section('Le vendre').getByRole('textbox', { name: /Description/ }).inputValue(), /Carte mère : MSI MAG B550 TOMAHAWK/)
    await capturer(page, `${nom}-vente`)
    assert.ok(await deborde(page) <= 0, 'débordement horizontal')
    assert.deepEqual(erreurs, [])
    await page.close()
  })

  test(`pages de prix et mentions : ${nom}`, async () => {
    const { page, erreurs } = await ouvrir(largeur)
    await page.goto(`${base}/cotes/`)
    assert.ok(await page.getByRole('row').count() > 100)
    await capturer(page, `${nom}-cotes`)
    const filtre = page.getByRole('searchbox', { name: 'Chercher un modèle' })
    await filtre.fill('3070')
    await page.getByText('2 prix trouvés').waitFor()
    assert.equal(await page.getByRole('heading', { name: 'Processeurs', exact: true }).isVisible(), false)
    await filtre.fill('zzz')
    await page.getByText(/Aucun modèle trouvé/).waitFor()
    await filtre.fill('')
    await page.getByRole('heading', { name: 'Processeurs', exact: true }).waitFor()
    assert.ok(await deborde(page) <= 0)
    await page.getByRole('link', { name: 'AMD Ryzen 5 5600X', exact: true }).click()
    await page.getByRole('heading', { level: 1, name: /5600X/ }).waitFor()
    await page.getByText(/B550/).first().waitFor()
    await capturer(page, `${nom}-fiche`)
    assert.ok(await deborde(page) <= 0)
    await page.getByRole('link', { name: 'Estimer un PC avec cette pièce' }).click()
    await page.getByRole('button', { name: 'Tout effacer' }).waitFor()
    assert.match(await page.getByRole('combobox', { name: 'Processeur' }).inputValue(), /5600X/)
    await page.goto(`${base}/cotes/rtx-3070/`)
    await page.getByRole('link', { name: 'Adapter ces pièces à ton PC' }).click()
    await page.getByRole('region', { name: 'Sa valeur à la revente' }).getByText(/^SSD NVMe 1 To$/).waitFor()
    assert.match(await page.getByRole('combobox', { name: 'Carte mère' }).inputValue(), /^Carte mère B\d+/)
    await page.goto(`${base}/guides/`)
    await page.getByRole('link', { name: 'Vérifier le prix d\'une annonce' }).waitFor()
    await capturer(page, `${nom}-guides`)
    assert.ok(await deborde(page) <= 0)
    for (const chemin of ['/cotes/ram/', '/cotes/rtx-3070/', '/guides/carte-graphique-occasion-moins-de-300-euros/', '/guides/processeur-am4-occasion/']) {
      await page.goto(base + chemin)
      await page.getByRole('heading', { level: 1 }).waitFor()
      // Sans compte partenaire, aucun lien n'est rémunéré ni annoncé comme tel.
      assert.equal(await page.getByText(/publicité/i).count(), 0)
      assert.ok(await page.getByRole('link', { name: 'Voir sur eBay' }).count() >= 1, chemin)
      await capturer(page, `${nom}-${chemin.split('/').at(-2)}`)
      assert.ok(await deborde(page) <= 0, chemin)
    }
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

for (const [cas, rendu, attendu] of [
  ['reconnue', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 SUPER (0x00002783) Direct3D11 vs_5_0 ps_5_0, D3D11)', /Carte graphique détectée : GeForce RTX 4070 SUPER/],
  ['masquée par Firefox', 'ANGLE (NVIDIA, NVIDIA GeForce GTX 980 Direct3D11 vs_5_0 ps_5_0), or similar', /cache le modèle exact/],
] as const) {
  test(`détection de la carte graphique : ${cas}, puis fiche Windows`, async () => {
    const { page, erreurs } = await ouvrir(1280)
    // En texte : tsx ajouterait à une fonction un utilitaire absent de la page.
    await page.addInitScript({ content: `HTMLCanvasElement.prototype.getContext = () => ({
      RENDERER: 1, getParameter: () => ${JSON.stringify(rendu)},
      getExtension: (n) => (n === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 2 } : null),
    })` })
    await page.goto(base)
    await page.getByRole('button', { name: 'Détecter ce PC' }).click()
    await page.getByText(attendu).waitFor()
    await page.getByRole('textbox', { name: /Informations système/ }).fill('Processeur\tAMD Ryzen 7 7800X3D 8-Core Processor, 4201 MHz\nProduit de la carte de base\tB650 GAMING X AX\nMémoire physique (RAM) installée\t48,0 Go')
    await page.getByRole('button', { name: 'Remplir les pièces' }).click()
    await page.getByRole('status').getByText(/Processeur, carte mère et mémoire trouvés/).waitFor()
    assert.match(await page.getByRole('combobox', { name: 'Processeur' }).inputValue(), /7800X3D/)
    assert.equal(await page.getByRole('combobox', { name: 'Mémoire totale' }).inputValue(), '48')
    assert.equal(/4070 SUPER/.test(await page.getByRole('combobox', { name: 'Carte graphique' }).inputValue()), cas === 'reconnue')
    if (cas === 'reconnue') await capturer(page, 'ordinateur-detection')
    await page.getByRole('button', { name: /Annuler/ }).click()
    assert.equal(await page.getByRole('combobox', { name: 'Processeur' }).inputValue(), '')
    assert.deepEqual(erreurs, [])
    await page.close()
  })
}

test('un script injecté dans la page ne s\'exécute pas et rien ne part ailleurs', async () => {
  const { page } = await ouvrir(1280)
  await page.goto(base)
  const constat = await page.evaluate(async () => {
    const script = document.createElement('script')
    script.textContent = 'window.pirate = true'
    document.head.append(script)
    const image = document.createElement('div')
    image.innerHTML = '<img src="x" onerror="window.pirate = true">'
    document.body.append(image)
    const envoi = await fetch('https://exemple.invalid/', { mode: 'no-cors' }).then(() => 'parti', (e) => String(e))
    return { pirate: 'pirate' in window, envoi }
  })
  assert.equal(constat.pirate, false)
  assert.notEqual(constat.envoi, 'parti')
  const bloques: string[] = await page.evaluate(() => new Promise((r) => {
    const l: string[] = []
    document.addEventListener('securitypolicyviolation', (e) => { l.push(e.effectiveDirective); if (l.length === 2) r(l) })
    const s = document.createElement('script'); s.textContent = '1'; document.head.append(s)
    fetch('https://exemple.invalid/').catch(() => {})
  }))
  assert.deepEqual(bloques.sort(), ['connect-src', 'script-src-elem'])
  await page.close()
})
