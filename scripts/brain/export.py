"""
Étude de cas « Tumeurs cérébrales » : données de la page, calculées depuis les résultats du projet.

  python3 scripts/brain/export.py "/chemin/vers/Brain_tumor_detection"

Prérequis : scripts/brain/doublons.py puis scripts/brain/classique.py. Sorties :
  src/data/brain.json                         chiffres (test complet et test sans doublon)
  public/images/brain/<cas>-{flair,t1c}.webp  coupes d'un patient, en planche
  public/images/brain/<cas>-masques.png       annotation + 4 × prédiction, par pixel (× 16)
  public/images/brain/vignette.webp           vignette de l'accueil
  public/images/brain/{seq,inc}-*.webp        quatre séquences d'une coupe ; carte d'incertitude
  public/images/brain/<cas>.mesh              surfaces 3D (annotation et prédiction), même algorithme que l'app
Images dérivées du Medical Segmentation Decathlon (CC BY-SA 4.0).
"""
import csv, json, statistics as st, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

B = Path(sys.argv[1]); ICI = Path(__file__).resolve(); SITE = ICI.parents[2]
IMG = SITE / 'public/images/brain'; IMG.mkdir(parents=True, exist_ok=True)
js = lambda p: json.loads((B / p).read_text())
lignes = lambda p: list(csv.DictReader(open(B / p)))
REG = ['WT', 'TC', 'ET']

# ---------------------------------------------------------------- doublons et test propre
split = js('configs/split.json'); jeu = {p: s for s in ('train', 'val', 'test') for p in split[s]}
paires = json.loads((ICI.parent / 'doublons.json').read_text())
double = {}
for a, b in paires: double.setdefault(a, set()).add(b); double.setdefault(b, set()).add(a)
test = split['test']
en_train = [p for p in test if any(jeu[q] == 'train' for q in double.get(p, ()))]
en_val = [p for p in test if p not in en_train and any(jeu[q] == 'val' for q in double.get(p, ()))]
jumeaux = {b for a, b in paires if jeu[a] == jeu[b] == 'test'}      # le second d'une paire test-test
propre = [p for p in test if p not in en_train and p not in en_val and p not in jumeaux]

F = {r['patient']: {k: float(r[k]) for k in REG} for r in lignes('results/final_test_patients.csv')}
V = {r['patient']: r for r in lignes('results/volumes/seg_unet/test/patients.csv')}
C = lignes('results/cascade/coupes.csv'); seuil = js('results/cascade/resume.json')['seuil']
rng = np.random.default_rng(0)

def groupe(ids):
    s = set(ids); sel = [c for c in C if c['patient'] in s]
    y = np.array([int(c['tumeur']) for c in sel]); p = np.array([float(c['p']) for c in sel])
    px = np.array([int(c['pixels_tumeur']) for c in sel])
    rg = np.empty(len(p)); rg[p.argsort()] = np.arange(1, len(p) + 1); n1 = int(y.sum()); n0 = len(y) - n1
    k = p >= seuil; dice = {}
    for r in REG:
        x = np.array([F[i][r] for i in ids]); m = x[rng.integers(0, len(x), (5000, len(x)))].mean(1)
        bas, haut = np.percentile(m, [2.5, 97.5])
        dice[r] = dict(moy=x.mean(), bas=bas, haut=haut, med=float(np.median(x)))
    return dict(n=len(ids), coupes=len(y), tumeur=n1, auc=(rg[y == 1].sum() - n1 * (n1 + 1) / 2) / (n1 * n0),
                rappel=(k & (y == 1)).sum() / n1, precision=(k & (y == 1)).sum() / k.sum(), envoyees=k.mean(),
                fp=int((k & (y == 0)).sum()), fn=int((~k & (y == 1)).sum()),
                px_perdus=px[~k].sum() / px.sum(), fn_px_median=float(np.median(px[~k & (y == 1)])), dice=dice), (y, p, px)

complet, _ = groupe(test); net, (y, p, px) = groupe(propre); vus, _ = groupe(en_train)
grille = sorted(set(np.round(np.logspace(-4, np.log10(0.95), 60), 6).tolist() + [seuil]))
courbe = [[s, int(((p >= s) & (y == 1)).sum()), int(((p >= s) & (y == 0)).sum()), float(px[p < s].sum() / px.sum())] for s in grille]

petits = [i for i in propre if float(V[i]['vol_ET']) < 1000]; gros = [i for i in propre if i not in petits]
rg = lambda x: np.argsort(np.argsort(x)).astype(float)
moy = lambda i: sum(F[i].values()) / 3
rho = float(np.corrcoef(rg([float(V[i]['incert_tumeur']) for i in propre]), rg([moy(i) for i in propre]))[0, 1])

# ---------------------------------------------------------------- patients du lecteur
def final(i):
    """Prédiction finale : TTA, puis post-traitement 3D choisi sur la validation (4000 / 400 voxels)."""
    o = np.load(B / f'results/volumes/seg_unet/test/{i}.npz')['tta'].copy()
    e, _ = ndimage.label(o > 0, structure=np.ones((3, 3, 3), bool)); t = np.bincount(e.ravel())
    pt = [k for k in np.nonzero(t < 4000)[0] if k > 0]
    o[np.isin(e, pt)] = 0
    if 0 < (o == 3).sum() < 400: o[o == 3] = 2
    return o

