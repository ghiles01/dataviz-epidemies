"""Graphiques sauvegardés depuis le tableau de bord (réservé aux comptes).

À implémenter (lot 2 — backend) :
- POST /         sauvegarder { titre, typeGraphique, config }
- GET  /         mes analyses (toutes pour un admin)
- GET  /{id}
"""
from fastapi import APIRouter

routeur = APIRouter(prefix="/api/analyses", tags=["analyses"])
