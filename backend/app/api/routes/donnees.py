"""Lecture des données épidémiologiques (accès public).

À implémenter (lot 2 — backend) :
- GET  /zones?maladie=              zones disponibles (France + régions)
- GET  /incidence?maladie=&zone=     série hebdomadaire
- GET  /indicateurs-saison?maladie=&zone=
"""
from fastapi import APIRouter

routeur = APIRouter(prefix="/api/donnees", tags=["données"])
