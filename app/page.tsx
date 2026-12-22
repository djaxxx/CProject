import { Estimateur } from '@/components/estimateur'
import { SITE } from '@/lib/site'

export default function Page() {
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{SITE.titre}</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        Colle une annonce ou indique les pièces. Tu sauras ce que vaut le PC, si le prix demandé est bon et quelles pièces d&apos;occasion iront dedans.
      </p>
      <Estimateur />
    </>
  )
}
