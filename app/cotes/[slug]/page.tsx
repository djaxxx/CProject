import type { Metadata } from 'next'
import fs from 'node:fs'
import Link from 'next/link'
import { Courbe, euros, FIABILITE, jour, Origine, plage } from '@/components/commun'
import { Ariane } from '@/components/liste-prix'
import { Marchands, Publicite } from '@/components/marchands'
import { prixDeVente } from '@/lib/annonce'
import { capacite, enFourchette, historique } from '@/lib/estimation'
import { exemplePc } from '@/lib/exemple'
import { chipsetsPour, FICHES, type Fiche } from '@/lib/fiches'
import { cpuPour, GUIDES, memePrix, RANGS, type Rang } from '@/lib/guides'
import { versAdresse } from '@/lib/partage'
import { MARCHE, valeur } from '@/lib/prix'
import { SITE } from '@/lib/site'
import type { CarteMere, Cpu, Gpu } from '@/lib/types'

const lire = <T,>(f: string): T[] => JSON.parse(fs.readFileSync(`public/donnees/${f}.json`, 'utf8'))
type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => FICHES.map(({ slug }) => ({ slug }))

const trouver = async (params: Props['params']) => {
  const { slug } = await params
  return FICHES.find((f) => f.slug === slug)!
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = await trouver(params)
  return {
    title: `${f.nom} d'occasion : prix et compatibilité | RigMarket`,
    description: `Prix d'occasion : ${plage(enFourchette(valeur(f.type, f.nom)!))}. Sources, évolution et compatibilité.`,
    alternates: { canonical: `/cotes/${f.slug}/` },
  }
}

export default async function PageFiche({ params }: Props) {
  const f = await trouver(params)
  const v = valeur(f.type, f.nom)!
  const fourchette = enFourchette(v)
  const { affiche, plancher } = prixDeVente(fourchette)
  const adresse = `/#${new URLSearchParams({ [f.type]: f.nom })}`
  return (
    <article className="max-w-2xl space-y-6">
      <div>
        <Ariane base={SITE.url} page={`${f.nom} d'occasion`} chemin={`/cotes/${f.slug}/`} />
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{f.nom} d&apos;occasion</h1>
      </div>
      <section className="carte" aria-labelledby="t-prix">
        <h2 id="t-prix" className="text-xl font-bold">Prix de vente estimé</h2>
        <p className="mt-2 text-3xl font-extrabold tracking-tight">{plage(fourchette)}</p>
        <p className="mt-1 text-sm"><span className={FIABILITE[v.fiabilite].classe}>{FIABILITE[v.fiabilite].nom}</span>, relevé du {jour(MARCHE.composants.maj)}</p>
        <div className="mt-5"><Courbe titre="Évolution estimée" points={historique([{ piece: f.type, nom: f.nom, valeur: fourchette }])} /></div>
        <div className="mt-5 text-sm"><Origine valeur={v} /></div>
        <p className="mt-5"><Link href={adresse} className="bouton">Estimer un PC avec cette pièce</Link></p>
      </section>
      <section className="carte" aria-labelledby="t-negocier">
        <h2 id="t-negocier" className="text-xl font-bold">Acheter ou vendre au bon prix</h2>
        <p className="mt-2 text-slate-700">Pour vendre, affiche {euros(affiche)} et évite de descendre sous {euros(plancher)}. Pour acheter, un prix sous {euros(fourchette.bas)} est une bonne affaire si la pièce est testée devant toi, et au-delà de {euros(fourchette.haut)}, mieux vaut négocier.</p>
        <Publicite className="mt-3" />
        <Marchands nom={f.nom} origine={f.slug} className="mt-2" />
      </section>
      <section className="carte" aria-labelledby="t-compat">
        <h2 id="t-compat" className="text-xl font-bold">Compatibilité</h2>
        {f.type === 'gpu' ? <CompatGpu gpu={lire<Gpu>('gpu').find((x) => x.nom === f.nom)!} /> : <CompatCpu cpu={lire<Cpu>('cpu').find((x) => x.nom === f.nom)!} />}
      </section>
      {f.type === 'gpu' && <Exemple nom={f.nom} />}
      <Voisins fiche={f} />
    </article>
  )
}

