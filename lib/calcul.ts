export function mediane(valeurs: number[]): number {
  const v = [...valeurs].sort((a, b) => a - b)
  const m = Math.floor(v.length / 2)
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}

const rang = (mois: string) => Number(mois.slice(0, 4)) * 12 + Number(mois.slice(5, 7))
/** Nombre de mois entre deux clés « AAAA-MM ». */
export const moisEntre = (debut: string, fin: string) => rang(fin) - rang(debut)
