# Travailler ensemble

## Qui fait quoi

Chaque lot a ses dossiers. Tout le monde peut lire tout le code, mais on modifie d'abord ceux de son lot.
Pour toucher au dossier d'un autre lot, on prévient son responsable dans la pull request.

| Lot | Sujet | Dossiers | Responsable |
|---|---|---|---|
| 1 | Données et croisements | `pipeline/`, `backend/app/services/`, route `croisements` | Ghiles HACID |
| 2 | Backend : base, comptes, analyses, articles | `backend/` (sauf `services/`) | Ghiles HACID |
| 3 | Visualisations publiques | `frontend/src/charts/` (calendrier, comparateur, carte), pages Accueil et Explorer | Youcef HOUACHE |
| 4 | Tableau de bord et articles | `frontend/src/api/`, `frontend/src/auth/`, nuage de croisement, registre, pages Articles, Connexion, Tableau de bord, Rédaction | Youcef HOUACHE |

Les fichiers à remplir contiennent un commentaire « À implémenter (lot N) ».

## Les règles

1. **Tous les graphiques sont en D3.js.** React ne gère que la structure des pages (navigation, formulaires).
   Aucune autre bibliothèque de graphiques (pas de Chart.js, Plotly, Recharts…).
   Un graphique = une fonction D3 dans `frontend/src/charts/`, affichée par le composant `<D3Graphique>`.
2. **JSON en camelCase partout** (`taux100kBas`), côté Python en snake_case (`taux_100k_bas`).
3. **Le schéma de la base appartient au backend.** Toute modification passe par une migration Alembic.
   Le pipeline n'écrit que dans des tables existantes.
4. **Le contrat de l'API** (`contracts/openapi.json`) est régénéré à chaque changement de route
   (voir `contracts/README.md`).
5. **Le site doit marcher sans l'API** : les pages publiques lisent la copie JSON de `frontend/public/donnees/`
   si l'API ne répond pas (c'est le cas sur GitHub Pages).
6. **Pas de secret dans le dépôt** : mots de passe et clés vont dans `.env`, jamais commité.

## Branches et pull requests

- `main` est toujours fonctionnelle : on n'y pousse jamais directement.
- Une branche par tâche : `lot1/sentinelles`, `lot3/calendrier`, `lot4/connexion`…
- Une pull request par tâche, relue par un autre membre avant la fusion.
- La CI (tests + build) doit être verte avant la fusion.

```
git switch main
git pull
git switch -c lot3/calendrier
# … travail …
git add .
git commit -m "Calendrier : dessin des cellules et infobulle"
git push -u origin lot3/calendrier
# puis ouvrir la pull request sur GitHub
```

## Cahier d'avancement

Le dossier [avancement/](avancement/) contient un fichier Markdown par étape du projet
(`01-lancement.md`, `02-sujet-et-depot.md`, `03-cadrage.md`…). Pour chaque étape :
ce qui a été fait, les décisions, les problèmes rencontrés. Il fait partie du rendu final.
