import type { Metadata } from 'next'
import Link from 'next/link'
import { FIABILITE, jour, plage } from '@/components/commun'
import { enFourchette } from '@/lib/estimation'
import { FICHES } from '@/lib/fiches'
import { MARCHE, valeur } from '@/lib/prix'

export const metadata: Metadata = {
  title: "Prix des composants PC d'occasion | RigMarket",
  description: "Prix de revente des cartes graphiques et processeurs d'occasion, mis à jour chaque jour avec leurs sources.",
  alternates: { canonical: '/cotes/' },
}

export default function Cotes() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-extrabold tracking-tight">Prix des composants d&apos;occasion</h1>
      <p className="mt-2 text-slate-600">Prix de vente estimés entre particuliers, relevés le {jour(MARCHE.composants.maj)}.</p>
      {(['gpu', 'cpu'] as const).map((type) => (
        <section key={type} className="carte mt-8" aria-labelledby={`t-${type}`}>
          <h2 id={`t-${type}`} className="text-xl font-bold">{type === 'gpu' ? 'Cartes graphiques' : 'Processeurs'}</h2>
          <table className="mt-3 w-full text-left">
            <thead className="text-sm text-slate-600"><tr><th className="py-2 font-semibold">Modèle</th><th className="hidden py-2 font-semibold sm:table-cell">Fiabilité</th><th className="py-2 text-right font-semibold">Prix</th></tr></thead>
            <tbody className="divide-y divide-slate-200 border-t border-slate-200">
              {FICHES.filter((f) => f.type === type).map((f) => ({ ...f, v: valeur(type, f.nom)! })).sort((a, b) => b.v.centre - a.v.centre).map(({ nom, slug, v }) => (
                <tr key={slug}>
                  <td className="py-2.5 pr-3"><Link prefetch={false} className="lien" href={`/cotes/${slug}/`}>{nom}</Link></td>
                  <td className={`hidden py-2.5 text-sm sm:table-cell ${FIABILITE[v.fiabilite].classe}`}>{FIABILITE[v.fiabilite].nom.replace('Fiabilité ', '')}</td>
                  <td className="py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">{plage(enFourchette(v))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  )
}
