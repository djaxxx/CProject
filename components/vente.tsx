'use client'

import { useState } from 'react'
import { juger, messageVendeur, prixDeVente, rediger, type Jugement } from '@/lib/annonce'
import type { Fourchette } from '@/lib/estimation'
import { inventaire } from '@/lib/lecture'
import type { Pc } from '@/lib/types'
import { euros } from './commun'

export const NIVEAUX: Record<Jugement['niveau'], { nom: string; classe: string }> = {
  suspect: { nom: 'Anormalement bas', classe: 'bg-rose-100 text-rose-900' },
  bon: { nom: 'Bon prix', classe: 'bg-emerald-100 text-emerald-900' },
  normal: { nom: 'Prix normal', classe: 'bg-emerald-100 text-emerald-900' },
  haut: { nom: 'Un peu cher', classe: 'bg-amber-100 text-amber-900' },
  cher: { nom: 'Trop cher', classe: 'bg-rose-100 text-rose-900' },
}

function detail({ niveau, ecart, offre }: Jugement): string {
  const e = euros(Math.abs(Math.round(ecart)))
  switch (niveau) {
    case 'suspect': return `${e} sous la fourchette. Demande pourquoi, essaie-le sur place et ne paie rien à l'avance.`
    case 'bon': return `${e} sous la fourchette. Vérifie l'état et essaie-le avant de payer.`
    case 'normal': return offre ? `Il est dans la fourchette. Tu peux proposer ${euros(offre)}.` : 'Il est dans le bas de la fourchette.'
    default: return `${e} au-dessus de la fourchette. Propose plutôt ${euros(offre!)}.`
  }
}

/** Prix demandé dans une annonce, situé par rapport à l'estimation. */
export function Avis({ pc, valeur, sansPrix, onPrix }: { pc: Pc; valeur: Pick<Fourchette, 'bas' | 'haut'>; sansPrix: string[]; onPrix: (prix?: number) => void }) {
  const jugement = pc.prix ? juger(pc.prix, valeur) : null
  const { trouvees, absentes } = inventaire(pc)
  // L'annonce d'une pièce seule n'a rien d'autre à compter.
  const oublis = trouvees.length > 1 ? [...new Set([...absentes, ...sansPrix])] : []
  return (
    <div className="mt-5 rounded-lg bg-slate-50 p-4">
      <label className="block text-sm font-semibold">
        <span className="mb-1.5 block">Prix demandé dans l&apos;annonce (€)</span>
        <input className="champ max-w-40 font-normal" inputMode="numeric" placeholder="850" value={pc.prix ?? ''}
          onChange={(e) => onPrix(Number(e.target.value.replace(/\D/g, '').slice(0, 5)) || undefined)} />
      </label>
      <div aria-live="polite">
        {jugement && (
          <>
            <p className="mt-3 flex flex-col items-start gap-1.5 sm:flex-row sm:gap-3">
              <span className={`shrink-0 rounded-md px-2 py-0.5 text-sm font-semibold ${NIVEAUX[jugement.niveau].classe}`}>{NIVEAUX[jugement.niveau].nom}</span>
              <span>{detail(jugement)}</span>
            </p>
            {oublis.length > 0 && <p className="mt-2 text-sm text-slate-600">Non compté dans la fourchette : {oublis.join(', ')}. Ce PC vaut donc un peu plus.</p>}
            <Message texte={messageVendeur(trouvees.length > 1 ? absentes : [], jugement.niveau === 'suspect' ? null : jugement.offre)} />
          </>
        )}
      </div>
    </div>
  )
}

function Message({ texte }: { texte: string }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer py-2 text-indigo-700 underline underline-offset-2">Voir le message à envoyer au vendeur</summary>
      <label className="mt-1 block font-semibold"><span className="mb-1.5 block">Message, à adapter</span><textarea key={texte} id="texte-message" className="champ min-h-64 font-normal" defaultValue={texte} /></label>
      <Copier key={texte} texte={() => (document.getElementById('texte-message') as HTMLTextAreaElement).value} nom="Copier le message" />
    </details>
  )
}

function Copier({ texte, nom }: { texte: () => string; nom: string }) {
  const [etat, setEtat] = useState<'non' | 'oui' | 'echec'>('non')
  const copier = () => navigator.clipboard.writeText(texte()).then(() => setEtat('oui'), () => setEtat('echec'))
  return (
    <button type="button" onClick={copier} onBlur={() => setEtat('non')} className="lien min-h-11 text-sm">
      {etat === 'oui' ? 'Copié' : etat === 'echec' ? 'Copie bloquée, sélectionne le texte' : nom}
    </button>
  )
}

/** Titre, texte et prix conseillés pour vendre ce PC. */
export function Annonce({ pc, valeur }: { pc: Pc; valeur: Pick<Fourchette, 'bas' | 'haut'> }) {
  const { affiche, plancher } = prixDeVente(valeur)
  const { titre, texte } = rediger(pc, affiche)
  return (
    <section className="carte" aria-labelledby="t-vente">
      <h2 id="t-vente" className="text-xl font-bold">Le vendre</h2>
      <p className="mt-2">Affiche <strong>{euros(affiche)}</strong> pour garder une marge de négociation, et évite de descendre sous <strong>{euros(plancher)}</strong>.</p>
      <details className="mt-3">
        <summary className="cursor-pointer py-2 text-indigo-700 underline underline-offset-2">Voir l&apos;annonce prête à publier</summary>
        <div className="mt-2 text-sm">
          <label className="block font-semibold"><span className="mb-1.5 block">Titre</span><input readOnly className="champ font-normal" value={titre} /></label>
          <Copier key={titre} texte={() => titre} nom="Copier le titre" />
          {/* La clé remet le texte à jour quand le PC change. Entre-temps, le visiteur peut le modifier. */}
          <label className="mt-2 block font-semibold"><span className="mb-1.5 block">Description, à compléter entre crochets</span><textarea key={texte} id="texte-annonce" className="champ min-h-96 font-normal" defaultValue={texte} /></label>
          <Copier key={texte} texte={() => (document.getElementById('texte-annonce') as HTMLTextAreaElement).value} nom="Copier la description" />
        </div>
      </details>
    </section>
  )
}
