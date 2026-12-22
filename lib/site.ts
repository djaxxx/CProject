export const SITE = {
  nom: 'RigMarket',
  /** Titre de l'accueil, aussi recherché par la surveillance quotidienne. */
  titre: 'Combien vaut ce PC ?',
  /** Adresse publique, sans barre finale. Sert au référencement et à la surveillance quotidienne. */
  url: 'https://c-project-xi.vercel.app',
  contact: 'https://github.com/djaxxx/CProject/issues',
}

type Env = Record<string, string | undefined>

/** Chaque hébergeur signale sa présence pendant la construction du site. */
export const hebergeur = (env: Env) => (env.CF_PAGES
  ? 'Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis'
  : 'Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis')

/** Variables à remplir chez l'hébergeur avant de gagner le premier euro. La loi impose d'afficher ces informations. */
const EDITEUR = {
  EDITEUR_NOM: 'Nom et prénom, suivis de « EI »',
  EDITEUR_ADRESSE: 'Adresse',
  EDITEUR_TELEPHONE: 'Téléphone',
  EDITEUR_COURRIEL: 'Adresse e-mail',
  EDITEUR_SIREN: 'SIREN',
}
type Champ = keyof typeof EDITEUR
export const editeur = (env: Env) => (Object.keys(EDITEUR) as Champ[]).every((c) => env[c]?.trim())
  ? Object.fromEntries((Object.keys(EDITEUR) as Champ[]).map((c) => [c, env[c]!.trim()])) as Record<Champ, string>
  : null

/** Refuse de construire un site rémunéré chez Vercel, dont le plan gratuit l'interdit, ou sans mentions légales. */
export function controler(env: Env): void {
  const campagne = env.EBAY_CAMPAGNE?.trim()
  if (!campagne) return
  if (!/^\d{8,12}$/.test(campagne)) throw new Error('EBAY_CAMPAGNE doit être le numéro de campagne eBay Partner Network, en chiffres seulement.')
  if (env.VERCEL) throw new Error("Retire EBAY_CAMPAGNE chez Vercel : son plan gratuit interdit l'affiliation. Utilise Cloudflare Pages.")
  const manquants = (Object.keys(EDITEUR) as Champ[]).filter((c) => !env[c]?.trim())
  if (manquants.length) throw new Error(`Liens eBay rémunérés sans mentions légales. Ajoute aussi : ${manquants.map((c) => `${c} (${EDITEUR[c]})`).join(', ')}.`)
}
