'use client'

import { useMemo } from 'react'
import { comparer, type Gardee } from '@/lib/annonces'
import type { Catalogue } from '@/lib/types'
import { euros, plage } from './commun'
import { NIVEAUX } from './vente'

/** PC gardés par le visiteur, la meilleure affaire en premier. */
export function MesAnnonces({ liste, catalogue, onOuvrir, onChange }: {
  liste: Gardee[]; catalogue: Catalogue; onOuvrir: (adresse: string) => void; onChange: (liste: Gardee[]) => void
}) {
  const lignes = useMemo(() => comparer(liste, catalogue), [liste, catalogue])
  // Un prix anormalement bas n'est pas une bonne affaire tant que le PC n'a pas été vu.
  const notees = lignes.filter((l) => l.jugement && l.jugement.niveau !== 'suspect')
  const meilleure = notees.length > 1 ? notees[0].adresse : null
  return (
    <section id="comparaison" className="carte" aria-labelledby="t-comparaison">
      <div className="flex items-center justify-between gap-4">
        <h2 id="t-comparaison" className="text-xl font-bold">Comparaison</h2>
        {liste.length > 1 && <button type="button" className="lien min-h-11 text-sm" onClick={() => onChange([])}>Tout retirer</button>}
      </div>
      <p className="mt-1 text-sm text-slate-600">{liste.length > 1 ? 'La moins chère pour ce qu\'elle vaut passe devant. ' : 'Colle une autre annonce et garde-la pour comparer. '}Cette liste reste dans ton navigateur.</p>
      <ul className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
        {lignes.map((l) => (
          <li key={l.adresse} className="pt-4 pb-2 last:pb-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <input aria-label="Nom de cette annonce" className="-mx-2 min-h-10 min-w-0 flex-1 basis-56 rounded-md border border-transparent bg-transparent px-2 font-semibold text-ellipsis hover:border-slate-300 focus:border-slate-300"
                value={l.nom} maxLength={80} onChange={(e) => onChange(liste.map((g) => (g.adresse === l.adresse ? { ...g, nom: e.target.value } : g)))} />
              {l.jugement && <span className={`shrink-0 rounded-md px-2 py-0.5 text-sm font-semibold ${NIVEAUX[l.jugement.niveau].classe}`}>{l.adresse === meilleure ? 'Meilleure affaire' : NIVEAUX[l.jugement.niveau].nom}</span>}
            </div>
            <p className="tabular-nums">{l.prix ? <><strong>{euros(l.prix)}</strong> demandés, vaut {plage(l.valeur)}</> : <>Vaut {plage(l.valeur)}, prix demandé inconnu</>}</p>
            {l.absentes.length > 0 && <p className="mt-0.5 text-sm text-slate-600">Non compté : {l.absentes.join(', ')}</p>}
            <p className="mt-1 flex gap-5 text-sm">
              <button type="button" className="lien min-h-11" onClick={() => onOuvrir(l.adresse)}>Ouvrir</button>
              <button type="button" className="lien min-h-11" aria-label={`Retirer ${l.nom}`} onClick={() => onChange(liste.filter((g) => g.adresse !== l.adresse))}>Retirer</button>
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
