// Réduit BuildCores OpenDB aux seuls champs utiles à la compatibilité.
// Usage : npm run catalogue -- <dossier open-db>
// IMPORTANT : utiliser une version antérieure à octobre 2026 (licence ODC-By).
// Les versions suivantes sont sous CC BY-NC-SA et interdisent l'usage commercial.
import fs from 'node:fs'
import path from 'node:path'

const source = process.argv[2]
if (!source) throw new Error('Indique le dossier open-db en argument.')

const lire = (categorie) =>
  fs.readdirSync(path.join(source, categorie)).filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(source, categorie, f), 'utf8')))
const nombre = (v) => (typeof v === 'number' && v > 0 ? v : null)
const nom = (x) => x.metadata?.name?.replace(/[™®]/g, '').replace(/\s+/g, ' ').trim()
const uniques = (liste) => [...new Map(liste.filter((x) => x.nom).map((x) => [x.nom, x])).values()]
  .sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { numeric: true }))
const ecrire = (fichier, liste) => {
  fs.writeFileSync(path.join('public/donnees', fichier), JSON.stringify(liste))
  console.log(fichier, liste.length)
}

ecrire('cpu.json', uniques(lire('CPU').filter((x) => !/OEM|Tray/i.test(nom(x) ?? '')).map((x) => ({
  nom: nom(x), socket: x.socket ?? null, tdp: nombre(x.specifications?.tdp), ram: x.specifications?.memory?.types ?? [],
}))))

ecrire('cm.json', uniques(lire('Motherboard').map((x) => ({
  nom: nom(x), socket: x.socket ?? null, ram: x.memory?.ram_type ?? null, format: x.form_factor ?? null,
}))))

ecrire('boitier.json', uniques(lire('PCCase').map((x) => ({
  nom: nom(x), longueurGpu: nombre(x.max_video_card_length), formats: x.supported_motherboard_form_factors ?? [],
}))))

// Cartes graphiques : une entrée par puce, avec la plage de longueurs des modèles du commerce.
const puces = new Map()
for (const x of lire('GPU')) {
  const puce = x.chipset?.replace(/ LHR$/, '').trim()
  if (!puce) continue
  const p = puces.get(puce) ?? { nom: puce, tdps: [], longueurs: [] }
  if (nombre(x.tdp)) p.tdps.push(x.tdp)
  if (nombre(x.length)) p.longueurs.push(x.length)
  puces.set(puce, p)
}
const mediane = (l) => l.length ? l.sort((a, b) => a - b)[Math.floor(l.length / 2)] : null
ecrire('gpu.json', uniques([...puces.values()].map(({ nom, tdps, longueurs }) => ({
  nom, tdp: mediane(tdps), longueurMin: longueurs.length ? Math.min(...longueurs) : null,
  longueurMax: longueurs.length ? Math.max(...longueurs) : null,
}))))
