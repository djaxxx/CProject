import type { Metadata } from 'next'
import fs from 'node:fs'
import Link from 'next/link'
import { jour, sansMarque } from '@/components/commun'
import { Ariane, ListePrix } from '@/components/liste-prix'
import { Publicite } from '@/components/marchands'
import { cartesPour, cpuPour, GUIDES, REFERENCE_CPU, referenceDe, type Guide } from '@/lib/guides'
import { MARCHE } from '@/lib/prix'
import { SITE } from '@/lib/site'
import type { Gpu } from '@/lib/types'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => GUIDES.map(({ slug }) => ({ slug }))
const trouver = async (params: Props['params']) => { const { slug } = await params; return GUIDES.find((g) => g.slug === slug)! }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = await trouver(params)
  return {
    title: `${g.titre} | RigMarket`,
    description: g.type === 'budget'
      ? `Les cartes graphiques qu'on trouve d'occasion à moins de ${g.budget} €, avec leur prix du jour, leur mémoire et les pièges à éviter.`
      : `Les processeurs ${g.socket.socket} d'occasion classés par vitesse de calcul, avec leur prix du jour et les cartes mères compatibles.`,
    alternates: { canonical: `/guides/${g.slug}/` },
  }
}

export default async function PageGuide({ params }: Props) {
  const g = await trouver(params)
  return (
    <article className="max-w-3xl space-y-6">
      <div>
        <Ariane base={SITE.url} page={g.titre} chemin={`/guides/${g.slug}/`} />
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{g.titre}</h1>
        {g.type === 'budget' ? <Resume budget={g.budget} /> : <p className="mt-3 text-slate-700">Classés selon leur vitesse sur tous les cœurs, avec leur prix entre particuliers relevé le {jour(MARCHE.composants.maj)}.</p>}
      </div>
      <Publicite />
      {g.type === 'budget' ? <Budget budget={g.budget} slug={g.slug} /> : <Socket guide={g} />}
      <section className="carte" aria-labelledby="t-suite">
        <h2 id="t-suite" className="text-xl font-bold">Vérifier avant d&apos;acheter</h2>
        <p className="mt-2 text-slate-700">Indique ton PC pour savoir si la pièce est compatible, ou colle l&apos;annonce pour savoir si son prix est bon.</p>
        <p className="mt-4"><Link href="/" className="inline-flex min-h-11 items-center rounded-lg bg-indigo-600 px-5 font-semibold text-white hover:bg-indigo-700">Vérifier une annonce</Link></p>
      </section>
      <Autres sauf={g.slug} />
    </article>
  )
}

function Autres({ sauf }: { sauf: string }) {
  return (
    <nav aria-labelledby="t-autres">
      <h2 id="t-autres" className="text-xl font-bold">Autres guides</h2>
      <ul className="mt-2 flex flex-wrap gap-x-5">{GUIDES.filter((g) => g.slug !== sauf).map((g) => <li key={g.slug}><Link prefetch={false} className="lien inline-block py-1.5" href={`/guides/${g.slug}/`}>{g.court}</Link></li>)}</ul>
    </nav>
  )
}

function Resume({ budget }: { budget: number }) {
  const phrases = (['NVIDIA', 'AMD'] as const).flatMap((marque) => {
    const l = cartesPour(budget, marque).map((r) => sansMarque(r.nom))
    return l.length > 1 ? [`chez ${marque}, de la ${l.at(-1)} à la ${l[0]}`] : l.length ? [`chez ${marque}, la ${l[0]}`] : []
  })
  return <p className="mt-3 text-slate-700">À ce prix, tu trouveras {phrases.join(', et ')}. Prix entre particuliers relevés le {jour(MARCHE.composants.maj)}.</p>
}

function Budget({ budget, slug }: { budget: number; slug: string }) {
  const memoire = new Map((JSON.parse(fs.readFileSync('public/donnees/gpu.json', 'utf8')) as Gpu[]).map((g) => [g.nom, g.memoire]))
  const listes = (['NVIDIA', 'AMD'] as const).map((marque) => ({ marque, rangs: cartesPour(budget, marque) })).filter((l) => l.rangs.length)
  const noms = listes.flatMap((l) => l.rangs.map((r) => r.nom))
  const conseils = [
    noms.some((n) => (memoire.get(n) ?? 0) < 8) && noms.some((n) => (memoire.get(n) ?? 0) >= 8) && 'À prix proche, préfère 8 Go de mémoire ou plus : les jeux récents en demandent souvent davantage que 6 Go.',
    budget >= 300 && 'À partir de 12 Go de mémoire, la carte restera à l\'aise plus longtemps en 1440p et en 4K.',
    noms.some((n) => /GTX (9|10)\d\d/.test(n)) && 'Les GTX 900 et 1000 ne reçoivent plus d\'optimisations pour les nouveaux jeux depuis octobre 2025, seulement des correctifs de sécurité.',
    'Vérifie la puissance de ton alimentation et la longueur de la carte. Les plus rapides prennent souvent trois emplacements.',
    'Demande un essai en jeu pendant dix minutes : écran noir, points colorés ou ventilateur bruyant annoncent une panne.',
  ].filter(Boolean) as string[]
  return (
    <>
      {listes.map(({ marque, rangs }) => (
        <section key={marque} className="carte" aria-labelledby={`t-${marque}`}>
          <h2 id={`t-${marque}`} className="text-xl font-bold">{marque === 'NVIDIA' ? 'NVIDIA GeForce' : 'AMD Radeon'}</h2>
          <ListePrix rangs={rangs} memoire={memoire} reference={referenceDe(marque)} origine={slug} />
          <p className="mt-3 text-sm text-slate-600">Rendu 3D : vitesse mesurée par Blender Open Data, 100 pour la {referenceDe(marque)}. Ce n&apos;est pas la vitesse en jeu, car Blender avantage les cartes récentes. Regarde un test de tes jeux avant de choisir entre deux modèles.</p>
        </section>
      ))}
      <Conseils liste={conseils} />
    </>
  )
}

function Socket({ guide }: { guide: Extract<Guide, { type: 'socket' }> }) {
  const rangs = cpuPour(guide.socket)
  return (
    <>
      <section className="carte" aria-labelledby="t-liste">
        <h2 id="t-liste" className="text-xl font-bold">Processeurs {guide.socket.socket}</h2>
        <ListePrix rangs={rangs} reference={sansMarque(REFERENCE_CPU)} origine={guide.slug} />
        <p className="mt-3 text-sm text-slate-600">Rendu 3D : vitesse mesurée par Blender Open Data, 100 pour le {sansMarque(REFERENCE_CPU)}. Elle reflète le travail sur tous les cœurs. En jeu, les écarts sont plus faibles et les modèles X3D passent souvent devant.</p>
      </section>
      <Conseils liste={guide.socket.conseils} />
    </>
  )
}

function Conseils({ liste }: { liste: string[] }) {
  return (
    <section className="carte" aria-labelledby="t-conseils">
      <h2 id="t-conseils" className="text-xl font-bold">À savoir</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-700">{liste.map((c) => <li key={c}>{c}</li>)}</ul>
    </section>
  )
}
