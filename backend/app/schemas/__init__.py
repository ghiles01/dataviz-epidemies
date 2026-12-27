"""Formats JSON des requêtes et réponses des comptes, analyses et articles (clés en camelCase)."""
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.services.json import en_camel


class Modele(BaseModel):
    model_config = ConfigDict(alias_generator=en_camel, populate_by_name=True, from_attributes=True)


# ---- Comptes
class Connexion(Modele):
    email: EmailStr
    mot_de_passe: str


class UtilisateurLu(Modele):
    id: int
    email: str
    nom: str
    role: Literal["analyste", "admin"]


class UtilisateurCree(Modele):
    email: EmailStr
    nom: str = Field(min_length=1, max_length=100)
    mot_de_passe: str = Field(min_length=8)
    role: Literal["analyste", "admin"] = "analyste"


class Jeton(Modele):
    jeton: str
    utilisateur: UtilisateurLu


# ---- Analyses
class AnalyseCreee(Modele):
    titre: str = Field(min_length=1, max_length=200)
    type_graphique: str = Field(min_length=1, max_length=40)
    config: dict[str, Any] = {}


class AnalyseLue(AnalyseCreee):
    id: int
    auteur_id: int
    cree_le: datetime


# ---- Articles
Statut = Literal["brouillon", "soumis", "publie", "refuse", "cache"]


class ArticleCree(Modele):
    titre: str = Field(min_length=1, max_length=200)
    chapeau: str = ""
    texte: str = ""
    analyse_id: int | None = None


class ArticleModifie(Modele):
    titre: str | None = Field(default=None, min_length=1, max_length=200)
    chapeau: str | None = None
    texte: str | None = None
    analyse_id: int | None = None


class Refus(Modele):
    commentaire: str = Field(min_length=1)


class ArticleLu(Modele):
    id: int
    titre: str
    chapeau: str
    texte: str
    statut: Statut
    analyse_id: int | None
    analyse: AnalyseLue | None
    #: Graphique principal puis graphiques insérés dans le texte avec « [graphique:N] ».
    analyses: list[AnalyseLue] = []
    auteur_id: int
    auteur_nom: str
    commentaire_admin: str | None
    cree_le: datetime
    modifie_le: datetime
    publie_le: datetime | None

    @classmethod
    def depuis(cls, article) -> "ArticleLu":
        from app.services.articles import analyses_de

        calcules = {"auteur_nom", "analyses"}
        return cls.model_validate({**{c: getattr(article, c) for c in cls.model_fields if c not in calcules},
                                   "auteur_nom": article.auteur.nom, "analyses": analyses_de(article)})
