"""Connexion, analyses et cycle de vie des articles."""
from app.core.securite import hacher_mot_de_passe
from app.db.modeles import Utilisateur


def creer_comptes(session):
    session.add_all([
        Utilisateur(email="admin@exemple.fr", nom="Admin", role="admin", mot_de_passe_hache=hacher_mot_de_passe("motdepasse-admin")),
        Utilisateur(email="ana@exemple.fr", nom="Ana", role="analyste", mot_de_passe_hache=hacher_mot_de_passe("motdepasse-ana")),
    ])
    session.commit()


def entete(client, email, mot_de_passe):
    r = client.post("/api/auth/connexion", json={"email": email, "motDePasse": mot_de_passe})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['jeton']}"}


def test_connexion(client, session):
    creer_comptes(session)
    assert client.post("/api/auth/connexion", json={"email": "ana@exemple.fr", "motDePasse": "faux"}).status_code == 401
    ana = entete(client, "ANA@exemple.fr", "motdepasse-ana")          # email insensible à la casse
    assert client.get("/api/auth/moi", headers=ana).json()["role"] == "analyste"
    assert client.get("/api/auth/moi").status_code == 401
    assert client.get("/api/auth/moi", headers={"Authorization": "Bearer faux"}).status_code == 401
    assert client.get("/api/auth/utilisateurs", headers=ana).status_code == 403


def test_admin_cree_un_compte(client, session):
    creer_comptes(session)
    admin = entete(client, "admin@exemple.fr", "motdepasse-admin")
    nouveau = {"email": "youcef@exemple.fr", "nom": "Youcef", "motDePasse": "12345678"}
    assert client.post("/api/auth/utilisateurs", json=nouveau, headers=admin).status_code == 201
    assert client.post("/api/auth/utilisateurs", json=nouveau, headers=admin).status_code == 409
    entete(client, "youcef@exemple.fr", "12345678")


def test_analyses(client, session):
    creer_comptes(session)
    ana, admin = entete(client, "ana@exemple.fr", "motdepasse-ana"), entete(client, "admin@exemple.fr", "motdepasse-admin")
    corps = {"titre": "Vaccination 2024-25", "typeGraphique": "nuage_croisement", "config": {"saison": "2024-25"}}
    r = client.post("/api/analyses", json=corps, headers=ana)
    assert r.status_code == 201 and r.json()["typeGraphique"] == "nuage_croisement"
    assert len(client.get("/api/analyses", headers=ana).json()) == 1
    assert len(client.get("/api/analyses", headers=admin).json()) == 1      # l'admin voit tout
    assert client.get("/api/analyses").status_code == 401


def test_cycle_de_vie_article(client, session):
    creer_comptes(session)
    ana, admin = entete(client, "ana@exemple.fr", "motdepasse-ana"), entete(client, "admin@exemple.fr", "motdepasse-admin")
    analyse = client.post("/api/analyses", json={"titre": "A", "typeGraphique": "virus_vaccin", "config": {}}, headers=ana).json()
    art = client.post("/api/redaction/articles", headers=ana,
                      json={"titre": "Les hivers H3N2", "texte": "## Données", "analyseId": analyse["id"]}).json()
    url = f"/api/redaction/articles/{art['id']}"
    assert art["statut"] == "brouillon" and art["auteurNom"] == "Ana"
    assert client.get("/api/articles").json() == []                                  # rien de public

    assert client.post(f"{url}/soumettre", headers=ana).json()["statut"] == "soumis"
    assert client.patch(url, json={"titre": "X"}, headers=ana).status_code == 409    # figé une fois soumis
    assert client.post(f"{url}/publier", headers=ana).status_code == 403             # seul un admin publie

    refus = client.post(f"{url}/refuser", json={"commentaire": "Citer les sources"}, headers=admin).json()
    assert refus["statut"] == "refuse" and refus["commentaireAdmin"] == "Citer les sources"
    assert client.patch(url, json={"texte": "## Données\nSources…"}, headers=ana).json()["statut"] == "brouillon"
    client.post(f"{url}/soumettre", headers=ana)
    publie = client.post(f"{url}/publier", headers=admin).json()
    assert publie["statut"] == "publie" and publie["publieLe"] is not None

    publics = client.get("/api/articles").json()
    assert len(publics) == 1 and publics[0]["analyse"]["typeGraphique"] == "virus_vaccin"
    assert client.get(f"/api/articles/{art['id']}").status_code == 200
    assert client.delete(url, headers=ana).status_code == 409                        # publié : admin seulement
    assert client.delete(url, headers=admin).status_code == 204
    assert client.get(f"/api/articles/{art['id']}").status_code == 404


