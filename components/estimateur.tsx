'use client'

import { useEffect, useMemo, useState } from 'react'
import { juger } from '@/lib/annonce'
import { garder, lireGardees, type Gardee } from '@/lib/annonces'
import { verifier, type Niveau } from '@/lib/compatibilite'
import { capacite, estimer, historique, lirePrix, manques, nomPiece, proposer, type Fourchette, type Ligne } from '@/lib/estimation'
import { cartesGeneriques, NOMS } from '@/lib/lecture'
import { lienLeboncoin, lienVendus } from '@/lib/marchands'
import { CAPACITES, CAPACITES_SSD, depuisAdresse, TYPES_RAM, TYPES_SSD, versAdresse } from '@/lib/partage'
import { slug } from '@/lib/fiches'
import { MARCHE } from '@/lib/prix'
import type { Catalogue, Pc, Piece } from '@/lib/types'
import { MesAnnonces } from './annonces'
import { allerA, Barre } from './barre'
import { Courbe, FIABILITE, jour, Origine, plage } from './commun'
import { Marchands, Publicite } from './marchands'
import { Recherche } from './recherche'
import { Remplir } from './remplir'
import { Annonce, Avis, NIVEAUX } from './vente'

const CLE = 'rigmarket'
const CLE_ANNONCES = 'rigmarket-annonces'
/** Le formulaire s'affiche tout de suite, le catalogue arrive ensuite. */
const VIDE: Catalogue = { cpu: [], cm: [], gpu: [], boitier: [] }
const EXEMPLE = '#cpu=AMD+Ryzen+5+5600X&gpu=GeForce+RTX+3070&ram=DDR4&go=32&ssd=NVMe&disque=1000&w=650'
/** Au-delà de ce délai sans relevé, le visiteur est prévenu. */
const JOURS_FRAIS = 15
const RELEVE = [MARCHE.composants.maj, MARCHE.memoire.maj].sort()[0]

const STYLE: Record<Niveau, { nom: string; classe: string }> = {
  incompatible: { nom: 'Incompatible', classe: 'bg-rose-100 text-rose-900' },
  attention: { nom: 'À vérifier', classe: 'bg-amber-100 text-amber-900' },
  ok: { nom: 'Compatible', classe: 'bg-emerald-100 text-emerald-900' },
}
const ORDRE: Niveau[] = ['incompatible', 'attention', 'ok']

async function charger(): Promise<Catalogue> {
  const [cpu, cm, gpu, boitier] = await Promise.all(['cpu', 'cm', 'gpu', 'boitier'].map(async (f) => {
    const r = await fetch(`/donnees/${f}.json`)
    if (!r.ok) throw new Error(f)
    return r.json()
  }))
  return { cpu, cm: [...cartesGeneriques(cm), ...cm], gpu, boitier }
}

