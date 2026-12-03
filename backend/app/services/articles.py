"""Graphiques d'un article.

Un article a un graphique principal (analyse_id) et peut en insérer d'autres dans son texte, chacun sur
sa propre ligne : « [graphique:12] » insère l'analyse n° 12 à cet endroit. La ligne « [graphique] »
(sans numéro) désigne le graphique principal, comme avant.

Seules les analyses de l'auteur de l'article sont insérées : on ne peut pas afficher celles d'un autre compte.
"""
import re

from sqlalchemy import select
from sqlalchemy.orm import Session, object_session

from app.db.modeles import Analyse, Article

MARQUEUR_ANALYSE = re.compile(r"^[ \t]*\[graphique:[ \t]*(\d+)[ \t]*\][ \t]*$", re.IGNORECASE | re.MULTILINE)


def ids_inseres(texte: str) -> list[int]:
    """Numéros des analyses insérées dans le texte, dans l'ordre et sans doublon."""
    return list(dict.fromkeys(int(n) for n in MARQUEUR_ANALYSE.findall(texte or "")))


def analyses_de(article: Article, session: Session | None = None) -> list[Analyse]:
    """Graphique principal puis graphiques insérés dans le texte (analyses de l'auteur uniquement)."""
    session = session or object_session(article)
    resultat: list[Analyse] = [article.analyse] if article.analyse is not None else []
    autres = [n for n in ids_inseres(article.texte) if n != article.analyse_id]
    if not autres or session is None:
        return resultat
    trouvees = session.scalars(select(Analyse).where(Analyse.id.in_(autres), Analyse.auteur_id == article.auteur_id))
    par_id = {a.id: a for a in trouvees}
    return resultat + [par_id[n] for n in autres if n in par_id]


def analyses_inconnues(session: Session, texte: str, auteur_id: int, admin: bool) -> list[int]:
    """Numéros insérés qui ne correspondent à aucune analyse utilisable par cet auteur."""
    ids = ids_inseres(texte)
    if not ids:
        return []
    requete = select(Analyse.id).where(Analyse.id.in_(ids))
    if not admin:
        requete = requete.where(Analyse.auteur_id == auteur_id)
    connus = set(session.scalars(requete))
    return [n for n in ids if n not in connus]