def test_article_dun_autre(client, session):
    creer_comptes(session)
    admin, ana = entete(client, "admin@exemple.fr", "motdepasse-admin"), entete(client, "ana@exemple.fr", "motdepasse-ana")
    art = client.post("/api/redaction/articles", json={"titre": "Admin"}, headers=admin).json()
    assert client.get(f"/api/redaction/articles/{art['id']}", headers=ana).status_code == 403
    assert client.get("/api/redaction/articles", headers=ana).json() == []


def test_article_avec_plusieurs_graphiques(client, session):
    """[graphique:N] insère d'autres analyses de l'auteur ; celles d'un autre compte sont refusées."""
    creer_comptes(session)
    ana, admin = entete(client, "ana@exemple.fr", "motdepasse-ana"), entete(client, "admin@exemple.fr", "motdepasse-admin")
    def analyse(entetes, titre, type_graphique):
        return client.post("/api/analyses", headers=entetes, json={"titre": titre, "typeGraphique": type_graphique,
                                                                     "config": {}}).json()["id"]
    principale, seconde = analyse(ana, "Calendrier", "calendrier"), analyse(ana, "Comparateur", "comparateur")
    autre_compte = analyse(admin, "Celle de l'admin", "virus_vaccin")

    texte = f"Intro\n\n[graphique]\n\nSuite\n\n[graphique:{seconde}]\n\n[Graphique: {seconde}]\n\nFin"
    art = client.post("/api/redaction/articles", headers=ana,
                      json={"titre": "Deux graphiques", "texte": texte, "analyseId": principale}).json()
    assert [a["id"] for a in art["analyses"]] == [principale, seconde]        # ordre du texte, sans doublon
    assert art["analyse"]["id"] == principale

    refus = client.post("/api/redaction/articles", headers=ana,
                        json={"titre": "Emprunt", "texte": f"[graphique:{autre_compte}]"})
    assert refus.status_code == 422 and str(autre_compte) in refus.json()["detail"]
    url = f"/api/redaction/articles/{art['id']}"
    assert client.patch(url, headers=ana, json={"texte": "[graphique:9999]"}).status_code == 422

    client.post(f"{url}/soumettre", headers=ana)
    client.post(f"{url}/publier", headers=admin)
    public = client.get(f"/api/articles/{art['id']}").json()
    assert [a["titre"] for a in public["analyses"]] == ["Calendrier", "Comparateur"]
    assert [a["id"] for a in client.get("/api/articles").json()[0]["analyses"]] == [principale, seconde]


def test_article_sans_graphique():
    from app.services.articles import ids_inseres
    assert ids_inseres("Le [graphique:3] au milieu d'une phrase ne compte pas") == []
    assert ids_inseres("a\n  [graphique: 7]  \nb\n[graphique:7]\n[graphique:2]") == [7, 2]


def test_admin_cache_modifie_et_republie(client, session):
    """Un admin publie sans « soumis », gère l'article d'un autre, le cache et le republie à la même date."""
    creer_comptes(session)
    ana, admin = entete(client, "ana@exemple.fr", "motdepasse-ana"), entete(client, "admin@exemple.fr", "motdepasse-admin")
    art = client.post("/api/redaction/articles", json={"titre": "Test"}, headers=ana).json()
    url, public = f"/api/redaction/articles/{art['id']}", f"/api/articles/{art['id']}"
    date = client.post(f"{url}/publier", headers=admin).json()["publieLe"]

    assert client.patch(url, json={"titre": "Corrigé"}, headers=ana).status_code == 409
    assert client.patch(url, json={"titre": "Corrigé"}, headers=admin).json()["statut"] == "publie"
    assert client.get(public).json()["titre"] == "Corrigé"                           # modifié en ligne

    assert client.post(f"{url}/cacher", headers=ana).status_code == 403
    assert client.post(f"{url}/cacher", headers=admin).json()["statut"] == "cache"
    assert client.post(f"{url}/cacher", headers=admin).status_code == 409            # déjà caché
    assert client.get(public).status_code == 404 and client.get("/api/articles").json() == []
    assert client.patch(url, json={"chapeau": "C"}, headers=admin).json()["statut"] == "cache"

    republie = client.post(f"{url}/publier", headers=admin).json()
    assert republie["statut"] == "publie" and republie["publieLe"][:19] == date[:19]
