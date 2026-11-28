"""Corrélations entre l'intensité des hivers et les facteurs (table croisement_saison)."""
import numpy as np

# Variables croisables : nom de colonne -> description affichée
VARIABLES = {
    "taux_100k_pic": "Pic de grippe (cas pour 100 000 hab.)",
    "cumul_100k": "Cumul de la saison (somme des taux hebdomadaires)",
    "semaine_pic": "Semaine du pic (AAAASS)",
    "couv_65plus": "Couverture vaccinale des 65 ans et plus (%)",
    "couv_moins65_risque": "Couverture vaccinale des moins de 65 ans à risque (%)",
    "part_h1n1": "Part de A(H1N1) parmi les virus typés",
    "part_h3n2": "Part de A(H3N2) parmi les virus typés",
    "part_b": "Part de B parmi les virus typés",
    "efficacite": "Efficacité du vaccin (%, estimation CDC)",
}


def rangs(valeurs: np.ndarray) -> np.ndarray:
    """Rangs moyens (les ex aequo reçoivent la moyenne de leurs rangs), comme pour Spearman."""
    ordre = valeurs.argsort(kind="mergesort")
    r = np.empty(len(valeurs))
    r[ordre] = np.arange(1, len(valeurs) + 1)
    for v in np.unique(valeurs):
        egaux = valeurs == v
        if egaux.sum() > 1:
            r[egaux] = r[egaux].mean()
    return r


def correlation(x: list[float], y: list[float]) -> dict:
    """Pearson et Spearman sur les couples où x et y sont connus. None si moins de 3 points."""
    a, b = np.array(x, dtype=float), np.array(y, dtype=float)
    if len(a) < 3 or a.std() == 0 or b.std() == 0:
        return {"n": len(a), "pearson": None, "spearman": None}
    return {
        "n": len(a),
        "pearson": round(float(np.corrcoef(a, b)[0, 1]), 3),
        "spearman": round(float(np.corrcoef(rangs(a), rangs(b))[0, 1]), 3),
    }
