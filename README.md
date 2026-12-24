# RigMarket

« Combien vaut ce PC, son annonce est-elle au bon prix, et quelle pièce d'occasion ira dedans ? »

Site entièrement statique : ni serveur, ni base de données, ni compte. La configuration tient dans l'adresse de la page. Les prix se mettent à jour seuls, chaque jour.

## Ce qui tourne tout seul

| Quoi | Quand | Où |
|---|---|---|
| Relevé des prix, tests, construction, publication | deux fois par jour, vers 5 h 17 et 11 h 47 UTC, le second passage rattrapant le premier | `.github/workflows/prix.yml` |
| Cotes envoyées par formulaire : contrôle, tests, publication | dès l'envoi | `.github/workflows/cotes.yml` |
| Contrôle du site en ligne et des failles connues | juste après | `.github/workflows/prix.yml` |
| Tests complets, avec un vrai navigateur | à chaque envoi | `.github/workflows/tests.yml` |
| Mises à jour mineures des dépendances, fusionnées après les tests | chaque semaine | `.github/dependabot.yml` |
| Recherche de failles dans le code (CodeQL) | à chaque envoi et chaque lundi | `.github/workflows/codeql.yml` |
| Passage à l'adresse Cloudflare, une fois le projet créé | dans les minutes ou les heures qui suivent | `.github/workflows/bascule.yml` |

GitHub ne lance les tâches planifiées que depuis la **branche par défaut**.

En cas de problème durable, un ticket « RigMarket : intervention nécessaire » s'ouvre dans le dépôt. Il se ferme seul quand tout est rentré dans l'ordre. Un raté d'un jour ou deux ne déclenche rien.

## Ce qui reste à faire à la main

- **Tous les trois à cinq mois** : ajouter quelques prix d'occasion récents avec [ce formulaire](https://github.com/djaxxx/CProject/issues/new?template=cotes.yml), sans toucher au code. Un ticket le rappelle. Seul le propriétaire du dépôt est pris en compte. Les alimentations et les anciennes cartes mères n'ont qu'un repère large (`lib/reperes.ts`) : ce sont les relevés les plus utiles. Aucune source d'occasion française réutilisable et automatisable n'a été trouvée : l'API d'eBay interdit d'en tirer des prix conseillés.

## Mise en ligne

Le dépôt est relié à Vercel, plan gratuit : chaque commit sur la branche par défaut est publié, relevés de prix compris, à l'adresse écrite dans `lib/site.ts`. Le dépôt doit rester public, sinon le plan gratuit refuse les commits du robot.

Ce plan interdit tout usage commercial, affiliation comprise. Le site est prêt pour Cloudflare Pages, gratuit et sans cette limite.

### Passer sur Cloudflare Pages

1. Sur https://dash.cloudflare.com : **Workers & Pages**, **Create application**, puis le lien **Pages** en bas de la page, **Import an existing Git repository**. N'autorise que ce dépôt.
2. Nom du projet : il devient l'adresse, par exemple `rigmarket-fr` donne `rigmarket-fr.pages.dev` (`rigmarket` est déjà pris par quelqu'un d'autre). Branche de production : `master`. Commande : `npm run build`. Dossier : `out`.
3. Le reste est automatique. Le robot repère le site construit par Cloudflare, vérifie qu'il répond avec des prix récents, change l'adresse dans `lib/site.ts`, fait rediriger l'ancien site avec `vercel.json`, puis ouvre un ticket pour prévenir. Garde le projet Vercel : il ne sert plus qu'à rediriger.

Pour un nom de domaine acheté plus tard : relie-le dans le projet Cloudflare, puis lance **Actions**, **Passage à Cloudflare**, **Run workflow** avec la nouvelle adresse.

## Gagner de l'argent

Les liens d'achat vers eBay peuvent rapporter une commission. Ils sont ordinaires tant que rien n'est configuré. Pour les activer, ajoute ces variables dans le projet Cloudflare (**Settings**, **Variables and Secrets**), puis relance un déploiement :

