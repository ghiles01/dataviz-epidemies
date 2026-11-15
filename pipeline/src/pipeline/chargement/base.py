"""Écriture dans PostgreSQL.

Le schéma appartient au backend (migrations Alembic) : le pipeline ne crée pas
de tables, il remplace le contenu de celles qu'il alimente.

À implémenter (lot 1 — données) :
- remplacer(moteur, nom_table, df) : vide la table puis insère le DataFrame,
  dans une seule transaction.
"""
import pandas as pd
from sqlalchemy.engine import Engine


def remplacer(moteur: Engine, nom_table: str, df: pd.DataFrame) -> int:
    raise NotImplementedError
