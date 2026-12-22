'use client'

import { useState } from 'react'
import { inventaire, lire, lireRendu, type Lecture } from '@/lib/lecture'
import type { Catalogue, Pc } from '@/lib/types'

type Mode = 'annonce' | 'pc'
const EXEMPLE_ANNONCE = 'PC gamer RTX 3070, Ryzen 5 5600X\n32 Go DDR4, SSD 1 To\n850 €'

/** Carte graphique telle que le navigateur la nomme. Null si l'information est bloquée. */
function renduGraphique(): string | null {
  const gl = document.createElement('canvas').getContext('webgl')
  if (!gl) return null
  const extension = gl.getExtension('WEBGL_debug_renderer_info')
  const rendu = extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return typeof rendu === 'string' ? rendu : null
}

const RAISONS = {
  masque: 'Ce navigateur cache le modèle exact de la carte graphique. Choisis-la dans la liste, ou ouvre cette page dans Chrome ou Edge.',
  portable: 'Cet ordinateur est un portable. Le site n\'estime que les PC fixes, dont les pièces se vendent séparément.',
  inconnu: 'Aucune carte graphique séparée n\'est reconnue. Ouvre cette page sur le PC à estimer, ou choisis la carte dans la liste.',
}
const enListe = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)}` : l[0])
const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

type Compte = { texte: string; doutes: string[]; alerte?: boolean }

/** Remplit le formulaire depuis une annonce collée ou depuis l'ordinateur du visiteur. */
export function Remplir({ catalogue, pc, onRemplir }: { catalogue: Catalogue; pc: Pc; onRemplir: (pc: Pc) => void }) {
  const [mode, setMode] = useState<Mode | null>(null)
  const [texte, setTexte] = useState('')
  const [compte, setCompte] = useState<Compte | null>(null)
  const [avant, setAvant] = useState<Pc | null>(null)
  /** Une fois le texte lu, le formulaire se replie pour laisser voir le résultat. */
  const [replie, setReplie] = useState(false)

  const appliquer = (suivant: Pc, compte: Compte) => { setAvant(pc); onRemplir(suivant); setCompte(compte) }

  const detecter = () => {
    const rendu = renduGraphique()
    const { gpu, doutes, raison } = rendu ? lireRendu(rendu, catalogue.gpu) : { gpu: undefined, doutes: [], raison: 'masque' as const }
    if (gpu) appliquer({ ...pc, gpu }, { texte: `Carte graphique détectée : ${gpu.nom}.`, doutes })
    else setCompte({ texte: RAISONS[raison ?? 'inconnu'], doutes: [], alerte: true })
  }
  const ouvrir = (m: Mode) => {
    setTexte('')
    setCompte(null)
    setAvant(null)
    setReplie(false)
    setMode(mode === m ? null : m)
    if (m === 'pc' && mode !== 'pc') detecter()
  }

  const analyser = () => {
    const lecture: Lecture = lire(texte, catalogue)
    const { trouvees } = inventaire(lecture.pc)
    if (!trouvees.length) { setCompte({ texte: 'Aucune pièce reconnue dans ce texte. Vérifie qu\'il contient les noms des composants.', doutes: [], alerte: true }); return }
    if (lecture.portable) { setCompte({ texte: 'Ce texte décrit un PC portable. Le site n\'estime que les PC fixes, dont les pièces se vendent séparément.', doutes: [], alerte: true }); return }
    // Une annonce remplace tout. La fiche Windows complète ce qui est déjà rempli.
    const suivant = mode === 'pc' ? { ...pc, ...lecture.pc } : lecture.pc
    const { absentes } = inventaire(suivant)
    appliquer(suivant, {
      texte: `${majuscule(enListe(trouvees))} ${trouvees.length > 1 ? 'trouvés' : `trouvé${/^(carte|mémoire|alimentation)/.test(trouvees[0]) ? 'e' : ''}`}.${absentes.length ? ` À compléter si tu les connais : ${enListe(absentes)}.` : ''}`,
      doutes: lecture.doutes,
    })
    setTexte('')
    setReplie(true)
  }

  return (
    <div className="mb-6">
      <div className="grid grid-cols-2 gap-3">
        {([['annonce', 'Coller une annonce'], ['pc', 'Détecter ce PC']] as const).map(([m, nom]) => (
          <button key={m} type="button" aria-expanded={mode === m} onClick={() => ouvrir(m)}
            className={`min-h-11 rounded-lg border px-1 text-sm font-semibold ${mode === m ? 'border-indigo-600 bg-indigo-50 text-indigo-900' : 'border-slate-300 hover:bg-slate-50'}`}>{nom}</button>
        ))}
      </div>
      {mode && (
        <div className="mt-3 rounded-lg bg-slate-50 p-4 text-sm">
          {compte && (
            <div role="status" className={replie ? '' : 'mb-4'}>
              <p className={compte.alerte ? 'text-amber-900' : 'font-semibold text-emerald-900'}>{compte.texte}</p>
              {compte.doutes.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5 text-amber-900">{compte.doutes.map((d) => <li key={d}>{d}</li>)}</ul>}
              <p className="mt-1 flex flex-wrap gap-x-5">
                {replie && <button type="button" className="lien min-h-11 lg:hidden" onClick={() => document.getElementById('t-valeur')?.scrollIntoView({ behavior: 'smooth' })}>Voir sa valeur</button>}
                {replie && <button type="button" className="lien min-h-11" onClick={() => { setReplie(false); setCompte(null); setAvant(null) }}>Lire un autre texte</button>}
                {avant && <button type="button" className="lien min-h-11" onClick={() => { onRemplir(avant); setAvant(null); setCompte(null); setReplie(false) }}>Annuler</button>}
              </p>
            </div>
          )}
          {!replie && (
            <>
              {mode === 'pc' && (
                <>
                  <p className="font-semibold">Pour le processeur, la carte mère et la mémoire :</p>
                  <ol className="mt-1 mb-3 list-decimal space-y-1 pl-5">
                    <li>Dans le menu Démarrer de Windows, ouvre « Informations système ».</li>
                    <li>Clique dans la partie droite, puis appuie sur Ctrl+A et Ctrl+C.</li>
                    <li>Colle le résultat ici.</li>
                  </ol>
                </>
              )}
              <label className="block font-semibold">
                <span className="mb-1.5 block">{mode === 'pc' ? 'Contenu d\'Informations système' : 'Texte de l\'annonce, titre et prix compris'}</span>
                <textarea className="champ min-h-28 font-normal" value={texte} onChange={(e) => setTexte(e.target.value)} placeholder={mode === 'annonce' ? EXEMPLE_ANNONCE : undefined} />
              </label>
              <button type="button" disabled={!texte.trim()} onClick={analyser}
                className="mt-3 min-h-11 rounded-lg bg-indigo-600 px-5 font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-300 disabled:text-slate-600">Remplir les pièces</button>
              <p className="mt-3 text-slate-600">Tout est lu dans ton navigateur. Rien n&apos;est envoyé.</p>
            </>
          )}
        </div>
      )}
    </div>
  )
}
