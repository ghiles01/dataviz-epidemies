"""Configuration d'Alembic : utilise les tables de app/db/modeles.py et DATABASE_URL."""
from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine

from app.core.config import parametres
from app.db.modeles import Base

if context.config.config_file_name is not None:
    fileConfig(context.config.config_file_name)

cible = Base.metadata


def migrer_hors_ligne() -> None:
    context.configure(url=parametres().database_url, target_metadata=cible, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()


def migrer_en_ligne() -> None:
    moteur = create_engine(parametres().database_url)
    with moteur.connect() as connexion:
        context.configure(connection=connexion, target_metadata=cible, compare_type=True)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    migrer_hors_ligne()
else:
    migrer_en_ligne()
