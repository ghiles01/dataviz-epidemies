# Architecture

## Vue d'ensemble

```
                        ┌──────────────────────────────────────────────┐
  GRAND PUBLIC          │ Site public (GitHub Pages)                   │
  (sans compte)         │ - visualisations D3 : calendrier, comparateur│
                        │   de saisons, carte + nuage de la vaccination│
                        │   par région, virus et vaccin                │
                        │ - articles publiés (les conclusions)         │
                        └──────────────▲───────────────────────────────┘
                                       │ publication d'un article
                        ┌──────────────┴───────────────────────────────┐
  ANALYSTES / ADMINS    │ Tableau de bord (connexion requise)          │
  (avec compte)         │ - croisements et corrélations                │
                        │ - « Créer un article » depuis un graphique   │
                        │ - validation des articles (admin)            │
                        └──────────────────────────────────────────────┘

pipeline/ (Python) ──> PostgreSQL ──> backend/ (FastAPI) ──> frontend/ (React + D3.js)
        └──────── copie JSON de secours (frontend/public/donnees/) ────────┘
```

## Les briques

| Brique | Technologies | Rôle |
|---|---|---|
| `pipeline/` | Python, pandas, SQLAlchemy | Télécharge les sources, nettoie, calcule les indicateurs par saison, remplit la base, exporte la copie JSON |
| `backend/` | FastAPI, SQLAlchemy, Alembic, PostgreSQL | API publique (données, croisements, articles publiés) et API des comptes (connexion, analyses, rédaction, validation) |
| `frontend/` | Vite, React, TypeScript, **D3.js** | Site public et tableau de bord |

## Base de données

Le schéma est défini dans `backend/app/db/modeles.py` et créé par les migrations Alembic.

| Table | Remplie par | Contenu |
|---|---|---|
| `incidence_hebdo` | pipeline | maladie, zone, semaine (AAAASS), saison, incidence et taux pour 100 000 hab. avec leurs bornes |
| `indicateur_saison` | pipeline | par maladie, zone et saison : intensité, taux au pic, semaine du pic |
| `couverture_vaccinale` | pipeline (Odissé + saisie manuelle) | saison, zone (France ou région), groupe d'âge, taux (%) |
| `virus_saison` | pipeline (FluNet) | saison, sous-type, nombre de détections, part |
| `souche_vaccinale` | pipeline (saisie manuelle) | saison, sous-type, souche recommandée |
| `efficacite_vaccinale` | pipeline (saisie manuelle) | saison, virus ciblé, efficacité (%) et intervalle |
| `croisement_saison` | pipeline | une ligne par saison complète (grippe, France) avec tous les facteurs, base des croisements |
| `utilisateur` | backend | email, nom, mot de passe haché, rôle (`analyste`, `admin`) |
| `analyse` | backend | graphique sauvegardé : `type_graphique` + `config` (JSON) |
| `article` | backend | titre, chapeau, texte Markdown, analyse liée, statut |

## Cycle de vie d'un article

```
brouillon ──soumettre──> soumis ──publier (admin)──> publie
                           └──refuser (admin)──> refuse ──modifier──> brouillon
```

## Un graphique dans un article

Une analyse enregistre `{ typeGraphique, config }`, par exemple
`{ "typeGraphique": "nuage_croisement", "config": { "maladie": "grippe", "x": "couverture_65_plus", "y": "intensite" } }`.
Le registre (`frontend/src/charts/registre.ts`) sait, pour chaque `typeGraphique`, recharger les données
et appeler la même fonction D3 : le lecteur de l'article voit exactement le graphique de l'analyste, interactif.

## Fonctionnement sans API

Les pages publiques interrogent l'API ; si elle ne répond pas (ou n'est pas configurée, comme sur GitHub Pages),
elles lisent la copie JSON de `frontend/public/donnees/`, produite par le pipeline et par le backend.
Le tableau de bord, lui, a toujours besoin de l'API.

## Hébergement

| Partie | Hébergeur | Adresse |
|---|---|---|
| Site public | GitHub Pages (`.github/workflows/pages.yml`) | https://ghiles01.github.io/dataviz-epidemies/ |
| API | Render, offre gratuite, Francfort (`backend/Dockerfile`) | https://dataviz-epidemies-api.onrender.com |
| Base PostgreSQL 16 | Neon, offre gratuite, Francfort | (privée) |

- **Render** reconstruit l'API à chaque fusion sur `main` ; au démarrage, `alembic upgrade head` met la base
  à jour. Variables : `DATABASE_URL` (`postgresql+psycopg://…?sslmode=require`), `JWT_SECRET`,
  `CORS_ORIGINES=https://ghiles01.github.io`.
- **Site** : la variable de dépôt `VITE_API_URL` (Settings > Secrets and variables > Actions > Variables) donne
  l'adresse de l'API au build. L'adresse est un paramètre : changer d'hébergeur ne touche pas au code.
- **Mise à jour automatique des données** (`.github/workflows/donnees.yml`) : chaque lundi matin, et à la
  demande (Actions > Mise à jour des données > Run workflow), GitHub télécharge les sources, remplit Neon et,
  si les données ont changé, enregistre les JSON sur `main` puis republie le site. Il utilise le secret de
  dépôt `DATABASE_URL` (même adresse que sur Render). La saison en cours est calculée à partir de la date.
- **À la main** (depuis un réseau qui laisse passer le port 5432 ; le wifi du campus le bloque) :
  `set DATABASE_URL=postgresql+psycopg://…` puis `python -m pipeline charger`. Compte admin :
  `python -m app.creer_admin` avec la même variable.
- L'offre gratuite de Render met l'API en veille après 15 min sans visite (≈ 1 min pour repartir) ; les vues
  publiques lisent alors la copie JSON.
