// Relève les prix du jour et met à jour public/donnees/marche.json.
// Usage : npm run prix [-- --alertes fichier.md]
// Une source en panne n'empêche pas l'autre d'être mise à jour, et n'efface jamais les anciens prix.
import fs from 'node:fs'
import { COTES } from '../lib/prix'
import { alertes, majComposants, majMemoire } from '../lib/maj'
import type { Marche } from '../lib/types'

const FICHIER = 'public/donnees/marche.json'
const SOURCES = {
  composants: 'https://labonneconfig.fr/indice-prix-gpu-cpu.csv',
  memoire: 'https://www.ramradar.fr/barometre-prix-ram/json',
}
const TAILLE_MAX = 2_000_000

async function telecharger(url: string): Promise<string> {
  let derniere: unknown
  for (let essai = 0; essai < 3; essai++) {
    if (essai) await new Promise((r) => setTimeout(r, 5000 * essai))
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; maj-prix/1.0)' }, signal: AbortSignal.timeout(30_000) })
      if (!r.ok) throw new Error(`réponse ${r.status}`)
      const texte = await r.text()
      if (texte.length > TAILLE_MAX) throw new Error('fichier anormalement gros')
      return texte
    } catch (e) { derniere = e }
  }
  throw new Error(`Source injoignable (${derniere instanceof Error ? derniere.message : derniere}).`)
}

const noms = (f: string) => (JSON.parse(fs.readFileSync(`public/donnees/${f}.json`, 'utf8')) as { nom: string }[]).map((x) => x.nom)
const avant: Marche = JSON.parse(fs.readFileSync(FICHIER, 'utf8'))
const marche: Marche = structuredClone(avant)
const aujourdhui = new Date().toISOString().slice(0, 10)
const erreurs: Partial<Record<keyof Marche, string>> = {}
const notes: string[] = []

await Promise.all([
  telecharger(SOURCES.composants).then((csv) => {
    const r = majComposants(avant.composants, csv, { gpu: noms('gpu'), cpu: noms('cpu') }, aujourdhui)
    marche.composants = r.donnees
    notes.push(...r.notes)
  }).catch((e: Error) => { erreurs.composants = e.message }),
  telecharger(SOURCES.memoire).then((json) => {
    marche.memoire = majMemoire(avant.memoire, json, aujourdhui).donnees
  }).catch((e: Error) => { erreurs.memoire = e.message }),
])

fs.writeFileSync(FICHIER, `${JSON.stringify(marche, null, 1)}\n`)

const derniereCote = COTES.map((c) => c.mois).sort().at(-1)!
const aSignaler = alertes(marche, derniereCote, aujourdhui, erreurs)
const i = process.argv.indexOf('--alertes')
if (i > 0) fs.writeFileSync(process.argv[i + 1], aSignaler.map((a) => `- ${a}\n`).join(''))

const rapport = [
  `## Relevé du ${aujourdhui}`,
  ...(['composants', 'memoire'] as const).map((s) => `- ${s} : ${erreurs[s] ? `échec, anciens prix conservés. ${erreurs[s]}` : 'à jour'}`),
  ...notes.map((n) => `- ${n}`),
].join('\n')
console.log(rapport)
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${rapport}\n`)
