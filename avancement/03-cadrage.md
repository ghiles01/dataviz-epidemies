# Étape 3 — Document de cadrage (08/12/2026)

**Fait**
- 27/11 : tous les jeux de données téléchargés et contrôlés (dates, trous, régions, colonnes) :
  Sentinelles (6 fichiers + métadonnées), vaccination par région et par département (Odissé), FluNet France.
- Données saisies à la main dans `pipeline/donnees_manuelles/`, chaque ligne avec sa source :
  couverture vaccinale nationale (2008-09 → 2024-25), souches vaccinales OMS (2008-09 → 2026-27),
  efficacité vaccinale (2008-09 → 2025-26).
- `docs/donnees.md` mis à jour avec les résultats des contrôles et les commandes de téléchargement.
- Document de cadrage rédigé (`docs/cadrage.md`), à publier sur le Wiki.
- Maquettes numériques des 4 vues et du tableau de bord, dessinées en D3 avec les vraies données (`docs/images/`).
- Fiche pour la séance d'esquisses papier (`docs/guides/02_esquisses.md`).

**Décisions**
- La série grippe Sentinelles continue après 2020 (estimée à partir de l'indicateur IRA) :
  on la garde, avec la rupture de 2020 signalée sur les graphiques.
- Croisement vaccination ↔ intensité au niveau des 13 régions (2016-17 → 2025-26, 130 couples).
- Saison = semaine 35 à semaine 34 ; clé géographique = code INSEE des régions 2016.
- Efficacité vaccinale : série du CDC utilisée comme proxy, faute de série européenne homogène.

**Problèmes / questions ouvertes**
- Le premier lien FluNet était périmé : nouvelle API OMS (paramètre `$orderby` obligatoire).
- Peu de virus sous-typés dans FluNet (14 à 44 % selon les saisons depuis 2010-11).
- À compléter avant le 08/12 : esquisses papier en équipe, nom du 3e membre, moyen de communication, séances de travail.
