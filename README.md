# RigMarket

« Combien vaut mon PC, et quelle pièce d'occasion ira dedans ? »

Site entièrement statique : ni serveur, ni base de données, ni compte. La configuration tient dans l'adresse de la page. Les prix se mettent à jour seuls, chaque jour.

## Ce qui tourne tout seul

| Quoi | Quand | Où |
|---|---|---|
| Relevé des prix, tests, construction, publication | chaque jour vers 5 h 17 UTC | `.github/workflows/prix.yml` |
| Contrôle du site en ligne et des failles connues | juste après | `.github/workflows/prix.yml` |
| Tests complets, avec un vrai navigateur | à chaque envoi | `.github/workflows/tests.yml` |
| Mises à jour mineures des dépendances, fusionnées après les tests | chaque semaine | `.github/dependabot.yml` |

GitHub ne lance les tâches planifiées que depuis la **branche par défaut**.

En cas de problème durable, un ticket « RigMarket : intervention nécessaire » s'ouvre dans le dépôt. Il se ferme seul quand tout est rentré dans l'ordre. Un raté d'un jour ou deux ne déclenche rien.

## Ce qui reste à faire à la main

- **Tous les trois à cinq mois** : ajouter quelques cotes d'occasion récentes dans `lib/cotes.json`. Un ticket le rappelle. Aucune source d'occasion française réutilisable et automatisable n'a été trouvée : l'API d'eBay interdit d'en tirer des prix conseillés.

## Mise en ligne

Le dépôt est relié à Vercel, plan gratuit : chaque commit sur la branche par défaut est publié sur https://c-project-xi.vercel.app, relevés de prix compris. Deux conditions pour que cela reste vrai :

- **Dépôt public.** Avec un dépôt privé, le plan gratuit refuse les commits du robot, donc les prix du jour.
- **Usage non commercial.** Avant toute publicité, affiliation ou vente, déplace le site vers Cloudflare Pages, gratuit lui aussi : projet Pages **relié à Git**, commande `npm run build`, dossier `out`. Change ensuite l'adresse et l'hébergeur dans `lib/site.ts`.

## Développer

Node 22 ou plus récent.

```bash
npm install
npm run dev               # http://localhost:3000
npm test
npm run typecheck
npm run build             # écrit le site dans out/
npm run test:navigateur   # demande Google Chrome, ou CHROME=/chemin/du/navigateur
npm run prix              # relève les prix du jour
```

## Comment un prix est calculé

1. `lib/cotes.json` contient des cotes d'occasion publiées, datées et sourcées. Ces sites n'autorisent pas la reprise de leurs tableaux : on n'y prélève que quelques chiffres isolés, toujours cités.
2. `public/donnees/marche.json` contient l'évolution du marché du neuf : l'[indice LaBonneConfig](https://labonneconfig.fr/indice-prix-gpu-cpu) (CC BY 4.0, citation obligatoire) et le [baromètre RamRadar](https://www.ramradar.fr/barometre-prix-ram) (citation de la source demandée).
3. `lib/prix.ts` ramène chaque cote à aujourd'hui avec cet indice, prend la médiane et en déduit une fourchette et une fiabilité. Sans cote, une pièce encore en rayon est estimée d'après son prix neuf. Sans rien, elle n'est pas chiffrée.

`tests/prix.test.ts` compare le résultat à des cotes témoins qui ne servent pas au calcul.

### Garde-fous du relevé (`lib/maj.ts`)

- Colonnes, monnaie, dates et bornes sont contrôlées. Un fichier inattendu est refusé en bloc et les anciens prix restent.
- Un indice qui varie de plus de 25 % d'un relevé à l'autre est refusé.
- Un modèle qui varie de plus de 40 % attend sept jours de confirmation.
- Une carte graphique vue dans une seule annonce est ignorée.
- Rien n'est publié si un test ou la construction du site échoue.

## Compatibilité

Les règles sont dans `lib/compatibilite.ts` et `lib/generations.ts`. Les générations acceptées par chipset suivent les tableaux d'AMD et d'Intel, cités dans le fichier. Une donnée manquante ne vaut jamais « compatible ».

## Catalogue des pièces

`public/donnees` vient de [BuildCores OpenDB](https://github.com/buildcores/buildcores-open-db), commit `a3795382f9` du 7 septembre 2026, sous licence ODC-By 1.0.

**N'importe pas une version plus récente** : depuis octobre 2026, la base est sous licence non commerciale (CC BY-NC-SA 4.0). Pour régénérer les fichiers : `npm run catalogue -- <dossier open-db>`.
