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

**Site en ligne** : https://ghiles01.github.io/dataviz-epidemies/ · **API** : https://dataviz-epidemies-api.onrender.com/docs
(hébergement : [docs/architecture.md](docs/architecture.md#hébergement))

## Les vues publiques

Page **Explorer** (`#/explorer`) :

| Vue | Question | État |
|---|---|---|
| Calendrier des épidémies | Quels hivers ont été les plus forts depuis 1984, et quand ? | fait |
| Comparer deux hivers | Où se situe l'hiver en cours par rapport aux autres et à la médiane ? | fait |
| Avant/après Covid | Les autres épidémies ont-elles changé depuis 2020 ? | fait |
| Régions | Quelles régions sont touchées en premier, lesquelles le plus ? | fait |
| Vaccination par région | Les régions moins vaccinées ont-elles des hivers plus forts ? | fait |
| Virus et vaccin | Les hivers dominés par H3N2 ou mal couverts par le vaccin sont-ils plus forts ? | fait |
| Synthèse | Parmi quatre facteurs (virus, vaccin, vaccination, moment du pic), lequel explique la force d'un hiver ? | fait |

Sous chaque graphique : les données en tableau et en CSV, et un lien qui rouvre la vue avec ses réglages.

Page **Articles** (`#/articles`) : les conclusions publiées, chacune avec son graphique interactif
(`#/articles/:id`). Page **Le projet** (`#/projet`) : public, choix des graphiques, fonctionnement, limites et sources.

## L'espace des comptes

Réservé aux analystes et aux admins ; il a besoin de l'API (pas de compte sur le site sans backend).

| Page | Rôle | État |
|---|---|---|
| Connexion (`#/connexion`) | E-mail et mot de passe ; les comptes sont créés par un admin | fait |
| Explorer, une fois connecté | Bouton « Enregistrer comme analyse » sous chaque vue | fait |
| Tableau de bord (`#/tableau-de-bord`) | Mes analyses, rédaction d'un article avec son graphique, validation par un admin | fait |
| Articles publiés (`#/articles`) | Ce que l'admin a publié, visible par tous | fait |

Fiches : [page Connexion](docs/guides/03_page-connexion.md) · [tableau de bord](docs/guides/04_tableau-de-bord.md) ·
[articles](docs/guides/05_articles.md)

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