ordre = sorted(propre, key=moy)
vu = lambda x: np.flipud(x.T)                                        # même orientation que l'application
def gris(v, bas, haut): return (np.clip((v - bas) / (haut - bas), 0, 1) * 255).astype(np.uint8)
def colorer(g, m, a=.65):
    o = np.repeat(g[..., None], 3, 2).astype(float)
    for lab, c in ((1, (232, 200, 106)), (2, (110, 160, 230)), (3, (224, 48, 31))): o[m == lab] = o[m == lab] * (1 - a) + np.array(c) * a
    return o.astype(np.uint8)
def coupe(im, z, c):
    v = im[:, c]; g = gris(im[z, c], *np.percentile(v[v != 0], [0.5, 99.7])); g[im[z, c] == 0] = 0
    return vu(g)
ecrire = lambda a, nom: Image.fromarray(a).save(IMG / f'{nom}.webp', quality=82, method=6)

sys.path.insert(0, str(B)); sys.dont_write_bytecode = True
from src.visu3d import maillage
def mailles(cle, cerveau, ver, pr):
    """Fichier .mesh : longueur de l'en-tête (uint32), en-tête JSON, sommets int16 (dixièmes de mm), triangles uint16."""
    tete, blocs, pos = [], [], 0
    pieces = [('cerveau', 0, cerveau, 5, 2.0)] + [(v, l, m == l, 2, 0.8) for v, m in (('annotation', ver), ('prediction', pr)) for l in (1, 2, 3)]
    for vue, lab, masque, pas, lissage in pieces:
        m = maillage(masque, pas=3 if lab and masque.sum() > 20000 else pas, lissage=lissage)
        if m is None: continue
        som, tri = np.round(m[0] * 10).astype('<i2'), m[1].astype('<u2'); assert len(som) < 65536
        a, b = som.tobytes(), tri.tobytes(); b += b'\0' * (-len(b) % 4); a += b'\0' * (-len(a) % 4)
        tete.append(dict(vue=vue, lab=lab, s=[pos, som.size], t=[pos + len(a), tri.size])); blocs += [a, b]; pos += len(a) + len(b)
    h = json.dumps(tete).encode(); h += b' ' * (-len(h) % 4)
    (IMG / f'{cle}.mesh').write_bytes(len(h).to_bytes(4, 'little') + h + b''.join(blocs))
