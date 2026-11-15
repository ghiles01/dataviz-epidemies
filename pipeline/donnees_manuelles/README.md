# Données saisies à la main

Ces sources n'existent pas sous forme de fichier téléchargeable : on les recopie
depuis les pages ou publications indiquées, **une ligne par valeur, avec sa source**.
Le pipeline les charge telles quelles dans la base (`python -m pipeline charger`).

Règles :
- une saison s'écrit `2017-2018` ;
- les taux et efficacités sont en pourcentage (`54.0`, pas `0.54`) ;
- la colonne `source` contient l'URL exacte de la page ou du document ;
- relire chaque valeur à deux : une erreur de saisie fausse les conclusions.

## couverture_vaccinale.csv

Couverture vaccinale contre la grippe, par saison.

| Colonne | Valeurs |
|---|---|
| `zone_code` | `FR` pour la France, code INSEE pour une région ou un département |
| `groupe_age` | `65_et_plus`, `moins_65_a_risque`, `total` |
| `echelle` | `france`, `region`, `departement` |

Sources :
- national par âge, saisons 2008-2009 à 2023-2024 :
  https://www.santepubliquefrance.fr/determinants-de-sante/vaccination/articles/donnees-de-couverture-vaccinale-grippe-par-groupe-d-age
  (attention : les séries 2008-2016 et 2016-2024 n'ont pas la même source et ne sont pas complètement comparables) ;
- par région et par département : pages « Données infranationales de couverture vaccinale grippe »
  sur https://www.santepubliquefrance.fr/vaccination/donnees (saisons et format à vérifier).

## souches_vaccinales.csv

Souches recommandées par l'OMS pour le vaccin de chaque saison (hémisphère nord).

| Colonne | Valeurs |
|---|---|
| `sous_type` | `A(H1N1)pdm09`, `A(H3N2)`, `B/Victoria`, `B/Yamagata` |
| `souche` | nom de la souche, ex. `A/Kansas/14/2017` |

Source : recommandations annuelles de l'OMS sur la composition des vaccins.

## efficacite_vaccinale.csv

Efficacité du vaccin estimée pour une saison, en France ou en Europe.

| Colonne | Valeurs |
|---|---|
| `cible` | `tous_virus`, `A(H1N1)pdm09`, `A(H3N2)`, `B` |
| `ic_bas`, `ic_haut` | bornes de l'intervalle de confiance à 95 % (vides si inconnues) |

Sources : publications scientifiques et rapports (préciser l'étude et la population dans `source`).
