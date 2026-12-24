// Vérifie que le site en ligne répond et sert des prix récents.
// Usage : npm run surveiller [-- --alertes fichier.md] [--essais 6]
import fs from 'node:fs'
import { SITE } from '../lib/site'
import type { Marche } from '../lib/types'

const option = (nom: string) => { const i = process.argv.indexOf(nom); return i > 0 ? process.argv[i + 1] : undefined }

type Controle = [chemin: string, verifier: (texte: string) => string | false]
const CONTROLES: Controle[] = [
  ['/', (t) => (!t.includes(SITE.titre) ? 'contenu inattendu' : !t.includes('Content-Security-Policy') && 'la règle de sécurité manque dans la page')],
  ['/cotes/', (t) => !t.includes('RTX 3070') && 'contenu inattendu'],
  ...['cpu', 'cm', 'gpu', 'boitier'].map((f): Controle => [`/donnees/${f}.json`, (t) => !(JSON.parse(t).length > 100) && 'catalogue vide']),
  ['/donnees/marche.json', (t) => {
    const age = Math.round((Date.now() - Date.parse((JSON.parse(t) as Marche).composants.maj)) / 864e5)
    return !(age <= 4) && `prix vieux de plus de 4 jours, le site n'est plus reconstruit. Regarde les déploiements chez l'hébergeur`
  }],
]

async function controler([chemin, verifier]: Controle): Promise<string | null> {
  try {
    const r = await fetch(SITE.url + chemin, { signal: AbortSignal.timeout(20_000) })
    const probleme = r.ok ? verifier(await r.text()) : r.status === 404 ? 'page introuvable' : r.status >= 500 ? 'panne chez l\'hébergeur' : 'accès refusé'
    return probleme ? `${chemin} : ${probleme}.` : null
  } catch (e) {
    // Le message d'erreur peut citer la réponse reçue : il ne doit pas finir dans un ticket public.
    return `${chemin} : ${e instanceof SyntaxError ? 'contenu illisible' : 'pas de réponse'}.`
  }
}

// Une mise en ligne peut être en cours : on réessaie avant de conclure.
const essais = Number(option('--essais') ?? 6)
let problemes: string[] = []
for (let i = 0; i < essais; i++) {
  if (i) await new Promise((r) => setTimeout(r, 30_000))
  problemes = (await Promise.all(CONTROLES.map(controler))).filter((p) => p !== null)
  if (!problemes.length) break
}

const texte = problemes.map((p) => `- Site en ligne, ${p}\n`).join('')
console.log(texte || `${SITE.url} répond et ses prix sont récents.`)
const fichier = option('--alertes')
if (fichier) fs.appendFileSync(fichier, texte)
