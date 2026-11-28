"""Créer (ou réinitialiser) un compte administrateur.

    python -m app.creer_admin

Demande l'email, le nom et le mot de passe (non affiché). À lancer une fois après « alembic upgrade head ».
Avec Docker : docker compose exec backend python -m app.creer_admin
"""
from getpass import getpass

from sqlalchemy import select

from app.core.securite import hacher_mot_de_passe
from app.db.modeles import Utilisateur
from app.db.session import FabriqueSession


def main() -> None:
    email = input("Email : ").strip().lower()
    nom = input("Nom affiché : ").strip()
    mot_de_passe = getpass("Mot de passe (8 caractères minimum) : ")
    if len(mot_de_passe) < 8 or getpass("Confirmer : ") != mot_de_passe:
        raise SystemExit("Mot de passe trop court ou différent de la confirmation.")
    with FabriqueSession() as session:
        utilisateur = session.scalar(select(Utilisateur).where(Utilisateur.email == email))
        if utilisateur is None:
            utilisateur = Utilisateur(email=email)
            session.add(utilisateur)
        utilisateur.nom, utilisateur.role = nom or email, "admin"
        utilisateur.mot_de_passe_hache = hacher_mot_de_passe(mot_de_passe)
        session.commit()
    print(f"Compte admin prêt : {email}")


if __name__ == "__main__":
    main()
