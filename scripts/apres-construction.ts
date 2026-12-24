// Dernière étape de `npm run build` : protège chaque page écrite dans out/.
import fs from 'node:fs'
import { proteger, securityTxt } from '../lib/securite'
import { SITE } from '../lib/site'

const pages = fs.readdirSync('out', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.html'))
if (pages.length < 100) throw new Error(`${pages.length} pages seulement dans out/ : construction incomplète.`)
for (const f of pages) fs.writeFileSync(`out/${f}`, proteger(fs.readFileSync(`out/${f}`, 'utf8')))
fs.mkdirSync('out/.well-known', { recursive: true })
fs.writeFileSync('out/.well-known/security.txt', securityTxt(SITE.contact, SITE.url))
console.log(`${pages.length} pages protégées.`)
