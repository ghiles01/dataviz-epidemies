"""Lancer le pipeline.

    python -m pipeline telecharger   télécharge les sources dans pipeline/donnees/brut/
    python -m pipeline charger       nettoie, calcule les indicateurs et les croisements, exporte le JSON
    python -m pipeline tout          les deux à la suite

« charger » remplit aussi la base PostgreSQL si elle est joignable (DATABASE_URL) et que ses tables
existent (cd backend && alembic upgrade head). Sinon, seul le JSON est écrit, sauf avec EXIGER_BASE=1
(tâche automatique .github/workflows/donnees.yml) : le pipeline s'arrête alors en erreur.
"""
import argparse
import json

import pandas as pd
from sqlalchemy import create_engine
from sqlalchemy.exc import OperationalError

from pipeline.chargement.base import charger_tout
from pipeline.config import DATABASE_URL, DOSSIER_BRUT, DOSSIER_EXPORT, DOSSIER_MANUEL, EXIGER_BASE
from pipeline.export import exporter
from pipeline.sources import flunet, manuelles, sentinelles, vaccination
from pipeline.transformation.croisements import lignes_saison, vaccination_regions
from pipeline.transformation.saisons import indicateurs_saison


def telecharger() -> None:
    print("Réseau Sentinelles :")
    sentinelles.telecharger(DOSSIER_BRUT)
    print("OMS FluNet :")
    flunet.telecharger(DOSSIER_BRUT)
    print("Santé publique France (vaccination par région) :")
    vaccination.telecharger(DOSSIER_BRUT)


def noms_regions() -> dict[str, str]:
    """Noms propres des régions, lus dans le GeoJSON du site s'il est présent."""
    chemin = DOSSIER_EXPORT / "regions.geojson"
    if not chemin.exists():
        return {}
    geo = json.loads(chemin.read_text(encoding="utf-8"))
    return {f["properties"]["code"]: f["properties"]["nom"] for f in geo["features"]}


def charger() -> None:
    print("Lecture des sources…")
    incidence = sentinelles.lire_tout(DOSSIER_BRUT)
    virus = flunet.lire(DOSSIER_BRUT / flunet.NOM_FICHIER)
    vacc = vaccination.lire_regions(DOSSIER_BRUT / vaccination.NOM_FICHIER)
    couverture = manuelles.lire(DOSSIER_MANUEL, "couverture_vaccinale")
    souches = manuelles.lire(DOSSIER_MANUEL, "souches_vaccinales")
    efficacite = manuelles.lire(DOSSIER_MANUEL, "efficacite_vaccinale")

    print("Calculs…")
    indicateurs = indicateurs_saison(incidence)
    saisons = lignes_saison(indicateurs, virus, couverture, souches, efficacite)
    vacc = vaccination_regions(vacc, indicateurs)

    print(f"Export JSON vers {DOSSIER_EXPORT} :")
    exporter(DOSSIER_EXPORT, incidence, indicateurs, virus, souches, vacc, saisons, noms_regions())

    moteur = create_engine(DATABASE_URL)
    try:
        with moteur.connect():
            pass
    except OperationalError as erreur:
        if EXIGER_BASE:
            raise SystemExit(f"Base PostgreSQL non joignable (EXIGER_BASE=1) : {erreur.orig}") from erreur
        print("Base PostgreSQL non joignable : seul le JSON a été écrit (lancer « docker compose up -d db »).")
        return
    print("Remplissage de la base :")
    charger_tout(moteur, {
        "incidence_hebdo": incidence,
        "indicateur_saison": indicateurs,
        "couverture_vaccinale": pd.concat([couverture, vaccination.en_couverture(vacc)], ignore_index=True),
        "virus_saison": virus,
        "souche_vaccinale": souches,
        "efficacite_vaccinale": efficacite,
        "croisement_saison": saisons.astype({"souche_h3n2_changee": "boolean"}),
    })


def main() -> None:
    analyseur = argparse.ArgumentParser(prog="python -m pipeline")
    analyseur.add_argument("etape", choices=["telecharger", "charger", "tout"])
    etape = analyseur.parse_args().etape
    if etape in ("telecharger", "tout"):
        telecharger()
    if etape in ("charger", "tout"):
        charger()


if __name__ == "__main__":
    main()
