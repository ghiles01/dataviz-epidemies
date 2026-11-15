"""Tableaux saisis à la main dans donnees_manuelles/ (voir le README de ce dossier).

À implémenter (lot 1 — données) :
- lire(dossier, table) : lit le CSV et vérifie ses colonnes.
"""
from pathlib import Path

import pandas as pd


def lire(dossier: Path, table: str) -> pd.DataFrame:
    raise NotImplementedError
