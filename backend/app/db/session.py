"""Connexion à la base de données."""
from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import parametres

moteur = create_engine(parametres().database_url, pool_pre_ping=True)
FabriqueSession = sessionmaker(bind=moteur, autoflush=False, expire_on_commit=False)


def obtenir_session() -> Iterator[Session]:
    """Dépendance FastAPI : une session par requête, fermée à la fin."""
    session = FabriqueSession()
    try:
        yield session
    finally:
        session.close()
