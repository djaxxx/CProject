import Link from 'next/link'

export default function Introuvable() {
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight">Cette page n&apos;existe pas</h1>
      <p className="mt-2 text-slate-600"><Link href="/" className="lien">Estimer un PC</Link> ou <Link href="/cotes/" className="lien">voir tous les prix</Link>.</p>
    </>
  )
}
