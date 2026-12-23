"""Relance le guidage 800 fois (8 départs x 100 graines) et compte les issues. Usage : python3 campagne.py ./harness"""
import json, statistics, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

DEPARTS = [(4, 6), (0, 0), (0, 8), (10, 8), (11, 0), (11, 4), (2, 5), (8, 6)]


def essai(arg):
    x, y, graine, dossier = arg
    sortie = Path(dossier) / f"{x}_{y}_{graine}.json"
    if subprocess.run([sys.argv[1], "demo.map", str(x), str(y), str(graine), str(sortie)], capture_output=True).returncode:
        return "crash", 0
    r = json.loads(sortie.read_text())
    return ("arrived" if r["arrived"] else "lost"), len(r["phases"])


with tempfile.TemporaryDirectory() as d, ThreadPoolExecutor(6) as ex:
    res = list(ex.map(essai, [(x, y, g, d) for x, y in DEPARTS for g in range(1, 101)]))
phases = [n for issue, n in res if issue == "arrived"]
print({k: sum(i == k for i, _ in res) for k in ("arrived", "crash", "lost")}, "phases :", statistics.median(phases), max(phases))
