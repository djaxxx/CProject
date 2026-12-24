// Passe le site à une nouvelle adresse, une fois celle-ci vérifiée. Lancé par .github/workflows/bascule.yml.
// ADRESSE : adresse choisie à la main. Sinon COMPTE_RENDU : texte laissé par Cloudflare sur le dernier commit.
import fs from 'node:fs'
import { adresseCloudflare, changerSite, changerVercel, lireAdresse } from '../lib/bascule'
import { SITE } from '../lib/site'
import type { Marche } from '../lib/types'

const sortie = (nom: string, valeur: string) => { if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${nom}=${valeur}\n`) }

/** Le nouveau site doit être une copie récente de celui-ci. */
async function verifier(adresse: string): Promise<string | null> {
  try {
    const lire = async (chemin: string) => {
      const r = await fetch(adresse + chemin, { signal: AbortSignal.timeout(20_000), redirect: 'error' })
      if (!r.ok) throw new Error(`${chemin} répond ${r.status}`)
      return r.text()
    }
    if (!(await lire('/')).includes(SITE.titre)) return "l'accueil n'est pas celui de RigMarket"
    const marche: Marche = JSON.parse(await lire('/donnees/marche.json'))
    const age = (Date.now() - Date.parse(marche.composants.maj)) / 864e5
    return age < 5 ? null : 'les prix du nouveau site sont trop vieux'
  } catch (e) {
    return e instanceof Error ? e.message : String(e)
  }
}

const manuelle = process.env.ADRESSE?.trim()
// Sans adresse choisie à la main, seul le premier départ de Vercel est automatique.
const nouvelle = manuelle ? lireAdresse(manuelle) : SITE.url.endsWith('.vercel.app') ? adresseCloudflare(process.env.COMPTE_RENDU ?? '') : null

if (!nouvelle || nouvelle === SITE.url) {
  console.log(nouvelle ? 'Le site est déjà à cette adresse.' : 'Rien à basculer : pas de site Cloudflare, ou bascule déjà faite.')
} else {
  let probleme: string | null = null
  for (let i = 0; i < 8; i++) {
    if (i) await new Promise((r) => setTimeout(r, 30_000))
    probleme = await verifier(nouvelle)
    if (!probleme) break
    console.log(`Essai ${i + 1} : ${probleme}.`)
  }
  if (probleme) throw new Error(`${nouvelle} n'est pas prêt : ${probleme}.`)
  fs.writeFileSync('lib/site.ts', changerSite(fs.readFileSync('lib/site.ts', 'utf8'), SITE.url, nouvelle))
  fs.writeFileSync('vercel.json', changerVercel(fs.readFileSync('vercel.json', 'utf8'), nouvelle))
  console.log(`${SITE.url} devient ${nouvelle}.`)
  sortie('adresse', nouvelle)
}
