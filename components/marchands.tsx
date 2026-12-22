import { lienEbay, lienLeboncoin, REMUNERE } from '@/lib/marchands'

/** Où acheter une pièce. Un lien rémunéré est annoncé comme publicité, juste à côté. */
export function Marchands({ nom, origine, className = '' }: { nom: string; origine: string; className?: string }) {
  return (
    <p className={`flex flex-wrap gap-x-5 text-sm ${className}`}>
      <a className="lien py-1" href={lienLeboncoin(nom)} target="_blank" rel="noopener noreferrer">Voir sur leboncoin</a>
      <LienEbay nom={nom} origine={origine}>Voir sur eBay</LienEbay>
    </p>
  )
}

export function LienEbay({ nom, origine, children }: { nom: string; origine: string; children: React.ReactNode }) {
  return (
    <span className="py-1">
      <a className="lien" href={lienEbay(nom, origine)} target="_blank" rel={REMUNERE ? 'sponsored nofollow noopener' : 'noopener noreferrer'}>{children}</a>
      {REMUNERE && <span className="text-slate-600"> (publicité)</span>}
    </span>
  )
}

/** À placer avant les liens. N'apparaît que s'ils sont rémunérés. */
export function Publicite({ className = '' }: { className?: string }) {
  return REMUNERE ? <p className={`text-sm text-slate-600 ${className}`}>Publicité : les liens eBay sont affiliés. RigMarket touche une commission si tu achètes, sans surcoût pour toi. Les prix affichés n&apos;en dépendent pas.</p> : null
}
