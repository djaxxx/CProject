import type { NextConfig } from 'next'
import { controler } from './lib/site'

// Mieux vaut garder l'ancienne version en ligne que publier des liens rémunérés hors des règles.
controler(process.env)

/** Site entièrement statique : `next build` écrit tout dans `out/`. */
export default {
  output: 'export',
  trailingSlash: true,
  env: { EBAY_CAMPAGNE: process.env.EBAY_CAMPAGNE ?? '' },
} satisfies NextConfig
