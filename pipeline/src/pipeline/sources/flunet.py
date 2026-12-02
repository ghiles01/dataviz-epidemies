"""OMS FluNet — virus grippaux détectés par sous-type, par pays et par semaine.
https://www.who.int/tools/flunet — licence CC BY-NC-SA 3.0 IGO (citer l'OMS, usage non commercial).

Téléchargement par l'API publique FLUMART (le paramètre $orderby est obligatoire).
Depuis quelques années, il y a deux lignes par semaine (sources SENTINEL et NONSENTINEL) : on les additionne.
"""
from pathlib import Path

from urllib.parse import quote

import pandas as pd
import requests

from pipeline.transformation.saisons import saison_de_semaine

URL = "https://xmart-api-public.who.int/FLUMART/VIW_FNT"
NOM_FICHIER = "flunet-france.csv"
SEUIL_DOMINANT = 100  # en dessous de 100 virus A sous-typés dans la saison, pas de sous-type dominant


def telecharger(dossier: Path, pays: str = "FRA") -> Path:
    dossier.mkdir(parents=True, exist_ok=True)
    # Les noms de paramètres OData commencent par $ et ne doivent pas être encodés.
    filtre = quote("COUNTRY_CODE eq '" + pays + "'")
    requete = "$format=csv&$filter=" + filtre + "&$orderby=ISO_YEAR,ISO_WEEK"
    reponse = requests.get(f"{URL}?{requete}", timeout=120)
    reponse.raise_for_status()
    if reponse.content.lstrip()[:1] == b"<":
        raise RuntimeError("FluNet a renvoyé une page HTML au lieu d'un CSV (adresse de l'API à vérifier)")
    chemin = dossier / NOM_FICHIER
    chemin.write_bytes(reponse.content)
    print(f"  {chemin.name} : {len(reponse.content) // 1024} Ko")
    return chemin


def lire(chemin: Path) -> pd.DataFrame:
    """Une ligne par saison -> table virus_saison.

    Colonnes : saison, h1n1, h3n2, a_non_sous_type, b, total, part_h1n1, part_h3n2, part_b, dominant.

    Les parts sont estimées parmi tous les virus grippaux détectés (A et B). La plupart des virus A ne sont pas
    sous-typés (56 à 86 % selon les saisons depuis 2010-11) : on les répartit entre H1N1 et H3N2 dans la même
    proportion que les virus A sous-typés de la saison. Comparer B (toujours typé) aux seuls A sous-typés
    avantagerait B : 2014-15, hiver à H3N2, ressortait « dominé par B ».
    Sous-type dominant = la plus grande des trois parts, seulement si au moins 100 virus A sont sous-typés.
    """
    f = pd.read_csv(chemin)
    f["saison"] = [saison_de_semaine(a * 100 + s) for a, s in zip(f["ISO_YEAR"], f["ISO_WEEK"])]
    f["h1n1"] = f[["AH1N12009", "AH1"]].sum(axis=1, min_count=1)
    somme = f.groupby("saison")[["h1n1", "AH3", "ANOTSUBTYPED", "INF_B", "INF_ALL"]].sum(min_count=1).fillna(0)
    somme = somme.rename(columns={"AH3": "h3n2", "ANOTSUBTYPED": "a_non_sous_type", "INF_B": "b", "INF_ALL": "total"})
    somme = somme.astype(int)
    sous_types = somme["h1n1"] + somme["h3n2"]
    virus_a = sous_types + somme["a_non_sous_type"]
    positifs = virus_a + somme["b"]
    somme = somme[(sous_types > 0) | (somme["b"] > 0)]
    sous_types, virus_a, positifs = sous_types[somme.index], virus_a[somme.index], positifs[somme.index]
    # Part de chaque sous-type parmi les A sous-typés (0 si aucun A sous-typé), étendue à tous les virus A.
    part_parmi_a = {cle: (somme[cle] / sous_types.where(sous_types > 0)).fillna(0) for cle in ["h1n1", "h3n2"]}
    for cle in ["h1n1", "h3n2"]:
        somme[f"part_{cle}"] = (virus_a * part_parmi_a[cle] / positifs).round(3)
    somme["part_b"] = (somme["b"] / positifs).round(3)
    noms = {"part_h1n1": "H1N1", "part_h3n2": "H3N2", "part_b": "B"}
    somme["dominant"] = somme[list(noms)].idxmax(axis=1).map(noms).where(sous_types >= SEUIL_DOMINANT)
    return somme.reset_index()
