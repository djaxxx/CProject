import type { Metadata } from 'next'
import { jour, mois } from '@/components/commun'
import { REMUNERE } from '@/lib/marchands'
import { COTES, MARCHE, REMISE_ANNONCE, SENSIBILITE, SOURCES, SOURCES_MARCHE } from '@/lib/prix'
import { NEUFS } from '@/lib/reperes'
import { editeur, hebergeur, SITE } from '@/lib/site'

export const metadata: Metadata = { title: 'Méthode, sources et mentions | RigMarket' }

export default function Mentions() {
  const e = editeur(process.env)
  return (
    <div className="max-w-2xl space-y-8 [&_h2]:text-xl [&_h2]:font-bold [&_p]:mt-2 [&_p]:text-slate-700">
      <h1 className="text-3xl font-extrabold tracking-tight">Méthode, sources et mentions</h1>
      <section>
        <h2>Comment le prix est estimé</h2>
        <p>Chaque prix part de cotes d&apos;occasion publiées et datées, citées sous la pièce. Elles sont ensuite actualisées chaque jour avec l&apos;évolution du marché du neuf : quand les cartes graphiques neuves prennent 10 %, l&apos;occasion en prend environ {Math.round(SENSIBILITE.gpu * 10)}. Les prix demandés dans les annonces de cartes graphiques sont réduits de {Math.round((1 - REMISE_ANNONCE.gpu!) * 100)} % pour approcher le prix de vente. À défaut de cote, une pièce encore en rayon est estimée d&apos;après son prix neuf.</p>
        <p>Pour les autres cartes graphiques et processeurs, le prix est calculé à partir des modèles comparables qui ont une cote, selon leur vitesse mesurée par Blender Open Data, leur marque et leur mémoire. Vérifié sur des modèles cotés dont on cache la cote, ce calcul s&apos;écarte une fois sur deux de moins de 10 % du prix connu pour les cartes graphiques et de moins de 15 % pour les processeurs. L&apos;écart atteint parfois 35 %.</p>
        <p>La fiabilité est bonne quand une cote récente est confirmée par une autre source ou par le calcul fait sans elle. Elle est faible quand les prix se contredisent, quand le calcul manque de modèles proches, ou quand le prix vaut pour une catégorie entière, comme les cartes mères d&apos;un même chipset.</p>
        <p>Personne ne publie de cote pour les alimentations et les boîtiers : le site retient la moitié du prix neuf courant, relevé chez <a className="lien" href={NEUFS.url}>{NEUFS.nom}</a> en {mois(NEUFS.mois)}. Les cartes mères sans cote suivent celle d&apos;un chipset voisin, avec un écart fixé par le site. Ces deux règles donnent un repère, pas une mesure : la fourchette est large et la fiabilité toujours faible.</p>
        <p>Si tu saisis des prix d&apos;annonces, leur médiane remplace l&apos;estimation. Un prix demandé est jugé normal dans la fourchette, un peu cher jusqu&apos;à 15 % au-dessus, trop cher au-delà. Il s&apos;agit d&apos;ordres de grandeur, pas d&apos;une cote officielle.</p>
      </section>
      <section>
        <h2>Limites de la compatibilité</h2>
        <p>Le site compare le socket, le chipset et la génération du processeur, le type et la quantité de mémoire, la puissance de l&apos;alimentation, la longueur de la carte graphique et le format du boîtier. Les règles de génération suivent les tableaux d&apos;AMD et d&apos;Intel. Il ne contrôle ni la version de ton BIOS, ni la hauteur du ventirad, ni les connecteurs. Vérifie les fiches des fabricants avant d&apos;acheter.</p>
      </section>
      <section>
        <h2>Sources</h2>
        <p>Évolution des cartes graphiques et processeurs : <a className="lien" href={SOURCES_MARCHE.composants.url}>{SOURCES_MARCHE.composants.nom}</a>, sous licence <a className="lien" href="https://creativecommons.org/licenses/by/4.0/deed.fr">CC BY 4.0</a>, relevé du {jour(MARCHE.composants.maj)}. Évolution de la mémoire : <a className="lien" href={SOURCES_MARCHE.memoire.url}>{SOURCES_MARCHE.memoire.nom}</a>, relevé du {jour(MARCHE.memoire.maj)}.</p>
        <p>Cotes d&apos;occasion : {Object.entries(SOURCES).filter(([k]) => k !== 'rigmarket' && COTES.some((c) => c.source === k)).map(([, x]) => x).map((x, i, l) => <span key={x.nom}><a className="lien" href={x.url}>{x.nom}</a>{i < l.length - 2 ? ', ' : i === l.length - 2 ? ' et ' : ''}</span>)}. Les fourchettes affichées sont calculées par RigMarket.</p>
        <p>Vitesse des cartes graphiques et processeurs : <a className="lien" href={SOURCES_MARCHE.performances.url}>{SOURCES_MARCHE.performances.nom}</a>, mesures publiques sous licence CC0, réduites à une note par modèle.</p>
        <p>Caractéristiques : contient des données de <a className="lien" href="https://github.com/buildcores/buildcores-open-db">BuildCores OpenDB</a>, version du 7 septembre 2026, mises à disposition sous <a className="lien" href="https://opendatacommons.org/licenses/by/1-0/">licence ODC-By 1.0</a> et réduites aux champs utiles.</p>
      </section>
      <section>
        <h2>Vie privée</h2>
        <p>Pas de compte, de cookie ni de mesure d&apos;audience. Ta configuration et les annonces que tu gardes pour comparer restent dans ton navigateur et dans l&apos;adresse de la page. Elle n&apos;est transmise que si tu partages le lien. Les annonces collées et la détection du PC sont traitées dans ton navigateur : rien n&apos;est envoyé.{REMUNERE && " En suivant un lien eBay, tu quittes RigMarket : eBay sait que tu viens d'ici et applique ses propres règles."}</p>
      </section>
      <section>
        <h2>Éditeur et hébergement</h2>
        {e
          ? <p>{SITE.nom} est édité par {e.EDITEUR_NOM}, {e.EDITEUR_ADRESSE}. Téléphone : {e.EDITEUR_TELEPHONE}. E-mail : <a className="lien" href={`mailto:${e.EDITEUR_COURRIEL}`}>{e.EDITEUR_COURRIEL}</a>. SIREN : {e.EDITEUR_SIREN}. Directeur de la publication : {e.EDITEUR_NOM.replace(/ EI$/, '')}.</p>
          : <p>{SITE.nom} est un projet personnel.</p>}
        <p>Un problème ou une erreur de prix ? <a className="lien" href={SITE.contact}>Signale-le ici</a>.</p>
        <p>Hébergement : {hebergeur(process.env)}.</p>
        {REMUNERE
          ? <p>RigMarket ne vend rien. Il participe au programme de partenariat d&apos;eBay : ses liens vers eBay sont publicitaires et peuvent lui rapporter une commission. Ils n&apos;influencent ni les prix affichés, ni l&apos;ordre des listes. RigMarket n&apos;est lié ni à leboncoin, ni aux fabricants cités.</p>
          : <p>RigMarket ne vend rien et n&apos;est affilié ni à leboncoin, ni à eBay, ni aux fabricants cités.</p>}
      </section>
    </div>
  )
}
