// Ajoute à lib/cotes.json les cotes d'un ticket GitHub. Lancé par .github/workflows/cotes.yml.
// Usage : CORPS="…" npm run cotes -- --bilan fichier.md
import fs from 'node:fs'
import { ajouter, serialiser, type Fichier } from '../lib/cotes-maj'
import type { Catalogue } from '../lib/types'

const lire = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'))
const catalogue = Object.fromEntries(['cpu', 'cm', 'gpu', 'boitier'].map((f) => [f, lire(`public/donnees/${f}.json`)])) as unknown as Catalogue
const fichier: Fichier = lire('lib/cotes.json')
const { fichier: suivant, acceptees, refusees } = ajouter(process.env.CORPS ?? '', fichier, catalogue, new Date().toISOString().slice(0, 7))

if (acceptees.length) fs.writeFileSync('lib/cotes.json', serialiser(suivant))
const liste = (titre: string, l: string[]) => (l.length ? `${titre}\n\n${l.map((x) => `- ${x}`).join('\n')}\n\n` : '')
const bilan = liste('Cotes enregistrées :', acceptees) + liste('Lignes refusées :', refusees)
  + (refusees.length ? 'Corrige ces lignes en modifiant le ticket : il sera relu tout seul. Sinon, ferme-le.\n' : 'Le site sera à jour dans quelques minutes.\n')
console.log(bilan)
const i = process.argv.indexOf('--bilan')
if (i > 0) fs.writeFileSync(process.argv[i + 1], bilan)
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `acceptees=${acceptees.length}\nrefusees=${refusees.length}\n`)
