"""Limite les essais de mot de passe : 10 échecs en 5 minutes par adresse et par compte, puis 429.

Compteur en mémoire : suffisant pour une seule instance de l'API (cas de Render), remis à zéro au redémarrage.
"""
from collections import defaultdict, deque
from time import monotonic

ECHECS_MAX = 10
FENETRE_SECONDES = 5 * 60

_echecs: dict[str, deque[float]] = defaultdict(deque)


def _recents(cle: str) -> deque[float]:
    file = _echecs[cle]
    while file and monotonic() - file[0] > FENETRE_SECONDES:
        file.popleft()
    return file


def bloque(cle: str) -> bool:
    if len(_recents(cle)) >= ECHECS_MAX:
        return True
    if not _echecs[cle]:
        del _echecs[cle]
    return False


def noter_echec(cle: str) -> None:
    _recents(cle).append(monotonic())


def oublier(cle: str | None = None) -> None:
    """Après une connexion réussie (ou tout vider, dans les tests)."""
    if cle is None:
        _echecs.clear()
    else:
        _echecs.pop(cle, None)
