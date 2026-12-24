import type { Metadata } from 'next'
import Link from 'next/link'
import { GUIDES } from '@/lib/guides'

export const metadata: Metadata = {
  title: "Guides d'achat de PC et composants d'occasion | RigMarket",
  description: "Quelle carte graphique selon son budget, quel processeur selon sa carte mère, et ce qu'il faut vérifier avant de payer un PC d'occasion.",
  alternates: { canonical: '/guides/' },
}

const CONTROLES: [string, string[]][] = [
  ['Avant de te déplacer', [
    'Demande le modèle exact de chaque pièce. « PC gamer i7 » ne dit rien : un i7 de 2015 et un i7 de 2024 n\'ont pas le même prix.',
    'Demande une capture d\'« Informations système » de Windows et des photos de l\'intérieur, prises le jour même.',
    'Un prix très bas avec une demande de virement ou de coupon avant la visite est une arnaque.',
  ]],
  ['Sur place', [
    'Fais tourner un jeu ou un test de charge pendant dix minutes. Écran noir, points colorés ou redémarrage : renonce.',
    'Compare les pièces affichées par Windows avec celles de l\'annonce. Le bouton « Détecter ce PC » de l\'accueil lit la carte graphique.',
    'Écoute les ventilateurs, essaie toutes les prises USB et vérifie que Windows est activé.',
    'Regarde l\'étiquette de l\'alimentation. Une marque inconnue est à remplacer : compte 60 à 100 € de plus.',
  ]],
  ['Au moment de payer', [
    'Vérifie que le vendeur a retiré son compte Windows et effacé ses données.',
    'Demande les factures. La garantie du fabricant suit souvent la pièce, et une facture écarte le risque de matériel volé.',
    'Paie en main propre ou par le paiement protégé du site d\'annonces, jamais par un lien reçu en message.',
  ]],
]

export default function Guides() {
  const groupes = [
    ['Choisir une carte graphique', GUIDES.filter((g) => g.type === 'budget')],
    ['Choisir un processeur', GUIDES.filter((g) => g.type === 'socket')],
  ] as const
  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Guides d&apos;achat</h1>
        <p className="mt-2 text-slate-600">Bien choisir, puis bien vérifier avant de payer.</p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        {groupes.map(([titre, guides]) => (
          <section key={titre} className="carte">
            <h2 className="text-xl font-bold">{titre}</h2>
            <ul className="mt-2">{guides.map((g) => <li key={g.slug}><Link prefetch={false} className="lien inline-block py-1.5" href={`/guides/${g.slug}/`}>{g.type === 'budget' ? `Moins de ${g.budget}\u00a0€` : g.socket.socket}</Link></li>)}</ul>
          </section>
        ))}
      </div>
      <section className="carte" aria-labelledby="t-controles">
        <h2 id="t-controles" className="text-xl font-bold">Acheter un PC d&apos;occasion sans mauvaise surprise</h2>
        {CONTROLES.map(([titre, points]) => (
          <div key={titre} className="mt-5">
            <h3 className="font-semibold">{titre}</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-slate-700">{points.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        ))}
        <p className="mt-6"><Link href="/" className="bouton">Vérifier le prix d&apos;une annonce</Link></p>
      </section>
    </div>
  )
}
