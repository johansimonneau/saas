# Sécurité de SaaSbrief

Dernière revue : 2026-12-06. Politique de signalement : [`SECURITY.md`](../SECURITY.md).

## 1. Mesures en place dans le code

| Domaine | Mesure | Où |
|---|---|---|
| En-têtes HTTP | HSTS (2 ans, preload), `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` restrictive, COOP/CORP | `vercel.json` |
| CSP | `default-src 'self'`, scripts « self » + empreintes des scripts Astro, `connect-src` limité à Web3Forms, `frame-src 'none'`, `form-action 'self'`, `upgrade-insecure-requests` | `astro.config.mjs` |
| API `/api/submit` | Origine obligatoire (même domaine) + `Sec-Fetch-Site`, JSON uniquement, taille limitée (40 ko), honeypot, délai minimal de remplissage (4 s), validation stricte, erreurs publiques génériques (détails dans les journaux serveur), `no-store`, `noindex` | `api/submit.js`, `vercel.json` |
| Contenu | Build bloqué si un article ou une fiche contient du HTML brut, un schéma d'URL dangereux (`javascript:`, `data:`…), des identifiants dans une URL, un `mailto:`/`tel:`, l'identité de l'éditeur, ou un lien vers le site de l'outil (règle « pas de lien direct ») | `scripts/check-content.mjs` |
| Schémas de contenu | URL en `https://` uniquement ; images en `/tools/…` ou `https://` | `src/content.config.ts` |
| Liens sortants | `rel="noopener noreferrer"` automatique sur les liens externes du Markdown et sur les liens `target="_blank"` | `astro.config.mjs`, composants |
| Identité de l'éditeur | Nom, e-mail, SIREN et adresse masqués dans le HTML (décodés dans le navigateur) ; le build échoue si l'identité apparaît en clair dans un fichier publié | `src/lib/mask.ts`, `src/components/Protected.astro`, `scripts/check-dist.mjs` |
| Dépendances | `ignore-scripts=true` (aucun script d'installation exécuté), `npm audit` en CI, Dependabot (npm + GitHub Actions) | `.npmrc`, `.github/` |
| CI | Droits `contents: read`, `persist-credentials: false`, délais maximum, actions à jour ; le rebuild quotidien n'a aucun droit sur le dépôt et n'affiche jamais l'URL du hook | `.github/workflows/` |
| Divulgation | `security.txt` (RFC 9116) et `SECURITY.md` | `public/.well-known/`, racine |

Limite connue : le masquage de l'identité décourage les robots mais **n'est pas un chiffrement** ; l'identité reste lisible dans le dépôt (`src/config.ts`) et son historique tant que le dépôt est public. La clé Web3Forms est publique par conception (envoi du formulaire depuis le navigateur) : la restreindre à vos domaines (voir ci-dessous).

## 2. Réglages à faire par le propriétaire (non réalisables depuis le code)

### GitHub (dépôt `johansimonneau/saas`)
- [ ] **Passer le dépôt en privé** (Settings → General → Danger Zone → Change visibility). Vercel continue de déployer ; c'est la mesure la plus efficace pour l'identité présente dans l'historique Git.
- [ ] Activer l'**authentification à deux facteurs** (clé de sécurité/passkey de préférence) sur le compte GitHub.
- [ ] Settings → Code security : activer **Dependabot alerts**, **Dependabot security updates**, **Secret scanning** + **Push protection**, **Private vulnerability reporting**, **CodeQL** (configuration par défaut).
- [ ] Settings → Rules → Rulesets (ou Branches) : protéger `main` — PR obligatoire, check `build` obligatoire, force-push et suppression interdits.
- [ ] Settings → Actions → General : « Workflow permissions » = lecture seule ; autoriser seulement les actions GitHub et celles du Marketplace vérifiées.
- [ ] Le dépôt des soumissions (`SUBMISSIONS_REPO`) doit être **privé** (il contient les e-mails des contacts).

### Vercel
- [ ] 2FA sur le compte Vercel.
- [ ] Project → Settings → **Deployment Protection** : protéger les déploiements de prévisualisation (Standard Protection).
- [ ] Project → **Firewall** : règle de limitation de débit sur `/api/submit` (par ex. 5 requêtes/minute/IP) ; activer le mode « Attack Challenge » en cas d'abus.
- [ ] Variables d'environnement `GITHUB_TOKEN` et `SUBMISSIONS_REPO` : marquer `GITHUB_TOKEN` comme **Sensitive**. Utiliser un jeton **fine-grained**, limité au seul dépôt des soumissions, droit « Issues : lecture/écriture » uniquement, avec date d'expiration.
- [ ] Une fois le domaine `saasbrief.fr` connecté : forcer la redirection vers le domaine principal et mettre à jour `Canonical` dans `public/.well-known/security.txt`.

### Web3Forms
- [ ] Dans le tableau de bord Web3Forms, restreindre la clé d'accès aux domaines du site (saasbrief.fr, saasbrief.vercel.app).

## 3. Routine de contrôle
- À chaque PR : le build échoue si le contenu ou le code viole une règle de `scripts/check-content.mjs`, `check-legal.mjs` ou `check-todo.mjs`.
- Chaque semaine : relire et fusionner les PR Dependabot (CI verte requise) ; consulter le job `audit`.
- Chaque année (avant le 1er décembre) : renouveler la date `Expires` de `security.txt`.
