import type { MetadataRoute } from 'next'
import { FICHES } from '@/lib/fiches'
import { MARCHE } from '@/lib/prix'
import { SITE } from '@/lib/site'

export const dynamic = 'force-static'
export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/cotes/', ...FICHES.map((f) => `/cotes/${f.slug}/`)].map((p) => ({ url: SITE.url + p, lastModified: MARCHE.composants.maj }))
}
