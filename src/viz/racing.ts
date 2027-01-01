/**
 * Fig. 1 — ML Racing : rejoue les trajectoires enregistrées pendant l'entraînement de Monza 2024.
 * Positions en décimètres, cinq par seconde (scripts/racing/export.py).
 */
type Gen = { g: number; images: number; fin: number[]; arrives: number; max: number; temps: number | null };
type Data = { ligne: number[][]; reel: number[][]; gens: Gen[]; tempsReel: number; pilote: string };
const NB = 100, IPS = 5, VITESSE = 6;

/** Certains serveurs décompressent déjà le .gz : on ne le fait que si l'en-tête gzip est là. */
async function lire(url: string): Promise<Int16Array> {
  const r = await fetch(url); if (!r.ok) throw new Error(String(r.status));
  let b = await r.arrayBuffer(); const h = new Uint8Array(b, 0, 2);
  if (h[0] === 0x1f && h[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return new Int16Array(b);
}

export async function mountRacing(root: HTMLElement, d: Data) {
  const en = root.dataset.lang === 'en', $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const canvas = $<HTMLCanvasElement>('canvas'), x = canvas.getContext('2d')!, scrub = $<HTMLInputElement>('[data-scrub]'), play = $<HTMLButtonElement>('[data-play]');
  const boutons = [...root.querySelectorAll<HTMLButtonElement>('[data-gen]')], etat = $('[data-etat]');
  const nb = (v: number, k = 0) => v.toLocaleString(en ? 'en-GB' : 'fr-FR', { minimumFractionDigits: k, maximumFractionDigits: k });
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  let brut: Int16Array;
  try { brut = await lire(root.dataset.src!); } catch { etat.textContent = en ? 'The recording could not be loaded.' : 'L’enregistrement n’a pas pu être chargé.'; return; }

  // Les positions sont stockées en écarts : on les additionne une fois pour toutes
  let o = 0;
  const pos = d.gens.map((g) => {
    const p = new Int16Array(NB * 2 * g.images);
    for (let s = 0; s < NB * 2; s++) { let v = 0; for (let i = 0; i < g.images; i++) { v += brut[o++]; p[s * g.images + i] = v; } }
    return p;
  });

  const xs = d.ligne.map((p) => p[0]), ys = d.ligne.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  let W = 0, H = 0, e = 1, tourne = false, c = { ink: '', ink2: '', ink3: '', accent: '', blue: '', paper: '', rule: '' };
  // Sur un écran étroit, le circuit est tourné d'un quart de tour pour rester lisible
  const P = (a: number, b: number): [number, number] => {
    const u = a - (x0 + x1) / 2, v = b - (y0 + y1) / 2;
    return tourne ? [W / 2 + v * e, H / 2 + u * e] : [W / 2 + u * e, H / 2 - v * e];
  };
  function couleurs() {
    const s = getComputedStyle(document.documentElement), v = (n: string) => s.getPropertyValue(n).trim();
    c = { ink: v('--ink'), ink2: v('--ink-2'), ink3: v('--ink-3'), accent: v('--accent'), blue: v('--blue'), paper: v('--paper'), rule: v('--rule') };
  }
  function taille() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    const r = Math.min(2, devicePixelRatio); canvas.width = W * r; canvas.height = H * r; x.setTransform(r, 0, 0, r, 0, 0);
    const m = 18, lx = x1 - x0, ly = y1 - y0, droit = Math.min((W - 2 * m) / lx, (H - 2 * m) / ly), quart = Math.min((W - 2 * m) / ly, (H - 2 * m) / lx);
    tourne = quart > droit; e = Math.max(quart, droit); dessiner();
  }

  let k = d.gens.length - 1, t = 0, joue = false, raf = 0, avant = 0, visible = false;
  const duree = () => Math.max((d.gens[k].images - 1) / IPS, d.gens[k].arrives ? d.tempsReel : 0);
  const lu = (p: ArrayLike<number>, base: number, n: number, i: number) => { const a = Math.min(n - 1, Math.floor(i)), b = Math.min(n - 1, a + 1); return p[base + a] + (p[base + b] - p[base + a]) * (i - Math.floor(i)); };
  const rond = (a: number, b: number, r: number) => { const [u, v] = P(a, b); x.beginPath(); x.arc(u, v, r, 0, 7); };

  function dessiner() {
    if (!W) return;
    const g = d.gens[k], p = pos[k], i = t * IPS; x.clearRect(0, 0, W, H);
    const trace = () => { x.beginPath(); d.ligne.forEach((q, j) => { const [u, v] = P(q[0], q[1]); j ? x.lineTo(u, v) : x.moveTo(u, v); }); x.closePath(); x.lineJoin = 'round'; };
    trace(); x.strokeStyle = c.ink3; x.lineWidth = Math.max(9, 120 * e + 2); x.stroke();
    trace(); x.strokeStyle = c.paper; x.lineWidth = Math.max(7, 120 * e); x.stroke();
    { const [ax, ay] = P(d.ligne[0][0], d.ligne[0][1]), [bx, by] = P(d.ligne[1][0], d.ligne[1][1]), l = Math.hypot(bx - ax, by - ay), nx = (-(by - ay) / l) * 9, ny = ((bx - ax) / l) * 9;
      x.beginPath(); x.moveTo(ax - nx, ay - ny); x.lineTo(ax + nx, ay + ny); x.strokeStyle = c.ink; x.lineWidth = 2; x.stroke(); }
    let route = 0, sorties = 0, arrivees = 0;
    const voiture = (n: number) => {
      const fin = g.fin[n], j = Math.min(i, fin), a = lu(p, n * 2 * g.images, g.images, j), b = lu(p, (n * 2 + 1) * g.images, g.images, j);
      return { a, b, fini: i >= fin, arrive: n < g.arrives };
    };
    const v = Array.from({ length: NB }, (_, n) => voiture(n));
    for (const q of v) { if (!q.fini) route++; else if (q.arrive) arrivees++; else { sorties++; rond(q.a, q.b, 3); x.strokeStyle = c.ink3; x.lineWidth = 1.2; x.stroke(); } }
    x.globalAlpha = 0.6; for (let n = NB - 1; n > 0; n--) if (!v[n].fini) { rond(v[n].a, v[n].b, 3.4); x.fillStyle = c.ink; x.fill(); } x.globalAlpha = 1;
    const r = Math.min(i, d.reel.length - 1), r0 = Math.floor(r), r1 = Math.min(d.reel.length - 1, r0 + 1), f = r - r0;
    const marque = (a: number, b: number, col: string) => { rond(a, b, 6); x.fillStyle = col; x.fill(); x.strokeStyle = c.paper; x.lineWidth = 2; x.stroke(); };
    marque(d.reel[r0][0] + (d.reel[r1][0] - d.reel[r0][0]) * f, d.reel[r0][1] + (d.reel[r1][1] - d.reel[r0][1]) * f, c.blue);
    marque(v[0].a, v[0].b, c.accent);
    $('[data-chrono]').textContent = `${Math.floor(t / 60)}:${nb(Math.floor((t % 60) * 10) / 10, 1).padStart(4, '0')}`;
    $('[data-route]').textContent = nb(route); $('[data-sorties]').textContent = nb(sorties); $('[data-arrivees]').textContent = nb(arrivees);
    scrub.value = String(Math.round((t / duree()) * 1000));
  }
  function image(n: number) {
    raf = 0; if (!joue || !visible) return; const dt = Math.min(0.1, Math.max(0, n - avant) / 1000); avant = n;
    t = Math.min(duree(), t + dt * VITESSE); dessiner();
    if (t >= duree()) jouer(false); else raf = requestAnimationFrame(image);
  }
  function jouer(v: boolean) {
    joue = v; if (v && t >= duree()) t = 0;
    play.textContent = v ? 'Pause' : t >= duree() ? (en ? 'Replay' : 'Rejouer') : en ? 'Play' : 'Lecture'; play.setAttribute('aria-pressed', String(v));
    if (v && !raf) { avant = performance.now(); raf = requestAnimationFrame(image); }
  }
  function choisir(n: number, lancer = true) {
    k = n; t = 0; const g = d.gens[n]; boutons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
    const chrono = (s: number) => `${Math.floor(s / 60)}:${nb(s % 60, 2).padStart(5, '0')}`;
    etat.textContent = g.temps
      ? en ? `Generation ${g.g}: ${g.arrives} cars out of 100 complete the lap, the best one in ${chrono(g.temps)}.` : `Génération ${g.g} : ${g.arrives} voiture${g.arrives > 1 ? 's' : ''} sur 100 ${g.arrives > 1 ? 'bouclent' : 'boucle'} le tour, la meilleure en ${chrono(g.temps)}.`
      : en ? `Generation ${g.g}: no car completes the lap. The best one covers ${nb(g.max)}% of it.` : `Génération ${g.g} : aucune voiture ne boucle le tour. La meilleure en parcourt ${nb(g.max)}\u00a0%.`;
    if (lancer) jouer(true); else { t = 0; jouer(false); } dessiner();
  }
  boutons.forEach((b, i) => { b.disabled = false; b.addEventListener('click', () => choisir(i)); });
  play.disabled = scrub.disabled = false;
  play.addEventListener('click', () => jouer(!joue));
  scrub.addEventListener('input', () => { jouer(false); t = (Number(scrub.value) / 1000) * duree(); dessiner(); });
  couleurs(); choisir(1, false); new ResizeObserver(taille).observe(canvas);
  const theme = () => { couleurs(); dessiner(); };
  new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
  let premier = true;
  new IntersectionObserver(([q]) => { visible = q.isIntersecting; if (visible && premier && !calme.matches) { premier = false; jouer(true); } else if (visible && joue) jouer(true); }, { threshold: 0.35 }).observe(canvas);
}
