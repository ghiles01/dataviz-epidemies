"""Graphiques sauvegardés depuis le tableau de bord (réservé aux comptes).

Une analyse = { titre, typeGraphique, config } : le site redessine le graphique D3 à partir de ces réglages.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependances import utilisateur_courant
from app.db.modeles import Analyse, Utilisateur
from app.db.session import obtenir_session
from app.schemas import AnalyseCreee, AnalyseLue

routeur = APIRouter(prefix="/api/analyses", tags=["analyses"])


def lire(session: Session, analyse_id: int, utilisateur: Utilisateur) -> Analyse:
    analyse = session.get(Analyse, analyse_id)
    if analyse is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Analyse introuvable")
    if analyse.auteur_id != utilisateur.id and utilisateur.role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Cette analyse appartient à un autre compte")
    return analyse


@routeur.post("", response_model=AnalyseLue, status_code=201)
def creer(donnees: AnalyseCreee, utilisateur: Utilisateur = Depends(utilisateur_courant),
          session: Session = Depends(obtenir_session)):
    analyse = Analyse(**donnees.model_dump(), auteur_id=utilisateur.id)
    session.add(analyse)
    session.commit()
    return analyse


@routeur.get("", response_model=list[AnalyseLue])
def lister(utilisateur: Utilisateur = Depends(utilisateur_courant), session: Session = Depends(obtenir_session)):
    """Mes analyses (toutes pour un admin), les plus récentes d'abord."""
    requete = select(Analyse).order_by(Analyse.cree_le.desc(), Analyse.id.desc())
    if utilisateur.role != "admin":
        requete = requete.where(Analyse.auteur_id == utilisateur.id)
    return session.scalars(requete).all()


@routeur.get("/{analyse_id}", response_model=AnalyseLue)
def detail(analyse_id: int, utilisateur: Utilisateur = Depends(utilisateur_courant),
           session: Session = Depends(obtenir_session)):
    return lire(session, analyse_id, utilisateur)


@routeur.delete("/{analyse_id}", status_code=204)
def supprimer(analyse_id: int, utilisateur: Utilisateur = Depends(utilisateur_courant),
              session: Session = Depends(obtenir_session)):
    session.delete(lire(session, analyse_id, utilisateur))
    session.commit()