/** Ce que vaut un PC entier autour de cette carte, avec un lien pour l'adapter. */
function Exemple({ nom }: { nom: string }) {
  const e = exemplePc(lire<Gpu>('gpu').find((x) => x.nom === nom)!, RANGS.find((r) => r.nom === nom)!.milieu, lire<Cpu>('cpu'), RANGS)
  if (!e) return null
  const { pc, total } = e
  return (
    <section className="carte" aria-labelledby="t-exemple">
      <h2 id="t-exemple" className="text-xl font-bold">Prix d&apos;un PC complet avec cette carte</h2>
      <p className="mt-2">Environ <strong className="tabular-nums">{plage(total)}</strong> pour un PC équilibré, par exemple :</p>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-slate-700">
        {[pc.cpu!.nom, `Carte mère ${pc.cm!.nom}`, `${pc.ramGo} Go de mémoire ${pc.ramType}`, `SSD ${pc.ssdType} de ${capacite(pc.ssdGo!)}`, `Alimentation de ${pc.alim} W`].map((x) => <li key={x}>{x}</li>)}
      </ul>
      <p className="mt-4"><Link href={`/#${versAdresse(pc)}`} className="lien">Adapter ces pièces à ton PC</Link></p>
    </section>
  )
}

/** Modèles au même prix et guides où celui-ci figure. */
function Voisins({ fiche }: { fiche: Fiche }) {
  const socket = fiche.type === 'cpu' ? GUIDES.find((g) => g.type === 'socket' && cpuPour(g.socket).some((r) => r.nom === fiche.nom)) : undefined
  const moi = RANGS.find((r) => r.nom === fiche.nom)!
  const guide = socket ?? GUIDES.find((g) => g.type === 'budget' && fiche.type === 'gpu' && moi.milieu <= g.budget)
  const candidats: Rang[] = socket?.type === 'socket' ? cpuPour(socket.socket) : RANGS
  return (
    <section className="carte" aria-labelledby="t-voisins">
      <h2 id="t-voisins" className="text-xl font-bold">Au même prix</h2>
      <ul className="mt-3 divide-y divide-slate-200 border-y border-slate-200">
        {memePrix(fiche.nom, candidats).map((r) => (
          <li key={r.slug} className="flex justify-between gap-4 py-2.5"><Link prefetch={false} className="lien" href={`/cotes/${r.slug}/`}>{r.nom}</Link><span className="font-semibold whitespace-nowrap tabular-nums">{plage(r.prix)}</span></li>
        ))}
      </ul>
      {guide && <p className="mt-3 text-sm"><Link prefetch={false} className="lien" href={`/guides/${guide.slug}/`}>{guide.titre}</Link></p>}
    </section>
  )
}

function CompatGpu({ gpu }: { gpu: Gpu }) {
  return (
    <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
      {gpu.memoire && <><dt className="text-slate-600">Mémoire</dt><dd>{gpu.memoire} Go</dd></>}
      {gpu.tdp && <><dt className="text-slate-600">Consommation</dt><dd>{gpu.tdp} W</dd></>}
      {gpu.longueurMin && <><dt className="text-slate-600">Longueur</dt><dd>{gpu.longueurMin === gpu.longueurMax ? gpu.longueurMin : `${gpu.longueurMin} à ${gpu.longueurMax}`} mm selon le modèle</dd></>}
    </dl>
  )
}

function CompatCpu({ cpu }: { cpu: Cpu }) {
  const c = chipsetsPour(cpu, lire<CarteMere>('cm'))
  const lignes = [['Acceptent ce processeur', c.ok], ['À vérifier (BIOS ou modèle)', c.attention], ['Ne l\'acceptent pas', c.incompatible]] as const
  return (
    <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
      <dt className="text-slate-600">Socket</dt><dd>{cpu.socket}</dd>
      {cpu.ram.length > 0 && <><dt className="text-slate-600">Mémoire</dt><dd>{[...cpu.ram].sort().join(' ou ')}</dd></>}
      {lignes.map(([t, l]) => l.length > 0 && <div key={t} className="contents"><dt className="text-slate-600">{t}</dt><dd>{l.join(', ')}</dd></div>)}
    </dl>
  )
}
