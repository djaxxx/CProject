/** Outils du passage à une nouvelle adresse, appliqués par scripts/basculer.ts. */

const PAGES_DEV = /https:\/\/(?:[a-z0-9-]+\.)?([a-z0-9][a-z0-9-]*\.pages\.dev)\b/

/** Adresse de production d'après le compte rendu que Cloudflare laisse sur un commit. */
export function adresseCloudflare(compteRendu: string): string | null {
  const hote = PAGES_DEV.exec(compteRendu)?.[1]
  return hote ? `https://${hote}` : null
}

/** Accepte « exemple.fr » ou « https://exemple.fr/ » et rend « https://exemple.fr ». Refuse chemin, port et adresse chiffrée. */
export function lireAdresse(saisie: string): string {
  const m = /^(?:https:\/\/)?((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24})\/?$/.exec(saisie.trim().toLowerCase())
  if (!m) throw new Error('Adresse illisible. Écris-la comme « rigmarket-fr.pages.dev ».')
  return `https://${m[1]}`
}

/** Change l'adresse dans `lib/site.ts`. */
export function changerSite(source: string, ancienne: string, nouvelle: string): string {
  if (source.split(ancienne).length !== 2) throw new Error("L'adresse actuelle doit apparaître une seule fois dans lib/site.ts.")
  return source.replace(ancienne, nouvelle)
}

/** Fait rediriger l'ancien site Vercel vers la nouvelle adresse. */
export function changerVercel(source: string, nouvelle: string): string {
  const config = JSON.parse(source)
  return `${JSON.stringify({ ...config, redirects: [{ source: '/(.*)', destination: `${nouvelle}/$1`, permanent: true }] }, null, 2)}\n`
}
