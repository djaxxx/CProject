import { nomPiece, type Fourchette } from './estimation'
import { PIECES, type Pc, type Piece } from './types'

type Etendue = Pick<Fourchette, 'bas' | 'haut'>
const dizaine = (n: number) => Math.round(n / 10) * 10
const milieu = ({ bas, haut }: Etendue) => dizaine((bas + haut) / 2)

export type Jugement = {
  niveau: 'suspect' | 'bon' | 'normal' | 'haut' | 'cher'
  /** Écart avec le bord de la fourchette, positif au-dessus, négatif en dessous, nul à l'intérieur. */
  ecart: number
  /** Montant à proposer, quand le prix demandé dépasse le milieu de la fourchette. */
  offre: number | null
}

/** Situe un prix demandé par rapport à l'estimation. */
export function juger(prix: number, valeur: Etendue): Jugement | null {
  if (!(prix > 0) || valeur.haut <= 0) return null
  const niveau = prix < Math.round(valeur.bas * 0.6) ? 'suspect' : prix < valeur.bas ? 'bon' : prix <= valeur.haut ? 'normal' : prix <= Math.round(valeur.haut * 1.15) ? 'haut' : 'cher'
  const ecart = prix < valeur.bas ? prix - valeur.bas : prix > valeur.haut ? prix - valeur.haut : 0
  return { niveau, ecart, offre: prix > milieu(valeur) ? milieu(valeur) : null }
}

/** Prix à afficher, avec une marge de négociation, et plancher sous lequel ne pas descendre. */
export const prixDeVente = (v: Etendue) => ({ affiche: Math.max(dizaine(v.haut), 10), plancher: Math.max(dizaine(v.bas), 10) })

const TITRES: Record<Piece, string> = { gpu: 'Carte graphique', cpu: 'Processeur', cm: 'Carte mère', ram: 'Mémoire', ssd: 'Stockage', alim: 'Alimentation', boitier: 'Boîtier' }

/** Retire du nom ce qu'un acheteur n'a pas besoin de lire : format, couleur, connectique. */
export const nomCourt = (nom: string) => nom.replace(/^(Carte mère|Alimentation) /, '')
  .split(/ (?:(?:Micro|Mini|E)[- ]?)?e?(?:ATX|ITX|DTX)\b| (?:Mid|Mini|Full)[- ]Tower\b| LGA ?\d| AM\d\b| DDR\d\b| Tempered\b/i)[0]

/** Titre et texte prêts à coller dans une annonce. Ce que le site ignore reste à compléter entre crochets. */
export function rediger(pc: Pc, prix: number) {
  const lignes = PIECES.flatMap((p) => { const nom = nomPiece(pc, p); return nom ? [{ p, nom: nomCourt(nom) }] : [] })
  const bref = (nom: string) => nom.replace(/^(GeForce|Radeon|AMD|Intel Core|Intel) /, '')
  const nomDe = (p: Piece) => { const l = lignes.find((x) => x.p === p); return l && bref(l.nom) }
  const seule = lignes.length === 1
  // Les titres d'annonce sont courts : la mémoire et le SSD passent après la carte et le processeur.
  const morceaux = [nomDe('gpu'), nomDe('cpu'), pc.ramGo && `${pc.ramGo} Go`, nomDe('ssd')].filter(Boolean) as string[]
  let titre = seule ? `${TITRES[lignes[0].p]} ${bref(lignes[0].nom)}` : pc.gpu ? 'PC gamer' : 'PC fixe'
  if (!seule) for (const m of morceaux) if (`${titre} ${m}`.length <= 50) titre += titre.startsWith('PC') && !titre.includes(',') && titre.length < 9 ? ` ${m}` : `, ${m}`

  const texte = [
    'Bonjour,',
    '',
    seule ? `Je vends ma pièce : ${lignes[0].nom}.` : 'Je vends mon PC, composé de :',
    ...(seule ? [] : lignes.map(({ p, nom }) => `- ${TITRES[p]} : ${nom}`)),
    '',
    'Acheté en : [année]',
    'État : [parfait, bon, défauts à signaler]',
    'Facture et boîtes : [oui ou non]',
    'Essai possible avant achat : [oui ou non]',
    '',
    `Prix : ${prix} €`,
    'Remise en main propre à [ville].',
  ].join('\n')
  return { titre, texte }
}

/** Message à envoyer au vendeur : les questions qui comptent, puis une offre si le prix est trop haut. */
export function messageVendeur(absentes: string[], offre: number | null): string {
  const inconnues = absentes.map((a) => ({ 'carte graphique': 'de la carte graphique', processeur: 'du processeur', 'carte mère': 'de la carte mère', mémoire: 'de la mémoire', SSD: 'du SSD', alimentation: "de l'alimentation", boîtier: 'du boîtier' })[a] ?? a)
  const modeles = inconnues.length > 1 ? `${inconnues.slice(0, -1).join(', ')} et ${inconnues.at(-1)}` : inconnues[0]
  return [
    'Bonjour,',
    '',
    'Votre PC m\'intéresse. Avant de me déplacer :',
    ...(modeles ? [`- Quel est le modèle exact ${modeles} ?`] : []),
    '- Depuis quand l\'avez-vous, et avez-vous les factures ?',
    '- Est-il possible de l\'essayer en jeu une dizaine de minutes sur place ?',
    ...(offre ? ['', `Si tout fonctionne, je vous en propose ${offre} €, à régler sur place.`] : []),
    '',
    'Merci d\'avance.',
  ].join('\n')
}
