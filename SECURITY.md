# Sécurité

Seule la version en ligne est suivie. Pour signaler une faille, [ouvre un ticket](https://github.com/djaxxx/CProject/issues) sans donner le détail qui permettrait de l'exploiter : demande d'abord un contact privé.

Ce que le site ne fait pas limite déjà les risques : ni serveur, ni base de données, ni compte, ni cookie, ni script venu d'ailleurs.

- Chaque page porte une règle CSP écrite à la construction (`lib/securite.ts`) : seuls les scripts du site s'exécutent, et la page ne peut rien envoyer à un autre site.
- Les adresses partagées et les annonces collées sont relues champ par champ (`lib/partage.ts`, `lib/lecture.ts`). Aucun texte n'est inséré comme du HTML.
- Les relevés de prix sont contrôlés avant publication (`lib/maj.ts`), et le robot n'a le droit d'écrire que pendant l'étape qui publie.
- Seul le propriétaire du dépôt peut changer une cote par formulaire.
- Les actions GitHub sont figées par empreinte. Les mises à jour attendent sept jours. CodeQL analyse le code chaque semaine.
