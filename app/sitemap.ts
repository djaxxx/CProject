import type { MetadataRoute } from 'next'
import { FICHES } from '@/lib/fiches'
import { GUIDES } from '@/lib/guides'
import { MARCHE } from '@/lib/prix'
import { SITE } from '@/lib/site'

export const dynamic = 'force-static'
export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/cotes/', '/cotes/ram/', '/guides/', ...GUIDES.map((g) => `/guides/${g.slug}/`), ...FICHES.map((f) => `/cotes/${f.slug}/`)].map((p) => ({ url: SITE.url + p, lastModified: MARCHE.composants.maj }))
}
