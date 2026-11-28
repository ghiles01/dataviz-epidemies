"""Écriture dans PostgreSQL.

Le schéma appartient au backend (migrations Alembic) : le pipeline ne crée pas
de tables, il remplace le contenu de celles qu'il alimente.
"""
import pandas as pd
from sqlalchemy import text
from sqlalchemy.engine import Engine


def remplacer(moteur: Engine, nom_table: str, df: pd.DataFrame) -> int:
    """Vide la table puis insère le DataFrame, dans une seule transaction. Renvoie le nombre de lignes."""
    with moteur.begin() as connexion:
        connexion.execute(text(f'DELETE FROM "{nom_table}"'))
        df.to_sql(nom_table, connexion, if_exists="append", index=False, method="multi", chunksize=1000)
    return len(df)


def charger_tout(moteur: Engine, tables: dict[str, pd.DataFrame]) -> None:
    """Remplace le contenu de chaque table (les tables doivent exister : alembic upgrade head)."""
    for nom, df in tables.items():
        print(f"  {nom:22s} {remplacer(moteur, nom, df):7d} lignes")
