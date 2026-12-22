import { SOURCES, SOURCES_MARCHE, type Fiabilite, type Valeur } from '@/lib/prix'

export const euros = (n: number) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
export const plage = ({ bas, haut }: { bas: number; haut: number }) => (bas === haut ? euros(bas) : `${euros(bas)} à ${euros(haut)}`)
export const mois = (m: string, format: 'long' | 'short' = 'long') =>
  new Date(`${m}-15T12:00:00Z`).toLocaleDateString('fr-FR', { month: format, year: 'numeric', timeZone: 'UTC' })
export const jour = (j: string) => new Date(`${j}T12:00:00Z`).toLocaleDateString('fr-FR', { dateStyle: 'long', timeZone: 'UTC' })

export const FIABILITE: Record<Fiabilite, { nom: string; classe: string }> = {
  bonne: { nom: 'Fiabilité bonne', classe: 'text-emerald-800' },
  moyenne: { nom: 'Fiabilité moyenne', classe: 'text-slate-600' },
  faible: { nom: 'Fiabilité faible', classe: 'text-amber-800' },
}

export const sansMarque = (nom: string) => nom.replace(/^(GeForce|Radeon|AMD|Intel Core|Intel) /, '')

/** D'où vient l'estimation : les cotes citées, un calcul, ou le prix neuf. */
export function Origine({ valeur }: { valeur: Valeur }) {
  return (
    <>
      {valeur.deduit && <p>{valeur.deduit}</p>}
      {valeur.cotes.length > 0 ? (
        <>
          <p className="font-semibold">Cotes publiées utilisées</p>
          <ul className="mt-1 space-y-0.5">
            {valeur.cotes.map((c) => {
              const s = SOURCES[c.source]
              return <li key={`${c.source}-${c.mois}`}><span className="tabular-nums">{euros(c.prix)}</span> en {mois(c.mois)}, <a className="lien" href={s.url} target="_blank" rel="noopener noreferrer">{s.nom}</a> ({c.nature ?? s.nature})</li>
            })}
          </ul>
          {valeur.confirmee && <p className="mt-1">Prix confirmé par un calcul fait sans cette cote, d&apos;après des modèles comparables.</p>}
        </>
      ) : valeur.voisins ? (
        <p>Pas de cote publiée pour ce modèle. Prix calculé par RigMarket d&apos;après sa performance (<a className="lien" href={SOURCES_MARCHE.performances.url} target="_blank" rel="noopener noreferrer">{SOURCES_MARCHE.performances.nom}</a>) et le prix de modèles comparables : {valeur.voisins.map(sansMarque).join(', ')}.</p>
      ) : valeur.neuf && (
        <p>Aucune cote publiée retenue. Estimation tirée du prix neuf : {euros(valeur.neuf.prix)} en {mois(valeur.neuf.mois)} (<a className="lien" href={SOURCES_MARCHE.composants.url} target="_blank" rel="noopener noreferrer">{SOURCES_MARCHE.composants.nom}</a>).</p>
      )}
    </>
  )
}

/** Courbe d'une seule série mensuelle. Les valeurs sont aussi lisibles au clavier et par les lecteurs d'écran. */
export function Courbe({ titre, points }: { titre: string; points: { mois: string; valeur: number }[] }) {
  if (points.length < 2) return null
  const valeurs = points.map((p) => p.valeur)
  const [min, max] = [Math.min(...valeurs), Math.max(...valeurs)]
  const marge = Math.max((max - min) * 0.15, max * 0.02)
  const x = (i: number) => ((i + 0.5) / points.length) * 100
  const y = (v: number) => 100 - ((v - min + marge) / (max - min + 2 * marge)) * 100
  const variation = Math.round((points.at(-1)!.valeur / points[0].valeur - 1) * 100)
  return (
    <figure>
      <figcaption className="text-sm font-semibold">
        {titre} : {variation > 0 ? '+' : variation < 0 ? '−' : ''}{Math.abs(variation)} % depuis {mois(points[0].mois)}
      </figcaption>
      <div className="relative mt-6 h-24">
        <svg className="absolute inset-0 size-full text-indigo-600" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={points.map((p, i) => `${x(i)},${y(p.valeur)}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <ul className="absolute inset-0 flex">
          {points.map((p, i) => {
            const bout = i === 0 || i === points.length - 1
            return (
              <li key={p.mois} tabIndex={0} aria-label={`${mois(p.mois)} : ${euros(p.valeur)}`} className="group relative h-full flex-1 hover:bg-slate-900/5 focus-visible:bg-slate-900/5">
                <span className="absolute left-1/2 size-2.5 -translate-1/2 rounded-full bg-indigo-600 ring-2 ring-white" style={{ top: `${y(p.valeur)}%` }} />
                <span className={`absolute left-1/2 -translate-x-1/2 -translate-y-7 rounded bg-white/90 px-1 text-sm font-semibold whitespace-nowrap tabular-nums ${bout ? '' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'}`} style={{ top: `${y(p.valeur)}%` }}>{euros(p.valeur)}</span>
              </li>
            )
          })}
        </ul>
      </div>
      <div className="mt-1 flex text-center text-xs text-slate-600" aria-hidden="true">
        {points.map((p) => <span key={p.mois} className="flex-1">{mois(p.mois, 'short').replace(/ \d+$/, '')}</span>)}
      </div>
    </figure>
  )
}
