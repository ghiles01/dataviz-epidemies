"""Lancer le pipeline.

    python -m pipeline telecharger   télécharge les sources
    python -m pipeline charger       nettoie, calcule les indicateurs, remplit la base, exporte le JSON
    python -m pipeline tout          les deux à la suite

À compléter (lot 1 — données) au fur et à mesure que les sources sont implémentées.
"""
import argparse


def telecharger() -> None:
    raise NotImplementedError("Étape « telecharger » à implémenter")


def charger() -> None:
    raise NotImplementedError("Étape « charger » à implémenter")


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