| Variable | Contenu |
|---|---|
| `EBAY_CAMPAGNE` | numéro de campagne [eBay Partner Network](https://partnernetwork.ebay.com/solutions/joining-the-ebay-partner-network) |
| `EDITEUR_NOM` | prénom, nom, puis « EI » |
| `EDITEUR_ADRESSE`, `EDITEUR_TELEPHONE`, `EDITEUR_COURRIEL`, `EDITEUR_SIREN` | mentions obligatoires d'un site professionnel, affichées sur `/mentions/` |

Les liens portent alors la mention « publicité » et les mentions légales changent seules. La construction échoue, et l'ancienne version reste en ligne, si une mention manque ou si le site est encore chez Vercel. Il faut avoir déclaré une micro-entreprise avant le premier revenu.

`GOOGLE_VERIFICATION` accepte le code de la balise de Google Search Console, pour suivre l'arrivée des visiteurs sans rien installer sur le site.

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

1. `lib/cotes.json` contient des cotes d'occasion publiées, datées et sourcées. Seules y figurent des sources qui acceptent la citation, avec quelques chiffres isolés. N'y ajoute pas FlipDeal, Xyrotek ni JeChange : ils interdisent toute reprise sans accord écrit.
2. `public/donnees/marche.json` contient l'évolution du marché du neuf : l'[indice LaBonneConfig](https://labonneconfig.fr/indice-prix-gpu-cpu) (CC BY 4.0, citation obligatoire) et le [baromètre RamRadar](https://www.ramradar.fr/barometre-prix-ram) (citation de la source demandée).
3. `lib/prix.ts` ramène chaque cote à aujourd'hui avec cet indice, prend la médiane et en déduit une fourchette et une fiabilité. Sans cote, une pièce encore en rayon est estimée d'après son prix neuf.
4. Sans cote ni prix neuf, `lib/modele.ts` calcule le prix d'une carte graphique ou d'un processeur à partir des modèles comparables : régression sur la vitesse, la marque et la mémoire, corrigée par l'écart constaté sur les voisins. Hors de la zone couverte par des modèles cotés, la pièce n'est pas chiffrée.
5. Personne ne publie de cote pour les alimentations, les boîtiers et les anciennes cartes mères. `lib/reperes.ts` donne un ordre de grandeur, choisi par le site et toujours affiché avec une fiabilité faible. Une vraie cote le remplace dès qu'elle existe. Les prix neufs qu'il contient sont à relire une fois par an.

Les vitesses de `lib/performances.json` viennent de [Blender Open Data](https://opendata.blender.org/) (CC0). Elles changent peu : `npm run performances` une fois par an suffit, ou à la sortie d'une nouvelle génération. Elles servent au prix, pas à classer les cartes en jeu.

`tests/prix.test.ts` cache tour à tour chaque cote et vérifie que le calcul la retrouve. Au 22 décembre 2026, l'écart médian est de 9 % pour les cartes graphiques et de 14 % pour les processeurs.

### Garde-fous du relevé (`lib/maj.ts`)

- Colonnes, monnaie, dates et bornes sont contrôlées. Un fichier inattendu est refusé en bloc et les anciens prix restent.
- Un indice qui varie de plus de 25 % d'un relevé à l'autre est refusé.
- Un modèle qui varie de plus de 40 % attend sept jours de confirmation.
- Une carte graphique vue dans une seule annonce est ignorée.
- Rien n'est publié si un test ou la construction du site échoue.

## Lire une annonce ou un PC

`lib/lecture.ts` retrouve les pièces dans un texte libre : annonce, copie d'« Informations système » de Windows ou fichier DxDiag. La carte graphique peut aussi être lue par le navigateur, sauf dans Firefox, qui masque le modèle. Tout se passe chez le visiteur. Ce qui est déduit est signalé à l'écran.

Une annonce mal lue ? Ajoute son texte, sans nom ni adresse, à la liste de `tests/lecture.test.ts`, puis corrige jusqu'à ce que le test passe.

## Sécurité

`npm run build` écrit dans chaque page une règle CSP limitée à ses propres scripts (`lib/securite.ts`). Un script venu d'ailleurs, un outil de mesure par exemple, sera donc bloqué tant qu'il n'y est pas ajouté. Les en-têtes sont écrits deux fois, dans `public/_headers` pour Cloudflare et `vercel.json` pour Vercel : un test vérifie qu'ils sont identiques. Le reste est dans [SECURITY.md](SECURITY.md).

## Couleurs

Le mode sombre suit le réglage de l'appareil. `app/globals.css` y inverse les valeurs des couleurs : une page n'a rien à prévoir, sauf d'utiliser `bg-carte` au lieu de `bg-white`, et `bg-accent` sous du texte blanc.

## Compatibilité

Les règles sont dans `lib/compatibilite.ts` et `lib/generations.ts`. Les générations acceptées par chipset suivent les tableaux d'AMD et d'Intel, cités dans le fichier. Une donnée manquante ne vaut jamais « compatible ».

## Catalogue des pièces

`public/donnees` vient de [BuildCores OpenDB](https://github.com/buildcores/buildcores-open-db), commit `a3795382f9` du 7 septembre 2026, sous licence ODC-By 1.0.

**N'importe pas une version plus récente** : depuis octobre 2026, la base est sous licence non commerciale (CC BY-NC-SA 4.0). Pour régénérer les fichiers : `npm run catalogue -- <dossier open-db>`.
