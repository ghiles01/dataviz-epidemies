"""Mise au format JSON du site : clés en camelCase, mêmes noms que les fichiers de frontend/public/donnees/."""
from typing import Any


def en_camel(nom: str) -> str:
    """taux_100k_bas -> taux100kBas ; couv_moins65_risque -> couvMoins65Risque ; zone_code -> zone."""
    if nom == "zone_code":
        return "zone"
    morceaux = nom.split("_")
    return morceaux[0] + "".join(m if m[0].isdigit() else m.capitalize() for m in morceaux[1:])


def nombre(v: Any) -> Any:
    """Flottant entier -> entier (270.0 -> 270), pour avoir exactement les mêmes valeurs que les fichiers."""
    return int(v) if isinstance(v, float) and v.is_integer() else v


def ligne(objet: Any, colonnes: list[str]) -> dict:
    return {en_camel(c): nombre(getattr(objet, c)) for c in colonnes}
