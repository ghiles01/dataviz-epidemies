"""Base de test : SQLite en mémoire, à la place de PostgreSQL."""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.modeles import Base
from app.db.session import obtenir_session
from app.main import app


@pytest.fixture
def client():
    moteur = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(moteur)
    fabrique = sessionmaker(bind=moteur)
    with fabrique() as session:
        app.dependency_overrides[obtenir_session] = lambda: session
        with TestClient(app) as c:
            yield c
    app.dependency_overrides.clear()
