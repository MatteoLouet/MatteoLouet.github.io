"""
Mesure l'effet de l'heure d'émission de la météo sur la deuxième version du projet électricité.

La prévision est censée partir la veille à 10 h, mais temperature_2m_previous_day1 (Open-Meteo) est la
prévision émise 24 h avant chaque heure cible : pour 20 h, elle date donc de 20 h la veille.
Trois variantes, même modèle et mêmes réglages que le dépôt (aucun nouveau réglage) :
  publie    : previous_day1 partout (version du dépôt)
  coupe10h  : previous_day1 jusqu'à 10 h, previous_day2 ensuite
  veille2   : previous_day2 partout (prudent : tient compte du délai de publication des modèles météo)

Usage (depuis le dossier du dépôt electricity-demand-forecasting, après make data et make train) :
    PYTHONPATH=. python <portfolio>/scripts/elec/coupure_meteo.py coupe10h
Sortie : une ligne JSON. Les fichiers du dépôt ne sont pas modifiés.
"""
import json
import sys

import pandas as pd

import config
from src import evaluate, features, models, prepare

mode = sys.argv[1]
interim = config.DATA_INTERIM

df = prepare.charger_meteo(config.DATA_RAW / "meteo_prevue")
j1, j2 = df["temperature_2m_previous_day1"], df["temperature_2m_previous_day2"]
if mode == "publie":
    df["temperature_2m"] = j1.fillna(j2)
elif mode == "coupe10h":
    df["temperature_2m"] = j1.where(df["datetime"].dt.hour <= config.FORECAST_HOUR, j2).fillna(j2)
elif mode == "veille2":
    df["temperature_2m"] = j2
else:
    sys.exit("mode : publie, coupe10h ou veille2")

poids = pd.read_csv(interim / "poids_regions.csv", index_col=0)["poids"]
prevue = prepare.meteo_nationale(df[["region", "datetime", "temperature_2m"]], poids, "prevue")
meteo = prevue.join(pd.read_parquet(interim / "meteo_horaire.parquet").filter(like="obs"), how="outer")
conso = pd.read_parquet(interim / "conso_horaire.parquet")
vacances = pd.read_parquet(interim / "vacances_jours.parquet")

index = pd.DatetimeIndex(conso.loc[config.MODEL_START : config.END_DATE].index, name="datetime")
variables = features.VARIABLES_MODELE
data = pd.concat(
    [
        conso.loc[index, ["conso"]],
        features.variables_conso(conso["conso"], index),
        features.variables_calendrier(index, vacances),
        features.variables_meteo(meteo, index),
    ],
    axis=1,
)
data = data[data[["conso"] + variables + features.VARIABLES_METEO_OBS].notna().all(axis=1)]

params = json.loads((config.REPORTS / "lightgbm_parametres.json").read_text())
n_arbres = params.pop("n_arbres")
pred, _ = models.predictions_test_final(data, params, n_arbres, avec_sklearn=False)
test = evaluate.metriques(data.loc[pred.index, "conso"], pred["LightGBM"])
cv = evaluate.resume_plis(models.cv_lightgbm(params, data, variables)[0])
print(json.dumps({"mode": mode, "mae": round(test["MAE (MW)"], 1), "mape": round(test["MAPE (%)"], 2),
                  "cv": round(cv["MAE (MW) moyenne"], 1), "cv_et": round(cv["MAE (MW) écart type"], 1)}))
