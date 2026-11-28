"""Tableaux saisis à la main dans donnees_manuelles/ (voir le README de ce dossier).

Chaque ligne cite sa source. Le pipeline vérifie seulement les colonnes.
"""
from pathlib import Path

import pandas as pd

COLONNES = {
    "couverture_vaccinale": ["saison", "zone_code", "groupe_age", "echelle", "taux", "source"],
    "souches_vaccinales": ["saison", "sous_type", "souche", "source"],
    "efficacite_vaccinale": ["saison", "cible", "efficacite", "ic_bas", "ic_haut", "source"],
}


def lire(dossier: Path, table: str) -> pd.DataFrame:
    df = pd.read_csv(dossier / f"{table}.csv", dtype={"zone_code": str})
    manquantes = set(COLONNES[table]) - set(df.columns)
    if manquantes:
        raise ValueError(f"{table}.csv : colonnes absentes {sorted(manquantes)}")
    return df


def changements_souche_h3n2(souches: pd.DataFrame) -> dict[str, bool]:
    """{saison: True si la souche H3N2 du vaccin a changé par rapport à la saison précédente}."""
    h3 = souches[souches["sous_type"] == "H3N2"].set_index("saison")["souche"].map(lambda x: x.split(" (")[0])
    return {s: bool(h3[s] != h3[p]) for p, s in zip(h3.index[:-1], h3.index[1:])}
