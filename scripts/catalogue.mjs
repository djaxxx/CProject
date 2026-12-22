// Réduit BuildCores OpenDB aux seuls champs utiles à la compatibilité.
// Usage : npm run catalogue -- <dossier open-db>
// IMPORTANT : utiliser une version antérieure à octobre 2026 (licence ODC-By).
// Les versions suivantes sont sous CC BY-NC-SA et interdisent l'usage commercial.
import fs from 'node:fs'
import path from 'node:path'

const source = process.argv[2]
if (!source) throw new Error('Indique le dossier open-db en argument.')

const lire = (categorie) =>
  fs.readdirSync(path.join(source, categorie)).filter((f) => f.endsWith('.json')).sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(source, categorie, f), 'utf8')))
const nombre = (v) => (typeof v === 'number' && v > 0 ? v : null)
const nom = (x) => x.metadata?.name?.replace(/[™®]/g, '').replace(/\s+/g, ' ').trim()
const trier = (liste) => liste.sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { numeric: true }))
const ecrire = (fichier, liste) => {
  fs.writeFileSync(path.join('public/donnees', fichier), JSON.stringify(liste))
  console.log(fichier, liste.length)
}

/** Fusionne les fiches de même nom : la première valeur connue l'emporte. */
function uniques(liste) {
  const parNom = new Map()
  for (const x of liste.filter((x) => x.nom)) {
    const deja = parNom.get(x.nom)
    if (!deja) { parNom.set(x.nom, x); continue }
    for (const [cle, v] of Object.entries(x))
      if (deja[cle] == null || (Array.isArray(deja[cle]) && !deja[cle].length)) deja[cle] = v
  }
  return trier([...parNom.values()])
}

/** « Intel Core i7 7700T 2.9 GHz 4-Core LGA1151 OEM/Tray » devient « Intel Core i7-7700T ». */
const nomCpu = (x) => nom(x)
  ?.replace(/\s*\(?OEM ?\/ ?Tray\)?/i, '')
  .replace(/ \d+(\.\d+)? GHz.*$/, '')
  .replace(/\b(i[3579]) (?=\d)/, '$1-')
  .replace(/^AMD (FX|A\d+|A \d+) \1\b/, 'AMD $1')
  .trim()

ecrire('cpu.json', uniques(lire('CPU').map((x) => ({
  nom: nomCpu(x), socket: x.socket ?? null, tdp: nombre(x.specifications?.tdp),
  ram: x.specifications?.memory?.types ?? [], arch: x.microarchitecture ?? null,
}))))

ecrire('cm.json', uniques(lire('Motherboard').map((x) => ({
  nom: nom(x), socket: x.socket ?? null, ram: x.memory?.ram_type ?? null, format: x.form_factor ?? null,
  chipset: x.chipset?.replace(/^(AMD|Intel) /, '') ?? null, ramMax: nombre(x.memory?.max),
}))))

ecrire('boitier.json', uniques(lire('PCCase').map((x) => ({
  nom: nom(x), longueurGpu: nombre(x.max_video_card_length), formats: x.supported_motherboard_form_factors ?? [],
}))))

// Cartes graphiques : une entrée par puce et par quantité de mémoire, avec la plage de longueurs du commerce.
const puces = new Map()
for (const x of lire('GPU')) {
  const puce = x.chipset?.replace(/ LHR$/, '').replace(/ \d+ GB$/, '').trim()
  if (!puce) continue
  if (!puces.has(puce)) puces.set(puce, new Map())
  const variantes = puces.get(puce)
  const memoire = nombre(x.memory)
  if (!variantes.has(memoire)) variantes.set(memoire, { n: 0, tdps: [], longueurs: [] })
  const v = variantes.get(memoire)
  v.n++
  if (nombre(x.tdp)) v.tdps.push(x.tdp)
  if (nombre(x.length)) v.longueurs.push(x.length)
}
const mediane = (l) => (l.length ? l.sort((a, b) => a - b)[Math.floor(l.length / 2)] : null)
ecrire('gpu.json', trier([...puces].flatMap(([puce, variantes]) => {
  // Une quantité de mémoire vue une seule fois à côté d'autres est le plus souvent une erreur de saisie.
  let gardees = [...variantes].filter(([m, v]) => m && v.n > 1)
  if (!gardees.length) gardees = [[...variantes].sort((a, b) => b[1].n - a[1].n)[0]]
  return gardees.map(([memoire, v]) => ({
    nom: gardees.length > 1 ? `${puce} ${memoire} Go` : puce, memoire, tdp: mediane(v.tdps),
    longueurMin: v.longueurs.length ? Math.floor(Math.min(...v.longueurs)) : null,
    longueurMax: v.longueurs.length ? Math.ceil(Math.max(...v.longueurs)) : null,
  }))
})))
