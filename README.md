# RigMarket

« Combien vaut mon PC, et quelle pièce d'occasion ira dedans ? »

Site entièrement statique : ni serveur, ni base de données, ni compte. La configuration tient dans l'adresse de la page.

## Développer

Node 22 ou plus récent.

```bash
npm install
npm run dev        # http://localhost:3000
npm test
npm run typecheck
npm run build      # écrit le site dans out/
```

## Mettre en ligne gratuitement (Cloudflare Pages)

Dans Cloudflare, **Workers & Pages**, crée un projet Pages relié à ce dépôt :

- commande de build : `npm run build`
- dossier de sortie : `out`
- variable d'environnement : `NODE_VERSION` = `22`

Le plan Hobby de Vercel est à éviter si le site devient commercial.

## Mettre à jour les prix (une fois par mois)

Recopie dans `lib/prix.json` les prix neufs de l'[indice LaBonneConfig](https://labonneconfig.fr/indice-prix-gpu-cpu) (CC BY 4.0, citation obligatoire) et change la date `releve`. Les noms doivent exister dans `public/donnees` : `npm test` le vérifie.

Les décotes sont dans `lib/estimation.ts` (`PARTS`). Elles sont calées sur 13 cotes publiées par [zeus-pc.com](https://zeus-pc.com/argus-occasion/) (octobre 2026) et [okaz-ia.fr](https://www.okaz-ia.fr/prix/rtx-3070) (décembre 2026). Ce sont des ordres de grandeur, à recaler régulièrement.

## Catalogue des pièces

`public/donnees` vient de [BuildCores OpenDB](https://github.com/buildcores/buildcores-open-db), commit `a3795382f9` du 7 septembre 2026, sous licence ODC-By 1.0.

**N'importe pas une version plus récente** : depuis octobre 2026, la base est sous licence non commerciale (CC BY-NC-SA 4.0). Pour régénérer les fichiers : `npm run catalogue -- <dossier open-db>`.
