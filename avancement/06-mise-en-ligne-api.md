# Étape 6 — Correction du pipeline et mise en ligne de l'API (01/12/2026)

**Fait (Ghiles, lots 1 et 2)**
- **Correction de la règle « saison complète »** (`pipeline/src/pipeline/transformation/saisons.py`) :
  une saison était écartée des classements dès qu'une seule semaine n'avait pas de valeur. L'hiver 1988-89
  (une seule valeur vide, semaine 19 de 1989, au printemps) était donc exclu, alors que c'est **l'hiver le plus
  fort depuis 1984** (1 793 cas pour 100 000 au pic). Nouvelle règle : saison terminée, publiée en entier
  (52 semaines) et au plus 2 semaines sans valeur. 3 tests ajoutés ; JSON régénérés (seul le champ `complete`
  change, sur 53 lignes) ; classement des hivers de grippe : 41 au lieu de 40 (PR #10).
- **Base de données en ligne** : PostgreSQL 16 sur Neon (offre gratuite, région Francfort), remplie par le
  pipeline : 83 286 lignes d'incidence, 1 617 indicateurs de saison, 309 couvertures vaccinales, 41 saisons
  croisées.
- **API en ligne** : https://dataviz-epidemies-api.onrender.com (Render, offre gratuite, Francfort), construite
  depuis `backend/Dockerfile` et redéployée à chaque fusion sur `main`. Les tables sont créées au démarrage
  par `alembic upgrade head`. Vérifié : `/api/sante`, `/api/donnees/zones`, connexion d'un compte admin
  (`/api/auth/connexion`, code 200).
- **Site relié à l'API** : variable `VITE_API_URL` du dépôt (Settings > Secrets and variables > Actions),
  utilisée par le déploiement GitHub Pages. Les vues publiques lisent l'API et retombent sur les JSON si elle
  ne répond pas.
- Compte administrateur créé avec `python -m app.creer_admin`.

**Décisions**
- Neon + Render : gratuits, sans carte bancaire, PostgreSQL identique à celui du développement, et
  déploiement automatique depuis GitHub. L'adresse de l'API reste un paramètre (`VITE_API_URL`).
- Variables de Render : `DATABASE_URL` (adresse Neon au format `postgresql+psycopg://…?sslmode=require`),
  `JWT_SECRET` (générée par Render), `CORS_ORIGINES=https://ghiles01.github.io`. Aucun secret dans le dépôt.

**Problèmes rencontrés**
- Premier déploiement en échec : `?sslmode=require` écrit deux fois dans l'adresse de la base.
- Le wifi du campus bloque le port 5432 de PostgreSQL (le port 443 passe) : chargement de Neon fait via le
  partage de connexion d'un téléphone.
- Mot de passe de la base exposé par erreur pendant la mise en place : réinitialisé sur Neon et mis à jour sur
  Render.

**Questions ouvertes**
- L'offre gratuite de Render met l'API en veille après 15 min sans visite (environ 1 min pour se réveiller) :
  ouvrir `/api/sante` avant la soutenance. Les graphiques publics ne sont pas touchés (copie JSON).
- Page de connexion et tableau de bord à brancher sur l'API (lot 4, Youcef).
- Mise à jour des données : manuelle pour l'instant (pipeline à relancer avant la soutenance) ; une tâche
  GitHub Actions hebdomadaire est envisagée.
