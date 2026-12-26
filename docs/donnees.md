# Sources de données

État au 27/11/2026 : tous les fichiers ont été téléchargés et contrôlés.
✅ vérifié · ✍️ saisie manuelle (`pipeline/donnees_manuelles/`)

Les fichiers bruts vont dans `pipeline/donnees/brut/` (ignoré par git). Pour les retélécharger
(cmd Windows, depuis ce dossier) :

```
curl -L -O https://www.sentiweb.fr/datasets/incidence-PAY-3.csv
curl -L -O https://www.sentiweb.fr/datasets/incidence-PAY-6.csv
curl -L -O https://www.sentiweb.fr/datasets/incidence-PAY-7.csv
curl -L -O https://www.sentiweb.fr/datasets/incidence-RDD-3.csv
curl -L -O https://www.sentiweb.fr/datasets/incidence-RDD-6.csv
curl -L -O https://www.sentiweb.fr/datasets/incidence-RDD-7.csv
curl -L -O https://www.sentiweb.fr/meta.json
curl -L -o vaccination-region.csv https://datasantepubliquefrance.opendatasoft.com/api/explore/v2.1/catalog/datasets/couvertures-vaccinales-des-adolescents-et-adultes-depuis-2011-region/exports/csv
curl -L -o vaccination-departement.csv https://datasantepubliquefrance.opendatasoft.com/api/explore/v2.1/catalog/datasets/couvertures-vaccinales-des-adolescent-et-adultes-departement/exports/csv
curl -L -G "https://xmart-api-public.who.int/FLUMART/VIW_FNT" --data-urlencode "$format=csv" --data-urlencode "$filter=COUNTRY_CODE eq 'FRA'" --data-urlencode "$orderby=ISO_YEAR,ISO_WEEK" -o flunet-france.csv
```

## Épidémies — réseau Sentinelles ✅

Incidence hebdomadaire **estimée** (avec intervalle de confiance) à partir des médecins généralistes
volontaires, France métropolitaine. Colonnes : `week, indicator, inc, inc_low, inc_up, inc100, inc100_low, inc100_up, geo_insee, geo_name`
(1re ligne = commentaire, valeur manquante = `-`). Schéma : https://ns.sentiweb.fr/incidence/csv-schema-v1.json

| Fichier | Maladie | Période | Contrôle |
|---|---|---|---|
| incidence-PAY-3 | Grippe (syndromes grippaux) | 1984 s44 → 2026 s47 | 2 195 semaines, aucun trou, 1 valeur vide (1989 s19) |
| incidence-PAY-6 | Diarrhée aiguë | 1990 s49 → 2026 s47 | complet |
| incidence-PAY-7 | Varicelle | 1990 s49 → 2026 s47 | complet |
| incidence-RDD-3/6/7 | Les mêmes, par région | idem | 13 régions ; valeurs vides seulement avant 2007 s29, surtout en Corse |

- **Régions** : découpage 2016 (13 régions), codes INSEE 11, 24, 27, 28, 32, 44, 52, 53, 75, 76, 84, 93, 94.
- **Rupture de 2020** (`meta.json`, indicateur 3) : depuis la semaine 2020-12, la grippe est estimée à partir d'une
  partie du nouvel indicateur « infection respiratoire aiguë » (IRA, indicateur 25). La série continue, mais
  la comparaison avec l'historique doit être faite avec prudence.
- L'hiver en cours (2026-27) est incomplet : à exclure des comparaisons.

## Vaccination grippe — Santé publique France

| Donnée | Période grippe | Contrôle |
|---|---|---|
| Odissé, par région (`vaccination-region.csv`, séparateur `;`) | `grip_moins65`, `grip_65plus` : 2016 → 2025 ; `grip_6574`, `grip_75plus` : 2022 → 2025 | ✅ 13 régions + 4 DOM, code `reg` = INSEE 2016 |
| Odissé, par département (`vaccination-departement.csv`) | mêmes colonnes | ✅ 101 départements |
| Nationale par groupe d'âge | 2008-09 → 2023-24, + 65 ans et plus en 2024-25 | ✅ ✍️ `couverture_vaccinale.csv` |

- L'année `an_mesure` *N* correspond à la saison *N*/*N*+1 (2024 = 2024-25, cohérent avec les 54 % nationaux publiés pour 2024-25).
- Les séries nationales 2008-2016 (CnamTS, régime général) et 2016-2024 (SNDS, tous régimes) ne sont pas complètement comparables.
- Pages : https://www.santepubliquefrance.fr/determinants-de-sante/vaccination/articles/donnees-de-couverture-vaccinale-grippe-par-groupe-d-age

## Virus en circulation — OMS FluNet ✅

