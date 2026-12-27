"""Articles : lecture publique, rédaction et validation.

Cycle de vie : brouillon -> soumis -> publie (admin) ou refuse (admin) -> modifié -> brouillon.
Un admin peut aussi publier sans passer par « soumis », modifier un article en ligne, le cacher (« cache » : hors du
site, sans rien perdre) puis le publier de nouveau.
- /api/articles                public : seulement les articles publiés ;
- /api/redaction/articles      comptes : rédaction, soumission, validation (admin).
"""
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependances import admin_courant, utilisateur_courant
from app.db.modeles import Analyse, Article, Utilisateur
from app.db.session import obtenir_session
from app.schemas import ArticleCree, ArticleLu, ArticleModifie, Refus
from app.services.articles import analyses_inconnues

routeur = APIRouter(prefix="/api/articles", tags=["articles (public)"])
routeur_redaction = APIRouter(prefix="/api/redaction/articles", tags=["articles (rédaction)"])


# ---------------------------------------------------------------- Public

@routeur.get("", response_model=list[ArticleLu])
def articles_publies(session: Session = Depends(obtenir_session)):
    requete = select(Article).where(Article.statut == "publie").order_by(Article.publie_le.desc())
    return [ArticleLu.depuis(a) for a in session.scalars(requete)]


@routeur.get("/{article_id}", response_model=ArticleLu)
def article_publie(article_id: int, session: Session = Depends(obtenir_session)):
    article = session.get(Article, article_id)
    if article is None or article.statut != "publie":
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Article introuvable")
    return ArticleLu.depuis(article)


# ---------------------------------------------------------------- Rédaction

def lire(session: Session, article_id: int, utilisateur: Utilisateur) -> Article:
    article = session.get(Article, article_id)
    if article is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Article introuvable")
    if article.auteur_id != utilisateur.id and utilisateur.role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Cet article appartient à un autre compte")
    return article


def verifier_analyse(session: Session, analyse_id: int | None, utilisateur: Utilisateur) -> None:
    if analyse_id is None:
        return
    analyse = session.get(Analyse, analyse_id)
    if analyse is None or (analyse.auteur_id != utilisateur.id and utilisateur.role != "admin"):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Analyse introuvable")


def verifier_texte(session: Session, texte: str | None, utilisateur: Utilisateur) -> None:
    """Les lignes « [graphique:N] » doivent désigner des analyses de l'auteur."""
    inconnues = analyses_inconnues(session, texte or "", utilisateur.id, utilisateur.role == "admin")
    if inconnues:
        liste = ", ".join(f"n° {n}" for n in inconnues)
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, f"Graphique inséré introuvable : analyse {liste}")


def exiger_statut(article: Article, *statuts: str) -> None:
    if article.statut not in statuts:
        raise HTTPException(status.HTTP_409_CONFLICT,
                            f"Impossible : l'article est « {article.statut} » (attendu : {', '.join(statuts)})")


@routeur_redaction.get("", response_model=list[ArticleLu])
def mes_articles(statut: str | None = None, utilisateur: Utilisateur = Depends(utilisateur_courant),
                 session: Session = Depends(obtenir_session)):
    """Mes articles ; pour un admin, tous les articles (ex. ?statut=soumis pour ceux à valider)."""
    requete = select(Article).order_by(Article.modifie_le.desc(), Article.id.desc())
    if utilisateur.role != "admin":
        requete = requete.where(Article.auteur_id == utilisateur.id)
    if statut:
        requete = requete.where(Article.statut == statut)
    return [ArticleLu.depuis(a) for a in session.scalars(requete)]


@routeur_redaction.post("", response_model=ArticleLu, status_code=201)
def creer(donnees: ArticleCree, utilisateur: Utilisateur = Depends(utilisateur_courant),
          session: Session = Depends(obtenir_session)):
    verifier_analyse(session, donnees.analyse_id, utilisateur)
    verifier_texte(session, donnees.texte, utilisateur)
    article = Article(**donnees.model_dump(), auteur_id=utilisateur.id, statut="brouillon")
    session.add(article)
    session.commit()
    return ArticleLu.depuis(article)


