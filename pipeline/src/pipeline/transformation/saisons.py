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


def saison_actuelle(jour: date | None = None) -> str:
    """Saison qui contient le jour donné (aujourd'hui par défaut) : 1er décembre 2026 -> "2026-27"."""
    annee, numero, _ = (jour or date.today()).isocalendar()
    return saison_de_semaine(annee * 100 + numero)


# Calculée au lancement : le pipeline peut tourner chaque semaine sans être modifié.
SAISON_EN_COURS = saison_actuelle()
SEMAINES_PAR_SAISON = 52
SEMAINES_VIDES_TOLEREES = 2


def indicateurs_saison(incidence: pd.DataFrame, saison_en_cours: str = SAISON_EN_COURS) -> pd.DataFrame:
    """Résumé de chaque saison, pour chaque maladie et chaque zone -> table indicateur_saison.

    - taux_100k_pic, semaine_pic, rang_pic : semaine la plus forte de la saison ;
    - cumul_100k : somme des taux hebdomadaires (intensité globale de l'hiver) ;
    - nb_semaines : semaines avec une valeur connue ;
    - complete : saison terminée, couverte en entier par le fichier (au moins 52 semaines publiées)
      et avec au plus 2 semaines sans valeur. Exemple : 1988-89 n'a qu'une valeur vide (semaine 19
      de 1989, au printemps) et reste comparable aux autres hivers.
    """
    cles = ["maladie", "zone_code", "saison"]
    couverture = incidence.groupby(cles).agg(
        nb_publiees=("semaine", "size"),
        nb_vides=("taux_100k", lambda s: int(s.isna().sum())),
    ).reset_index()
    valides = incidence.dropna(subset=["taux_100k"])
    pics = valides.loc[valides.groupby(cles)["taux_100k"].idxmax(), cles + ["taux_100k", "semaine", "rang"]]
    pics = pics.rename(columns={"taux_100k": "taux_100k_pic", "semaine": "semaine_pic", "rang": "rang_pic"})
    resume = valides.groupby(cles).agg(cumul_100k=("taux_100k", "sum"), nb_semaines=("taux_100k", "size")).reset_index()
    resume = pics.merge(resume, on=cles).merge(couverture, on=cles)
    resume["complete"] = (
        (resume["nb_publiees"] >= SEMAINES_PAR_SAISON)
        & (resume["nb_vides"] <= SEMAINES_VIDES_TOLEREES)
        & (resume["saison"] != saison_en_cours)
    )
    resume = resume.drop(columns=["nb_publiees", "nb_vides"])
    return resume.sort_values(cles).reset_index(drop=True)
