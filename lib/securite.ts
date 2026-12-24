import { createHash } from 'node:crypto'

/**
 * Règle de sécurité (CSP) propre à chaque page : seuls les scripts écrits à la construction peuvent s'exécuter,
 * et la page ne parle qu'à son propre site. Un script injecté serait bloqué, et rien ne pourrait sortir.
 * Les styles en ligne restent permis : React en écrit dans les attributs `style`.
 */
export function politique(html: string): string {
  const empreintes = [...html.matchAll(/<script(?![^>]*\ssrc=)([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter(([, attributs]) => !attributs.includes('application/ld+json'))
    .map(([, , code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`)
  return [
    "default-src 'none'", `script-src 'self' ${[...new Set(empreintes)].join(' ')}`.trim(), "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:", "font-src 'self'", "connect-src 'self'", "manifest-src 'self'", "base-uri 'none'", "form-action 'none'",
  ].join('; ')
}

const BALISE = /<meta http-equiv="Content-Security-Policy"[^>]*>/
/** Place la règle en tête de page, avant tout script. Recommencer ne change rien. */
export function proteger(html: string): string {
  const propre = html.replace(BALISE, '')
  // L'encodage doit rester dans les premiers octets de la page.
  const debut = /<head>(?:<meta charset="utf-8"\/?>)?/i.exec(propre)
  if (!debut) throw new Error('page sans <head>')
  const ici = debut.index + debut[0].length
  return `${propre.slice(0, ici)}<meta http-equiv="Content-Security-Policy" content="${politique(propre)}"/>${propre.slice(ici)}`
}

/** Fichier normalisé qui dit où signaler une faille (RFC 9116). La date limite est repoussée à chaque construction. */
export const securityTxt = (contact: string, url: string, maintenant = new Date()) => [
  `Contact: ${contact}`, `Expires: ${new Date(maintenant.getTime() + 180 * 864e5).toISOString().slice(0, 19)}Z`,
  'Preferred-Languages: fr, en', `Canonical: ${url}/.well-known/security.txt`, '',
].join('\n')
