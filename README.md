<p align="center"><img src="docs/images/logo-social.png" alt="40 ans d'épidémies en France" width="640"></p>

# 40 ans d'épidémies en France

Projet de l'UE **Visualisation interactive de données** — M2 Data Science, Université Claude Bernard Lyon 1 (2026-2027).

> **Qu'est-ce qui rend un hiver d'épidémie plus ou moins fort en France ?**

Une application qui croise l'évolution hebdomadaire de la grippe, de la gastro-entérite et de la varicelle
(réseau Sentinelles, depuis 1984) avec la vaccination et les virus en circulation, pour en tirer des conclusions.

- **Espace public** : visualisations interactives en D3.js et articles qui présentent les conclusions.
- **Espace des comptes** (analystes, admins) : tableau de bord de croisements, sauvegarde des analyses,
  rédaction et validation des articles.

![Capture d'écran du site](docs/images/capture.png)
<!-- À ajouter avant le rendu final : docs/images/capture.png -->

**Site en ligne** : https://TON_PSEUDO.github.io/dataviz-epidemies/ <!-- à compléter -->

## Architecture

```
Sources ouvertes ──> pipeline/ (Python) ──> PostgreSQL ──> backend/ (API FastAPI) ──> frontend/ (React + D3.js)
                            └──────────── copie JSON de secours ──────────────────────────────┘
```

| Dossier | Rôle |
|---|---|
| `pipeline/` | Télécharge, nettoie et croise les données, remplit la base, exporte une copie JSON |
| `backend/` | API : données, croisements, comptes, analyses, articles |
| `frontend/` | Site public et tableau de bord — **tous les graphiques sont en D3.js** |
| `contracts/` | Description de l'API (OpenAPI), générée par le backend |
| `avancement/` | Cahier d'avancement : un fichier par étape du projet |
| `docs/` | Cadrage, architecture, sources de données, guides |

Détails : [docs/architecture.md](docs/architecture.md) · Sources : [docs/donnees.md](docs/donnees.md)

## Démarrer

Le pas-à-pas complet est dans [docs/guides/01_installation.md](docs/guides/01_installation.md).

```
docker compose up -d --build        # base + API sur http://localhost:8000
cd frontend && npm install && npm run dev   # site sur http://localhost:5173
```

## Équipe et organisation

Qui fait quoi et règles de travail : [CONTRIBUTING.md](CONTRIBUTING.md).

| Membre | Lot |
|---|---|
| Ghiles HACID | 1 Données et croisements · 2 Backend |
| Youcef HOUACHE | 3 Visualisations publiques · 4 Tableau de bord et articles |

## Documents du rendu

- [Document de cadrage](docs/cadrage.md)
- [Cahier d'avancement](avancement/)

## Sources des données

Réseau Sentinelles (Inserm, Sorbonne Université), Santé publique France, OMS (FluNet, composition des vaccins).
Liste complète et conditions d'utilisation : [docs/donnees.md](docs/donnees.md).
