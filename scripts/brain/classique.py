"""
Modèles classiques de l'étude de cas, évalués sur les patients de test sans doublon.

  python3 scripts/brain/classique.py "/chemin/vers/Brain_tumor_detection"      (environ 1 minute)

Le projet n'a pas enregistré les prédictions de ces modèles : on les réajuste sur son jeu d'entraînement,
avec ses hyperparamètres et ses seuils (results/ml_classique/resume.json). Contrôle : sur les 72 patients,
on doit retrouver l'AUC publiée par le projet. N'écrit rien dans le projet.
Sortie : scripts/brain/classique.json. À lancer avant export.py.
"""
import json, os, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np, pandas as pd
from sklearn.metrics import roc_auc_score, roc_curve

B = Path(sys.argv[1]); ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(B)); sys.dont_write_bytecode = True
from src.ml_classique import mesures, modeles, score
R = json.loads((B / 'results/ml_classique/resume.json').read_text())

def independants():
    split = json.loads((B / 'configs/split.json').read_text()); jeu = {p: s for s in ('train', 'val', 'test') for p in split[s]}
    exclus = set()
    for a, b in json.loads((ICI / 'doublons.json').read_text()):
        if jeu[a] == 'test' and jeu[b] != 'test': exclus.add(a)
        elif jeu[b] == 'test': exclus.add(b)
    return {p for p in split['test'] if p not in exclus}

def charger():
    t = pd.read_csv(B / 'data/processed/mesures.csv').sort_values(['patient', 'i'])
    return t, [c for c in t.columns if c not in ('patient', 'split', 'i', 'tumeur', 'pixels_tumeur')]

def ajuster(nom):
    t, col = charger(); tr, te = t[t.split == 'train'], t[t.split == 'test']
    m, _ = modeles()[nom]; h = R['modeles'][nom]['hyperparametres']
    pref = m.steps[-1][0] + '__' if hasattr(m, 'steps') else ''
    m.set_params(**{pref + k: v for k, v in h.items()})
    if nom == 'Random Forest': m.set_params(n_jobs=3)
    m.fit(tr[col].values, tr.tumeur.values)
    return nom, score(m, te[col].values)

if __name__ == '__main__':
    t, col = charger(); te = t[t.split == 'test']
    res = pd.read_csv(B / 'results/cascade/coupes.csv')[['patient', 'i', 'p']]
    preds = {'ResNet-18': te.merge(res, on=['patient', 'i'], validate='1:1').p.values}
    ordre = ['SVM (noyau RBF)', 'AdaBoost', 'Random Forest', 'KNN', 'Arbre de décision', 'Régression logistique', 'Naive Bayes']
    with ProcessPoolExecutor(4) as pool: preds.update(pool.map(ajuster, ordre))
    y = te.tumeur.values; k = te.patient.isin(independants()).values; x = np.linspace(0, 1, 101); out = []
    for nom, s in preds.items():
        r = R['modeles'][nom]; ecart = abs(roc_auc_score(y, s) - r['test']['auc'])
        print(f"{nom:24s} écart d'AUC avec le projet {ecart:.5f}")
        assert ecart < 2e-3, nom
        fpr, tpr, _ = roc_curve(y[k], s[k])
        out.append(dict(nom=nom, **mesures(y[k], s[k], r['seuil']), auc_train=r.get('auc_train'), auc_val=r['val']['auc'],
                        hyper=r.get('hyperparametres'), roc=np.interp(x, fpr, tpr).round(4).tolist()))
    tr = t[t.split == 'train']; b = np.linspace(-0.5, 6, 53)
    hist = {c: np.histogram(tr[tr.tumeur == v].FLAIR_p99.clip(-0.5, 6), b)[0].tolist() for c, v in (('saines', 0), ('lesion', 1))}
    part = {s: dict(coupes=len(g), lesion=float(g.tumeur.mean())) for s, g in t.groupby('split')}
    (ICI / 'classique.json').write_text(json.dumps(dict(modeles=sorted(out, key=lambda m: -m['auc']), bornes=b.tolist(), hist=hist, part=part,
                                                         importance=R['importance'][:3]), ensure_ascii=False))
    for m in sorted(out, key=lambda m: -m['auc']): print({a: round(m[a], 3) if m[a] is not None else None for a in ('auc', 'rappel', 'specificite', 'precision', 'f1', 'fp', 'fn', 'auc_train', 'auc_val')}, m['nom'])
    print(part, hist)
