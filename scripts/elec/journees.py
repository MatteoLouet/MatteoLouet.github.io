"""
Prépare src/data/elec-v2.json : résultats et journées rejouées de l'étude de cas Électricité.

Tout vient du dépôt electricity-demand-forecasting (make data, puis make train) :
  reports/*.csv, reports/predictions_test.parquet, data/raw/eco2mix_regional.parquet
Seul le bloc « coupure » vient de scripts/elec/coupure_meteo.py (fichiers JSON passés en argument).

Usage : python scripts/elec/journees.py <dépôt> <publie.json> <coupe10h.json> <veille2.json>
"""
import json
import sys
from pathlib import Path

import pandas as pd

DEPOT = Path(sys.argv[1])
SITE = Path(__file__).resolve().parents[2]
v1 = json.loads((SITE / "src/data/elec.json").read_text())
REGIONS = v1["regions"]
RTE, RTE_C = "Prévision RTE J-1", "Prévision RTE J-1 corrigée du biais"

p = pd.read_parquet(DEPOT / "reports/predictions_test.parquet")
reg = pd.read_parquet(DEPOT / "data/raw/eco2mix_regional.parquet")
reg = reg[reg["date"].between("2025-09-01", "2026-08-31")].copy()
reg["h"] = pd.to_datetime(reg["date"] + " " + reg["heure"]).dt.floor("h")
reg = reg.pivot_table(index="h", columns="libelle_region", values="consommation", aggfunc="mean")

JOURS = [("winter", "2026-01-20"), ("cold", "2026-01-06"), ("christmas", "2025-12-25"),
         ("sunday", "2026-03-15"), ("summer", "2026-07-01"), ("august", "2026-08-15")]
days = []
for key, d in JOURS:
    x = p.loc[d]
    r = reg.loc[d, REGIONS]
    assert len(x) == 24 and len(r) == 24
    # la somme des régions doit redonner la série nationale du projet
    assert (r.sum(axis=1) - x["Réel"]).abs().max() < 1
    days.append({"key": key, "date": d,
                 "national": [round(v) for v in x["Réel"]], "pred": [round(v) for v in x["LightGBM"]],
                 "rteMae": round(float((x[RTE_C] - x["Réel"]).abs().mean())),
                 "regions": {c: [round(v) for v in r[c]] for c in REGIONS}})

e = (p.sub(p["Réel"], axis=0)).abs()
hiver = p.index.month.isin([12, 1, 2])
parjour = e.groupby(e.index.date).mean()
test = pd.read_csv(DEPOT / "reports/resultats_test.csv", index_col=0)
cv = pd.read_csv(DEPOT / "reports/resultats_cv.csv", index_col=0)
abl = pd.read_csv(DEPOT / "reports/ablation.csv", index_col=0)
out = {
    "test": {n: {"mae": round(r["MAE (MW)"], 1), "mape": round(r["MAPE (%)"], 2)} for n, r in test.iterrows()},
    "cv": {n: {"mae": round(r["MAE (MW) moyenne"], 1), "et": round(r["MAE (MW) écart type"], 1)} for n, r in cv.iterrows()},
    "ablation": [round(v, 1) for v in abl["MAE (MW) moyenne"]],
    "hiver": {"lgbm": round(e.loc[hiver, "LightGBM"].mean()), "rte": round(e.loc[hiver, RTE_C].mean())},
    "autres": {"lgbm": round(e.loc[~hiver, "LightGBM"].mean()), "rte": round(e.loc[~hiver, RTE_C].mean())},
    "joursGagnes": round(float((parjour["LightGBM"] < parjour[RTE_C]).mean()), 3),
    "moyenne": round(float(p["Réel"].mean())),
    "coupure": [json.loads(Path(f).read_text()) for f in sys.argv[2:5]],
    # `max` : plus forte heure de l'année de test (repère du graphique)
    "replay": {"meta": {"max": round(float(p["Réel"].max()))}, "regions": REGIONS, "regionMax": v1["regionMax"], "days": days},
}
f = SITE / "src/data/elec-v2.json"
f.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
print({k: v for k, v in out.items() if k != "replay"}, f.stat().st_size)
