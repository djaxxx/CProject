import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import Link from 'next/link'
import { SITE } from '@/lib/site'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: 'RigMarket : combien vaut ce PC ?',
  openGraph: { siteName: SITE.nom, locale: 'fr_FR', type: 'website' },
  twitter: { card: 'summary_large_image' },
  ...(process.env.GOOGLE_VERIFICATION && { verification: { google: process.env.GOOGLE_VERIFICATION } }),
  description: "Estime un PC d'occasion pièce par pièce, vérifie si une annonce est au bon prix et trouve des pièces compatibles. Gratuit et sans compte.",
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={inter.variable}>
      <body>
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
            <Link href="/" className="text-lg font-extrabold tracking-tight">Rig<span className="text-indigo-600">Market</span></Link>
            <Link href="/cotes/" className="lien inline-flex min-h-11 items-center text-sm">Tous les prix</Link>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-10 text-sm text-slate-600 sm:px-6">
          <Link href="/mentions/" className="lien">Méthode, sources et mentions</Link>
        </footer>
      </body>
    </html>
  )
}
