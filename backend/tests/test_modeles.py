"""Vérifie que les tables se créent et que les relations fonctionnent (SQLite en mémoire)."""
from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import Session

from app.db.modeles import Analyse, Article, Base, Utilisateur

TABLES = {"incidence_hebdo", "indicateur_saison", "couverture_vaccinale", "virus_saison", "souche_vaccinale",
          "efficacite_vaccinale", "croisement_saison", "utilisateur", "analyse", "article"}


def test_tables_et_relations():
    moteur = create_engine("sqlite://")
    Base.metadata.create_all(moteur)
    assert TABLES <= set(inspect(moteur).get_table_names())

    with Session(moteur) as session:
        auteur = Utilisateur(email="a@exemple.fr", nom="Analyste", mot_de_passe_hache="x")
        analyse = Analyse(titre="Vaccination 2024-25", type_graphique="nuage_croisement",
                          config={"saison": "2024-25"}, auteur=auteur)
        article = Article(titre="Test", texte="## Titre", analyse=analyse, auteur=auteur)
        session.add(article)
        session.commit()
        assert article.statut == "brouillon"
        assert article.analyse.config["saison"] == "2024-25"
