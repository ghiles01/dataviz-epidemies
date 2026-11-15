"""Chemins et adresse de la base, modifiables par variables d'environnement."""
import os
from pathlib import Path

RACINE_PIPELINE = Path(__file__).resolve().parents[2]

DATABASE_URL = os.environ.get(
    "DATABASE_URL", "postgresql+psycopg://dataviz:dataviz@localhost:5432/dataviz"
)

# Fichiers téléchargés (non versionnés, voir .gitignore).
DOSSIER_BRUT = Path(os.environ.get("DOSSIER_BRUT", RACINE_PIPELINE / "donnees" / "brut"))

# Tableaux saisis à la main à partir des publications (versionnés).
DOSSIER_MANUEL = Path(os.environ.get("DOSSIER_MANUEL", RACINE_PIPELINE / "donnees_manuelles"))

# Copie JSON de secours lue par le site quand l'API ne répond pas.
DOSSIER_EXPORT = Path(
    os.environ.get("DOSSIER_EXPORT", RACINE_PIPELINE.parent / "frontend" / "public" / "donnees")
)
