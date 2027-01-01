"""Prépare les données de l'étude de cas ML Racing.

Usage : python scripts/racing/export.py <dépôt> <resultats/9586_reseau> <dossier des essais>
  - src/data/racing.json : circuit, historique des générations, vitesses, comparaison des méthodes
  - public/data/racing/monza.bin.gz : trajectoires des 100 voitures pour quelques générations
Les positions viennent de l'entraînement de Monza 2024 présenté dans le README du dépôt.
"""
import gzip
import json
import sys
from pathlib import Path

import numpy as np

depot, resultats, essais = map(Path, sys.argv[1:4])
SITE = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(depot / "V2"))
from donnees import CACHE, charger_circuit, liste_grands_prix  # noqa: E402
from entrainement import centre  # noqa: E402
from voiture import calibrer, mesurer  # noqa: E402

GENERATIONS = [0, 5, 9, 20, 128]
NB = 100
monza = next(gp for gp in liste_grands_prix(2024) if gp["circuit"] == "Monza")
c = charger_circuit(monza)
o, n = centre(c), len(c["ligne"])
ligne = (c["ligne"] - o) * 10
mesures = mesurer(calibrer(c), c)
etat = json.loads((resultats / "etat.json").read_text())
lignes = etat["lignes"]

blocs, gens, points = [], [], {}
for g in GENERATIONS:
    brut = np.frombuffer((resultats / f"{g}.bin").read_bytes(), "<i2")
    tete, pos = brut[: 2 * NB].reshape(NB, 2), brut[2 * NB:].reshape(-1, NB, 2)
    l = lignes[g]
    assert int(tete[:, 1].sum()) == l["arrivees"]
    gens.append({"g": g, "images": len(pos), "fin": tete[:, 0].tolist(), "arrives": l["arrivees"],
                 "max": l["progression_max"], "temps": l["meilleur_temps"]})
    blocs.append(np.diff(pos.transpose(1, 2, 0), axis=2, prepend=0).astype("<i2"))  # écarts : bien plus compacts
    fins = pos[np.minimum(tete[:, 0], len(pos) - 1), np.arange(NB)]
    points[g] = [[int(x), int(y), int(a)] for (x, y), a in zip(fins, tete[:, 1])]
sortie = SITE / "public/data/racing/monza.bin.gz"
sortie.write_bytes(gzip.compress(b"".join(b.tobytes() for b in blocs), 9, mtime=0))

# Vrai meilleur tour : positions OpenF1, cinq par seconde comme la simulation
tour = json.loads((CACHE / "openf1" / f"tours_{monza['session']}.json").read_text())[0]
p, t = np.array(tour["position"]), np.arange(0, tour["temps"] + 0.2, 0.2)
reel = np.c_[[(np.interp(t, p[:, 0], p[:, k]) - o[k - 1]) * 10 for k in (1, 2)]].T.round().astype(int)

pas = c["longueur"] / n
comparaison = {}
for m in ("reseau", "mouvements"):
    series = [json.loads(f.read_text()) for f in sorted(essais.glob(f"{m}_*.json"))]
    long = max(map(len, series))
    v = np.array([[x["progression_max"] for x in s] + [s[-1]["progression_max"]] * (long - len(s)) for s in series])
    meilleurs = np.maximum.accumulate(v, axis=1)
    comparaison[m] = {"essais": meilleurs.round(1).tolist(),
                      "premierTour": [next((x["generation"] for x in s if x["arrivees"]), None) for s in series],
                      "temps": [min((x["meilleur_temps"] for x in s if x["meilleur_temps"]), default=None) for s in series]}
out = {
    "longueur": round(c["longueur"]), "largeur": c["largeur"], "pilote": tour["pilote"], "tempsReel": tour["temps"],
    "theorique": mesures["simule"]["temps"],
    "ligne": ligne[::2].round().astype(int).tolist(), "reel": reel.tolist(), "gens": gens, "fins": points[5],
    "historique": [[x["generation"], x["progression_max"], x["arrivees"], x["meilleur_temps"]] for x in lignes],
    "vitesse": {"reelle": [[round(i * pas), round(float(c["tours"][0]["vitesse"][i]) * 3.6)] for i in range(0, n, 6)],
                "reseau": etat["meilleur_tour"]},
    "comparaison": comparaison,
}
f = SITE / "src/data/racing.json"
f.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
print(f.stat().st_size, sortie.stat().st_size, [(g["g"], g["images"], g["arrives"], g["max"], g["temps"]) for g in gens])
print({m: (v["premierTour"], v["temps"], [e[-1] for e in v["essais"]], [len(e) for e in v["essais"]][:1]) for m, v in comparaison.items()})
print("étendue", np.ptp(ligne, axis=0))
