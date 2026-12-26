"""Mots de passe (bcrypt) et jetons de connexion (JWT signé avec parametres().jwt_secret)."""
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

from app.core.config import parametres

ALGORITHME = "HS256"


def _octets(mot_de_passe: str) -> bytes:
    """bcrypt ne lit que 72 octets et refuse les entrées plus longues : on coupe, à la création comme à la connexion."""
    return mot_de_passe.encode()[:72]


def hacher_mot_de_passe(mot_de_passe: str) -> str:
    return bcrypt.hashpw(_octets(mot_de_passe), bcrypt.gensalt()).decode()


def verifier_mot_de_passe(mot_de_passe: str, empreinte: str) -> bool:
    return bcrypt.checkpw(_octets(mot_de_passe), empreinte.encode())


def creer_jeton(utilisateur_id: int, role: str) -> str:
    p = parametres()
    expiration = datetime.now(timezone.utc) + timedelta(minutes=p.jwt_duree_minutes)
    return jwt.encode({"sub": str(utilisateur_id), "role": role, "exp": expiration}, p.jwt_secret, algorithm=ALGORITHME)


def lire_jeton(jeton: str) -> dict:
    return jwt.decode(jeton, parametres().jwt_secret, algorithms=[ALGORITHME])
