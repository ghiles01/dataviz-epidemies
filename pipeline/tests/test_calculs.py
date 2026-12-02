"""Tests des indicateurs, de FluNet, de la vaccination, des données manuelles et de l'export (sans réseau)."""
import json
from pathlib import Path

import pandas as pd

from pipeline.config import DOSSIER_MANUEL
from pipeline.export import en_camel, exporter, valeur
from pipeline.sources import flunet, manuelles, vaccination
from pipeline.transformation.saisons import indicateurs_saison


def incidence_test() -> pd.DataFrame:
    lignes = []
    for i, w in enumerate(range(202535, 202553)):  # 18 semaines de 2025-26
        lignes.append({"maladie": "grippe", "zone_code": "FR", "saison": "2025-26", "semaine": w, "rang": i,
                       "taux_100k": float(i * 10)})
    lignes.append({"maladie": "grippe", "zone_code": "FR", "saison": "2025-26", "semaine": 202601, "rang": 18,
                   "taux_100k": float("nan")})
    return pd.DataFrame(lignes)


def test_indicateurs_saison():
    ind = indicateurs_saison(incidence_test())
    ligne = ind.iloc[0]
    assert ligne["taux_100k_pic"] == 170 and ligne["semaine_pic"] == 202552 and ligne["rang_pic"] == 17
    assert ligne["cumul_100k"] == sum(i * 10 for i in range(18))
    assert ligne["nb_semaines"] == 18           # la semaine vide n'est pas comptée
    assert not ligne["complete"]                # moins de 52 semaines


def saison_entiere(vides: int) -> pd.DataFrame:
    """Saison 1988-89 entière (52 semaines publiées) dont les `vides` dernières n'ont pas de valeur."""
    semaines = [198835 + i for i in range(18)] + [198901 + i for i in range(34)]
    return pd.DataFrame({
        "maladie": "grippe", "zone_code": "FR", "saison": "1988-89", "semaine": semaines,
        "rang": range(52), "taux_100k": [float("nan") if i >= 52 - vides else 100.0 for i in range(52)],
    })


def test_saison_complete_malgre_une_semaine_vide():
    ligne = indicateurs_saison(saison_entiere(vides=1)).iloc[0]
    assert ligne["nb_semaines"] == 51 and ligne["complete"]


def test_saison_trop_trouee_incomplete():
    assert not indicateurs_saison(saison_entiere(vides=3)).iloc[0]["complete"]


def test_saison_en_cours_incomplete():
    inc = saison_entiere(vides=0).assign(saison="2026-27")
    assert not indicateurs_saison(inc).iloc[0]["complete"]


def test_flunet_lire(tmp_path):
    chemin = tmp_path / "flunet.csv"
    chemin.write_text(
        "ISO_YEAR,ISO_WEEK,ORIGIN_SOURCE,AH1N12009,AH1,AH3,ANOTSUBTYPED,INF_B,INF_ALL\n"
        "2026,2,SENTINEL,40,,60,100,50,250\n"
        "2026,2,NONSENTINEL,10,,40,50,,100\n", encoding="utf-8")
    v = flunet.lire(chemin).iloc[0]
    assert v["saison"] == "2025-26"
    assert (v["h1n1"], v["h3n2"], v["b"], v["total"]) == (50, 100, 50, 350)   # 2 lignes additionnées
    # 300 virus A dont 150 sous-typés (1/3 H1N1, 2/3 H3N2) + 50 B : H3N2 = 300 x 2/3 / 350
    assert (v["part_h1n1"], v["part_h3n2"], v["part_b"]) == (0.286, 0.571, 0.143)
    assert v["dominant"] == "H3N2"


def test_flunet_b_ne_gagne_pas_contre_des_a_non_sous_types(tmp_path):
    """Cas de 2014-15 : beaucoup de A non sous-typés. B ne doit pas l'emporter sur H3N2."""
    chemin = tmp_path / "flunet.csv"
    chemin.write_text(
        "ISO_YEAR,ISO_WEEK,ORIGIN_SOURCE,AH1N12009,AH1,AH3,ANOTSUBTYPED,INF_B,INF_ALL\n"
        "2015,5,SENTINEL,60,,140,1800,500,2500\n", encoding="utf-8")
    v = flunet.lire(chemin).iloc[0]
    assert v["part_b"] == 0.2 and v["part_h3n2"] == 0.56 and v["dominant"] == "H3N2"


