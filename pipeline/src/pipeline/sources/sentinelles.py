"""Réseau Sentinelles (Inserm, Sorbonne Université) — https://www.sentiweb.fr

Incidence hebdomadaire estimée à partir des médecins généralistes volontaires, France métropolitaine.
- PAY = France entière, RDD = 13 régions (découpage 2016, codes INSEE) ;
- 3 = grippe (syndromes grippaux), 6 = diarrhée aiguë (gastro), 7 = varicelle.

Description des colonnes : https://ns.sentiweb.fr/incidence/csv-schema-v1.json
Liste des indicateurs : https://www.sentiweb.fr/meta.json
Depuis la semaine 2020-12, la grippe est estimée à partir de l'indicateur « infection respiratoire
aiguë » (IRA) : la série continue mais se compare avec prudence à l'historique.
"""
from pathlib import Path

import pandas as pd
import requests

from pipeline.transformation.saisons import rang_dans_saison, saison_de_semaine, semaine_vers_date

URL = "https://www.sentiweb.fr/datasets/incidence-{zone}-{code}.csv"
MALADIES = {"grippe": 3, "gastro": 6, "varicelle": 7}
ZONES = {"PAY": "france", "RDD": "region"}

# Colonnes du fichier Sentinelles -> colonnes de la table incidence_hebdo
COLONNES = {
    "week": "semaine",
    "inc": "incidence",
    "inc_low": "incidence_basse",
    "inc_up": "incidence_haute",
    "inc100": "taux_100k",
    "inc100_low": "taux_100k_bas",
    "inc100_up": "taux_100k_haut",
    "geo_insee": "zone_code",
    "geo_name": "zone_nom",
}


def nom_fichier(zone: str, maladie: str) -> str:
    """("PAY", "grippe") -> "incidence-PAY-3.csv"."""
    return f"incidence-{zone}-{MALADIES[maladie]}.csv"


def telecharger(dossier: Path) -> list[Path]:
    """Télécharge les 6 fichiers (3 maladies x 2 échelles) dans le dossier et renvoie leurs chemins."""
    dossier.mkdir(parents=True, exist_ok=True)
    chemins = []
    for maladie, code in MALADIES.items():
        for zone in ZONES:
            reponse = requests.get(URL.format(zone=zone, code=code), timeout=120)
            reponse.raise_for_status()
            chemin = dossier / nom_fichier(zone, maladie)
            chemin.write_bytes(reponse.content)
            print(f"  {chemin.name} : {len(reponse.content) // 1024} Ko")
            chemins.append(chemin)
    return chemins


def lire(chemin: Path, maladie: str, echelle: str) -> pd.DataFrame:
    """Lit un fichier Sentinelles et le met au format de la table incidence_hebdo.

    Une ligne par zone et par semaine, triée. La zone France reçoit le code "FR".
    Les valeurs manquantes ("-" dans le fichier) deviennent NaN.
    """
    with open(chemin, encoding="utf-8") as f:
        saut = 1 if f.readline().startswith("#") else 0  # 1re ligne de commentaire éventuelle
    brut = pd.read_csv(chemin, skiprows=saut, na_values=["-", ""])
    brut.columns = [c.strip().lower() for c in brut.columns]

    manquantes = set(COLONNES) - set(brut.columns)
    if manquantes:
        raise ValueError(f"{chemin.name} : colonnes absentes {sorted(manquantes)}")

    df = brut[list(COLONNES)].rename(columns=COLONNES)
    df["semaine"] = df["semaine"].astype(int)
    df["zone_code"] = df["zone_code"].astype(str)
    if echelle == "france":
        df["zone_code"], df["zone_nom"] = "FR", "France métropolitaine"
    df["maladie"] = maladie
    df["echelle"] = echelle
    df["saison"] = df["semaine"].map(saison_de_semaine)
    df["rang"] = df["semaine"].map(rang_dans_saison)
    df["date_lundi"] = df["semaine"].map(semaine_vers_date)
    return df.sort_values(["zone_code", "semaine"]).reset_index(drop=True)


def lire_tout(dossier: Path) -> pd.DataFrame:
    """Lit les 6 fichiers du dossier en une seule table."""
    morceaux = [lire(dossier / nom_fichier(zone, maladie), maladie, echelle)
                for maladie in MALADIES for zone, echelle in ZONES.items()]
    return pd.concat(morceaux, ignore_index=True)
