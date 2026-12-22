import { Estimateur } from '@/components/estimateur'

export default function Page() {
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Combien vaut ton PC ?</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        Indique tes pièces pour obtenir une estimation, repérer les incompatibilités et trouver de l&apos;occasion qui ira dedans.
      </p>
      <Estimateur />
    </>
  )
}
