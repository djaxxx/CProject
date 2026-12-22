import type { Metadata } from 'next'
import { PARTS, SOURCE_PRIX } from '@/lib/estimation'
import { SITE } from '@/lib/site'

export const metadata: Metadata = { title: 'Méthode, sources et mentions | RigMarket' }
const pct = ([bas, haut]: [number, number]) => `${Math.round(bas * 100)} à ${Math.round(haut * 100)} %`

export default function Mentions() {
  return (
    <div className="max-w-2xl space-y-8 [&_h2]:text-xl [&_h2]:font-bold [&_p]:mt-2 [&_p]:text-slate-700">
      <h1 className="text-3xl font-extrabold tracking-tight">Méthode, sources et mentions</h1>
      <section>
        <h2>Comment le prix est estimé</h2>
        <p>Le repère part du prix neuf le plus bas constaté, puis applique une décote : {pct(PARTS.actuelle)} du neuf pour une carte graphique récente, {pct(PARTS.ancienne)} pour une ancienne génération et {pct(PARTS.processeur)} pour un processeur. C&apos;est un ordre de grandeur, pas une cote officielle.</p>
        <p>Si tu saisis des prix d&apos;annonces, leur médiane remplace le repère. Les pièces sans prix ne sont pas comptées.</p>
      </section>
      <section>
        <h2>Limites de la compatibilité</h2>
        <p>Le site compare le socket, le type de mémoire, la puissance de l&apos;alimentation, la longueur de la carte graphique et le format du boîtier. Il ne contrôle ni la version du BIOS, ni la hauteur du ventirad, ni les connecteurs. Vérifie les fiches des fabricants avant d&apos;acheter.</p>
      </section>
      <section>
        <h2>Sources</h2>
        <p>Prix neufs : <a className="lien" href={SOURCE_PRIX.url}>{SOURCE_PRIX.source}</a>, relevé du {new Date(SOURCE_PRIX.releve).toLocaleDateString('fr-FR', { dateStyle: 'long' })}, sous licence <a className="lien" href="https://creativecommons.org/licenses/by/4.0/deed.fr">CC BY 4.0</a>. Les fourchettes d&apos;occasion sont calculées par RigMarket.</p>
        <p>Caractéristiques : contient des données de <a className="lien" href="https://github.com/buildcores/buildcores-open-db">BuildCores OpenDB</a>, version du 7 septembre 2026, mises à disposition sous <a className="lien" href="https://opendatacommons.org/licenses/by/1-0/">licence ODC-By 1.0</a> et réduites aux champs utiles.</p>
      </section>
      <section>
        <h2>Vie privée</h2>
        <p>Pas de compte, de cookie ni de mesure d&apos;audience. Ta configuration reste dans ton navigateur et dans l&apos;adresse de la page. Elle n&apos;est transmise que si tu partages le lien.</p>
      </section>
      <section>
        <h2>Éditeur et hébergement</h2>
        <p>{SITE.nom} est un projet personnel. Contact : <a className="lien" href={SITE.contact}>signaler un problème</a>.</p>
        <p>Hébergement : Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis.</p>
        <p>RigMarket ne vend rien et n&apos;est affilié ni à leboncoin, ni à eBay, ni aux fabricants cités.</p>
      </section>
    </div>
  )
}
