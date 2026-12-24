import type { Metadata } from 'next'
import Link from 'next/link'
import { jour, plage } from '@/components/commun'
import { Filtre } from '@/components/filtre'
import { ListePrix } from '@/components/liste-prix'
import { enFourchette } from '@/lib/estimation'
import { GUIDES, RANGS } from '@/lib/guides'
import { COTES, MARCHE, valeurAlim, valeurBoitier, valeurCm, valeurRam, valeurSsd, type Valeur } from '@/lib/prix'
import { NEUFS, VOISINS_CM } from '@/lib/reperes'

export const metadata: Metadata = {
  title: "Prix des composants PC d'occasion | RigMarket",
  description: "Prix de revente des cartes graphiques, processeurs, mémoire, SSD, cartes mères et alimentations d'occasion, mis à jour chaque jour avec leurs sources.",
  alternates: { canonical: '/cotes/' },
}

const CHIPSETS = [...new Set([...COTES.filter((c) => c.type === 'cm').map((c) => c.nom), ...Object.keys(VOISINS_CM)])]

export default function Cotes() {
  const listes: { titre: string; note?: React.ReactNode; lignes: [string, Valeur | null][] }[] = [
    { titre: 'Mémoire', note: <Link className="lien" href="/cotes/ram/">Évolution et conseils</Link>, lignes: ['DDR4', 'DDR5'].flatMap((t) => [16, 32].map((go): [string, Valeur | null] => [`${t} ${go} Go`, valeurRam(t, go)])) },
    { titre: 'SSD', lignes: ['NVMe', 'SATA'].flatMap((t) => [500, 1000, 2000].map((go): [string, Valeur | null] => [`${t} ${go >= 1000 ? `${go / 1000} To` : `${go} Go`}`, valeurSsd(t, go)])) },
    { titre: 'Cartes mères', note: 'Prix courant par chipset, tous modèles confondus. Les chipsets sans cote sont estimés d\'après un voisin.', lignes: CHIPSETS.map((c): [string, Valeur | null] => [c, valeurCm(c)]).sort((a, b) => b[1]!.centre - a[1]!.centre) },
    { titre: 'Alimentations et boîtiers', note: 'Personne ne publie de cote pour ces pièces : le site retient environ la moitié du prix neuf.', lignes: [...NEUFS.alim.map(([w]): [string, Valeur | null] => [`Alimentation ${w} W`, valeurAlim(w)]), ['Boîtier moyenne tour', valeurBoitier()]] },
  ]
  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-extrabold tracking-tight">Prix des composants d&apos;occasion</h1>
      <p className="mt-2 text-slate-600">Prix de vente estimés entre particuliers, relevés le {jour(MARCHE.composants.maj)}.</p>
      <Filtre />
      <nav className="mt-4" aria-labelledby="t-guides">
        <h2 id="t-guides" className="text-xl font-bold">Choisir selon son budget ou sa carte mère</h2>
        <ul className="mt-2 flex flex-wrap gap-x-5">{GUIDES.map((g) => <li key={g.slug}><Link prefetch={false} className="lien inline-block py-1.5" href={`/guides/${g.slug}/`}>{g.court}</Link></li>)}</ul>
      </nav>
      {(['gpu', 'cpu'] as const).map((type) => (
        <section key={type} data-bloc="" className="carte mt-8" aria-labelledby={`t-${type}`}>
          <h2 id={`t-${type}`} className="text-xl font-bold">{type === 'gpu' ? 'Cartes graphiques' : 'Processeurs'}</h2>
          <ListePrix rangs={RANGS.filter((r) => r.type === type).sort((a, b) => b.milieu - a.milieu)} />
        </section>
      ))}
      {listes.map(({ titre, note, lignes }) => (
        <section key={titre} data-bloc="" className="carte mt-8" aria-labelledby={`t-${titre}`}>
          <h2 id={`t-${titre}`} className="text-xl font-bold">{titre}</h2>
          {note && <p className="mt-1 text-sm text-slate-600">{note}</p>}
          <table className="mt-3 w-full text-left">
            <thead className="text-sm text-slate-600"><tr><th className="py-2 font-semibold">Modèle</th><th className="py-2 text-right font-semibold">Prix</th></tr></thead>
            <tbody className="divide-y divide-slate-200 border-t border-slate-200">
              {lignes.map(([nom, v]) => v && <tr key={nom} data-nom={nom}><td className="py-2.5 pr-3">{nom}</td><td className="py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">{plage(enFourchette(v))}</td></tr>)}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  )
}
