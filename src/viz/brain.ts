/**
 * Étude de cas « Tumeurs cérébrales ».
 * mountViewer : lecteur de coupes (planches produites par scripts/brain/export.py), annotation et prédiction côte à côte.
 * mount3D     : annotation et prédiction en 3D (fichiers .mesh), WebGL sans bibliothèque, une seule rotation pour les deux vues.
 * mountSeuil  : effet du seuil du classifieur sur les coupes des patients de test sans doublon.
 */
type Cas = { cle: string; w: number; h: number; col: number; n: number; p: number[]; aire: number[]; aire_pred: number[]; depart: number; dice: Record<string, number>; vol: Record<string, number> };
const COUL: Record<number, [number, number, number]> = { 1: [232, 200, 106], 2: [110, 160, 230], 3: [224, 48, 31] };

const charger = (src: string) => new Promise<HTMLImageElement>((ok, ko) => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src;
});

export function mountViewer(root: HTMLElement) {
  const cas: Cas[] = JSON.parse(root.dataset.cas!);
  const seuil = Number(root.dataset.seuil);
  const fr = root.dataset.lang === 'fr';
  const T = (a: string, b: string) => (fr ? a : b);
  const nb = (v: number, d: number) => v.toLocaleString(fr ? 'fr-FR' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
  const q = <E extends Element>(s: string) => root.querySelector<E>(s)!;
  const toiles = [...root.querySelectorAll<HTMLCanvasElement>('canvas[data-vue]')];
  const curseur = q<HTMLInputElement>('[data-coupe]');
  const bande = q<SVGSVGElement>('[data-bande]');
  const cache = new Map<string, Promise<HTMLImageElement>>();
  const img = (f: string) => { if (!cache.has(f)) cache.set(f, charger(`/images/brain/${f}`)); return cache.get(f)!; };
  let c = cas[0], mod = 'flair', calque = true, tour = 0;

  const dessiner = async () => {
    const moi = ++tour, k = Number(curseur.value), sx = (k % c.col) * c.w, sy = Math.floor(k / c.col) * c.h;
    let fond: HTMLImageElement, masque: HTMLImageElement;
    try { [fond, masque] = await Promise.all([img(`${c.cle}-${mod}.webp`), img(`${c.cle}-masques.png`)]); }
    catch { q('[data-etat]').textContent = T('Images indisponibles', 'Images unavailable'); return; }
    if (moi !== tour) return;                       // une coupe plus récente a été demandée
    q('[data-etat]').textContent = '';
    const tmp = document.createElement('canvas'); tmp.width = c.w; tmp.height = c.h;
    const tx = tmp.getContext('2d', { willReadFrequently: true })!;
    tx.drawImage(masque, sx, sy, c.w, c.h, 0, 0, c.w, c.h);
    const m = tx.getImageData(0, 0, c.w, c.h).data;
    tx.clearRect(0, 0, c.w, c.h); tx.drawImage(fond, sx, sy, c.w, c.h, 0, 0, c.w, c.h);
    const base = tx.getImageData(0, 0, c.w, c.h);
    toiles.forEach((cv, v) => {
      cv.width = c.w; cv.height = c.h;
      const d = new ImageData(new Uint8ClampedArray(base.data), c.w, c.h);
      if (calque) for (let i = 0; i < m.length; i += 4) {
        const code = Math.round(m[i] / 16), lab = v === 0 ? code % 4 : Math.floor(code / 4);
        if (lab) for (let j = 0; j < 3; j++) d.data[i + j] = d.data[i + j] * 0.4 + COUL[lab][j] * 0.6;
      }
      cv.getContext('2d')!.putImageData(d, 0, 0);
    });
    const envoyee = c.p[k] >= seuil, lesion = c.aire[k] > 0;
    q('[data-num]').textContent = T(`Coupe ${k + 1} sur ${c.n}`, `Slice ${k + 1} of ${c.n}`);
    q('[data-proba]').textContent = c.p[k] < 0.001 ? '< ' + nb(0.001, 3) : nb(c.p[k], 3);
    q('[data-decision]').textContent = envoyee ? T('sélectionnée pour le U-Net', 'selected for the U-Net') : T('écartée', 'skipped');
    q('[data-verite]').textContent = lesion
      ? T(envoyee ? 'La coupe contient bien de la lésion.' : 'Erreur : la coupe contient de la lésion.', envoyee ? 'The slice does contain lesion.' : 'Error: the slice contains lesion.')
      : T(envoyee ? 'Fausse alerte : aucune lésion annotée.' : 'Aucune lésion annotée.', envoyee ? 'False alarm: no annotated lesion.' : 'No annotated lesion.');
    q<SVGLineElement>('[data-repere]').setAttribute('transform', `translate(${k + 0.5} 0)`);
    curseur.setAttribute('aria-valuetext', q('[data-num]').textContent!);
  };

  const choisir = (cle: string) => {
    c = cas.find((x) => x.cle === cle)!;
    curseur.max = String(c.n - 1); curseur.value = String(c.depart);
    const haut = Math.max(...c.aire, ...c.aire_pred);
    const trait = (a: number[]) => 'M0,40' + a.map((v, i) => `L${i},${40 - (v / haut) * 36}L${i + 1},${40 - (v / haut) * 36}`).join('') + `L${c.n},40`;
    bande.setAttribute('viewBox', `0 0 ${c.n} 50`);
    q('[data-aire]').setAttribute('d', trait(c.aire) + 'Z');
    q('[data-aire-pred]').setAttribute('d', trait(c.aire_pred));
    q('[data-envois]').innerHTML = c.p.map((p, i) => (p >= seuil ? `<rect x="${i}" y="43" width="1.02" height="7"/>` : '')).join('');
    for (const r of ['WT', 'TC', 'ET']) {
      q(`[data-dice="${r}"]`).textContent = nb(c.dice[r], 2);
      q(`[data-vol="${r}"]`).textContent = `${nb(c.vol[r], c.vol[r] < 10 ? 1 : 0)} cm³`;
    }
    root.querySelectorAll<HTMLElement>('[data-note]').forEach((n) => { n.hidden = n.dataset.note !== cle; });
    dessiner();
  };
  const groupe = (attr: string, f: (v: string) => void) => {
    const bs = [...root.querySelectorAll<HTMLButtonElement>(`[data-${attr}]`)];
    bs.forEach((b) => b.addEventListener('click', () => { bs.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); f(b.getAttribute(`data-${attr}`)!); }));
  };
  groupe('patient', choisir);
  groupe('mod', (v) => { mod = v; dessiner(); });
  q<HTMLInputElement>('[data-calque]').addEventListener('change', (e) => { calque = (e.target as HTMLInputElement).checked; dessiner(); });
  curseur.addEventListener('input', dessiner);
  choisir(cas[0].cle);
}

