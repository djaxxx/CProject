'use client'

import { useEffect, useState } from 'react'
import { chercher, indexer } from '@/lib/recherche'

/**
 * Filtre les tableaux de la page, déjà écrits en HTML : la page reste entière sans JavaScript.
 * Les lignes portent `data-nom`, les blocs à cacher quand ils se vident portent `data-bloc`.
 */
export function Filtre() {
  const [texte, setTexte] = useState('')
  const [trouves, setTrouves] = useState<number | null>(null)
  useEffect(() => {
    const lignes = [...document.querySelectorAll<HTMLElement>('[data-nom]')]
    const gardees = texte.trim() ? new Set(chercher(indexer(lignes.map((l) => ({ nom: l.dataset.nom! }))), texte, Infinity).map((x) => x.nom)) : null
    for (const l of lignes) l.hidden = gardees !== null && !gardees.has(l.dataset.nom!)
    for (const b of document.querySelectorAll<HTMLElement>('[data-bloc]')) b.hidden = gardees !== null && !b.querySelector('[data-nom]:not([hidden])')
    setTrouves(gardees && lignes.filter((l) => !l.hidden).length)
  }, [texte])
  return (
    <div className="mt-6 max-w-md">
      <label className="block text-sm font-semibold">
        <span className="mb-1.5 block">Chercher un modèle</span>
        <input type="search" className="champ font-normal" placeholder="RTX 3070, B550, 650 W" autoComplete="off" value={texte} onChange={(e) => setTexte(e.target.value)} />
      </label>
      <p role="status" className="mt-1.5 min-h-5 text-sm text-slate-600">{trouves === null ? '' : trouves ? `${trouves} prix trouvé${trouves > 1 ? 's' : ''}` : 'Aucun modèle trouvé. Essaie sans la marque.'}</p>
    </div>
  )
}
