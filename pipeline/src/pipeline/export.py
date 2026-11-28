"""Copie JSON lue par le site quand l'API ne répond pas (cas de GitHub Pages).

Écrit dans frontend/public/donnees/ les fichiers décrits dans GUIDE-YOUCEF.md § 5,
avec les clés en camelCase (taux_100k_bas -> taux100kBas).
"""
import json
import math
from pathlib import Path

import pandas as pd


def en_camel(nom: str) -> str:
    """taux_100k_bas -> taux100kBas ; couv_65plus -> couv65plus ; zone_code -> zone."""
    if nom == "zone_code":
        return "zone"
    morceaux = nom.split("_")
    return morceaux[0] + "".join(m if m[0].isdigit() else m.capitalize() for m in morceaux[1:])


def valeur(v):
    """Valeur JSON : NaN -> null, flottant entier -> entier, autres flottants arrondis à 0,1 (parts à 0,001)."""
    if v is None or (isinstance(v, float) and math.isnan(v)) or v is pd.NA:
        return None
    if hasattr(v, "item"):
        v = v.item()
    if isinstance(v, float):
        return int(v) if v.is_integer() else (round(v, 3) if abs(v) < 1 else round(v, 1))
    return v


def enregistrements(df: pd.DataFrame, colonnes: list[str]) -> list[dict]:
    return [{en_camel(c): valeur(v) for c, v in zip(colonnes, ligne)} for ligne in df[colonnes].itertuples(index=False)]


def ecrire(dossier: Path, nom: str, contenu) -> None:
    chemin = dossier / nom
    chemin.write_text(json.dumps(contenu, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"  {nom:28s} {chemin.stat().st_size // 1024:6d} Ko")


def exporter(dossier: Path, incidence: pd.DataFrame, indicateurs: pd.DataFrame, virus: pd.DataFrame,
             souches: pd.DataFrame, vaccination: pd.DataFrame, saisons: pd.DataFrame, noms_regions: dict[str, str]) -> None:
    dossier.mkdir(parents=True, exist_ok=True)

    zones = [{"code": "FR", "nom": "France métropolitaine", "niveau": "pays"}]
    codes = sorted(incidence.loc[incidence["zone_code"] != "FR", "zone_code"].unique())
    zones += [{"code": c, "nom": noms_regions.get(c, c), "niveau": "region"} for c in codes]
    ecrire(dossier, "zones.json", zones)

    for maladie, g in incidence.groupby("maladie"):
        colonnes = ["semaine", "saison", "rang", "taux_100k", "taux_100k_bas", "taux_100k_haut"]
        contenu = {"maladie": maladie,
                   "zones": {z: enregistrements(gz.sort_values("semaine"), colonnes) for z, gz in g.groupby("zone_code")}}
        ecrire(dossier, f"incidence-{maladie}.json", contenu)

    ecrire(dossier, "indicateurs-saison.json", enregistrements(indicateurs, [
        "maladie", "zone_code", "saison", "taux_100k_pic", "semaine_pic", "rang_pic", "cumul_100k", "nb_semaines", "complete"]))
    ecrire(dossier, "vaccination-regions.json", enregistrements(vaccination, [
        "zone_code", "saison", "couv_65plus", "couv_moins65_risque", "grippe_taux_100k_pic"]))
    ecrire(dossier, "virus-saison.json", enregistrements(virus, [
        "saison", "h1n1", "h3n2", "a_non_sous_type", "b", "total", "part_h1n1", "part_h3n2", "part_b", "dominant"]))
    ecrire(dossier, "souches-vaccinales.json", enregistrements(souches, ["saison", "sous_type", "souche"]))
    ecrire(dossier, "croisements-saisons.json", enregistrements(saisons, list(saisons.columns)))
