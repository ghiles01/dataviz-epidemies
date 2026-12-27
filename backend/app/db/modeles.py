
from datetime import date, datetime, timezone

from sqlalchemy import JSON, Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


def maintenant() -> datetime:
    return datetime.now(timezone.utc)


# ---------------------------------------------------------------- Données (pipeline)

class IncidenceHebdo(Base):
    __tablename__ = "incidence_hebdo"

    maladie: Mapped[str] = mapped_column(String(20), primary_key=True)
    zone_code: Mapped[str] = mapped_column(String(5), primary_key=True)
    semaine: Mapped[int] = mapped_column(Integer, primary_key=True)  # AAAASS (semaine ISO)
    echelle: Mapped[str] = mapped_column(String(10))                 # france | region
    zone_nom: Mapped[str] = mapped_column(String(60))
    saison: Mapped[str] = mapped_column(String(7), index=True)       # "2025-26"
    rang: Mapped[int] = mapped_column(Integer)                       # 0 = semaine 35
    date_lundi: Mapped[date] = mapped_column(Date)
    incidence: Mapped[float | None] = mapped_column(Float)
    incidence_basse: Mapped[float | None] = mapped_column(Float)
    incidence_haute: Mapped[float | None] = mapped_column(Float)
    taux_100k: Mapped[float | None] = mapped_column(Float)
    taux_100k_bas: Mapped[float | None] = mapped_column(Float)
    taux_100k_haut: Mapped[float | None] = mapped_column(Float)


class IndicateurSaison(Base):
    __tablename__ = "indicateur_saison"

    maladie: Mapped[str] = mapped_column(String(20), primary_key=True)
    zone_code: Mapped[str] = mapped_column(String(5), primary_key=True)
    saison: Mapped[str] = mapped_column(String(7), primary_key=True)
    taux_100k_pic: Mapped[float] = mapped_column(Float)
    semaine_pic: Mapped[int] = mapped_column(Integer)
    rang_pic: Mapped[int] = mapped_column(Integer)
    cumul_100k: Mapped[float] = mapped_column(Float)
    nb_semaines: Mapped[int] = mapped_column(Integer)
    complete: Mapped[bool] = mapped_column(Boolean)


class CouvertureVaccinale(Base):
    __tablename__ = "couverture_vaccinale"

    saison: Mapped[str] = mapped_column(String(7), primary_key=True)
    zone_code: Mapped[str] = mapped_column(String(5), primary_key=True)    # FR ou code région
    groupe_age: Mapped[str] = mapped_column(String(20), primary_key=True)  # 65plus | moins65_risque | total
    echelle: Mapped[str] = mapped_column(String(10))                       # national | region
    taux: Mapped[float] = mapped_column(Float)                             # %
    source: Mapped[str] = mapped_column(Text)


class VirusSaison(Base):
    __tablename__ = "virus_saison"

    saison: Mapped[str] = mapped_column(String(7), primary_key=True)
    h1n1: Mapped[int] = mapped_column(Integer)
    h3n2: Mapped[int] = mapped_column(Integer)
    a_non_sous_type: Mapped[int] = mapped_column(Integer)
    b: Mapped[int] = mapped_column(Integer)
    total: Mapped[int] = mapped_column(Integer)
    part_h1n1: Mapped[float] = mapped_column(Float)
    part_h3n2: Mapped[float] = mapped_column(Float)
    part_b: Mapped[float] = mapped_column(Float)
    dominant: Mapped[str | None] = mapped_column(String(5))


class SoucheVaccinale(Base):
    __tablename__ = "souche_vaccinale"

    saison: Mapped[str] = mapped_column(String(7), primary_key=True)
    sous_type: Mapped[str] = mapped_column(String(12), primary_key=True)  # H1N1 | H3N2 | B_Victoria | B_Yamagata
    souche: Mapped[str] = mapped_column(String(120))
    source: Mapped[str] = mapped_column(Text)


class EfficaciteVaccinale(Base):
    __tablename__ = "efficacite_vaccinale"

    saison: Mapped[str] = mapped_column(String(7), primary_key=True)
    cible: Mapped[str] = mapped_column(String(40), primary_key=True)
    efficacite: Mapped[float | None] = mapped_column(Float)
    ic_bas: Mapped[float | None] = mapped_column(Float)
    ic_haut: Mapped[float | None] = mapped_column(Float)
    source: Mapped[str] = mapped_column(Text)


class CroisementSaison(Base):
    __tablename__ = "croisement_saison"

    saison: Mapped[str] = mapped_column(String(7), primary_key=True)
    taux_100k_pic: Mapped[float] = mapped_column(Float)
    semaine_pic: Mapped[int] = mapped_column(Integer)
    cumul_100k: Mapped[float] = mapped_column(Float)
    couv_65plus: Mapped[float | None] = mapped_column(Float)
    couv_moins65_risque: Mapped[float | None] = mapped_column(Float)
    part_h1n1: Mapped[float | None] = mapped_column(Float)
    part_h3n2: Mapped[float | None] = mapped_column(Float)
    part_b: Mapped[float | None] = mapped_column(Float)
    dominant: Mapped[str | None] = mapped_column(String(5))
    efficacite: Mapped[float | None] = mapped_column(Float)
    efficacite_bas: Mapped[float | None] = mapped_column(Float)
    efficacite_haut: Mapped[float | None] = mapped_column(Float)
    souche_h3n2_changee: Mapped[bool | None] = mapped_column(Boolean)
    apres_rupture_2020: Mapped[bool] = mapped_column(Boolean)


# ---------------------------------------------------------------- Application (backend)

class Utilisateur(Base):
    __tablename__ = "utilisateur"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True, index=True)
    nom: Mapped[str] = mapped_column(String(100))
    mot_de_passe_hache: Mapped[str] = mapped_column(String(100))
    role: Mapped[str] = mapped_column(String(10), default="analyste")  # analyste | admin
    cree_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=maintenant)


class Analyse(Base):
    __tablename__ = "analyse"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    titre: Mapped[str] = mapped_column(String(200))
    type_graphique: Mapped[str] = mapped_column(String(40))   # ex. "nuage_croisement"
    config: Mapped[dict] = mapped_column(JSON, default=dict)  # réglages du graphique (filtres, variables…)
    auteur_id: Mapped[int] = mapped_column(ForeignKey("utilisateur.id"))
    cree_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=maintenant)
    modifie_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=maintenant, onupdate=maintenant)

    auteur: Mapped[Utilisateur] = relationship()


class Article(Base):
    __tablename__ = "article"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    titre: Mapped[str] = mapped_column(String(200))
    chapeau: Mapped[str] = mapped_column(Text, default="")
    texte: Mapped[str] = mapped_column(Text, default="")      # Markdown
    analyse_id: Mapped[int | None] = mapped_column(ForeignKey("analyse.id"))
    auteur_id: Mapped[int] = mapped_column(ForeignKey("utilisateur.id"))
    statut: Mapped[str] = mapped_column(String(10), default="brouillon", index=True)  # brouillon | soumis | publie | refuse | cache
    commentaire_admin: Mapped[str | None] = mapped_column(Text)
    cree_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=maintenant)
    modifie_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=maintenant, onupdate=maintenant)
    publie_le: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    analyse: Mapped[Analyse | None] = relationship()
    auteur: Mapped[Utilisateur] = relationship()
