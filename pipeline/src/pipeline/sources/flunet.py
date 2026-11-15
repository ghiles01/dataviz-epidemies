"""OMS FluNet — virus grippaux détectés par sous-type, par pays et par semaine.
https://www.who.int/tools/flunet

À implémenter (lot 1 — données) :
- lire(chemin, pays="FRA") : une ligne par (saison, sous-type) avec le nombre
  de détections et la part dans la saison -> table virus_saison.
Le fichier est exporté à la main depuis FluNet (procédure à documenter dans docs/donnees.md).
"""
from pathlib import Path

import pandas as pd


def lire(chemin: Path, pays: str = "FRA") -> pd.DataFrame:
    raise NotImplementedError