API publique : `https://xmart-api-public.who.int/FLUMART/VIW_FNT` (le paramètre `$orderby` est obligatoire).
France, 1997 s1 → 2026 s47, 1 705 lignes.

- Colonnes utiles : `ISO_YEAR, ISO_WEEK, ORIGIN_SOURCE, AH1N12009, AH1, AH3, ANOTSUBTYPED, INF_A, BVIC_*, BYAM, INF_B, INF_ALL`.
- Depuis le passage à deux sources, **2 lignes par semaine** (`SENTINEL` et `NONSENTINEL`) : les additionner.
- Seuls 14 à 44 % des virus sont sous-typés selon les saisons depuis 2010-11 (94 % en 2009-10, pandémie), et trop peu avant 2008-09.
- Licence CC BY-NC-SA 3.0 IGO : citer l'OMS, usage non commercial.

## Composition des vaccins — OMS ✍️

`souches_vaccinales.csv` : souches recommandées pour l'hémisphère Nord (vaccins à base d'œufs), 2008-09 → 2026-27.
B/Yamagata : retrait recommandé depuis 2024-25 ; absent en 2026-27.

## Efficacité des vaccins ✍️

`efficacite_vaccinale.csv` : efficacité globale par saison (CDC, US Flu VE Network), 2008-09 → 2025-26,
utilisée comme **proxy** (même composition de vaccin, population américaine). 2020-21 non estimée ;
2024-25 et 2025-26 préliminaires. Source : https://www.cdc.gov/flu-vaccines-work/php/effectiveness-studies/past-seasons-estimates.html

## Pistes non retenues pour l'instant

- Séquences génétiques (NCBI Virus : domaine public ; GISAID : redistribution interdite, à éviter pour un site public).
- Météo-France, vacances scolaires, décès Insee : disponibles en open data, à ajouter si le temps le permet.

## Limites à rappeler dans le site

- Corrélation n'est pas causalité, et peu de saisons ont toutes les données à la fois.
- La couverture vaccinale concerne surtout les 65 ans et plus et les personnes à risque,
  alors que l'incidence Sentinelles porte sur tous les âges.

## Fichiers JSON du site

Écrits par le pipeline dans `frontend/public/donnees/` ; l'API renvoie les mêmes contenus. Clés en camelCase.
Saison = semaine ISO 35 → semaine 34 (`"2025-26"`) ; `semaine` = `AAAASS` ; `rang` = position dans la saison
(0 = semaine 35) ; `zone` = `"FR"` ou code INSEE de région ; `null` = valeur manquante.
`complete` = saison terminée, publiée en entier (au moins 52 semaines) et avec au plus 2 semaines sans valeur :
seules ces saisons entrent dans les classements (1988-89, avec une seule valeur vide, en fait partie).
`partH1n1`, `partH3n2`, `partB` = parts estimées parmi tous les virus détectés (A et B), les virus A non
sous-typés étant répartis entre H1N1 et H3N2 comme les A sous-typés de la saison (somme = 1) ; `dominant` = la
plus grande des trois, si au moins 100 virus A sont sous-typés (sinon `null`). Comparer B, toujours typé, aux
seuls A sous-typés donnait B dominant 8 saisons sur 17, dont 2014-15, hiver à H3N2.

| Fichier | Route de l'API | Contenu |
|---|---|---|
| `zones.json` | `/api/donnees/zones` | `[{code, nom, niveau}]` |
| `incidence-{grippe,gastro,varicelle}.json` | `/api/donnees/incidence?maladie=` | `{maladie, zones: {zone: [{semaine, saison, rang, taux100k, taux100kBas, taux100kHaut}]}}` |
| `indicateurs-saison.json` | `/api/donnees/indicateurs-saison` | `[{maladie, zone, saison, taux100kPic, semainePic, rangPic, cumul100k, nbSemaines, complete}]` |
| `vaccination-regions.json` | `/api/donnees/vaccination-regions` | `[{zone, saison, couv65plus, couvMoins65Risque, grippeTaux100kPic}]` |
| `virus-saison.json` | `/api/donnees/virus-saison` | `[{saison, h1n1, h3n2, aNonSousType, b, total, partH1n1, partH3n2, partB, dominant}]` |
| `souches-vaccinales.json` | `/api/donnees/souches-vaccinales` | `[{saison, sousType, souche}]` |
| `croisements-saisons.json` | `/api/croisements/saisons` | une ligne par saison complète (grippe, France) : pic, cumul, couvertures, parts des sous-types, `dominant`, `soucheH3n2Changee`, efficacité et intervalle, `apresRupture2020` |
| `articles.json` | `/api/articles` | copie des articles publiés, faite chaque lundi par `donnees.yml` (ou Run workflow) : le site les affiche même si l'API dort |
| `regions.geojson` | — | contours des régions (`properties.code`, `properties.nom`) |