COL = 10; cas = []
for cle, i in [('median', ordre[len(ordre) // 2]), ('reussi', ordre[-1]), ('echec', ordre[0])]:
    im = np.load(B / f'data/processed/images/{i}.npy').astype(np.float32); ver = np.load(B / f'data/processed/masks/{i}.npy'); pr = final(i)
    for r, lab in dict(WT=(1, 2, 3), TC=(2, 3), ET=(3,)).items():     # contrôle : on retrouve le Dice du projet
        a, b = np.isin(pr, lab), np.isin(ver, lab); s = a.sum() + b.sum()
        assert abs((1 if s == 0 else 2 * (a & b).sum() / s) - F[i][r]) < 1e-6, (i, r)
    cc = [c for c in C if c['patient'] == i][::2]; zs = [int(c['i']) for c in cc]
    h, w = im.shape[3], im.shape[2]; rows = -(-len(zs) // COL)
    for nom, c in (('flair', 0), ('t1c', 2)):
        bas, haut = np.percentile(im[:, c][im[:, c] != 0], [0.5, 99.7]); pl = np.zeros((rows * h, COL * w), np.uint8)
        for k, z in enumerate(zs):
            g = gris(im[z, c], bas, haut); g[im[z, c] == 0] = 0
            pl[k // COL * h:k // COL * h + h, k % COL * w:k % COL * w + w] = vu(g)
        Image.fromarray(pl).save(IMG / f'{cle}-{nom}.webp', quality=68, method=6)
    pl = np.zeros((rows * h, COL * w), np.uint8)
    for k, z in enumerate(zs): pl[k // COL * h:k // COL * h + h, k % COL * w:k % COL * w + w] = vu((ver[z] + 4 * pr[z]) * 16)
    Image.fromarray(pl).save(IMG / f'{cle}-masques.png', optimize=True)
    aire = [int((ver[z] > 0).sum()) for z in zs]
    cas.append(dict(cle=cle, id=i, w=w, h=h, col=COL, n=len(zs), z=zs, p=[round(float(c['p']), 5) for c in cc],
                    aire=aire, aire_pred=[int((pr[z] > 0).sum()) for z in zs], depart=int(np.argmax([(ver[z] == 3).sum() for z in zs])), dice=F[i],
                    vol={r: round(float(V[i][f'vol_{r}']) / 1000, 2) for r in REG}))
    mailles(cle, im[:, 0] != 0, ver, pr)
    if cle == 'median':
        z = zs[cas[-1]['depart']]
        for c, nom in enumerate(('flair', 't1', 't1c', 't2')): ecrire(np.repeat(coupe(im, z, c)[..., None], 3, 2), f'seq-{nom}')
        ecrire(colorer(coupe(im, z, 0), vu(ver[z])), 'seq-annotation')
        u = vu(np.load(B / f'results/volumes/seg_unet/test/{i}.npz')['incert'][z]) / 255
        rampe = np.stack([np.interp(u, [0, .35, 1], v) for v in ([120, 240, 255], [20, 110, 245], [20, 30, 200])], -1)
        al = np.clip(u * 2.2, 0, 1)[..., None]
        ecrire((np.repeat(coupe(im, z, 0)[..., None], 3, 2) * (1 - al) * (1 - .35 * (al > .05)) + rampe * al).astype(np.uint8), 'inc-carte')
        ecrire(colorer(coupe(im, z, 0), vu(pr[z])), 'inc-prediction')
        z = zs[cas[-1]['depart']]; g = vu(gris(im[z, 0], *np.percentile(im[:, 0][im[:, 0] != 0], [0.5, 99.7]))); g[vu(im[z, 0]) == 0] = 0
        rgb = np.repeat(g[..., None], 3, 2).astype(float); m = vu(pr[z])
        for lab, col in ((1, (232, 200, 106)), (2, (110, 160, 230)), (3, (224, 48, 31))): rgb[m == lab] = rgb[m == lab] * .35 + np.array(col) * .65
        nu = Image.fromarray(np.repeat(g[..., None], 3, 2)); seg = Image.fromarray(rgb.astype(np.uint8)); L = Image.new('RGB', (2 * w, h)); L.paste(nu, (0, 0)); L.paste(seg, (w, 0))
        L.resize((4 * w, 2 * h), Image.LANCZOS).save(IMG / 'vignette.webp', quality=80)

cl = json.loads((ICI.parent / 'classique.json').read_text()); avant = js('results/ml_classique/resume.json')['modeles']
assert next(m for m in cl['modeles'] if m['nom'] == 'ResNet-18')['fp'] == net['fp']      # mêmes 40 patients
ab = js('results/ablation/resume.json')
# ---------------------------------------------------------------- pixels de cerveau par classe (entraînement)
n_cerveau = sum(int(l['pixels_cerveau']) for l in lignes('data/processed/index.csv') if l['split'] == 'train')
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(6) as ex: px_cl = sum(ex.map(lambda p: np.bincount(np.load(B / f'data/processed/masks/{p}.npy').ravel(), minlength=4), split['train']))
def doute(i):
    """Incertitude moyenne des pixels mal classés et bien classés, dans la lésion (annotée ou prédite)."""
    z = np.load(B / f'results/volumes/seg_unet/test/{i}.npz'); v = np.load(B / f'data/processed/masks/{i}.npy'); u = z['incert'] / 255
    w = (z['tta'] > 0) | (v > 0); e = w & (z['tta'] != v)
    return u[e].mean(), u[w & ~e].mean()
with ThreadPoolExecutor(6) as ex: dt = np.array(list(ex.map(doute, propre)))
classes = [1 - px_cl[1:].sum() / n_cerveau, *(px_cl[1:] / n_cerveau)]
out = dict(doute=dict(faux=dt[:, 0].mean(), juste=dt[:, 1].mean(), n=int((dt[:, 0] > dt[:, 1]).sum())), classes=classes, nuage=[[float(V[i]['vol_ET']) / 1000, F[i]['ET'], float(V[i]['incert_tumeur']), moy(i)] for i in propre],
           importance=[[m['mesure'], m['perte_auc']] for m in js('results/ml_classique/resume.json')['importance'][:6]], seuil=seuil, split={s: len(split[s]) for s in ('train', 'val', 'test')},
           doublons=dict(paires=len(paires), train=len(en_train), val=len(en_val), jumeaux=len([1 for a, b in paires if jeu[a] == jeu[b] == 'test'])),
           complet=complet, net=net, vus=vus, courbe=courbe, patients=[[F[i][r] for r in REG] for i in propre],
           petits=dict(n=len(petits), et=st.mean(F[i]['ET'] for i in petits), n_autres=len(gros), et_autres=st.mean(F[i]['ET'] for i in gros)),
           rho=rho, ablation=ab, cas=cas,
           classique=dict(cl, modeles=[dict(m, auc72=avant[m['nom']]['test']['auc']) for m in cl['modeles']]),
           pertes=[[h['train_loss'], h['val_loss'], h['auc']] for h in js('results/resnet18/history.json')])
arr = lambda o: {k: arr(v) for k, v in o.items()} if isinstance(o, dict) else [arr(v) for v in o] if isinstance(o, list) else round(float(o), 6) if isinstance(o, (float, np.floating)) else o
(SITE / 'src/data/brain.json').write_text(json.dumps(arr(out), ensure_ascii=False))
print(json.dumps(arr({k: v for k, v in out.items() if k not in ('courbe', 'patients', 'cas', 'ablation', 'classique', 'nuage')}), ensure_ascii=False, indent=1))
print([(c['cle'], c['id'], c['dice'], c['vol'], c['n']) for c in cas])
