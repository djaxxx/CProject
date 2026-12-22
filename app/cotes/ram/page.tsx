import type { Metadata } from 'next'
import Link from 'next/link'
import { Courbe, euros, jour, Origine, plage } from '@/components/commun'
import { Ariane } from '@/components/liste-prix'
import { Marchands, Publicite } from '@/components/marchands'
import { enFourchette, historique } from '@/lib/estimation'
import { MARCHE, valeurRam } from '@/lib/prix'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: "Prix de la RAM d'occasion, DDR4 et DDR5 | RigMarket",
  description: "Combien vaut une barrette de RAM d'occasion : prix du jour en DDR4 et DDR5, de 8 à 64 Go, et évolution depuis août 2026.",
  alternates: { canonical: '/cotes/ram/' },
}

export default function Ram() {
  return (
    <article className="max-w-2xl space-y-6">
      <div>
        <Ariane base={SITE.url} page="Prix de la RAM d'occasion" chemin="/cotes/ram/" />
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Prix de la RAM d&apos;occasion</h1>
        <p className="mt-3 text-slate-700">Prix entre particuliers, mis à jour avec le marché du neuf le {jour(MARCHE.memoire.maj)}.</p>
      </div>
      <Publicite />
      {(['DDR4', 'DDR5'] as const).map((type) => {
        const v = valeurRam(type, 32)!
        return (
          <section key={type} className="carte" aria-labelledby={`t-${type}`}>
            <h2 id={`t-${type}`} className="text-xl font-bold">{type}, environ {euros(v.centre / 32)} par Go</h2>
            <table className="mt-3 w-full text-left">
              <thead className="text-sm text-slate-600"><tr><th className="py-2 font-semibold">Capacité totale</th><th className="py-2 text-right font-semibold">Prix</th></tr></thead>
              <tbody className="divide-y divide-slate-200 border-t border-slate-200">
                {[8, 16, 32, 64].map((go) => <tr key={go}><td className="py-2.5">{go} Go</td><td className="py-2.5 text-right font-semibold tabular-nums">{plage(enFourchette(valeurRam(type, go)!))}</td></tr>)}
              </tbody>
            </table>
            <div className="mt-6"><Courbe titre={`${type} 32 Go`} points={historique([{ piece: 'ram', nom: `${type} 32 Go`, valeur: enFourchette(v) }])} /></div>
            <div className="mt-5 text-sm"><Origine valeur={v} /></div>
            <Marchands nom={`RAM ${type} 32 Go`} origine="cotes-ram" className="mt-3" />
          </section>
        )
      })}
      <section className="carte" aria-labelledby="t-conseils">
        <h2 id="t-conseils" className="text-xl font-bold">À savoir</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-700">
          <li>La DDR4 et la DDR5 n&apos;ont pas la même encoche. C&apos;est la carte mère qui impose le type.</li>
          <li>Deux barrettes identiques vont plus vite qu&apos;une seule. Un kit complet se revend mieux que des barrettes dépareillées.</li>
          <li>La mémoire de PC portable, dite SO-DIMM, ne se monte pas dans un PC fixe.</li>
          <li>Avant d&apos;acheter, demande une capture de la capacité et de la fréquence affichées par Windows.</li>
        </ul>
        <p className="mt-4"><Link href="/" className="lien">Estimer un PC complet</Link></p>
      </section>
    </article>
  )
}
