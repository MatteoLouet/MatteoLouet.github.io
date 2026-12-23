"""
Cherche les cerveaux présents deux fois dans Task01_BrainTumour (même IRM, deux numéros).

  python3 scripts/brain/doublons.py "/chemin/vers/Brain_tumor_detection"

1. Signature de chaque patient : T1 sous-échantillonnée. Paires candidates : corrélation > 0,97.
2. Confirmation sur T1 et T2 en pleine résolution, voxels de cerveau : corrélation > 0,99.
Sortie : scripts/brain/doublons.json (liste de paires). Environ 5 minutes.
"""
import json, sys
from pathlib import Path
import numpy as np

B = Path(sys.argv[1]); IM = B / 'data/processed/images'
noms = sorted(p.stem for p in IM.glob('BRATS_*.npy'))
lire = lambda n: np.load(IM / f'{n}.npy', mmap_mode='r')
sig = []
for n in noms:
    a = np.asarray(lire(n)[10:140:6, 1, ::6, ::6], np.float32).ravel()
    sig.append((a - a.mean()) / a.std())
sig = np.array(sig); C = np.triu(sig @ sig.T / sig.shape[1], 1)

def confirme(a, b):
    A, Bb = lire(a), lire(b)
    for c in (1, 3):
        x = np.asarray(A[20:130:5, c], np.float32).ravel(); y = np.asarray(Bb[20:130:5, c], np.float32).ravel()
        m = (x != 0) | (y != 0)
        if np.corrcoef(x[m], y[m])[0, 1] < 0.99: return False
    return True

paires = [[noms[i], noms[j]] for i, j in np.argwhere(C > 0.97) if confirme(noms[i], noms[j])]
(Path(__file__).parent / 'doublons.json').write_text(json.dumps(paires))
print(len(paires), 'paires sur', len(noms), 'fichiers')
