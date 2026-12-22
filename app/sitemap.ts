import type { MetadataRoute } from 'next'
import { FICHES } from '@/lib/fiches'
import { MARCHE } from '@/lib/prix'
import { SITE } from '@/lib/site'

export const dynamic = 'force-static'

/** Vide tant que l'adresse publique n'est pas connue : un plan de site exige des adresses complètes. */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!SITE.url) return []
  return ['/', '/cotes/', ...FICHES.map((f) => `/cotes/${f.slug}/`)].map((p) => ({ url: SITE.url + p, lastModified: MARCHE.composants.maj }))
}
