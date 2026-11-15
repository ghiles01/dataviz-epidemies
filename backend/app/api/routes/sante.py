from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.session import obtenir_session

routeur = APIRouter(prefix="/api/sante", tags=["santé"])


@routeur.get("")
def sante(session: Session = Depends(obtenir_session)) -> dict:
    """Vérifie que l'API répond et que la base est joignable."""
    session.execute(text("SELECT 1"))
    return {"statut": "ok"}
