import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import Link from 'next/link'
import { jour } from '@/components/commun'
import { MARCHE } from '@/lib/prix'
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

export const viewport: Viewport = {
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#151b28' }],
}

const PIED = [['/', 'Estimer un PC'], ['/cotes/', 'Tous les prix'], ['/cotes/ram/', 'Prix de la RAM'], ['/guides/', "Guides d'achat"], ['/mentions/', 'Méthode, sources et mentions'], [SITE.contact, 'Signaler une erreur']]

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={inter.variable}>
      <body>
        <header className="border-b border-slate-200 bg-carte">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
            <Link href="/" className="text-lg font-extrabold tracking-tight">Rig<span className="text-indigo-600">Market</span></Link>
            <nav aria-label="Principal" className="flex gap-1 text-sm font-semibold sm:gap-2 [&_a]:rounded-lg [&_a]:px-3 [&_a]:text-slate-700 [&_a:hover]:bg-slate-100 [&_a:hover]:text-slate-900">
              <Link href="/cotes/" className="inline-flex min-h-11 items-center">Prix</Link>
              <Link href="/guides/" className="inline-flex min-h-11 items-center">Guides</Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
        <footer className="mt-6 border-t border-slate-200">
          <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-slate-600 sm:px-6">
            <ul className="flex flex-wrap gap-x-6">{PIED.map(([href, nom]) => <li key={href}><Link prefetch={false} href={href} className="lien inline-block py-1.5">{nom}</Link></li>)}</ul>
            <p className="mt-3">Prix relevés le {jour(MARCHE.composants.maj)}. Sans compte, sans cookie, sans pistage.</p>
          </div>
        </footer>
      </body>
    </html>
  )
}
