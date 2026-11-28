"""Tests de la lecture Sentinelles et du découpage en saisons (sans réseau)."""
from datetime import date

import pytest

from pipeline.sources import sentinelles
from pipeline.transformation.saisons import rang_dans_saison, saison_de_semaine, semaine_vers_date

CSV = """# {"source":"réseau Sentinelles"}
week,indicator,inc,inc_low,inc_up,inc100,inc100_low,inc100_up,geo_insee,geo_name
202603,3,180000,170000,190000,270,255,285,FR,France
202602,3,-,-,-,-,-,-,FR,France
"""


@pytest.mark.parametrize("semaine, attendu", [(202603, "2025-26"), (202534, "2024-25"), (202535, "2025-26"), (202645, "2026-27")])
def test_saison_de_semaine(semaine, attendu):
    assert saison_de_semaine(semaine) == attendu


def test_semaine_vers_date():
    assert semaine_vers_date(202603) == date(2026, 1, 12)


def test_rang_dans_saison():
    assert rang_dans_saison(202535) == 0
    assert rang_dans_saison(202536) == 1
    assert rang_dans_saison(202601) == 18  # semaines 35 à 52 de 2025 = rangs 0 à 17


def test_lire(tmp_path):
    chemin = tmp_path / "incidence-PAY-3.csv"
    chemin.write_text(CSV, encoding="utf-8")
    df = sentinelles.lire(chemin, "grippe", "france")

    assert list(df["semaine"]) == [202602, 202603]          # trié
    assert df["zone_code"].unique().tolist() == ["FR"]
    assert df["taux_100k"].isna().tolist() == [True, False]  # "-" -> valeur manquante
    assert df.loc[1, "taux_100k"] == 270
    assert df.loc[1, "saison"] == "2025-26"
    assert {"rang", "date_lundi", "maladie", "echelle"} <= set(df.columns)


def test_lire_colonnes_absentes(tmp_path):
    chemin = tmp_path / "faux.csv"
    chemin.write_text("week,inc\n202603,1\n", encoding="utf-8")
    with pytest.raises(ValueError):
        sentinelles.lire(chemin, "grippe", "france")
