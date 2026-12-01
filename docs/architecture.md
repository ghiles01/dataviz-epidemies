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

Une analyse enregistre `{ typeGraphique, config }`. Elle est créée depuis Explorer, une fois connecté, par le
bouton « Enregistrer comme analyse » placé sous chaque vue (`frontend/src/analyses/EnregistrerAnalyse.tsx`) :
la config reprend les réglages du moment. Par exemple, pour le comparateur :

```json
{
  "titre": "Hiver 2025-26 vs 2024-25",
  "typeGraphique": "comparateur",
  "config": { "maladie": "grippe", "zone": "FR", "nomZone": "France métropolitaine", "saisonA": "2025-26", "saisonB": "2024-25" }
}
```

| `typeGraphique` | Vue d'Explorer | `config` |
|---|---|---|
| `calendrier` | Calendrier des épidémies | `maladie`, `zone`, `nomZone` |
| `comparateur` | Comparer deux hivers | `maladie`, `zone`, `nomZone`, `saisonA`, `saisonB` |
| `nuage_croisement` | Vaccination par région (nuage) | `indicateur` (`couv65plus` ou `couvMoins65Risque`), `saison` |
| `virus_vaccin` | Virus et vaccin | `{}` (toujours la France, toutes les saisons) |

Le registre (`frontend/src/charts/registre.ts`) sait, pour chaque `typeGraphique` : relire la config venue de
l'API (une config abîmée retombe sur les valeurs par défaut), la décrire en une ligne
(« Comparateur · 2025-26 vs 2024-25 · grippe · France »), recharger les données et appeler la même fonction D3.
Le composant `GraphiqueAnalyse` (`frontend/src/analyses/GraphiqueAnalyse.tsx`) s'en sert pour redessiner le
graphique dans le tableau de bord et dans l'article publié : le lecteur voit exactement le graphique de
l'analyste, interactif, pas une image.

Dans le texte d'un article (Markdown), une ligne `[graphique]` place le graphique à cet endroit ; sans cette
ligne, il vient après le texte (`frontend/src/articles/decouperTexte.ts`).

La rédaction et la validation se font dans le tableau de bord (`#/tableau-de-bord`) ; l'ancienne adresse
`#/redaction` y renvoie. Détails : [guides/04_tableau-de-bord.md](guides/04_tableau-de-bord.md) et
[guides/05_articles.md](guides/05_articles.md).

## Fonctionnement sans API

Les pages publiques interrogent l'API ; si elle ne répond pas (ou n'est pas configurée, comme sur GitHub Pages),
elles lisent la copie JSON de `frontend/public/donnees/`, produite par le pipeline et par le backend.
Le tableau de bord, lui, a toujours besoin de l'API.

## Hébergement

Décidé en fin de projet. Seule contrainte connue : le site public doit être sur GitHub Pages (rendu final).
L'adresse de l'API est un paramètre (`VITE_API_URL`) : changer d'hébergeur ne touche pas au code.