export function Estimateur() {
  const [charge, setCatalogue] = useState<Catalogue | null>(null)
  const catalogue = charge ?? VIDE
  const [echec, setEchec] = useState(false)
  const [pc, setPc] = useState<Pc>({})
  const [saisies, setSaisies] = useState<Partial<Record<Piece, string>>>({})
  const [copie, setCopie] = useState<'non' | 'oui' | 'echec'>('non')
  const [gardees, setGardees] = useState<Gardee[]>([])

  useEffect(() => {
    charger().then((c) => {
      let sauvegarde = ''
      try {
        sauvegarde = localStorage.getItem(CLE) ?? ''
        setGardees(lireGardees(localStorage.getItem(CLE_ANNONCES)))
      } catch { /* stockage bloqué : on continue sans */ }
      // Un choix fait pendant le chargement passe avant le PC de la dernière visite.
      setPc((p) => (Object.values(p).some(Boolean) ? p : depuisAdresse(location.hash || sauvegarde, c)))
      setCatalogue(c)
    }).catch(() => setEchec(true))
  }, [])

  // Un lien partagé ouvert dans le même onglet ne recharge pas la page.
  useEffect(() => {
    if (!charge) return
    const lire = () => { setPc(depuisAdresse(location.hash, charge)); setSaisies({}) }
    addEventListener('hashchange', lire)
    return () => removeEventListener('hashchange', lire)
  }, [charge])

  useEffect(() => {
    if (!charge) return
    const adresse = versAdresse(pc)
    history.replaceState(null, '', adresse ? `#${adresse}` : location.pathname)
    try { localStorage.setItem(CLE, adresse) } catch { /* idem */ }
    setCopie('non')
  }, [pc, charge])

  const releves = useMemo(() => Object.fromEntries(Object.entries(saisies).map(([k, v]) => [k, lirePrix(v ?? '')])), [saisies])
  const estimation = useMemo(() => estimer(pc, releves), [pc, releves])
  const constats = useMemo(() => verifier(pc).sort((a, b) => ORDRE.indexOf(a.niveau) - ORDRE.indexOf(b.niveau)), [pc])

  if (echec) return <p role="alert" className="carte mt-8">Le catalogue n&apos;a pas pu être chargé. Recharge la page pour réessayer.</p>

  /** Changer une pièce rend caducs les prix relevés pour l'ancienne. */
  const modifier = (piece: Piece, changement: Partial<Pc>) => {
    setPc((p) => ({ ...p, ...changement }))
    setSaisies((s) => ({ ...s, [piece]: undefined }))
  }
  const remplacer = (suivant: Pc) => {
    // Un prix relevé ne reste valable que pour la même pièce.
    setSaisies((s) => Object.fromEntries(Object.entries(s).filter(([p]) => nomPiece(pc, p as Piece) === nomPiece(suivant, p as Piece))))
    setPc(suivant)
  }
  const vide = estimation.lignes.length === 0
  const perime = Date.now() - Date.parse(RELEVE) > JOURS_FRAIS * 864e5
  const partager = () => {
    // Sur téléphone, le menu du système propose directement les messageries.
    if (matchMedia('(pointer: coarse)').matches && navigator.share) navigator.share({ title: 'Combien vaut ce PC ?', url: location.href }).catch(() => {})
    else navigator.clipboard.writeText(location.href).then(() => setCopie('oui'), () => setCopie('echec'))
  }
  const enregistrer = (liste: Gardee[]) => {
    setGardees(liste)
    try { localStorage.setItem(CLE_ANNONCES, JSON.stringify(liste)) } catch { /* idem */ }
  }
  const dejaGardee = gardees.some((g) => g.adresse === versAdresse(pc))
  const jugement = pc.prix ? juger(pc.prix, estimation) : null

  return (
    <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <section className="carte" aria-labelledby="t-pc">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="t-pc" className="text-xl font-bold">Le PC</h2>
          {vide
            ? <button type="button" disabled={!charge} className="lien min-h-11 text-sm" onClick={() => setPc(depuisAdresse(EXEMPLE, catalogue))}>Voir un exemple</button>
            : <button type="button" className="lien min-h-11 text-sm" onClick={() => { setPc({}); setSaisies({}) }}>Tout effacer</button>}
        </div>
        <Remplir catalogue={catalogue} pc={pc} onRemplir={remplacer} />
        <div className="space-y-4">
          <Recherche label="Carte graphique" exemple="RTX 3070" liste={catalogue.gpu} valeur={pc.gpu} onChange={(gpu) => modifier('gpu', { gpu })} />
          <Recherche label="Processeur" exemple="Ryzen 5 5600X" liste={catalogue.cpu} valeur={pc.cpu} onChange={(cpu) => modifier('cpu', { cpu })} />
          <Recherche label="Carte mère" exemple="B550 Tomahawk, ou juste B550" liste={catalogue.cm} valeur={pc.cm} onChange={(cm) => modifier('cm', { cm })} />
          <div className="grid grid-cols-2 gap-3">
            <Choix label="Type de mémoire" valeur={pc.ramType} options={TYPES_RAM} onChange={(v) => modifier('ram', { ramType: v || undefined })} />
            <Choix label="Mémoire totale" valeur={pc.ramGo} options={avec(CAPACITES, pc.ramGo)} nom={(o) => `${o} Go`} onChange={(v) => modifier('ram', { ramGo: Number(v) || undefined })} />
            <Choix label="Type de SSD" valeur={pc.ssdType} options={TYPES_SSD} onChange={(v) => modifier('ssd', { ssdType: v || undefined })} />
            <Choix label="Capacité SSD totale" valeur={pc.ssdGo} options={avec(CAPACITES_SSD, pc.ssdGo)} nom={(o) => capacite(Number(o))} onChange={(v) => modifier('ssd', { ssdGo: Number(v) || undefined })} />
          </div>
          <Choix label="Alimentation" valeur={pc.alim} nom={(o) => `${o} W`} onChange={(v) => modifier('alim', { alim: Number(v) || undefined })}
            options={avec([400, 450, 500, 550, 600, 650, 700, 750, 850, 1000, 1200, 1500], pc.alim)} />
          <Recherche label="Boîtier" exemple="Meshify C" liste={catalogue.boitier} valeur={pc.boitier} onChange={(boitier) => modifier('boitier', { boitier })} />
        </div>
      </section>

      <div className="space-y-6">
        <section id="valeur" className="carte" aria-labelledby="t-valeur">
          <h2 id="t-valeur" className="text-xl font-bold">Sa valeur à la revente</h2>
          {vide ? <p className="mt-2 text-slate-600">Colle une annonce ou ajoute une première pièce pour voir le prix.</p> : (
            <>
              <div aria-live="polite">
                <p className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{estimation.haut > 0 ? plage(estimation) : 'Pas encore de prix'}</p>
                {estimation.sansPrix > 0 && (
                  <p className="mt-2 text-sm text-amber-900">
                    {estimation.sansPrix === 1 ? "1 pièce sans prix n'est pas comptée." : `${estimation.sansPrix} pièces sans prix ne sont pas comptées.`} Ajoute des prix d&apos;annonces ci-dessous.
                  </p>
                )}
              </div>
              {estimation.haut > 0 && <Avis pc={pc} valeur={estimation} sansPrix={estimation.lignes.filter((l) => !l.valeur).map((l) => NOMS[l.piece])} onPrix={(prix) => setPc((p) => ({ ...p, prix }))} />}
              <ul className="mt-5 divide-y divide-slate-200 border-t border-slate-200">
                {estimation.lignes.map((l) => (
                  <LigneValeur key={`${l.piece}-${l.nom}`} ligne={l} saisie={saisies[l.piece] ?? ''} onSaisie={(v) => setSaisies((s) => ({ ...s, [l.piece]: v }))} />
                ))}
              </ul>
              <div className="mt-5"><Courbe titre="Valeur de ce PC" points={historique(estimation.lignes)} /></div>
              {perime && <p role="status" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Le dernier relevé de prix date du {jour(RELEVE)}. Vérifie avec des annonces récentes avant de vendre.</p>}
              <p className="mt-4 text-sm text-slate-600">
                Prix de vente estimés entre particuliers, relevés le {jour(RELEVE)}. <a className="lien" href="/mentions/">Comment c&apos;est calculé</a>. Un PC vendu entier part souvent moins cher que ses pièces séparées.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                {dejaGardee
                  ? <button type="button" onClick={() => allerA('comparaison')} className="bouton">Voir la comparaison</button>
                  : <button type="button" onClick={() => enregistrer(garder(gardees, pc))} className="bouton">Garder pour comparer</button>}
                <button type="button" onClick={partager} className="bouton-clair">{copie === 'oui' ? 'Lien copié' : 'Partager ce PC'}</button>
              </div>
              {copie === 'echec' && <p role="alert" className="mt-2 text-sm">La copie est bloquée. Copie l&apos;adresse de la page à la place.</p>}
            </>
          )}
        </section>

        {gardees.length > 0 && charge && (
          <MesAnnonces liste={gardees} catalogue={charge} onChange={enregistrer}
            onOuvrir={(adresse) => { remplacer(depuisAdresse(adresse, charge)); allerA('valeur') }} />
        )}

        {!vide && (
          <section className="carte" aria-labelledby="t-compat">
            <h2 id="t-compat" className="text-xl font-bold">Compatibilité</h2>
            {constats.length === 0
              ? <p className="mt-2 text-slate-600">Pas assez d&apos;informations. Ajoute la carte mère ou l&apos;alimentation pour lancer la vérification.</p>
              : <ul className="mt-4 space-y-3">{constats.map((c) => (
                  <li key={c.texte} className="flex flex-col items-start gap-1.5 sm:flex-row sm:gap-3">
                    <span className={`shrink-0 rounded-md px-2 py-0.5 text-sm font-semibold sm:w-28 sm:text-center ${STYLE[c.niveau].classe}`}>{STYLE[c.niveau].nom}</span>
                    <span>{c.texte}</span>
                  </li>))}</ul>}
          </section>
        )}

        {/* Un prix demandé signifie que le visiteur achète : l'aide à la vente ne le concerne pas. */}
        {estimation.haut > 0 && !pc.prix && <Annonce pc={pc} valeur={estimation} />}
        {!vide && <Propositions pc={pc} catalogue={catalogue} lignes={estimation.lignes} />}
      </div>
      {estimation.haut > 0 && (
        <Barre cible="valeur">
          <span className="min-w-0"><span className="block text-xs text-slate-600">Sa valeur</span><span className="block font-bold tabular-nums">{plage(estimation)}</span></span>
          {jugement ? <span className={`shrink-0 rounded-md px-2 py-0.5 text-sm font-semibold ${NIVEAUX[jugement.niveau].classe}`}>{NIVEAUX[jugement.niveau].nom}</span> : <span className="shrink-0 text-sm font-semibold text-indigo-700">Voir le détail</span>}
        </Barre>
      )}
    </div>
  )
}

