# Étape 4 — Développement : données, API et charte (28-29/11/2026)

**Fait (Ghiles, lots 1 et 2)**
- Pipeline (`pipeline/`) : téléchargement de Sentinelles, FluNet et de la vaccination par région ; lecture des
  données saisies à la main ; découpage en saisons ; pic, semaine du pic et cumul par saison ; tables de
  croisement ; export JSON du site ; remplissage de PostgreSQL quand la base est disponible. 24 tests.
- Base de données : 10 tables (7 de données, 3 pour l'application) et migration Alembic.
- API (`backend/`) :
  - routes publiques des données et des croisements, avec corrélations de Pearson et Spearman ;
    leurs réponses sont identiques aux fichiers JSON (vérifié sur une vraie base PostgreSQL) ;
  - comptes avec connexion par jeton (JWT), analyses enregistrées, circuit des articles
    (brouillon → soumis → publié ou refusé par un admin) ; commande `python -m app.creer_admin`. 12 tests.
- Données JSON du site générées par le pipeline et ajoutées dans `frontend/public/donnees/`.
- Charte graphique : emblème « virus en réseau » de la charte, recoloré aux couleurs des visualisations
  (variante C) ; favicon, logos clair/sombre, 6 icônes ; couleurs et logo appliqués au site
  (`docs/charte-graphique.md`).
- Guide de travail détaillé transmis à Youcef pour le frontend (lots 3 et 4).

**Décisions**
- Le site public fonctionne sans backend (GitHub Pages) grâce aux JSON ; l'API sert au tableau de bord.
- Dans 32 saisons sur 1 617, deux semaines ont le même pic : on retient la première.
- Teal et cyan de la charte d'origine trop proches pour distinguer 3 sous-types : on garde bleu / orange /
  vert d'eau, vérifiés pour les daltoniens.

**Problèmes / questions ouvertes**
- Hébergement de l'API (et donc du tableau de bord en ligne) à décider.
- Données à jour au 27/11/2026 (semaine 47) : relancer le pipeline avant la soutenance.
