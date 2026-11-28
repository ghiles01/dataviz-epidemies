

def hacher_mot_de_passe(mot_de_passe: str) -> str:
    raise NotImplementedError


def verifier_mot_de_passe(mot_de_passe: str, empreinte: str) -> bool:
    raise NotImplementedError


def creer_jeton(utilisateur_id: int, role: str) -> str:
    raise NotImplementedError


def lire_jeton(jeton: str) -> dict:
    raise NotImplementedError
