"""Un entraînement de 100 générations sur Monza 2024, avec le code du dépôt ML_racing.

Sert à comparer les deux méthodes sur plusieurs graines (Fig. 2 de l'étude de cas) :
    for g in 1 2 3 4 5; do for m in mouvements reseau; do python essais.py <dépôt> <sortie> $m $g; done; done
"""
import json
import sys
from pathlib import Path

depot, sortie, methode, graine = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3], int(sys.argv[4])
sys.path.insert(0, str(depot / "V2"))
import entrainement as E  # noqa: E402

E.MAX_GENERATIONS = 100
E.RESULTATS = sortie / f"{methode}_{graine}"
monza = next(gp for gp in E.liste_grands_prix(2024) if gp["circuit"] == "Monza")
etat = E.entrainer(monza, methode, graine)
(sortie / f"{methode}_{graine}.json").write_text(json.dumps(etat["lignes"]))
