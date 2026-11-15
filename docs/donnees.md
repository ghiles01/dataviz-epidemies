# Sources de données

État au 15/11/2026. ✅ vérifié · ⚠️ à vérifier · ✍️ saisie manuelle

## Épidémies — réseau Sentinelles ✅

Incidence hebdomadaire estimée à partir des médecins généralistes volontaires (Inserm, Sorbonne Université).

| Fichier | Maladie | Échelle |
|---|---|---|
| https://www.sentiweb.fr/datasets/incidence-PAY-3.csv | Grippe (syndromes grippaux) | France |
| https://www.sentiweb.fr/datasets/incidence-RDD-3.csv | Grippe | Régions |
| https://www.sentiweb.fr/datasets/incidence-PAY-6.csv | Diarrhée aiguë | France |
| https://www.sentiweb.fr/datasets/incidence-RDD-6.csv | Diarrhée aiguë | Régions |
| https://www.sentiweb.fr/datasets/incidence-PAY-7.csv | Varicelle | France |
| https://www.sentiweb.fr/datasets/incidence-RDD-7.csv | Varicelle | Régions |

- Colonnes : https://ns.sentiweb.fr/incidence/csv-schema-v1.json
- Indicateurs : https://www.sentiweb.fr/meta.json
- ⚠️ Les séries ne commencent pas la même année (grippe 1984, gastro et varicelle plus tard).
- ⚠️ Depuis le Covid, la grippe est aussi suivie via les infections respiratoires aiguës (IRA) :
  vérifier si la série grippe s'arrête en 2020.
- ⚠️ Découpage régional (anciennes ou nouvelles régions) à vérifier dans `geo_insee`.
- Ce sont des estimations avec intervalle de confiance, pas des comptages exhaustifs.

## Vaccination grippe — Santé publique France

| Donnée | Source | État |
|---|---|---|
| National par groupe d'âge, saisons 2008-2009 à 2023-2024 | https://www.santepubliquefrance.fr/determinants-de-sante/vaccination/articles/donnees-de-couverture-vaccinale-grippe-par-groupe-d-age | ✅ ✍️ tableaux HTML à recopier |
| Par région et par département | pages « Données infranationales de couverture vaccinale grippe » sur https://www.santepubliquefrance.fr/vaccination/donnees | ⚠️ saisons et format à vérifier |
| Campagne semaine par semaine, par région (pharmacies, IQVIA) | jeux « Vaccination Grippe 2021-2022 » à « 2026-2027 » sur data.gouv.fr | ✅ CSV/JSON |

Les séries nationales 2008-2016 et 2016-2024 n'ont pas la même source : elles ne sont pas complètement comparables.

## Virus en circulation — OMS FluNet ⚠️

Virus grippaux détectés par sous-type, par pays et par semaine : https://www.who.int/tools/flunet
Données publiques ; procédure d'export et noms de colonnes à vérifier sur le premier fichier.

## Composition des vaccins — OMS ✍️

Souches recommandées chaque année pour l'hémisphère nord (recommandations de l'OMS).

## Efficacité des vaccins ✍️

Pas de jeu de données : valeurs à relever dans les publications, saison par saison, avec la source.

## Pistes non retenues pour l'instant

- Séquences génétiques (NCBI Virus : domaine public ; GISAID : redistribution interdite, à éviter pour un site public).
- Météo-France, vacances scolaires, décès Insee : disponibles en open data, à ajouter si le temps le permet.

## Limites à rappeler dans le site

- Corrélation n'est pas causalité, et peu de saisons ont toutes les données à la fois.
- La couverture vaccinale concerne surtout les 65 ans et plus et les personnes à risque,
  alors que l'incidence Sentinelles porte sur tous les âges.
