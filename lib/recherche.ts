const simplifier = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9+ ]/g, ' ').replace(/\s+/g, ' ').trim()

export type Entree<T> = { x: T; cle: string; compact: string; mots: string[] }
const indexConnus = new WeakMap<object, Entree<unknown>[]>()
/** L'index d'une même liste n'est calculé qu'une fois. */
export function indexer<T extends { nom: string }>(liste: T[]): Entree<T>[] {
  const connu = indexConnus.get(liste) as Entree<T>[] | undefined
  if (connu) return connu
  const index = liste.map((x) => { const cle = simplifier(x.nom); return { x, cle, compact: cle.replace(/ /g, ''), mots: cle.split(' ') } })
  indexConnus.set(liste, index)
  return index
}

/** Tous les mots doivent être présents. Les mots entiers passent d'abord, puis les débuts de mots, puis les noms courts. */
export function chercher<T>(index: Entree<T>[], texte: string, limite = 8): T[] {
  const mots = simplifier(texte).split(' ').filter(Boolean)
  if (!mots.length) return []
  const compact = mots.join('')
  return index.flatMap((e) => {
    if (!mots.every((m) => e.cle.includes(m) || e.compact.includes(m)) && !e.compact.includes(compact)) return []
    const points = mots.reduce((s, m) => s + (e.mots.includes(m) ? 3 : e.mots.some((n) => n.startsWith(m)) ? 2 : 0), 0)
    return [{ e, points }]
  }).sort((a, b) => b.points - a.points || a.e.cle.length - b.e.cle.length).slice(0, limite).map(({ e }) => e.x)
}
