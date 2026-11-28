"""Lancer le pipeline.

    python -m pipeline telecharger   télécharge les sources dans pipeline/donnees/brut/
    python -m pipeline charger       nettoie, calcule les indicateurs et les croisements, exporte le JSON
    python -m pipeline tout          les deux à la suite

Le remplissage de la base PostgreSQL (chargement.base.remplacer) sera branché ici quand
les tables existeront côté backend (migrations Alembic, lot 2).
"""
import argparse
import json

from pipeline.config import DOSSIER_BRUT, DOSSIER_EXPORT, DOSSIER_MANUEL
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
