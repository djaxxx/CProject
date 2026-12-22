import Link from 'next/link'
import { plage } from '@/components/commun'
import { Estimateur } from '@/components/estimateur'
import { GUIDES, RANGS } from '@/lib/guides'
import { PERFORMANCES } from '@/lib/modele'
import { SITE } from '@/lib/site'

/** Les modèles les plus mesurés par le public sont aussi les plus répandus. */
const repandus = (type: 'gpu' | 'cpu', n: number) => RANGS.filter((r) => r.type === type)
  .sort((a, b) => (PERFORMANCES[type][b.nom]?.[1] ?? 0) - (PERFORMANCES[type][a.nom]?.[1] ?? 0)).slice(0, n)

export default function Page() {
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{SITE.titre}</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        Colle une annonce ou indique les pièces. Tu sauras ce que vaut le PC, si le prix demandé est bon et quelles pièces d&apos;occasion iront dedans.
      </p>
      <Estimateur />
      <div className="mt-12 grid gap-x-10 gap-y-8 md:grid-cols-3">
        {([['Cartes graphiques courantes', repandus('gpu', 8)], ['Processeurs courants', repandus('cpu', 8)]] as const).map(([titre, rangs]) => (
          <section key={titre}>
            <h2 className="text-lg font-bold">{titre}</h2>
            <ul className="mt-2">{rangs.map((r) => (
              <li key={r.slug} className="flex justify-between gap-4 py-1.5"><Link prefetch={false} className="lien" href={`/cotes/${r.slug}/`}>{r.nom}</Link><span className="whitespace-nowrap text-slate-600 tabular-nums">{plage(r.prix)}</span></li>
            ))}</ul>
          </section>
        ))}
        <section>
          <h2 className="text-lg font-bold">Guides d&apos;achat</h2>
          <ul className="mt-2">
            {GUIDES.map((g) => <li key={g.slug} className="py-1.5"><Link prefetch={false} className="lien" href={`/guides/${g.slug}/`}>{g.court}</Link></li>)}
            <li className="py-1.5"><Link prefetch={false} className="lien" href="/cotes/ram/">Prix de la RAM</Link></li>
          </ul>
        </section>
      </div>
    </>
  )
}
