"""Articles : lecture publique, rédaction et validation.

Cycle de vie : brouillon -> soumis -> publie (admin) ou refuse (admin) -> brouillon.

À implémenter (lot 2 — backend) :
Public (/api/articles) :
- GET  /            articles publiés
- GET  /{id}        un article publié
Rédaction (/api/redaction/articles, comptes) :
- GET / POST / PATCH /{id} / DELETE /{id}
- POST /{id}/soumettre, /{id}/publier (admin), /{id}/refuser (admin)
"""
from fastapi import APIRouter

routeur = APIRouter(prefix="/api/articles", tags=["articles"])