export function mountSeuil(root: HTMLElement) {
  const g: number[][] = JSON.parse(root.dataset.courbe!);   // [seuil, vrais positifs, faux positifs, part des pixels perdus]
  const total = Number(root.dataset.total), pos = Number(root.dataset.pos), neg = total - pos, fr = root.dataset.lang === 'fr';
  const f = (v: number, d = 0) => v.toLocaleString(fr ? 'fr-FR' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pc = (v: number, d = 1) => f(v * 100, d) + (fr ? '\u00a0%' : '%');
  const r = root.querySelector<HTMLInputElement>('input')!, point = root.querySelector<SVGCircleElement>('[data-point]')!;
  const { x0, y0, cote } = Object.fromEntries(Object.entries(JSON.parse(root.dataset.axes!)).map(([k, v]) => [k, Number(v)]));
  const mettre = (k: string, v: string) => { root.querySelector(`[data-v="${k}"]`)!.textContent = v; };
  const maj = () => {
    const [s, vp, fp, perdus] = g[Number(r.value)], prec = vp / (vp + fp), rap = vp / pos;
    mettre('seuil', f(s, s < 0.001 ? 4 : 3));
    mettre('vp', f(vp)); mettre('fn', f(pos - vp)); mettre('fp', f(fp)); mettre('vn', f(neg - fp));
    mettre('rappel', pc(rap)); mettre('spec', pc(1 - fp / neg)); mettre('prec', pc(prec)); mettre('f1', f((2 * prec * rap) / (prec + rap), 3));
    mettre('envoyees', pc((vp + fp) / total)); mettre('perdus', pc(perdus, 2));
    point.setAttribute('cx', String(x0 + (fp / neg) * cote)); point.setAttribute('cy', String(y0 - rap * cote));
    r.setAttribute('aria-valuetext', f(s, 4));
  };
  r.addEventListener('input', maj);
  root.querySelector('[data-raz]')!.addEventListener('click', () => { r.value = root.dataset.defaut!; maj(); });
  maj();
}

type Piece = { vue: string; lab: number; n: number; pos: WebGLBuffer; nor: WebGLBuffer; tri: WebGLBuffer };
const VS = `attribute vec3 p, n; uniform mat3 r; uniform vec3 c; uniform vec2 e; varying vec3 v;
void main() { vec3 q = r * (p - c); v = r * n; gl_Position = vec4(q.x * e.x, q.y * e.y, -q.z / 1500., 1.); }`;
const FS = `precision mediump float; uniform vec4 k; uniform float bord; varying vec3 v;
void main() { float f = abs(normalize(v).z); vec3 l = k.rgb * (.35 + .65 * f);
  gl_FragColor = bord > .5 ? vec4(k.rgb, k.a * (.12 + pow(1. - f, 2.))) : vec4(l, k.a); }`;

export function mount3D(root: HTMLElement) {
  const cv = root.querySelector('canvas')!, etat = root.querySelector<HTMLElement>('[data-etat]')!, fr = root.dataset.lang === 'fr';
  const gl = cv.getContext('webgl', { antialias: true, alpha: false });
  if (!gl) { etat.textContent = fr ? 'La vue 3D demande WebGL, absent de ce navigateur.' : 'The 3D view needs WebGL, which this browser lacks.'; return; }
  const prog = gl.createProgram()!;
  for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) {
    const sh = gl.createShader(t)!; gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  const u = (n: string) => gl.getUniformLocation(prog, n), A = { p: gl.getAttribLocation(prog, 'p'), n: gl.getAttribLocation(prog, 'n') };
  const U = { r: u('r'), c: u('c'), e: u('e'), k: u('k'), bord: u('bord') };
  gl.enableVertexAttribArray(A.p); gl.enableVertexAttribArray(A.n);
  const DEPART = [2.54, 0.35] as const;               // lacet 0 = vu de l'arrière, π = de face
  let [lacet, site] = DEPART, pieces: Piece[] = [], centre = [0, 0, 0], tour = 0;
  const cache = new Map<string, Promise<ArrayBuffer>>();

  const dessiner = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2), L = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
    if (cv.width !== L || cv.height !== H) { cv.width = L; cv.height = H; }
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const [cy, sy, cx, sx] = [Math.cos(lacet), Math.sin(lacet), Math.cos(site), Math.sin(site)];
    // Axes du fichier NIfTI (RAS) : x vers la droite du patient, y vers l'avant, z vers le haut. Vraie rotation (déterminant +1), sans
    // effet miroir ; colonnes : x, y, z -> écran (droite, haut, vers l'œil).
    gl.uniformMatrix3fv(U.r, false, [cy, -sy * sx, sy * cx, sy, cy * sx, -cy * cx, 0, cx, sx]);
    gl.uniform3fv(U.c, centre);
    const l2 = L / 2, ech = Math.min(l2, H) / 2 / 1080;
    gl.uniform2f(U.e, ech / (l2 / 2), ech / (H / 2));
    ['annotation', 'prediction'].forEach((vue, i) => {
      gl.viewport(i * l2, 0, l2, H);
      const poser = (q: Piece, a: number, bord = 0) => {
        const c = q.lab ? COUL[q.lab] : [205, 210, 216];
        gl.uniform4f(U.k, c[0] / 255, c[1] / 255, c[2] / 255, a); gl.uniform1f(U.bord, bord);
        gl.bindBuffer(gl.ARRAY_BUFFER, q.pos); gl.vertexAttribPointer(A.p, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, q.nor); gl.vertexAttribPointer(A.n, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.tri); gl.drawElements(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0);
      };
      const de = (lab: number) => pieces.filter((q) => q.lab === lab && (q.vue === vue || !lab));
      gl.disable(gl.BLEND); gl.depthMask(true); de(3).forEach((q) => poser(q, 1));
      gl.enable(gl.BLEND); gl.depthMask(false);        // du plus interne au plus externe, sans tri des triangles
      de(2).forEach((q) => poser(q, 0.5)); de(1).forEach((q) => poser(q, 0.3)); de(0).forEach((q) => poser(q, 0.55, 1));
      gl.depthMask(true);
    });
  };

  const choisir = async (cle: string) => {
    const moi = ++tour; etat.textContent = fr ? 'Chargement…' : 'Loading…';
    if (!cache.has(cle)) cache.set(cle, fetch(`/images/brain/${cle}.mesh`).then((x) => { if (!x.ok) throw new Error(String(x.status)); return x.arrayBuffer(); }));
    let b: ArrayBuffer;
    try { b = await cache.get(cle)!; } catch { cache.delete(cle); if (moi === tour) etat.textContent = fr ? 'Modèle 3D indisponible' : '3D model unavailable'; return; }
    if (moi !== tour) return;
    pieces.forEach((q) => [q.pos, q.nor, q.tri].forEach((x) => gl.deleteBuffer(x)));
    const h = new DataView(b).getUint32(0, true), base = 4 + h, tete = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h)));
    const buf = (cible: number, d: BufferSource) => { const x = gl.createBuffer()!; gl.bindBuffer(cible, x); gl.bufferData(cible, d, gl.STATIC_DRAW); return x; };
    pieces = tete.map((q: any) => {
      const s = Float32Array.from(new Int16Array(b, base + q.s[0], q.s[1])), t = new Uint16Array(b, base + q.t[0], q.t[1]), nor = new Float32Array(s.length);
      for (let i = 0; i < t.length; i += 3) {
        const [a, c, d] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3];
        const e = [0, 1, 2].map((j) => s[c + j] - s[a + j]), f = [0, 1, 2].map((j) => s[d + j] - s[a + j]);
        const w = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
        for (const o of [a, c, d]) for (let j = 0; j < 3; j++) nor[o + j] += w[j];
      }
      if (!q.lab) centre = [0, 1, 2].map((j) => { let mi = 1e9, ma = -1e9; for (let i = j; i < s.length; i += 3) { mi = Math.min(mi, s[i]); ma = Math.max(ma, s[i]); } return (mi + ma) / 2; });
      return { vue: q.vue, lab: q.lab, n: t.length, pos: buf(gl.ARRAY_BUFFER, s), nor: buf(gl.ARRAY_BUFFER, nor), tri: buf(gl.ELEMENT_ARRAY_BUFFER, t) };
    });
    etat.textContent = ''; dessiner();
  };

  const tourner = (dx: number, dy: number) => { lacet -= dx; site = Math.max(-1.5, Math.min(1.5, site + dy)); dessiner(); };
  cv.addEventListener('pointerdown', (e) => cv.setPointerCapture(e.pointerId));
  cv.addEventListener('pointermove', (e) => { if (cv.hasPointerCapture(e.pointerId)) tourner(e.movementX * 0.01, e.pointerType === 'touch' ? 0 : e.movementY * 0.01); });
  cv.addEventListener('keydown', (e) => {
    const d = ({ ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] } as Record<string, number[]>)[e.key];
    if (d) { e.preventDefault(); tourner(d[0], d[1]); }
  });
  const vues = [...root.querySelectorAll<HTMLButtonElement>('[data-vue3d]')];
  vues.forEach((b) => b.addEventListener('click', () => { [lacet, site] = b.dataset.vue3d!.split(',').map(Number); dessiner(); }));
  const pats = [...root.querySelectorAll<HTMLButtonElement>('[data-patient3d]')];
  pats.forEach((b) => b.addEventListener('click', () => { pats.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); choisir(b.dataset.patient3d!); }));
  new ResizeObserver(() => { if (pieces.length) dessiner(); }).observe(cv);
  const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); choisir(pats[0].dataset.patient3d!); } }, { rootMargin: '400px' });
  io.observe(root);
}
