"""Dépendances communes aux routes réservées aux comptes."""
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.securite import lire_jeton
from app.db.modeles import Utilisateur
from app.db.session import obtenir_session

porteur = HTTPBearer(auto_error=False)


def utilisateur_courant(identifiants: HTTPAuthorizationCredentials | None = Depends(porteur),
                        session: Session = Depends(obtenir_session)) -> Utilisateur:
    """Utilisateur du jeton « Authorization: Bearer … » ; 401 s'il manque ou n'est pas valide."""
    if identifiants is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Connexion requise")
    try:
        contenu = lire_jeton(identifiants.credentials)
    except jwt.InvalidTokenError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Jeton invalide ou expiré")
    utilisateur = session.get(Utilisateur, int(contenu["sub"]))
    if utilisateur is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Compte introuvable")
    return utilisateur


def admin_courant(utilisateur: Utilisateur = Depends(utilisateur_courant)) -> Utilisateur:
    if utilisateur.role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Réservé aux administrateurs")
    return utilisateur
