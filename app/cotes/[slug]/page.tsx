import type { Metadata } from 'next'
import fs from 'node:fs'
import Link from 'next/link'
import { Courbe, FIABILITE, jour, Origine, plage } from '@/components/commun'
import { enFourchette, historique, liens } from '@/lib/estimation'
import { chipsetsPour, FICHES } from '@/lib/fiches'
import { MARCHE, valeur } from '@/lib/prix'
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

export default async function Fiche({ params }: Props) {
  const f = await trouver(params)
  const v = valeur(f.type, f.nom)!
  const fourchette = enFourchette(v)
  const l = liens(f.nom)
  const adresse = `/#${new URLSearchParams({ [f.type]: f.nom })}`
  return (
    <article className="max-w-2xl space-y-6">
      <div>
        <Link href="/cotes/" className="lien text-sm">Tous les prix</Link>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{f.nom} d&apos;occasion</h1>
      </div>
      <section className="carte" aria-labelledby="t-prix">
        <h2 id="t-prix" className="text-xl font-bold">Prix de vente estimé</h2>
        <p className="mt-2 text-3xl font-extrabold tracking-tight">{plage(fourchette)}</p>
        <p className="mt-1 text-sm"><span className={FIABILITE[v.fiabilite].classe}>{FIABILITE[v.fiabilite].nom}</span>, relevé du {jour(MARCHE.composants.maj)}</p>
        <div className="mt-5"><Courbe titre="Évolution estimée" points={historique([{ piece: f.type, nom: f.nom, valeur: fourchette }])} /></div>
        <div className="mt-5 text-sm"><Origine valeur={v} /></div>
        <p className="mt-5"><Link href={adresse} className="inline-flex min-h-11 items-center rounded-lg bg-indigo-600 px-5 font-semibold text-white hover:bg-indigo-700">Estimer un PC avec cette pièce</Link></p>
        <p className="mt-3 flex flex-wrap gap-x-5 text-sm">
          <a className="lien py-1" href={l.leboncoin} target="_blank" rel="noopener noreferrer">Voir sur leboncoin</a>
          <a className="lien py-1" href={l.ebay} target="_blank" rel="noopener noreferrer">Voir sur eBay</a>
        </p>
      </section>
      <section className="carte" aria-labelledby="t-compat">
        <h2 id="t-compat" className="text-xl font-bold">Compatibilité</h2>
        {f.type === 'gpu' ? <CompatGpu gpu={lire<Gpu>('gpu').find((x) => x.nom === f.nom)!} /> : <CompatCpu cpu={lire<Cpu>('cpu').find((x) => x.nom === f.nom)!} />}
      </section>
    </article>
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
