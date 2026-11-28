"""Tables de croisement : une ligne par saison (France) et une ligne par région et saison."""
import pandas as pd

from pipeline.sources.manuelles import changements_souche_h3n2


def lignes_saison(indicateurs: pd.DataFrame, virus: pd.DataFrame, couverture: pd.DataFrame,
                  souches: pd.DataFrame, efficacite: pd.DataFrame) -> pd.DataFrame:
    """Grippe, France : une ligne par saison complète avec tous les facteurs (base des croisements)."""
    base = indicateurs[(indicateurs["maladie"] == "grippe") & (indicateurs["zone_code"] == "FR") & indicateurs["complete"]]
    base = base[["saison", "taux_100k_pic", "semaine_pic", "cumul_100k"]]
    nat = couverture[couverture["echelle"] == "national"].pivot_table(index="saison", columns="groupe_age", values="taux")
    nat = nat.rename(columns={"65plus": "couv_65plus", "moins65_risque": "couv_moins65_risque"})
    nat = nat[[c for c in ["couv_65plus", "couv_moins65_risque"] if c in nat.columns]].reset_index()
    vir = virus[["saison", "part_h1n1", "part_h3n2", "part_b", "dominant"]]
    eff = efficacite.rename(columns={"ic_bas": "efficacite_bas", "ic_haut": "efficacite_haut"})
    eff = eff[["saison", "efficacite", "efficacite_bas", "efficacite_haut"]]
    df = base.merge(nat, on="saison", how="left").merge(vir, on="saison", how="left").merge(eff, on="saison", how="left")
    df["souche_h3n2_changee"] = df["saison"].map(changements_souche_h3n2(souches))
    df["apres_rupture_2020"] = df["saison"] >= "2019-20"
    return df.sort_values("saison").reset_index(drop=True)


def vaccination_regions(vaccination: pd.DataFrame, indicateurs: pd.DataFrame) -> pd.DataFrame:
    """Couverture par région et saison, avec le pic de grippe de la même région et saison."""
    pics = indicateurs[indicateurs["maladie"] == "grippe"][["zone_code", "saison", "taux_100k_pic"]]
    pics = pics.rename(columns={"taux_100k_pic": "grippe_taux_100k_pic"})
    return vaccination.merge(pics, on=["zone_code", "saison"], how="left")
