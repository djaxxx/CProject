'use client'

import { useId, useMemo, useState } from 'react'

const simplifier = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9+ ]/g, ' ')

type Props<T> = { label: string; exemple: string; liste: T[]; valeur?: T; onChange: (v?: T) => void }

/** Champ de recherche avec liste filtrée, utilisable au clavier. */
export function Recherche<T extends { nom: string }>({ label, exemple, liste, valeur, onChange }: Props<T>) {
  const id = useId()
  const [texte, setTexte] = useState<string | null>(null)
  const [actif, setActif] = useState(0)
  const index = useMemo(() => liste.map((x) => ({ x, cle: simplifier(x.nom), compact: simplifier(x.nom).replace(/ /g, '') })), [liste])

  const resultats = useMemo(() => {
    const mots = simplifier(texte ?? '').split(' ').filter(Boolean)
    if (!mots.length) return []
    return index.filter(({ cle, compact }) => mots.every((m) => cle.includes(m) || compact.includes(m)))
      .sort((a, b) => a.cle.length - b.cle.length).slice(0, 8).map(({ x }) => x)
  }, [index, texte])

  const ouvert = Boolean(texte?.trim())
  const choisir = (x: T) => { onChange(x); setTexte(null); setActif(0) }

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <input
        id={id} className="champ pr-10" type="text" autoComplete="off" placeholder={exemple}
        role="combobox" aria-expanded={ouvert} aria-controls={`${id}-liste`} aria-autocomplete="list"
        aria-activedescendant={ouvert && resultats[actif] ? `${id}-${actif}` : undefined}
        value={texte ?? valeur?.nom ?? ''}
        onChange={(e) => { setTexte(e.target.value); setActif(0); if (valeur) onChange(undefined) }}
        onBlur={() => setTexte((t) => (t?.trim() ? t : null))}
        onKeyDown={(e) => {
          if (!ouvert) return
          if (e.key === 'ArrowDown') { e.preventDefault(); setActif((i) => Math.min(i + 1, resultats.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActif((i) => Math.max(i - 1, 0)) }
          if (e.key === 'Enter' && resultats[actif]) { e.preventDefault(); choisir(resultats[actif]) }
          if (e.key === 'Escape') setTexte(null)
        }}
      />
      {(valeur || texte) && (
        <button type="button" aria-label={`Effacer : ${label}`} onClick={() => { onChange(undefined); setTexte(null) }}
          className="absolute right-0 bottom-0 grid size-11 place-items-center text-xl text-slate-500 hover:text-slate-900">×</button>
      )}
      {ouvert && (
        <ul id={`${id}-liste`} role="listbox" aria-label={label}
          className="absolute z-10 mt-1 max-h-80 w-full overflow-auto rounded-lg border border-slate-300 bg-white py-1 shadow-lg">
          {resultats.map((x, i) => (
            <li key={x.nom} id={`${id}-${i}`} role="option" aria-selected={i === actif}
              onMouseDown={(e) => { e.preventDefault(); choisir(x) }} onMouseEnter={() => setActif(i)}
              className={`cursor-pointer px-3 py-2.5 text-sm ${i === actif ? 'bg-indigo-50 text-indigo-900' : ''}`}>{x.nom}</li>
          ))}
          {!resultats.length && <li className="px-3 py-2.5 text-sm text-slate-600">Aucune pièce trouvée. Essaie juste le modèle.</li>}
        </ul>
      )}
    </div>
  )
}
