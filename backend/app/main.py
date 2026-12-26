"""Point d'entrée de l'API : uvicorn app.main:app --reload"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.gzip import GZipMiddleware

from app.api.routes import analyses, articles, auth, croisements, donnees, sante
from app.core.config import parametres

app = FastAPI(title="40 ans d'épidémies en France — API", version="0.1.0")

# Les séries d'incidence pèsent 2,5 Mo en JSON : compressées, moins de 400 Ko.
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=parametres().liste_cors,
    allow_methods=["*"],
    allow_headers=["*"],
)

for module in (sante, donnees, croisements, auth, analyses, articles):
    app.include_router(module.routeur)
app.include_router(articles.routeur_redaction)
