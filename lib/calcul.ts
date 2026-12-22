export function mediane(valeurs: number[]): number {
  const v = [...valeurs].sort((a, b) => a - b)
  const m = Math.floor(v.length / 2)
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}

const rang = (mois: string) => Number(mois.slice(0, 4)) * 12 + Number(mois.slice(5, 7))
/** Nombre de mois entre deux clés « AAAA-MM ». */
export const moisEntre = (debut: string, fin: string) => rang(fin) - rang(debut)

/** Équivalent de Map.groupBy, absent des navigateurs d'avant 2024. */
export function grouper<T, C>(liste: Iterable<T>, cle: (x: T) => C): Map<C, T[]> {
  const groupes = new Map<C, T[]>()
  for (const x of liste) {
    const c = cle(x)
    const deja = groupes.get(c)
    if (deja) deja.push(x)
    else groupes.set(c, [x])
  }
  return groupes
}
