"""Copie JSON de secours pour le site (lue quand l'API ne répond pas, ou sur GitHub Pages).

À implémenter (lot 1 — données) :
- exporter(dossier, ...) : écrit les JSON dans frontend/public/donnees/,
  avec des clés en camelCase (taux_100k_bas -> taux100kBas).
"""
from pathlib import Path


def exporter(dossier: Path, **tables) -> None:
    raise NotImplementedError
