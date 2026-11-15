"""Réseau Sentinelles (Inserm, Sorbonne Université) — https://www.sentiweb.fr

À implémenter (lot 1 — données) :
- telecharger(dossier) : les 6 fichiers incidence-{PAY|RDD}-{3|6|7}.csv
  (PAY = France, RDD = régions ; 3 = grippe, 6 = gastro, 7 = varicelle) ;
- lire(chemin, maladie, echelle) : un DataFrame au format de la table incidence_hebdo.

Description des colonnes : https://ns.sentiweb.fr/incidence/csv-schema-v1.json
Liste des indicateurs : https://www.sentiweb.fr/meta.json
⚠️ À vérifier : la série grippe (code 3) s'arrête-t-elle en 2020 (remplacée par les IRA) ?
"""
from pathlib import Path

import pandas as pd

URL = "https://www.sentiweb.fr/datasets/incidence-{zone}-{code}.csv"
MALADIES = {"grippe": 3, "gastro": 6, "varicelle": 7}
ZONES = {"PAY": "france", "RDD": "region"}


def telecharger(dossier: Path) -> list[Path]:
    raise NotImplementedError


def lire(chemin: Path, maladie: str, echelle: str) -> pd.DataFrame:
    raise NotImplementedError
