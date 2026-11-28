"""Croisements entre l'intensité des hivers de grippe et les facteurs (vaccination, virus, vaccin)."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.modeles import CroisementSaison
from app.db.session import obtenir_session
from app.services.croisements import VARIABLES, correlation
from app.services.json import en_camel, ligne

routeur = APIRouter(prefix="/api/croisements", tags=["croisements"])

COLONNES = ["saison", "taux_100k_pic", "semaine_pic", "cumul_100k", "couv_65plus", "couv_moins65_risque",
            "part_h1n1", "part_h3n2", "part_b", "dominant", "souche_h3n2_changee", "efficacite", "efficacite_bas",
            "efficacite_haut", "apres_rupture_2020"]


@routeur.get("/variables")
def variables() -> list[dict]:
    """Variables que l'on peut croiser, avec leur description."""
    return [{"nom": en_camel(n), "description": d} for n, d in VARIABLES.items()]


@routeur.get("/saisons")
def saisons(session: Session = Depends(obtenir_session)) -> list[dict]:
    """Une ligne par saison complète (grippe, France) avec tous les facteurs → croisements-saisons.json."""
    return [ligne(s, COLONNES) for s in session.scalars(select(CroisementSaison).order_by(CroisementSaison.saison))]


@routeur.get("/correlation")
def correlation_saisons(x: str, y: str, avant_2020: bool = False, session: Session = Depends(obtenir_session)) -> dict:
    """Corrélations de Pearson et de Spearman entre deux variables, sur les saisons où les deux sont connues.

    x et y : noms en camelCase (voir /variables), ex. x=couv65plus&y=taux100kPic.
    avant_2020=true : seulement les saisons avant la rupture de méthode de 2020.
    """
    noms = {en_camel(n): n for n in VARIABLES}
    if x not in noms or y not in noms:
        raise HTTPException(422, f"Variables possibles : {sorted(noms)}")
    points = []
    for s in session.scalars(select(CroisementSaison).order_by(CroisementSaison.saison)):
        vx, vy = getattr(s, noms[x]), getattr(s, noms[y])
        if vx is not None and vy is not None and not (avant_2020 and s.apres_rupture_2020):
            points.append({"saison": s.saison, "x": vx, "y": vy})
    resultat = correlation([p["x"] for p in points], [p["y"] for p in points])
    return {"x": x, "y": y, **resultat, "points": points,
            "avertissement": "Corrélation n'est pas causalité ; peu de saisons ont toutes les données."}
