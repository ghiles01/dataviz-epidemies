"""Lecture des données épidémiologiques (accès public).

Les réponses ont exactement le format des fichiers de frontend/public/donnees/ (voir GUIDE-YOUCEF.md § 5) :
le site peut lire l'API ou les fichiers sans changer de code.
"""
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.modeles import CouvertureVaccinale, IncidenceHebdo, IndicateurSaison, SoucheVaccinale, VirusSaison
from app.db.session import obtenir_session
from app.services.json import ligne
from app.services.zones import NOMS

routeur = APIRouter(prefix="/api/donnees", tags=["données"])

Maladie = Literal["grippe", "gastro", "varicelle"]


@routeur.get("/zones")
def zones(session: Session = Depends(obtenir_session)) -> list[dict]:
    """France + régions présentes dans les données → zones.json."""
    codes = session.scalars(select(IncidenceHebdo.zone_code).distinct()).all()
    regions = sorted(c for c in codes if c != "FR")
    return ([{"code": "FR", "nom": NOMS["FR"], "niveau": "pays"}]
            + [{"code": c, "nom": NOMS.get(c, c), "niveau": "region"} for c in regions])


@routeur.get("/incidence")
def incidence(maladie: Maladie, zone: str | None = None, session: Session = Depends(obtenir_session)) -> dict:
    """Série hebdomadaire par zone → incidence-{maladie}.json (une seule zone si « zone » est donné)."""
    requete = select(IncidenceHebdo).where(IncidenceHebdo.maladie == maladie)
    if zone:
        requete = requete.where(IncidenceHebdo.zone_code == zone)
    lignes = session.scalars(requete.order_by(IncidenceHebdo.zone_code, IncidenceHebdo.semaine)).all()
    if zone and not lignes:
        raise HTTPException(404, f"Zone inconnue : {zone}")
    colonnes = ["semaine", "saison", "rang", "taux_100k", "taux_100k_bas", "taux_100k_haut"]
    resultat: dict[str, list] = {}
    for l in lignes:
        resultat.setdefault(l.zone_code, []).append(ligne(l, colonnes))
    return {"maladie": maladie, "zones": resultat}


@routeur.get("/indicateurs-saison")
def indicateurs_saison(maladie: Maladie | None = None, zone: str | None = None,
                       session: Session = Depends(obtenir_session)) -> list[dict]:
    """Pic, semaine du pic et cumul de chaque saison → indicateurs-saison.json."""
    requete = select(IndicateurSaison)
    if maladie:
        requete = requete.where(IndicateurSaison.maladie == maladie)
    if zone:
        requete = requete.where(IndicateurSaison.zone_code == zone)
    requete = requete.order_by(IndicateurSaison.maladie, IndicateurSaison.zone_code, IndicateurSaison.saison)
    colonnes = ["maladie", "zone_code", "saison", "taux_100k_pic", "semaine_pic", "rang_pic", "cumul_100k",
                "nb_semaines", "complete"]
    return [ligne(i, colonnes) for i in session.scalars(requete)]


@routeur.get("/vaccination-regions")
def vaccination_regions(session: Session = Depends(obtenir_session)) -> list[dict]:
    """Couverture par région et saison, avec le pic de grippe de la même région → vaccination-regions.json."""
    couv = session.scalars(select(CouvertureVaccinale).where(CouvertureVaccinale.echelle == "region")).all()
    pics = {(i.zone_code, i.saison): i.taux_100k_pic for i in session.scalars(
        select(IndicateurSaison).where(IndicateurSaison.maladie == "grippe"))}
    lignes: dict[tuple, dict] = {}
    for c in couv:
        cle = (c.saison, c.zone_code)
        d = lignes.setdefault(cle, {"zone": c.zone_code, "saison": c.saison, "couv65plus": None,
                                    "couvMoins65Risque": None, "grippeTaux100kPic": None})
        d["couv65plus" if c.groupe_age == "65plus" else "couvMoins65Risque"] = c.taux
        pic = pics.get((c.zone_code, c.saison))
        d["grippeTaux100kPic"] = int(pic) if pic is not None and float(pic).is_integer() else pic
    return [lignes[c] for c in sorted(lignes)]


@routeur.get("/virus-saison")
def virus_saison(session: Session = Depends(obtenir_session)) -> list[dict]:
    """Virus détectés par sous-type et par saison (FluNet, France) → virus-saison.json."""
    colonnes = ["saison", "h1n1", "h3n2", "a_non_sous_type", "b", "total", "part_h1n1", "part_h3n2", "part_b", "dominant"]
    return [ligne(v, colonnes) for v in session.scalars(select(VirusSaison).order_by(VirusSaison.saison))]


@routeur.get("/souches-vaccinales")
def souches_vaccinales(session: Session = Depends(obtenir_session)) -> list[dict]:
    """Souches recommandées par l'OMS pour chaque saison → souches-vaccinales.json."""
    requete = select(SoucheVaccinale).order_by(SoucheVaccinale.saison, SoucheVaccinale.sous_type)
    return [ligne(s, ["saison", "sous_type", "souche"]) for s in session.scalars(requete)]
