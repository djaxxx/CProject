/** Numéro de campagne eBay Partner Network. Vide : liens ordinaires, sans rémunération. */
const CAMPAGNE = (process.env.EBAY_CAMPAGNE ?? '').trim()
export const REMUNERE = CAMPAGNE !== ''

const requete = (nom: string) => encodeURIComponent(nom.replace(/^(AMD|Intel|GeForce|Radeon) /, ''))

/**
 * Lien d'achat eBay. `origine` indique dans le tableau de bord eBay quelle page a servi, rien sur le visiteur.
 * Paramètres : https://developer.ebay.com/api-docs/buy/static/ref-epn-link.html (mkrid = eBay France).
 */
export function lienEbay(nom: string, origine: string, campagne = CAMPAGNE): string {
  const url = `https://www.ebay.fr/sch/i.html?_nkw=${requete(nom)}`
  return campagne ? `${url}&${new URLSearchParams({ mkevt: '1', mkcid: '1', mkrid: '709-53476-19255-0', campid: campagne, toolid: '10001', customid: origine })}` : url
}
export const lienLeboncoin = (nom: string) => `https://www.leboncoin.fr/recherche?text=${requete(nom)}`
/** Ventes terminées : sert à relever des prix, pas à acheter. Jamais rémunéré. */
export const lienVendus = (nom: string) => `https://www.ebay.fr/sch/i.html?_nkw=${requete(nom)}&LH_Sold=1&LH_Complete=1`
