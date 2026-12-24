import type { MetadataRoute } from 'next'
import { SITE } from '@/lib/site'

export const dynamic = 'force-static'
/** Permet d'installer le site comme une application, sur téléphone comme sur ordinateur. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE.nom} : prix d'un PC d'occasion`, short_name: SITE.nom, lang: 'fr', id: '/', start_url: '/', display: 'standalone',
    description: "Estime un PC d'occasion pièce par pièce et vérifie si une annonce est au bon prix.",
    background_color: '#f8fafc', theme_color: '#4338ca',
    icons: [
      { src: '/icones/192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icones/512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icones/masque-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
