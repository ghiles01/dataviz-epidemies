"""Semaines, saisons et indicateurs par saison.

Convention : une saison va de la semaine ISO 35 d'une année à la semaine 34 de l'année suivante
(même découpage que les bulletins Sentinelles). Elle est notée "2025-26".
"""
from datetime import date

import pandas as pd

SEMAINE_DEBUT_SAISON = 35


def semaine_vers_date(semaine: int) -> date:
    """202603 -> lundi de la semaine ISO 3 de 2026 (12 janvier 2026)."""
    annee, numero = divmod(int(semaine), 100)
    return date.fromisocalendar(annee, numero, 1)


def saison_de_semaine(semaine: int) -> str:
    """202603 -> "2025-26" ; 202645 -> "2026-27"."""
    annee, numero = divmod(int(semaine), 100)
    debut = annee if numero >= SEMAINE_DEBUT_SAISON else annee - 1
    return f"{debut}-{str(debut + 1)[2:]}"


def rang_dans_saison(semaine: int) -> int:
    """Position de la semaine dans sa saison : 0 = semaine 35 (début septembre), environ 18 = début janvier."""
    annee, numero = divmod(int(semaine), 100)
    debut = annee if numero >= SEMAINE_DEBUT_SAISON else annee - 1
    lundi_debut = date.fromisocalendar(debut, SEMAINE_DEBUT_SAISON, 1)
    return (semaine_vers_date(semaine) - lundi_debut).days // 7


def indicateurs_saison(incidence: pd.DataFrame) -> pd.DataFrame:
    """À implémenter (étape 2) : pic, semaine du pic et cumul par maladie, zone et saison."""
    raise NotImplementedError
