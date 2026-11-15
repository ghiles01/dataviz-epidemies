def test_sante(client):
    assert client.get("/api/sante").json() == {"statut": "ok"}
