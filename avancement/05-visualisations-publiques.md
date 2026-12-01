# Étape 5 — Visualisations publiques : calendrier, comparateur, vaccination, virus et vaccin (30/11-01/12/2026)

**Fait (Youcef, lots 3 et 4)**
- Accès aux données (`frontend/src/api/`) : types des fichiers JSON (`types.ts`) ; `lirePublic` interroge
  l'API si `VITE_API_URL` est défini, sinon lit la copie de `public/donnees/`, et garde en mémoire les gros
  fichiers d'incidence (`client.ts`) ; une fonction de lecture par fichier (`donnees.ts`).
- Mise en forme à la française partagée par tous les graphiques (`charts/format.ts`) : nombres, dates,
  semaines ISO.
- **Calendrier des épidémies** (`charts/calendrier.ts`, maquette 1) : une ligne par saison, une case par
  semaine, 7 classes de bleu, cases grises pour les semaines sans donnée, info-bulle (date, taux, IC 95 %,
  pic), rupture de mars 2020 en pointillés pour la grippe, choix de la maladie et de la zone.
- **Comparateur de saisons** (`charts/comparateurSaisons.ts`, maquette 2) : deux saisons en couleur, autres
  hivers depuis 2010-11 en gris et cliquables, médiane 2000-01 → 2019-20 en pointillés, réticule avec
  info-bulle, fiche de chaque saison (pic, semaine du pic, classement). Un clic sur une ligne du calendrier
  ouvre la saison dans le comparateur.
- **Vaccination par région** (`charts/carteRegions.ts`, `charts/nuageCroisement.ts`, maquette 3) : carte des
  13 régions et nuage couverture ↔ pic de grippe, curseur de saison, survol lié dans les deux sens
  (`charts/survolLie.ts`), coefficient de Pearson avec « Corrélation n'est pas causalité ».
- **Virus et vaccin** (`charts/virusVaccin.ts`, maquette 4) : trois graphiques empilés sur les saisons
  2008-09 → 2025-26, chacun avec sa propre échelle (pic de grippe, parts H1N1/H3N2/B empilées à 100 %,
  efficacité du vaccin avec IC 95 %), ▲ quand la souche H3N2 du vaccin change, colonne éclairée dans les trois
  graphiques au survol avec info-bulle commune, légende cliquable pour isoler un sous-type.
- Page Explorer : les quatre vues l'une sous l'autre, maladie et zone partagées entre calendrier et comparateur.
- 28 tests vitest sur les calculs (rangs et saisons, pics, médiane, classement, Pearson, parts empilées, mise en forme).
- Vérifié dans le navigateur sous `/dataviz-epidemies/` (comme sur GitHub Pages), sur ordinateur et sur mobile.

**Décisions**
- Varicelle : seuils du calendrier 5 → 160 cas pour 100 000 (au lieu de 50 → 1 600), sinon tout serait bleu
  clair (le taux dépasse rarement 60).
- Comparateur : par défaut, saison en cours contre saison précédente ; une saison incomplète n'est pas classée,
  mais la fiche indique la place qu'aurait son pic.
- Vaccination des moins de 65 ans à risque : seuils 20 → 40 % (couverture deux fois plus faible que chez les
  65 ans et plus).
- Séparateur des milliers : espace insécable (l'espace fine disparaissait dans les textes en gras).
- Petit écran : défilement horizontal du calendrier en dessous de 600 px plutôt que des cases illisibles.

**Problèmes / questions ouvertes**
- Bouton « Créer une analyse » de la maquette 3 : attend les comptes (lot 4).
- Virus et vaccin : « n=… » affiché sous les saisons où moins de 100 virus ont été typés (2020-21), parts peu fiables.
- Premier constat à discuter dans un article : en 2025-26, r = −0,20 entre couverture des 65 ans et plus et pic
  de grippe sur les 13 régions (corrélation faible).
