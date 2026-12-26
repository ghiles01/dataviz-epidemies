"""Protections de la connexion et compression des réponses."""
from app.core.securite import hacher_mot_de_passe, verifier_mot_de_passe
from app.core.tentatives import ECHECS_MAX
from app.db.modeles import Utilisateur


def test_trop_d_essais_bloque_la_connexion(client, session):
    session.add(Utilisateur(email="a@test.fr", nom="A", role="analyste", mot_de_passe_hache=hacher_mot_de_passe("bon-mot-de-passe")))
    session.commit()
    essai = lambda mdp: client.post("/api/auth/connexion", json={"email": "a@test.fr", "motDePasse": mdp}).status_code
    assert [essai("faux") for _ in range(ECHECS_MAX)] == [401] * ECHECS_MAX
    assert essai("bon-mot-de-passe") == 429


def test_mot_de_passe_tres_long():
    long = "é" * 60
    assert verifier_mot_de_passe(long, hacher_mot_de_passe(long))


def test_reponses_compressees(client):
    reponse = client.get("/openapi.json", headers={"Accept-Encoding": "gzip"})
    assert reponse.headers["content-encoding"] == "gzip"
