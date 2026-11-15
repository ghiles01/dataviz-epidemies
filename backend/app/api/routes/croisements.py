"""Croisements entre l'intensité des épidémies et les facteurs (vaccination, virus…).

À implémenter (lot 1 — données et croisements) :
- GET  /variables                    variables croisables et leur description
- GET  /saisons?maladie=             une ligne par saison avec tous les facteurs
- GET  /correlation?x=&y=&maladie=   corrélations de Pearson et Spearman + points
La logique de calcul va dans app/services/croisements.py.
"""
from fastapi import APIRouter

routeur = APIRouter(prefix="/api/croisements", tags=["croisements"])
