"""Tables de la base (SQLAlchemy). Le schéma est créé par les migrations Alembic.

À implémenter (lot 2 — backend), voir docs/architecture.md pour le détail des colonnes :

Données (remplies par le pipeline) :
- incidence_hebdo        une semaine x une maladie x une zone (Sentinelles)
- indicateur_saison      intensité, pic, semaine du pic de chaque saison
- couverture_vaccinale   couverture grippe par saison et groupe d'âge (Santé publique France)
- virus_saison           part de chaque sous-type de virus par saison (OMS FluNet)
- souche_vaccinale       souches du vaccin de chaque saison (OMS)
- efficacite_vaccinale   efficacité du vaccin par saison (publications)

Application :
- utilisateur            comptes (rôles : analyste, admin)
- analyse                graphique sauvegardé : type de graphique D3 + réglages (JSON)
- article                conclusion rédigée : titre, texte, analyse liée, statut

Après chaque modification : alembic revision --autogenerate -m "..." puis alembic upgrade head.
"""
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass
