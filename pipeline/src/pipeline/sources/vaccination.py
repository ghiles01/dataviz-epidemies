"""Santé publique France — couverture vaccinale grippe par région (plateforme Odissé).

L'année N du fichier (colonne an_mesure) correspond à la saison N/N+1 : 2024 = saison 2024-25.
Le fichier contient aussi les DOM, absents des données Sentinelles : on garde les 13 régions métropolitaines.
"""
from pathlib import Path

import pandas as pd
import requests

URL = ("https://datasantepubliquefrance.opendatasoft.com/api/explore/v2.1/catalog/datasets/"
       "couvertures-vaccinales-des-adolescents-et-adultes-depuis-2011-region/exports/csv")
NOM_FICHIER = "vaccination-region.csv"
REGIONS_METRO = ["11", "24", "27", "28", "32", "44", "52", "53", "75", "76", "84", "93", "94"]


def telecharger(dossier: Path) -> Path:
    dossier.mkdir(parents=True, exist_ok=True)
    reponse = requests.get(URL, timeout=120)
    reponse.raise_for_status()
    chemin = dossier / NOM_FICHIER
    chemin.write_bytes(reponse.content)
    print(f"  {chemin.name} : {len(reponse.content) // 1024} Ko")
    return chemin


def lire_regions(chemin: Path) -> pd.DataFrame:
    """Une ligne par région et par saison : zone_code, saison, couv_65plus, couv_moins65_risque."""
    v = pd.read_csv(chemin, sep=";", encoding="utf-8-sig", dtype={"reg": str})
    v = v[v["reg"].isin(REGIONS_METRO) & v["grip_65plus"].notna()]
    return pd.DataFrame({
        "zone_code": v["reg"],
        "saison": [f"{a}-{str(a + 1)[2:]}" for a in v["an_mesure"]],
        "couv_65plus": v["grip_65plus"],
        "couv_moins65_risque": v["grip_moins65"],
    }).sort_values(["saison", "zone_code"]).reset_index(drop=True)


def en_couverture(regions: pd.DataFrame) -> pd.DataFrame:
    """Met les données régionales au format de la table couverture_vaccinale (une ligne par groupe d'âge)."""
    lignes = []
    for colonne, groupe in [("couv_65plus", "65plus"), ("couv_moins65_risque", "moins65_risque")]:
        partie = regions[["saison", "zone_code", colonne]].dropna().rename(columns={colonne: "taux"})
        lignes.append(partie.assign(groupe_age=groupe, echelle="region", source=f"Santé publique France, Odissé {URL}"))
    return pd.concat(lignes, ignore_index=True)[["saison", "zone_code", "groupe_age", "echelle", "taux", "source"]]
