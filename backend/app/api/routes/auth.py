"""Connexion et comptes (pas d'inscription libre : un admin crée les comptes).

À implémenter (lot 2 — backend) :
- POST /connexion          email + mot de passe -> jeton
- GET  /moi                utilisateur connecté
- GET  /utilisateurs       (admin) liste des comptes
- POST /utilisateurs       (admin) création d'un compte
"""
from fastapi import APIRouter

routeur = APIRouter(prefix="/api/auth", tags=["comptes"])
