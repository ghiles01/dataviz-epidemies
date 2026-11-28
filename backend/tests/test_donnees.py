"""Routes publiques : mêmes formats que les fichiers JSON du site."""
from datetime import date

from app.db.modeles import (CouvertureVaccinale, CroisementSaison, IncidenceHebdo, IndicateurSaison,
                            SoucheVaccinale, VirusSaison)


def remplir(session):
    for zone, nom in [("FR", "France métropolitaine"), ("53", "BRETAGNE")]:
        for semaine, rang, taux in [(202552, 17, 300.0), (202601, 18, 250.5)]:
            session.add(IncidenceHebdo(maladie="grippe", zone_code=zone, semaine=semaine, echelle="region",
                                       zone_nom=nom, saison="2025-26", rang=rang, date_lundi=date(2025, 12, 22),
                                       taux_100k=taux, taux_100k_bas=taux - 10, taux_100k_haut=taux + 10))
        session.add(IndicateurSaison(maladie="grippe", zone_code=zone, saison="2025-26", taux_100k_pic=300.0,
                                     semaine_pic=202552, rang_pic=17, cumul_100k=550.5, nb_semaines=2, complete=False))
    session.add_all([
        CouvertureVaccinale(saison="2025-26", zone_code="53", groupe_age="65plus", echelle="region", taux=63.1, source="s"),
        CouvertureVaccinale(saison="2025-26", zone_code="53", groupe_age="moins65_risque", echelle="region", taux=32.1, source="s"),
        VirusSaison(saison="2025-26", h1n1=10, h3n2=30, a_non_sous_type=50, b=10, total=100, part_h1n1=0.2,
                    part_h3n2=0.6, part_b=0.2, dominant=None),
        SoucheVaccinale(saison="2025-26", sous_type="H3N2", souche="A/Croatia/10136RV/2023", source="s"),
    ])
    for i, (saison, couv, pic) in enumerate([("2016-17", 50.0, 410.0), ("2017-18", 49.7, 459.0),
                                              ("2018-19", 51.0, 599.0), ("2019-20", 52.0, 314.0)]):
        session.add(CroisementSaison(saison=saison, taux_100k_pic=pic, semaine_pic=201703 + i * 100, cumul_100k=3000.0,
                                     couv_65plus=couv, apres_rupture_2020=saison >= "2019-20"))
    session.commit()


def test_zones(client, session):
    remplir(session)
    assert client.get("/api/donnees/zones").json() == [
        {"code": "FR", "nom": "France métropolitaine", "niveau": "pays"},
        {"code": "53", "nom": "Bretagne", "niveau": "region"}]


def test_incidence(client, session):
    remplir(session)
    r = client.get("/api/donnees/incidence", params={"maladie": "grippe"}).json()
    assert r["maladie"] == "grippe" and set(r["zones"]) == {"FR", "53"}
    assert r["zones"]["FR"][0] == {"semaine": 202552, "saison": "2025-26", "rang": 17,
                                   "taux100k": 300, "taux100kBas": 290, "taux100kHaut": 310}
    assert list(client.get("/api/donnees/incidence", params={"maladie": "grippe", "zone": "53"}).json()["zones"]) == ["53"]
    assert client.get("/api/donnees/incidence", params={"maladie": "grippe", "zone": "99"}).status_code == 404
    assert client.get("/api/donnees/incidence", params={"maladie": "rougeole"}).status_code == 422


def test_indicateurs_et_vaccination(client, session):
    remplir(session)
    ind = client.get("/api/donnees/indicateurs-saison", params={"zone": "FR"}).json()
    assert ind == [{"maladie": "grippe", "zone": "FR", "saison": "2025-26", "taux100kPic": 300, "semainePic": 202552,
                    "rangPic": 17, "cumul100k": 550.5, "nbSemaines": 2, "complete": False}]
    assert client.get("/api/donnees/vaccination-regions").json() == [
        {"zone": "53", "saison": "2025-26", "couv65plus": 63.1, "couvMoins65Risque": 32.1, "grippeTaux100kPic": 300}]
    assert client.get("/api/donnees/virus-saison").json()[0]["partH3n2"] == 0.6
    assert client.get("/api/donnees/souches-vaccinales").json() == [
        {"saison": "2025-26", "sousType": "H3N2", "souche": "A/Croatia/10136RV/2023"}]


def test_croisements(client, session):
    remplir(session)
    assert len(client.get("/api/croisements/saisons").json()) == 4
    assert {"nom": "couv65plus", "description": "Couverture vaccinale des 65 ans et plus (%)"} in \
        client.get("/api/croisements/variables").json()
    r = client.get("/api/croisements/correlation", params={"x": "couv65plus", "y": "taux100kPic"}).json()
    assert r["n"] == 4 and -1 <= r["pearson"] <= 1 and len(r["points"]) == 4
    assert client.get("/api/croisements/correlation",
                      params={"x": "couv65plus", "y": "taux100kPic", "avant_2020": True}).json()["n"] == 3
    assert client.get("/api/croisements/correlation", params={"x": "inconnue", "y": "taux100kPic"}).status_code == 422


def test_correlation_valeurs():
    from app.services.croisements import correlation
    assert correlation([1, 2, 3, 4], [2, 4, 6, 8]) == {"n": 4, "pearson": 1.0, "spearman": 1.0}
    assert correlation([1, 2], [1, 2])["pearson"] is None