@routeur_redaction.get("/{article_id}", response_model=ArticleLu)
def detail(article_id: int, utilisateur: Utilisateur = Depends(utilisateur_courant),
           session: Session = Depends(obtenir_session)):
    return ArticleLu.depuis(lire(session, article_id, utilisateur))


@routeur_redaction.patch("/{article_id}", response_model=ArticleLu)
def modifier(article_id: int, donnees: ArticleModifie, utilisateur: Utilisateur = Depends(utilisateur_courant),
             session: Session = Depends(obtenir_session)):
    """Modifier un brouillon ou un article refusé (qui redevient brouillon). Un admin modifie tous les articles :
    ceux qui sont soumis, publiés ou cachés gardent leur statut."""
    article = lire(session, article_id, utilisateur)
    if utilisateur.role != "admin":
        exiger_statut(article, "brouillon", "refuse")
    changements = donnees.model_dump(exclude_unset=True)
    if "analyse_id" in changements:
        verifier_analyse(session, changements["analyse_id"], utilisateur)
    if "texte" in changements:
        verifier_texte(session, changements["texte"], utilisateur)
    for cle, valeur in changements.items():
        setattr(article, cle, valeur)
    if article.statut == "refuse":
        article.statut = "brouillon"
    session.commit()
    return ArticleLu.depuis(article)


@routeur_redaction.delete("/{article_id}", status_code=204)
def supprimer(article_id: int, utilisateur: Utilisateur = Depends(utilisateur_courant),
              session: Session = Depends(obtenir_session)):
    article = lire(session, article_id, utilisateur)
    if article.statut == "publie" and utilisateur.role != "admin":
        raise HTTPException(status.HTTP_409_CONFLICT, "Un article publié ne peut être supprimé que par un admin")
    session.delete(article)
    session.commit()


@routeur_redaction.post("/{article_id}/soumettre", response_model=ArticleLu)
def soumettre(article_id: int, utilisateur: Utilisateur = Depends(utilisateur_courant),
              session: Session = Depends(obtenir_session)):
    article = lire(session, article_id, utilisateur)
    exiger_statut(article, "brouillon")
    article.statut = "soumis"
    session.commit()
    return ArticleLu.depuis(article)


@routeur_redaction.post("/{article_id}/publier", response_model=ArticleLu)
def publier(article_id: int, admin: Utilisateur = Depends(admin_courant), session: Session = Depends(obtenir_session)):
    """Mettre en ligne. Un article caché garde sa date de publication : il reprend sa place dans la liste."""
    article = lire(session, article_id, admin)
    exiger_statut(article, "brouillon", "soumis", "refuse", "cache")
    if article.statut != "cache" or article.publie_le is None:
        article.publie_le = datetime.now(timezone.utc)
    article.statut, article.commentaire_admin = "publie", None
    session.commit()
    return ArticleLu.depuis(article)


@routeur_redaction.post("/{article_id}/cacher", response_model=ArticleLu)
def cacher(article_id: int, admin: Utilisateur = Depends(admin_courant), session: Session = Depends(obtenir_session)):
    """Retirer un article du site sans le supprimer."""
    article = lire(session, article_id, admin)
    exiger_statut(article, "publie")
    article.statut = "cache"
    session.commit()
    return ArticleLu.depuis(article)


@routeur_redaction.post("/{article_id}/refuser", response_model=ArticleLu)
def refuser(article_id: int, donnees: Refus, admin: Utilisateur = Depends(admin_courant),
            session: Session = Depends(obtenir_session)):
    article = lire(session, article_id, admin)
    exiger_statut(article, "soumis")
    article.statut, article.commentaire_admin = "refuse", donnees.commentaire
    session.commit()
    return ArticleLu.depuis(article)
