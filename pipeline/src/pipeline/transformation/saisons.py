"""Semaines, saisons et indicateurs par saison.

À implémenter (lot 1 — données) :
- saison_de_semaine(202603) -> "2025-2026" (une saison va de la semaine 35 à la semaine 34) ;
- semaine_vers_date(202603) -> lundi de la semaine ISO ;
- indicateurs_saison(incidence) : intensité, pic et semaine du pic par saison
  -> table indicateur_saison.
"""
from datetime import date

import pandas as pd


def saison_de_semaine(semaine: int) -> str:
    raise NotImplementedError


def semaine_vers_date(semaine: int) -> date:
    raise NotImplementedError


def indicateurs_saison(incidence: pd.DataFrame) -> pd.DataFrame:
    raise NotImplementedError
