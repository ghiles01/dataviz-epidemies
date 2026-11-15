"""Configuration lue dans les variables d'environnement (ou le fichier .env)."""
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Parametres(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # postgresql+psycopg://utilisateur:motdepasse@hote:5432/base
    database_url: str = "postgresql+psycopg://dataviz:dataviz@localhost:5432/dataviz"

    # Clé de signature des jetons de connexion : à changer en dehors du développement.
    jwt_secret: str = "cle-de-developpement-a-changer-en-production"
    jwt_duree_minutes: int = 8 * 60

    # Adresses autorisées à appeler l'API depuis un navigateur (séparées par des virgules).
    cors_origines: str = "http://localhost:5173"

    @property
    def liste_cors(self) -> list[str]:
        return [o.strip() for o in self.cors_origines.split(",") if o.strip()]


@lru_cache
def parametres() -> Parametres:
    return Parametres()
