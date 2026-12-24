import Link from 'next/link'
import type { Rang } from '@/lib/guides'
import { FIABILITE, plage } from './commun'
import { LienEbay } from './marchands'

/** Liste de modèles avec leur prix. `origine` ajoute un lien d'achat, `reference` une colonne de rendu 3D. */
export function ListePrix({ rangs, memoire, reference, origine, nom = 'Modèle' }: {
  rangs: Rang[]; memoire?: Map<string, number | null>; reference?: string; origine?: string; nom?: string
}) {
  return (
    <table className="mt-3 w-full text-left">
      <thead className="text-sm text-slate-600">
        <tr>
          <th className="py-2 font-semibold">{nom}</th>
          {memoire && <th className="hidden py-2 pr-4 text-right font-semibold sm:table-cell">Mémoire</th>}
          {reference && <th className="py-2 pr-4 text-right font-semibold" title={`Vitesse de rendu 3D dans Blender, ${reference} = 100`}>Rendu 3D</th>}
          {!reference && <th className="hidden py-2 font-semibold sm:table-cell">Fiabilité</th>}
          <th className="py-2 text-right font-semibold">Prix</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-200 border-t border-slate-200">
        {rangs.map((r) => {
          const f = FIABILITE[r.prix.estimation!.fiabilite]
          return (
            <tr key={r.slug} data-nom={r.nom}>
              <td className="py-2.5 pr-3">
                <Link prefetch={false} className="lien" href={`/cotes/${r.slug}/`}>{r.nom}</Link>
                {origine && <span className="mt-0.5 block text-sm"><LienEbay nom={r.nom} origine={origine}>Voir sur eBay</LienEbay></span>}
              </td>
              {memoire && <td className="hidden py-2.5 pr-4 text-right whitespace-nowrap tabular-nums sm:table-cell">{memoire.get(r.nom) ? `${memoire.get(r.nom)} Go` : ''}</td>}
              {reference && <td className="py-2.5 pr-4 text-right tabular-nums">{r.indice ?? ''}</td>}
              {!reference && <td className={`hidden py-2.5 text-sm sm:table-cell ${f.classe}`}>{f.nom.replace('Fiabilité ', '')}</td>}
              <td className="py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">{plage(r.prix)}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

/** Fil d'Ariane, visible et lisible par les moteurs de recherche. */
export function Ariane({ base, page, chemin }: { base: string; page: string; chemin: string }) {
  const donnees = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Tous les prix', item: `${base}/cotes/` },
      { '@type': 'ListItem', position: 2, name: page, item: base + chemin },
    ],
  }
  return (
    <>
      <Link href="/cotes/" className="lien text-sm">Tous les prix</Link>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(donnees).replace(/</g, '\\u003c') }} />
    </>
  )
}