/** Ajoute aux choix courants une valeur inhabituelle lue dans une annonce. */
const avec = (choix: number[], valeur?: number) => [...new Set([...choix, ...(valeur ? [valeur] : [])])].sort((a, b) => a - b)

function Choix({ label, valeur, options, nom = String, onChange }: {
  label: string; valeur?: string | number; options: (string | number)[]; nom?: (o: string | number) => string; onChange: (v: string) => void
}) {
  return (
    <label className="block text-sm font-semibold">
      <span className="mb-1.5 block">{label}</span>
      <select className="champ font-normal" value={valeur ?? ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">Inconnu</option>
        {options.map((o) => <option key={o} value={o}>{nom(o)}</option>)}
      </select>
    </label>
  )
}

function LigneValeur({ ligne, saisie, onSaisie }: { ligne: Ligne; saisie: string; onSaisie: (v: string) => void }) {
  const { nom, valeur } = ligne
  return (
    <li className="py-3">
      <details>
        <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
          <span className="flex items-baseline justify-between gap-4">
            <span className="min-w-0 font-medium break-words">{nom}</span>
            <span className="shrink-0 font-semibold tabular-nums">{valeur ? plage(valeur) : 'Sans prix'}</span>
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-3 py-1 text-sm">
            {valeur?.estimation && <span className={FIABILITE[valeur.estimation.fiabilite].classe}>{FIABILITE[valeur.estimation.fiabilite].nom}</span>}
            <span className="text-indigo-700 underline underline-offset-2">
              {valeur?.releves ? `Médiane de ${valeur.releves} prix relevé${valeur.releves > 1 ? 's' : ''}` : valeur ? 'Voir les sources ou affiner' : 'Ajouter des prix'}
            </span>
          </span>
        </summary>
        <div className="mt-2 rounded-lg bg-slate-50 p-4 text-sm">
          {valeur?.estimation && <div className="mb-4"><Origine valeur={valeur.estimation} /></div>}
          <p>Pour affiner, ouvre les <a className="lien" href={lienVendus(nom)} target="_blank" rel="noopener noreferrer">ventes terminées sur eBay</a> ou les <a className="lien" href={lienLeboncoin(nom)} target="_blank" rel="noopener noreferrer">annonces leboncoin</a>, puis note 3 à 5 prix comparables.</p>
          <label className="mt-3 block font-semibold">
            <span className="mb-1.5 block">Prix relevés, séparés par une virgule</span>
            <input className="champ font-normal" inputMode="text" placeholder="250, 270, 300" value={saisie} onChange={(e) => onSaisie(e.target.value)} />
          </label>
        </div>
      </details>
    </li>
  )
}

function Propositions({ pc, catalogue, lignes }: { pc: Pc; catalogue: Catalogue; lignes: Ligne[] }) {
  const [type, setType] = useState<'gpu' | 'cpu'>('gpu')
  const [budget, setBudget] = useState('600')
  const [tout, setTout] = useState(false)
  const actuel: Fourchette | null = lignes.find((l) => l.piece === type)?.valeur ?? null
  const max = Number(budget.replace(',', '.')) || 0
  const liste = proposer(type, pc, max, catalogue, actuel)
  // Une réserve commune à toutes les propositions n'est affichée qu'une fois.
  const communes = liste.length > 1 ? liste[0].reserves.filter((r) => liste.every((p) => p.reserves.some((x) => x.texte === r.texte))).map((r) => r.texte) : []
  const sansSocket = type === 'cpu' && !pc.cm?.socket && !pc.cpu?.socket

  return (
    <section className="carte" aria-labelledby="t-prop">
      <h2 id="t-prop" className="text-xl font-bold">Trouver une pièce d&apos;occasion</h2>
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <div role="group" aria-label="Type de pièce" className="flex rounded-lg border border-slate-300 p-1">
          {([['gpu', 'Carte graphique'], ['cpu', 'Processeur']] as const).map(([v, t]) => (
            <button key={v} type="button" aria-pressed={type === v} onClick={() => { setType(v); setTout(false) }}
              className={`min-h-9 rounded-md px-3 text-sm font-semibold ${type === v ? 'bg-accent text-white' : 'text-slate-700 hover:bg-slate-100'}`}>{t}</button>
          ))}
        </div>
        <label className="text-sm font-semibold">
          <span className="mb-1.5 block">Budget maximum (€)</span>
          <input className="champ w-32 font-normal" inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value)} />
        </label>
      </div>

      {sansSocket ? <p className="mt-4 text-slate-600">Indique ta carte mère ou ton processeur actuel pour connaître le bon socket.</p>
        : liste.length === 0 ? <p className="mt-4 text-slate-600">Aucune pièce cotée et compatible n&apos;est au-dessus de la tienne dans ce budget. Essaie un montant plus élevé.</p>
        : (
          <>
            {communes.map((r) => <p key={r} className="mt-4 text-sm text-amber-900">À vérifier : {r}</p>)}
            {manques(type, pc).map((m) => <p key={m} className="mt-4 text-sm text-amber-900">{m}</p>)}
            <Publicite className="mt-4" />
            <ul className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
              {(tout ? liste : liste.slice(0, 4)).map((p) => {
                const memoire = type === 'gpu' ? catalogue.gpu.find((g) => g.nom === p.nom)?.memoire : null
                const cout = actuel && { bas: Math.max(0, p.valeur.bas - actuel.haut), haut: Math.max(0, p.valeur.haut - actuel.bas) }
                return (
                  <li key={p.nom} className="py-4">
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="font-semibold"><a className="hover:underline" href={`/cotes/${slug(p.nom)}/`}>{p.nom}</a></h3>
                      <span className="shrink-0 font-semibold tabular-nums">{plage(p.valeur)}</span>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-600">{memoire ? `${memoire} Go de mémoire · ` : ''}{FIABILITE[p.valeur.estimation!.fiabilite].nom}</p>
                    {cout && <p className="mt-0.5 text-sm text-slate-600">{plage(cout)} après revente de ta pièce actuelle</p>}
                    {p.reserves.filter((r) => !communes.includes(r.texte)).map((r) => <p key={r.texte} className="mt-1 text-sm text-amber-900">À vérifier : {r.texte}</p>)}
                    <Marchands nom={p.nom} origine="estimation" className="mt-2" />
                  </li>
                )
              })}
            </ul>
            {liste.length > 4 && !tout && <button type="button" className="lien min-h-11" onClick={() => setTout(true)}>Afficher les {liste.length - 4} autres</button>}
            <p className="mt-3 text-sm text-slate-600">Classées par prix, pas par performance. Seuls les modèles dont le prix est connu ou calculable apparaissent.</p>
          </>
        )}
    </section>
  )
}
