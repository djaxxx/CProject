/** Adresse publique du site, sans barre finale. À remplir une fois en ligne : elle active la surveillance quotidienne. */
const URL_PUBLIQUE = ''

export const SITE = {
  nom: 'RigMarket',
  contact: 'https://github.com/djaxxx/CProject/issues',
  /** À défaut, Cloudflare fournit l'adresse du déploiement (https://<identifiant>.<projet>.pages.dev). */
  url: URL_PUBLIQUE || (process.env.CF_PAGES_URL ?? '').replace(/^(https:\/\/)[0-9a-f]{8}\./, '$1'),
  surveille: URL_PUBLIQUE,
}