def test_flunet_pas_de_dominant_sans_assez_de_sous_types(tmp_path):
    chemin = tmp_path / "flunet.csv"
    chemin.write_text(
        "ISO_YEAR,ISO_WEEK,ORIGIN_SOURCE,AH1N12009,AH1,AH3,ANOTSUBTYPED,INF_B,INF_ALL\n"
        "2021,5,SENTINEL,2,,5,40,60,107\n", encoding="utf-8")
    assert pd.isna(flunet.lire(chemin).iloc[0]["dominant"])


def test_vaccination_lire_regions(tmp_path):
    chemin = tmp_path / "vacc.csv"
    chemin.write_text("an_mesure;reglib;grip_moins65;grip_65plus;reg\n2024;Bretagne;28.0;59.5;53\n"
                      "2024;Guadeloupe;7.2;15.1;01\n2015;Bretagne;;;53\n", encoding="utf-8")
    v = vaccination.lire_regions(chemin)
    assert v.to_dict("records") == [{"zone_code": "53", "saison": "2024-25", "couv_65plus": 59.5, "couv_moins65_risque": 28.0}]


def test_donnees_manuelles():
    souches = manuelles.lire(DOSSIER_MANUEL, "souches_vaccinales")
    changements = manuelles.changements_souche_h3n2(souches)
    assert changements["2014-15"] is True and changements["2013-14"] is False
    assert len(manuelles.lire(DOSSIER_MANUEL, "efficacite_vaccinale")) >= 18
    assert "65plus" in set(manuelles.lire(DOSSIER_MANUEL, "couverture_vaccinale")["groupe_age"])


def test_en_camel():
    assert en_camel("taux_100k_bas") == "taux100kBas"
    assert en_camel("couv_moins65_risque") == "couvMoins65Risque"
    assert en_camel("zone_code") == "zone"


def test_valeur():
    assert valeur(float("nan")) is None
    assert valeur(12.0) == 12 and valeur(48.53) == 48.5 and valeur(0.1394) == 0.139


def test_exporter(tmp_path: Path):
    inc = incidence_test().assign(echelle="france", taux_100k_bas=1.0, taux_100k_haut=2.0)
    ind = indicateurs_saison(inc)
    vide = pd.DataFrame(columns=["zone_code", "saison", "couv_65plus", "couv_moins65_risque", "grippe_taux_100k_pic"])
    virus = pd.DataFrame(columns=["saison", "h1n1", "h3n2", "a_non_sous_type", "b", "total", "part_h1n1", "part_h3n2", "part_b", "dominant"])
    souches = pd.DataFrame(columns=["saison", "sous_type", "souche"])
    exporter(tmp_path, inc, ind, virus, souches, vide, pd.DataFrame({"saison": ["2025-26"]}), {})
    grippe = json.loads((tmp_path / "incidence-grippe.json").read_text(encoding="utf-8"))
    assert grippe["zones"]["FR"][1] == {"semaine": 202536, "saison": "2025-26", "rang": 1, "taux100k": 10,
                                         "taux100kBas": 1, "taux100kHaut": 2}
    assert json.loads((tmp_path / "zones.json").read_text(encoding="utf-8"))[0]["code"] == "FR"


def test_saison_actuelle():
    from datetime import date

    from pipeline.transformation.saisons import saison_actuelle
    assert saison_actuelle(date(2026, 12, 1)) == "2026-27"
    assert saison_actuelle(date(2027, 8, 20)) == "2026-27"     # semaine 33 : encore la saison 2026-27
    assert saison_actuelle(date(2027, 9, 1)) == "2027-28"      # semaine 35 : nouvelle saison


def test_charger_exige_la_base(monkeypatch, tmp_path):
    """Avec EXIGER_BASE=1, une base injoignable arrête le pipeline (la tâche automatique échoue)."""
    import pytest

    import pipeline.__main__ as principal
    monkeypatch.setattr(principal, "EXIGER_BASE", True)
    monkeypatch.setattr(principal, "DATABASE_URL", "postgresql+psycopg://x:x@127.0.0.1:1/x?connect_timeout=2")
    monkeypatch.setattr(principal, "DOSSIER_EXPORT", tmp_path)
    monkeypatch.setattr(principal, "exporter", lambda *args, **kwargs: None)
    monkeypatch.setattr(principal.sentinelles, "lire_tout", lambda dossier: incidence_test())
    monkeypatch.setattr(principal.flunet, "lire", lambda chemin: pd.DataFrame(
        columns=["saison", "h1n1", "h3n2", "a_non_sous_type", "b", "total", "part_h1n1", "part_h3n2", "part_b", "dominant"]))
    monkeypatch.setattr(principal.vaccination, "lire_regions", lambda chemin: pd.DataFrame(
        columns=["zone_code", "saison", "couv_65plus", "couv_moins65_risque"]))
    with pytest.raises(SystemExit, match="EXIGER_BASE"):
        principal.charger()
