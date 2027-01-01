/* Scène 3D du bureau : le personnage vient d'un fichier GLB, le mobilier est construit ici. */
import {
  AmbientLight, BoxGeometry, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  Float32BufferAttribute, Group, HemisphereLight, LatheGeometry, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshStandardMaterial,
  NeutralToneMapping, PerspectiveCamera, PCFShadowMap, PlaneGeometry, PointLight, Raycaster, RGBADepthPacking, Scene,
  ShadowMaterial, SRGBColorSpace, TubeGeometry, Vector2, Vector3, WebGLRenderer, type BufferGeometry, type Material, type Object3D,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { creerObjets } from './bureau-objets';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export interface Options {
  modele: string;
  ecran: { titre: string; lignes: { n: string; texte: string; url: string }[] };
  /** Projets à poser sur le bureau. */
  slugs: string[];
  couts: number[][];
  /** Vue courante : '' (bureau entier), 'ordinateur' ou le slug d'un projet. */
  onVue?: (vue: string) => void;
  /** Clic sur le personnage. */
  onPerso?: () => void;
  /** Ouverture du site : la scène occupe tout l'écran, part du dos de l'ordinateur et recule jusqu'à sa place. */
  ouverture?: { duree: number; active: () => boolean; onDebut: () => void; onRevele: () => void; onFin: () => void };
  /** `centre` : (x, y) est le sommet de l'objet, et non la position de la souris. */
  onSurvol?: (slug: string, x: number, y: number, centre?: boolean) => void;
  /** Démonstration : au premier affichage, chaque objet se soulève à son tour avec son nom. */
  demo?: { active: () => boolean; onFin: () => void };
  onPret?: () => void;
}

/* Repères mesurés sur le personnage (il fait 1 unité de haut, pieds à -0.5) :
   dessus des cuisses -0.257, bout des doigts -0.21, mains entre z = 0.12 et 0.22. */
const SOL = -0.5;
const PLATEAU = -0.231;

const uniforms = {
  uG: { value: 0 }, uD: { value: 0 },           // hauteur des mains gauche et droite
  uLacet: { value: 0 }, uTangage: { value: 0 }, // orientation de la tête
  uSouffle: { value: 0 },
};

const DECL = `
attribute vec3 aPoids; // main gauche, main droite, tête
uniform float uG, uD, uLacet, uTangage, uSouffle;
mat3 rotTete(float k){
  float a = uLacet * k, b = uTangage * k;
  float ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
  return mat3(ca, 0., -sa, 0., 1., 0., sa, 0., ca) * mat3(1., 0., 0., 0., cb, sb, 0., -sb, cb);
}`;
function animer(m: Material) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + DECL)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = rotTete(aPoids.z) * objectNormal;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed.y += aPoids.x * uG + aPoids.y * uD;
        vec3 pivot = vec3(0., -.04, -.03);
        transformed = rotTete(aPoids.z) * (transformed - pivot) + pivot;
        transformed.y += uSouffle * smoothstep(-.24, -.05, transformed.y);`);
  };
  return m;
}
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Remet la géométrie compressée à l'échelle de la scène et calcule quelles parties bougent. */
function preparer(g: BufferGeometry, o: Object3D) {
  const p = g.attributes.position, n = p.count, v = new Vector3();
  const pos = new Float32Array(n * 3), poids = new Float32Array(n * 3);
  o.updateWorldMatrix(true, false);
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
    v.toArray(pos, i * 3);
    const bras = v.y > -0.235 && v.y < -0.1 ? smooth(0.065, 0.16, v.z) : 0;
    poids[i * 3 + (v.x < 0 ? 0 : 1)] = bras;
    poids[i * 3 + 2] = smooth(-0.045, -0.005, v.y);
  }
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('aPoids', new Float32BufferAttribute(poids, 3));
  g.computeBoundingSphere();
}

/** Hauteur d'une ligne de l'écran : elle diminue quand la liste s'allonge. */
const HAUT = 176, pasLigne = (n: number) => Math.min(58, (640 - HAUT - 14) / n);
function textureEcran(e: Options['ecran']) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640;
  const x = c.getContext('2d')!, t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  const pas = pasLigne(e.lignes.length);
  const peindre = (actif: number) => {
  x.fillStyle = '#f5f3ee'; x.fillRect(0, 0, 1024, 640);
  x.fillStyle = '#cc1505'; x.fillRect(56, 60, 56, 10);
  x.fillStyle = '#181818'; x.font = '600 58px "Inter Tight Variable", Arial, sans-serif'; x.fillText(e.titre, 56, 146);
  let px = Math.min(34, Math.round(pas * 0.6)); const police = () => { x.font = `500 ${px}px "Inter Variable", Arial, sans-serif`; };
  for (police(); px > 16 && Math.max(...e.lignes.map((l) => x.measureText(l.texte).width)) > 828; police()) px--;
  e.lignes.forEach((l, i) => {
    const y = HAUT + i * pas, on = i === actif;
    if (on) { x.fillStyle = '#cc1505'; x.fillRect(40, y, 944, pas); } else if (i !== actif + 1 || actif < 0) { x.fillStyle = '#d8d5ce'; x.fillRect(56, y, 912, 2); }
    x.fillStyle = on ? '#fff' : '#77746c'; x.fillText(l.n, 56, y + pas * 0.69);
    x.fillStyle = on ? '#fff' : '#181818'; x.fillText(l.texte, 136, y + pas * 0.69);
  });
  t.needsUpdate = true;
  };
  peindre(-1);
  return { t, peindre };
}

function textureBois() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const x = c.getContext('2d')!; x.fillStyle = '#c99a68'; x.fillRect(0, 0, 1024, 512);
  let g = 7; const r = () => (g = (g * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 170; i++) {
    const y = r() * 512, a = 2 + r() * 7, f = 0.004 + r() * 0.006, ph = r() * 6;
    x.strokeStyle = r() > 0.5 ? `rgba(120,74,36,${0.05 + r() * 0.13})` : `rgba(240,205,160,${0.05 + r() * 0.12})`;
    x.lineWidth = 0.6 + r() * 2.6; x.beginPath();
    for (let k = 0; k <= 1024; k += 32) x.lineTo(k, y + Math.sin(k * f + ph) * a);
    x.stroke();
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}

export async function monter(hote: HTMLElement, canvas: HTMLCanvasElement, opt: Options) {
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.1, 12);

  // Lumières
  const ciel = new HemisphereLight('#ffffff', '#cbb9a2', 1.7), base = new AmbientLight('#ffffff', 0.35);
  const soleil = new DirectionalLight('#fff3e2', 2.5);
  soleil.position.set(-0.8, 2.1, 1.15); soleil.target.position.set(0, -0.15, 0.1); soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.radius = 6; soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.006;
  Object.assign(soleil.shadow.camera, { left: -0.95, right: 0.95, top: 0.9, bottom: -0.9, near: 0.5, far: 4.5 });
  const contre = new DirectionalLight('#cfe0ff', 0.9); contre.position.set(1.4, 0.9, -1.6);
  const lueur = new PointLight('#dfe9ff', 0, 0.9, 1.6); lueur.position.set(0, -0.1, 0.2);
  scene.add(ciel, base, soleil, soleil.target, contre, lueur);

  const std = (color: string, roughness = 0.7, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });
  const ombres = (o: Object3D) => { o.traverse((m) => { if ((m as Mesh).isMesh) { m.castShadow = !m.userData.sansOmbre; m.receiveShadow = true; } }); return o; };

  const sol = new Mesh(new PlaneGeometry(6, 6), new ShadowMaterial({ opacity: 0.2 }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = SOL; sol.receiveShadow = true; scene.add(sol);

  // Bureau
  const bureau = new Group(), bois = new MeshStandardMaterial({ map: textureBois(), roughness: 0.62 }), acier = std('#23231f', 0.5);
  const plateau = new Mesh(new RoundedBoxGeometry(1.24, 0.02, 0.47, 4, 0.008), bois); plateau.position.set(0, PLATEAU - 0.01, 0.33); bureau.add(plateau);
  const h = PLATEAU - 0.02 - SOL;
  for (const sx of [-1, 1]) {
    for (const z of [0.135, 0.525]) {
      const pied = new Mesh(new CylinderGeometry(0.011, 0.008, h, 20), acier); pied.position.set(sx * 0.575, SOL + h / 2, z); bureau.add(pied);
    }
    const t = new Mesh(new BoxGeometry(0.012, 0.012, 0.39), acier); t.position.set(sx * 0.575, PLATEAU - 0.026, 0.33); bureau.add(t);
  }
  scene.add(ombres(bureau));

  const affichage = textureEcran(opt.ecran); let ligne = -1;

  // Ordinateur : l'écran fait face au personnage
  const portable = new Group(); portable.position.set(0, PLATEAU, 0.2); portable.name = 'ordinateur';
  const alu = std('#46506b', 0.42), noir = std('#101218', 0.6);
  const socle = new Mesh(new RoundedBoxGeometry(0.25, 0.009, 0.165, 4, 0.004), alu); socle.position.y = 0.0045; portable.add(socle);
  const touches = new Group();
  for (let r = 0; r < 4; r++) for (let k = 0; k < 12; k++) {
    if (r === 0 && k > 3 && k < 8) continue;
    const t = new Mesh(new BoxGeometry(0.0155, 0.002, 0.0145), noir); t.position.set(-0.099 + k * 0.018, 0.0098, -0.012 + r * 0.0175); touches.add(t);
  }
  const espace = new Mesh(new BoxGeometry(0.07, 0.002, 0.0145), noir); espace.position.set(0, 0.0098, -0.012); touches.add(espace);
  const pave = new Mesh(new BoxGeometry(0.07, 0.0006, 0.036), std('#39425a', 0.4)); pave.position.set(0, 0.0092, -0.05); portable.add(touches, pave);
  const charniere = new Group(); charniere.position.set(0, 0.006, 0.08);
  const dos = new Mesh(new RoundedBoxGeometry(0.25, 0.16, 0.006, 4, 0.003), alu); dos.position.y = 0.081;
  const dalle = new MeshBasicMaterial({ map: affichage.t, toneMapped: false });
  const ecran = new Mesh(new PlaneGeometry(0.236, 0.1475), dalle); ecran.rotation.y = Math.PI; ecran.position.set(0, 0.083, -0.0034);
  // Sigle </> au dos, en traits
  const sigle = new Group(), lum = new MeshBasicMaterial({ color: '#f5f3ee' });
  const trait = (pts: number[][]) => sigle.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(pts.map(([a, b]) => new Vector3(a, b, 0)), false, 'catmullrom', 0), 24, 0.0016, 8), lum));
  trait([[-0.016, 0.013], [-0.03, 0], [-0.016, -0.013]]); trait([[0.016, 0.013], [0.03, 0], [0.016, -0.013]]); trait([[0.006, 0.017], [-0.006, -0.017]]);
  sigle.position.set(0, 0.083, 0.0036);
  charniere.add(dos, ecran, sigle); portable.add(charniere); scene.add(ombres(portable));
  ecran.castShadow = false; sigle.traverse((o) => { o.castShadow = false; });
  const OUVERT = 0.3, FERME = -Math.PI / 2 + 0.03;
  charniere.rotation.x = calme.matches ? OUVERT : FERME;

  // Tasse
  const tasse = new Group(); tasse.position.set(-0.23, PLATEAU, 0.24); tasse.name = 'tasse';
  const email = std('#cc1505', 0.32); email.side = DoubleSide;
  const profil = [[0, 0], [0.026, 0], [0.03, 0.004], [0.032, 0.062], [0.0335, 0.065], [0.0315, 0.066], [0.0295, 0.062], [0.028, 0.008], [0, 0.006]].map(([a, b]) => new Vector2(a, b));
  tasse.add(new Mesh(new LatheGeometry(profil, 48), email));
  const anse = new Mesh(new TubeGeometry(new CatmullRomCurve3([[0.03, 0.052], [0.048, 0.052], [0.054, 0.034], [0.046, 0.016], [0.03, 0.014]].map(([a, b]) => new Vector3(a, b, 0))), 32, 0.0042, 10), email);
  anse.rotation.y = 0.5; tasse.add(anse);
  const cafe = new Mesh(new CylinderGeometry(0.0293, 0.0293, 0.001, 40), std('#3a2113', 0.25)); cafe.position.y = 0.055; tasse.add(cafe);
  scene.add(ombres(tasse));
  const vapeurs = [0, 1, 2].map((i) => {
    const m = new Mesh(new PlaneGeometry(0.03, 0.09, 1, 16), new MeshStandardMaterial({ transparent: true, opacity: 0, depthWrite: false, side: DoubleSide }));
    m.material.onBeforeCompile = (s) => {
      s.uniforms.uT = temps; s.uniforms.uF = force; s.uniforms.uC = teinteVapeur;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec2 vU;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvU = uv; transformed.x = transformed.x * (.35 + uv.y * .8) + sin(uv.y * 7. - uT * 1.5 + ${(i * 2.1).toFixed(1)}) * .009 * uv.y;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT, uF; uniform vec3 uC; varying vec2 vU;')
        .replace('#include <opaque_fragment>', `float bord = smoothstep(0., .5, vU.x) * smoothstep(1., .5, vU.x) * smoothstep(0., .22, vU.y) * smoothstep(1., .35, vU.y);
          float onde = .55 + .45 * sin(vU.y * 9. - uT * 2. + ${(i * 1.7).toFixed(1)});
          gl_FragColor = vec4(uC, bord * onde * uF);`);
    };
    m.position.set((i - 1) * 0.011, 0.105, (i % 2) * 0.008); tasse.add(m); return m;
  });

  // Objets des études de cas, avec une boîte de clic invisible autour de chacun
  const objets = creerObjets(opt.couts).filter((o) => opt.slugs.includes(o.slug)).map((o) => {
    o.groupe.position.y = PLATEAU; o.groupe.name = o.slug; scene.add(ombres(o.groupe));
    const [l, hh, p] = o.boite, zone = new Mesh(new BoxGeometry(l, hh, p), new MeshBasicMaterial()); zone.visible = false; zone.position.y = hh / 2; o.groupe.add(zone);
    return { ...o, zone, a: 0 };
  });

  // Personnage
  const gltf = await new GLTFLoader().loadAsync(opt.modele);
  const perso = new Group(), aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  gltf.scene.updateMatrixWorld(true);
  const pieces: Mesh[] = []; gltf.scene.traverse((o) => { if ((o as Mesh).isMesh) pieces.push(o as Mesh); });
  for (const p of pieces) {
    preparer(p.geometry, p);
    const mat = p.material as MeshStandardMaterial; if (mat.map) mat.map.anisotropy = aniso;
    const m = new Mesh(p.geometry, animer(mat)); m.castShadow = m.receiveShadow = true;
    m.customDepthMaterial = animer(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }));
    m.frustumCulled = false; perso.add(m);
  }
  perso.name = 'personnage'; scene.add(perso);

  // Thème clair / sombre
  function theme() {
    const sombre = getComputedStyle(document.documentElement).colorScheme.includes('dark');
    nuitOn = sombre;
    ciel.intensity = sombre ? 0.75 : 1.7; base.intensity = sombre ? 0.15 : 0.35; soleil.intensity = sombre ? 1.5 : 2.5;
    contre.intensity = sombre ? 1.6 : 0.9; nuit = sombre ? 1 : 0.35;
    (sol.material as ShadowMaterial).opacity = sombre ? 0.5 : 0.2;
    teinteVapeur.value.set(sombre ? '#ffffff' : '#8d8880'); acier.color.set(sombre ? '#4a4942' : '#23231f');
    demande();
  }

  // Caméra : une vue d'ensemble et une vue de l'écran, plus un léger suivi de la souris
  const souris = new Vector2(), lisse = new Vector2();
  interface Vue { az: number; el: number; d: number; c: Vector3 }
  const vues: Record<string, Vue> = {
    '': { az: 0.42, el: 0.23, d: 3.2, c: new Vector3(0.03, -0.075, 0.15) },
    ordinateur: { az: 2.2, el: 0.27, d: 0.78, c: new Vector3(-0.01, -0.15, 0.27) },
  };
  for (const o of objets) {
    const p = o.groupe.position, hh = o.boite[1], t = Math.max(hh, o.boite[0] * 0.8);
    vues[o.slug] = { az: p.x < -0.3 ? 0.25 : 0.55, el: hh < 0.1 ? 0.62 : 0.3, d: 0.42 + t * 2.1 + (o.recul ?? 0), c: new Vector3(p.x, PLATEAU + hh * 0.5, p.z) };
  }
  let vue = '', k = 1, recul = 1, etroit = false, survol = '', nuitOn = false;
  const copie = (v: Vue): Vue => ({ ...v, c: v.c.clone() });
  const cam = copie(vues['']); let depart = copie(cam);
  const cible = new Vector3(), droite = new Vector3();
  function cadrer() {
    const e = k * k * (3 - 2 * k), b = vues[vue], mix = (u: number, v: number) => u + (v - u) * e, pres = !!vue;
    cam.az = mix(depart.az, b.az); cam.el = mix(depart.el, b.el); cam.c.lerpVectors(depart.c, b.c, e);
    cam.d = mix(depart.d, b.d * (pres ? Math.max(1, recul * 0.8) : recul)) + Math.sin(e * Math.PI) * (k < 1 ? 0.35 : 0);
    const ampl = Math.min(1, cam.d / 3), az = cam.az + lisse.x * 0.2 * ampl, el = cam.el + lisse.y * 0.08 * ampl;
    decal += ((pres && vue !== 'ordinateur' ? 1 : 0) - decal) * (calme.matches ? 1 : 0.08);
    cible.copy(cam.c); droite.set(Math.cos(az), 0, -Math.sin(az));
    if (etroit) cible.y -= decal * cam.d * 0.1; else cible.addScaledVector(droite, -decal * cam.d * 0.15); // laisse la place à la fiche
    camera.position.set(cible.x + Math.sin(az) * Math.cos(el) * cam.d, cible.y + Math.sin(el) * cam.d, cible.z + Math.cos(az) * Math.cos(el) * cam.d);
    camera.lookAt(cible);
  }
  let decal = 0;

  // Ouverture : 0 = collé au dos de l'ordinateur, 1 = la scène est à sa place dans la page
  let zoom = 1, vitesse = 1, revele = false, poses = false;
  const largeur = () => canvas.clientWidth, hauteur = () => canvas.clientHeight;
  function cadrerOuverture() {
    const r = hote.getBoundingClientRect(), W = largeur(), H = hauteur(), fin = vues[''];
    const e = zoom < 0.5 ? 4 * zoom ** 3 : 1 - (-2 * zoom + 2) ** 3 / 2, tan = Math.tan((camera.fov * Math.PI) / 360);
    // au départ, le capot (0,25 × 0,16) dépasse un peu de l'écran ; même échelle que le sigle de Hero.astro
    const d0 = r.height / 2 / (Math.max(W / 0.25, H / 0.16) * 1.06 * tan), d1 = fin.d * recul, d = d0 * (d1 / d0) ** e, part = (d - d0) / (d1 - d0);
    const az = fin.az * e, el = -OUVERT + (fin.el + OUVERT) * e;
    sigle.getWorldPosition(cible).lerp(fin.c, part);
    camera.position.set(cible.x + Math.sin(az) * Math.cos(el) * d, cible.y + Math.sin(el) * d, cible.z + Math.cos(az) * Math.cos(el) * d);
    camera.lookAt(cible);
    const g = e * e * (3 - 2 * e), mix = (a: number, b: number) => a + (b - a) * g;
    camera.setViewOffset(r.width, r.height, mix((r.width - W) / 2, -r.left), mix((r.height - H) / 2, -r.top), W, H);
  }
  function taille() {
    const w = hote.clientWidth, hh = hote.clientHeight; if (!w || !hh) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.75 : 2)); if (zoom < 1) renderer.setSize(largeur(), hauteur(), false); else renderer.setSize(w, hh, false);
    camera.aspect = w / hh; etroit = w < 700; recul = Math.max(1, 1.16 / camera.aspect); camera.updateProjectionMatrix(); demande();
  }

  // Démonstration : de gauche à droite, une seule fois, coupée dès que le visiteur agit
  const PAS_DEMO = 0.38, SAUT = 0.62, ordre = [...objets].sort((a, b) => a.groupe.position.x - b.groupe.position.x);
  let demo = -1, demoFaite = !opt.demo, assezVisible = false; // demo : secondes écoulées, -1 à l'arrêt
  function finDemo() { if (demoFaite) return; demoFaite = true; demo = -1; for (const ob of objets) ob.groupe.position.y = PLATEAU; opt.onSurvol?.('', 0, 0); opt.demo!.onFin(); }
  const sommet = (ob: (typeof objets)[number]) => {
    cible.copy(ob.groupe.position); cible.y += ob.boite[1]; cible.project(camera);
    return { slug: ob.slug, x: ((cible.x + 1) / 2) * hote.clientWidth, y: ((1 - cible.y) / 2) * hote.clientHeight };
  };

  let avant = performance.now();
  const ecoule = () => { const n = performance.now(), d = (n - avant) / 1000; avant = n; return d; };
  let raf = 0, visible = true, ouverture = calme.matches ? 1 : 0, choc = 0, t = 0, libre = 1, regard = 0;
  const demande = () => { if (!raf && (visible || zoom < 1) && !document.hidden) raf = requestAnimationFrame(image); };
  /** Frappe : des appuis courts et irréguliers, avec des pauses. */
  const frappe = (x: number, d: number) => {
    const s = x * 5.2 + d, pas = Math.floor(s), f = s - pas, r = Math.abs(Math.sin(pas * 12.9898 + d * 78.2) * 43758.5453) % 1;
    const actif = smooth(-0.35, 0.05, Math.sin(x * 0.55 + 0.6));
    return actif * (r > 0.28 ? 1 : 0) * Math.sin(Math.PI * f) * (0.007 + r * 0.007);
  };
  function image() {
    raf = 0; const reel = ecoule(), dt = Math.min(0.05, reel), fixe = calme.matches; if (!fixe) t += dt;
    if (zoom < 1 && opt.ouverture) {
      zoom = Math.min(1, zoom + (Math.min(0.12, reel) / opt.ouverture.duree) * vitesse);
      if (zoom > 0.6 && !revele) { revele = true; opt.ouverture.onRevele(); }
      if (zoom === 1) { camera.clearViewOffset(); opt.ouverture.onFin(); lisse.set(0, 0); taille(); } // même image, au même endroit
    }
    const vers = (a: number, b: number, v: number) => (fixe ? b : a + (b - a) * (1 - Math.exp(-dt * v)));
    lisse.x = fixe || zoom < 1 ? 0 : vers(lisse.x, souris.x, 4); lisse.y = fixe || zoom < 1 ? 0 : vers(lisse.y, souris.y, 4);
    k = fixe ? 1 : Math.min(1, k + dt / 1.2);
    ouverture = Math.min(1, ouverture + dt / 1.1); const o = 1 - (1 - ouverture) ** 3;
    charniere.rotation.x = FERME + (OUVERT - FERME) * o; dalle.color.setScalar(0.12 + 0.88 * smooth(0.55, 1, ouverture));
    lum.color.set('#f5f3ee').multiplyScalar(0.25 + 0.75 * smooth(0.5, 1, ouverture));
    lueur.intensity = nuit * smooth(0.5, 1, ouverture) * (survol === 'ordinateur' ? 0.2 : 0.11);
    libre = vers(libre, vue ? 0 : 1, 4);
    let montre = '';
    if (!demoFaite && zoom === 1 && !vue && assezVisible && !fixe) {
      if (demo < 0 && !opt.demo!.active()) { finDemo(); }
      demo = Math.max(0, demo) + dt; const s = demo - 0.5;
      ordre.forEach((ob, i) => { const p = Math.min(1, Math.max(0, (s - i * PAS_DEMO) / SAUT)); ob.groupe.position.y = PLATEAU + Math.sin(Math.PI * p) * 0.04; });
      const i = Math.floor(s / PAS_DEMO); if (s >= 0) montre = ordre[Math.min(i, ordre.length - 1)].slug;
      if (s > (ordre.length - 1) * PAS_DEMO + SAUT + 0.25) { montre = ''; finDemo(); }
    }
    for (const ob of objets) { ob.a = vers(ob.a, survol === ob.slug || vue === ob.slug || montre === ob.slug ? 1 : 0, 8); ob.animer(t, fixe ? 0 : dt, ob.a, nuitOn); }
    if (!fixe) {
      uniforms.uG.value = frappe(t, 0) * o; uniforms.uD.value = frappe(t, 0.47) * o; uniforms.uSouffle.value = Math.sin(t * 1.7) * 0.0022;
      uniforms.uLacet.value = lisse.x * 0.28 * libre + Math.sin(t * 0.6) * 0.025; uniforms.uTangage.value = -lisse.y * 0.1 * libre + 0.05 + Math.sin(t * 0.9) * 0.012;
    }
    regard = vers(regard, survol === 'personnage' ? 1 : 0, 7); uniforms.uTangage.value -= fixe ? 0 : regard * 0.16; // il lève la tête quand on le survole
    temps.value = t; choc = vers(choc, 0, 3); force.value = (survol === 'tasse' ? 0.75 : 0.42) + choc * 0.6;
    tasse.rotation.z = Math.sin(t * 18) * choc * 0.1; const g = vers(tasse.scale.x, survol === 'tasse' ? 1.1 : 1, 10); tasse.scale.setScalar(g);
    portable.position.y = vers(portable.position.y, PLATEAU + (survol === 'ordinateur' && !vue ? 0.004 : 0), 10);
    if (opt.ouverture && !poses) { // pendant l'ouverture, les objets se posent un par un, une fois la caméra passée
      objets.forEach((ob, i) => { const p = Math.min(1, Math.max(0, (zoom - 0.5 - i * 0.035) / 0.2)), s = zoom === 1 ? 1 : 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2; ob.groupe.scale.setScalar(Math.max(0.001, s)); ob.groupe.visible = p > 0 || zoom === 1; });
      poses = zoom === 1;
    }
    if (zoom < 1) cadrerOuverture(); else cadrer();
    if (montre) { camera.updateMatrixWorld(); const m = sommet(objets.find((ob) => ob.slug === montre)!); opt.onSurvol?.(m.slug, m.x, m.y, true); }
    for (const v of vapeurs) { v.getWorldPosition(cible); v.rotation.y = Math.atan2(camera.position.x - cible.x, camera.position.z - cible.z); }
    renderer.render(scene, camera);
    if (!fixe) demande();
  }

  // Interactions
  const rayon = new Raycaster(), pt = new Vector2();
  const cibles = [portable, tasse, plateau, ...objets.map((o) => o.zone)];
  function viser(e: MouseEvent) {
    const r = canvas.getBoundingClientRect(); pt.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rayon.setFromCamera(pt, camera); const i = rayon.intersectObjects(vue ? cibles : [...cibles, perso], true)[0]; let o: Object3D | null = i?.object ?? null;
    let l = -1;
    if (vue === 'ordinateur' && i?.object === ecran && i.uv) { l = Math.floor(((1 - i.uv.y) * 640 - HAUT) / pasLigne(opt.ecran.lignes.length)); if (l < 0 || l >= opt.ecran.lignes.length) l = -1; }
    while (o && !o.name) o = o.parent; return { nom: o?.name ?? '', ligne: l };
  }
  function aller(v: string) { if (v === vue || !(v in vues)) return; finDemo(); depart = copie(cam); k = 0; vue = v; survol = ''; eclairer(-1); opt.onSurvol?.('', 0, 0); opt.onVue?.(v); demande(); }
  document.fonts.ready.then(() => { affichage.peindre(ligne); demande(); }); // la scène n'attend pas les polices : l'écran est repeint à leur arrivée
  function eclairer(l: number) { if (l !== ligne) { ligne = l; affichage.peindre(l); demande(); } }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && visible) { const r = hote.getBoundingClientRect(); souris.set(Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)), Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))); } }, { passive: true });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return; const v = viser(e); if (v.nom) finDemo(); else if (!demoFaite) return; survol = v.nom; eclairer(v.ligne);
    canvas.style.cursor = v.ligne >= 0 || (survol && survol !== vue && !(vue === 'ordinateur' && survol === 'ordinateur')) ? 'pointer' : '';
    const r = canvas.getBoundingClientRect(); opt.onSurvol?.(!vue && survol !== 'tasse' ? survol : '', e.clientX - r.left, e.clientY - r.top); demande();
  });
  canvas.addEventListener('pointerdown', finDemo);
  canvas.addEventListener('pointerleave', () => { if (!demoFaite) return; survol = ''; eclairer(-1); opt.onSurvol?.('', 0, 0); demande(); });
  canvas.addEventListener('click', (e) => {
    const v = viser(e);
    if (v.ligne >= 0) location.assign(opt.ecran.lignes[v.ligne].url);
    else if (v.nom === 'personnage') opt.onPerso?.();
    else if (v.nom === 'tasse') { choc = calme.matches ? 0 : 1; demande(); }
    else if (v.nom && v.nom !== vue) aller(v.nom);
    else if (!v.nom && vue) aller('');
  });

  new ResizeObserver(taille).observe(hote);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; ecoule(); demande(); }).observe(hote);
  new IntersectionObserver(([e]) => { assezVisible = e.intersectionRatio >= 0.6; }, { threshold: [0, 0.6] }).observe(hote);
  document.addEventListener('visibilitychange', () => { ecoule(); demande(); });
  new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme); calme.addEventListener('change', demande);
  if (opt.ouverture?.active() && !calme.matches) { zoom = 0.1; /* le tout début est presque immobile : on le saute */ ouverture = 1; opt.ouverture.onDebut(); addEventListener('ouverture:passer', () => { vitesse = 5; }, { once: true }); }
  theme(); taille(); renderer.compile(scene, camera); image(); ecoule(); opt.onPret?.();
  return { a: (slug: string) => slug in vues, aller, montrer: (slug: string) => { if (slug) finDemo(); survol = slug; demande(); } };
}
let nuit = 0.35;
const temps = { value: 0 }, force = { value: 0.42 }, teinteVapeur = { value: new Color('#8d8880') };
