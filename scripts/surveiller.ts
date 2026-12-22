// Vérifie que le site en ligne répond et sert des prix récents.
// Usage : npm run surveiller [-- --alertes fichier.md]
// Ne fait rien tant que l'adresse publique est vide dans lib/site.ts.
import fs from 'node:fs'
import { SITE } from '../lib/site'
import type { Marche } from '../lib/types'

if (!SITE.surveille) {
  console.log('Adresse publique absente de lib/site.ts : rien à surveiller.')
  process.exit()
}

async function lire(chemin: string): Promise<string> {
  for (let essai = 0; ; essai++) {
    try {
      const r = await fetch(SITE.surveille + chemin, { signal: AbortSignal.timeout(20_000) })
      if (!r.ok) throw new Error(`réponse ${r.status}`)
      return await r.text()
    } catch (e) {
      if (essai === 2) throw new Error(`${chemin} ne répond pas (${e instanceof Error ? e.message : e}).`)
      await new Promise((r) => setTimeout(r, 10_000))
    }
  }
}

const problemes: string[] = []
const controler = (chemin: string, verifier: (texte: string) => string | false) =>
  lire(chemin).then((t) => { const p = verifier(t); if (p) problemes.push(p) }, (e: Error) => problemes.push(e.message))

await Promise.all([
  controler('/', (t) => !t.includes('Combien vaut ton PC') && "La page d'accueil a un contenu inattendu."),
  controler('/cotes/', (t) => !t.includes('RTX 3070') && 'La page des prix a un contenu inattendu.'),
  ...['cpu', 'cm', 'gpu', 'boitier'].map((f) => controler(`/donnees/${f}.json`, (t) => !(JSON.parse(t).length > 100) && `Le catalogue ${f} est vide.`)),
  controler('/donnees/marche.json', (t) => {
    const age = Math.round((Date.now() - Date.parse((JSON.parse(t) as Marche).composants.maj)) / 864e5)
    return age > 4 && `Les prix en ligne datent de ${age} jours : le site n'est plus reconstruit. Regarde les déploiements dans Cloudflare.`
  }),
])

const texte = problemes.map((p) => `- Site en ligne : ${p}\n`).join('')
console.log(texte || 'Le site répond et ses prix sont récents.')
const i = process.argv.indexOf('--alertes')
if (i > 0) fs.appendFileSync(process.argv[i + 1], texte)
