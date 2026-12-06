# Politique de sécurité

## Signaler une vulnérabilité

Merci de ne **pas** ouvrir d'issue publique pour une faille de sécurité.

- Utilisez le signalement privé GitHub : onglet **Security → Report a vulnerability** de ce dépôt.
- À défaut, les coordonnées de la rédaction figurent sur la page [Mentions légales](https://saasbrief.vercel.app/mentions-legales).

Merci d'indiquer : l'URL ou le fichier concerné, les étapes pour reproduire, l'impact estimé. Nous accusons réception sous
7 jours et corrigeons les failles confirmées en priorité. Aucune action en justice n'est engagée contre qui signale de bonne foi,
sans accès aux données de tiers, sans déni de service et en laissant un délai raisonnable pour corriger.

## Périmètre

Le site est statique (Astro) hébergé sur Vercel ; la seule fonction serveur est `api/submit.js` (formulaire « Soumettre un outil »).
Le site ne gère ni comptes, ni paiements, ni base de données.

Voir [`docs/SECURITE.md`](docs/SECURITE.md) pour les mesures en place et les réglages à faire côté GitHub/Vercel.
