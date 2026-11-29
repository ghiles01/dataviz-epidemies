# Copie JSON des données

Lue par le site quand l'API n'est pas configurée ou ne répond pas (c'est le cas sur GitHub Pages).
Les routes de l'API renvoient exactement les mêmes contenus.

- Fichiers produits par le pipeline : `cd pipeline` puis `python -m pipeline tout` (téléchargement + export).
  Relancer pour mettre les données à jour, puis commiter ce dossier.
- Format de chaque fichier : `docs/donnees.md`, section « Fichiers JSON du site ».
- `regions.geojson` : contours des 13 régions, d'après https://github.com/gregoiredavid/france-geojson
  (le pipeline y lit aussi le nom des régions).
