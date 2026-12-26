"""Connexion et comptes (pas d'inscription libre : un admin crée les comptes).

Premier compte admin : python -m app.creer_admin (voir ce fichier).
"""
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependances import admin_courant, utilisateur_courant
from app.core import tentatives
from app.core.securite import creer_jeton, hacher_mot_de_passe, verifier_mot_de_passe
from app.db.modeles import Utilisateur
from app.db.session import obtenir_session
from app.schemas import Connexion, Jeton, UtilisateurCree, UtilisateurLu

routeur = APIRouter(prefix="/api/auth", tags=["comptes"])


@routeur.post("/connexion", response_model=Jeton)
def connexion(donnees: Connexion, requete: Request, session: Session = Depends(obtenir_session)):
    """Email + mot de passe -> jeton à envoyer ensuite dans « Authorization: Bearer <jeton> »."""
    cle = f"{requete.client.host if requete.client else ''}|{donnees.email.lower()}"
    if tentatives.bloque(cle):
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Trop d'essais : réessayez dans quelques minutes")
    utilisateur = session.scalar(select(Utilisateur).where(Utilisateur.email == donnees.email.lower()))
    if utilisateur is None or not verifier_mot_de_passe(donnees.mot_de_passe, utilisateur.mot_de_passe_hache):
        tentatives.noter_echec(cle)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Email ou mot de passe incorrect")
    tentatives.oublier(cle)
    return Jeton(jeton=creer_jeton(utilisateur.id, utilisateur.role), utilisateur=utilisateur)


@routeur.get("/moi", response_model=UtilisateurLu)
def moi(utilisateur: Utilisateur = Depends(utilisateur_courant)):
    return utilisateur


@routeur.get("/utilisateurs", response_model=list[UtilisateurLu])
def utilisateurs(_: Utilisateur = Depends(admin_courant), session: Session = Depends(obtenir_session)):
    return session.scalars(select(Utilisateur).order_by(Utilisateur.nom)).all()


@routeur.post("/utilisateurs", response_model=UtilisateurLu, status_code=201)
def creer_utilisateur(donnees: UtilisateurCree, _: Utilisateur = Depends(admin_courant),
                      session: Session = Depends(obtenir_session)):
    email = donnees.email.lower()
    if session.scalar(select(Utilisateur).where(Utilisateur.email == email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "Un compte existe déjà avec cet email")
    utilisateur = Utilisateur(email=email, nom=donnees.nom, role=donnees.role,
                              mot_de_passe_hache=hacher_mot_de_passe(donnees.mot_de_passe))
    session.add(utilisateur)
    session.commit()
    return utilisateur
