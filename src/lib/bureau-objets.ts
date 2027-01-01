/* Les objets posés sur le bureau : un par étude de cas, construits en code. */
import {
  BoxGeometry, CanvasTexture, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry,
  LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, SpotLight, SRGBColorSpace,
  TorusGeometry, TubeGeometry, Vector2, Vector3, type BufferGeometry, type Material, type Object3D,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import plan from '../data/pathfinding-thumb.json';

export interface Objet {
  slug: string;
  groupe: Group;
  /** Boîte de clic (largeur, hauteur, profondeur), posée sur le plateau. */
  boite: [number, number, number];
  /** Distance ajoutée à la vue rapprochée, pour un objet plus large que haut. */
  recul?: number;
  /** t : temps ; a : 0 au repos, 1 quand l'objet est survolé ou choisi. */
  animer: (t: number, dt: number, a: number, nuit: boolean) => void;
}

const std = (color: string, roughness = 0.6, extra = {}) => new MeshStandardMaterial({ color, roughness, ...extra });
const ROUGE = '#cc1505', BLEU = '#315c9b', PAPIER = '#ece8df', ENCRE = '#24262b', JAUNE = '#e8c86a', VERT = '#718b72';
const piece = (g: BufferGeometry, m: Material, x = 0, y = 0, z = 0) => { const o = new Mesh(g, m); o.position.set(x, y, z); return o; };
const tube = (pts: number[][], r: number, m: Material, tension = 0.5) => new Mesh(new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(p[0], p[1], p[2] ?? 0)), false, 'catmullrom', tension), 40, r, 10), m);
const tour = (pts: number[][], m: Material, n = 48) => new Mesh(new LatheGeometry(pts.map(([a, b]) => new Vector2(a, b)), n), m);
function dessin(w: number, h: number, f: (x: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Turboréacteur sur son socle. */
function moteur(): Objet {
  const g = new Group(), corps = new Group(), blanc = std(PAPIER, 0.38, { side: DoubleSide }), metal = std('#8d94a1', 0.35, { metalness: 0.35 }), sombre = std(ENCRE, 0.5);
  const nacelle = tour([[0.05, -0.05], [0.057, -0.03], [0.06, 0.02], [0.058, 0.048], [0.053, 0.056], [0.049, 0.05], [0.049, 0.02], [0.046, -0.04], [0.05, -0.05]], blanc, 64);
  const liseré = piece(new TorusGeometry(0.0535, 0.0032, 12, 64), std(ROUGE, 0.4)); liseré.rotation.x = Math.PI / 2; liseré.position.y = 0.054;
  const coeur = tour([[0, -0.085], [0.012, -0.082], [0.026, -0.05], [0.032, -0.02], [0.03, 0.02], [0, 0.02]], metal);
  const soufflante = new Group(); soufflante.position.y = 0.034;
  const pale = new BoxGeometry(0.009, 0.0016, 0.036);
  for (let i = 0; i < 18; i++) { const p = new Group(), m = piece(pale, metal, 0, 0, 0.029); m.rotation.z = 0.65; p.add(m); p.rotation.y = (i / 18) * Math.PI * 2; soufflante.add(p); }
  const cone = piece(new ConeGeometry(0.0125, 0.024, 32), sombre, 0, 0.011, 0); soufflante.add(cone);
  const repere = piece(new SphereGeometry(0.0026, 12, 8), std(PAPIER), 0.0065, 0.012, 0); soufflante.add(repere);
  corps.add(nacelle, liseré, coeur, soufflante); corps.rotation.x = Math.PI / 2; corps.position.y = 0.098;
  const pied = piece(new BoxGeometry(0.014, 0.04, 0.05), sombre, 0, 0.024, 0), socle = piece(new RoundedBoxGeometry(0.1, 0.01, 0.1, 3, 0.004), sombre, 0, 0.005, 0);
  g.add(corps, pied, socle); g.rotation.y = 0.62;
  let v = 0;
  return { slug: 'cmapss', groupe: g, boite: [0.13, 0.17, 0.15], animer: (_t, dt, a) => { v += (1.4 + a * 20 - v) * Math.min(1, dt * 2.5); soufflante.rotation.y += v * dt; } };
}

/** Cerveau : deux hémisphères plissés, une lésion en rouge. */
function cerveau(): Objet {
  const g = new Group(), tete = new Group(), rose = std('#dba59c', 0.6), sombre = std(ENCRE, 0.5);
  for (const s of [-1, 1]) {
    const geo = mergeVertices(new IcosahedronGeometry(1, 28).deleteAttribute('uv').deleteAttribute('normal')), p = geo.attributes.position, v = new Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const { x, y, z } = v, w = Math.sin(x * 5 + z * 3) * 0.9 + Math.sin(y * 6 - z * 4 + 1) * 0.8;
      const pli = Math.abs(Math.sin(y * 7 + w)) * 0.55 + Math.abs(Math.sin(z * 7.5 + w * 1.3 + s)) * 0.45;
      v.multiplyScalar(0.9 + 0.13 * Math.pow(pli, 0.6));
      if (v.x * s < -0.12) v.x = -0.12 * s; // face interne plate : sillon entre les hémisphères
      if (v.y < -0.45) v.y = -0.45 + (v.y + 0.45) * 0.45;
      p.setXYZ(i, v.x * 0.036 + s * 0.0068, v.y * 0.041, v.z * 0.054);
    }
    geo.computeVertexNormals(); tete.add(new Mesh(geo, rose));
  }
  const cervelet = piece(new SphereGeometry(0.021, 24, 16), std('#c98f87', 0.7), 0, -0.024, -0.033); cervelet.scale.set(1.25, 0.75, 0.9);
  const lesion = std(ROUGE, 0.4, { emissive: new Color(ROUGE), emissiveIntensity: 0.35 }), tumeur = piece(new IcosahedronGeometry(0.0125, 3), lesion, 0.03, 0.018, 0.027);
  tete.add(cervelet, tumeur, piece(new CylinderGeometry(0.0075, 0.006, 0.03, 16), std('#c98f87', 0.7), 0, -0.036, -0.014)); tete.position.y = 0.105;
  g.add(tete, piece(new CylinderGeometry(0.0035, 0.0035, 0.06, 16), sombre, 0, 0.035, -0.01), piece(new CylinderGeometry(0.036, 0.038, 0.009, 40), sombre, 0, 0.0045, 0));
  let r = 0;
  return { slug: 'brain', groupe: g, boite: [0.12, 0.17, 0.13], animer: (t, dt, a) => { r += dt * a; tete.rotation.y = -0.45 + Math.sin(r * 1.1) * 0.55 + Math.sin(t * 0.5) * 0.08; lesion.emissiveIntensity = 0.3 + a * (0.6 + 0.5 * Math.sin(t * 5)); tumeur.scale.setScalar(1 + a * 0.12 * (1 + Math.sin(t * 5))); } };
}

/** Plan de Paris plié, avec les rues OpenStreetMap et le trajet trouvé par A*. */
function carte(): Objet {
  const g = new Group(), L = 0.21, P = L * (plan.H / plan.W), N = 4;
  const tex = dessin(1600, 940, (x) => {
    x.fillStyle = '#f7f4ec'; x.fillRect(0, 0, 1600, 940); x.scale(2, 2); x.lineCap = x.lineJoin = 'round';
    x.strokeStyle = '#7f796d'; x.lineWidth = 1.5; x.stroke(new Path2D(plan.rues));
    x.strokeStyle = 'rgba(204,21,5,.5)'; x.lineWidth = 2; x.stroke(new Path2D(plan.astar));
    x.strokeStyle = ROUGE; x.lineWidth = 7; x.stroke(new Path2D(plan.chemin));
  });
  const relief = (u: number) => { const k = u * N, f = k - Math.floor(k), h = Math.floor(k) % 2 ? 1 - f : f; return 0.0025 + h * 0.008; };
  const geo = new PlaneGeometry(L, P, 64, 1); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, relief(Math.min(0.9999, Math.max(0, p.getX(i) / L + 0.5))));
  geo.computeVertexNormals(); g.add(new Mesh(geo, new MeshStandardMaterial({ map: tex, roughness: 0.85, side: DoubleSide })));
  const poser = ([x, y]: number[], c: string) => {
    const e = new Group(), m = std(c, 0.35), u = x / plan.W;
    e.add(piece(new SphereGeometry(0.009, 24, 16), m, 0, 0.032, 0)); const pt = piece(new ConeGeometry(0.0068, 0.026, 24), m, 0, 0.014, 0); pt.rotation.x = Math.PI; e.add(pt);
    e.position.set((u - 0.5) * L, relief(u), (y / plan.H - 0.5) * P); g.add(e); return e;
  };
  const a1 = poser(plan.a, BLEU), b1 = poser(plan.b, ROUGE), y0 = a1.position.y, y1 = b1.position.y;
  return { slug: 'pathfinding', groupe: g, boite: [0.23, 0.06, 0.15], animer: (t, _dt, a) => { a1.position.y = y0 + a * Math.abs(Math.sin(t * 4)) * 0.012; b1.position.y = y1 + a * Math.abs(Math.sin(t * 4 + 1.2)) * 0.012; } };
}

/** Antenne-relais : pylône treillis, trois panneaux, ondes. */
function antenne(): Objet {
  const g = new Group(), acier = std('#8f959e', 0.45), blanc = std(PAPIER, 0.5), H = 0.29, r = (y: number) => 0.03 - (y / H) * 0.021;
  const coin = (k: number, y: number) => new Vector3(Math.cos((k * Math.PI * 2) / 3) * r(y), y, Math.sin((k * Math.PI * 2) / 3) * r(y));
  const barre = (a: Vector3, b: Vector3, e: number) => { const m = new Mesh(new CylinderGeometry(e, e, a.distanceTo(b), 8), acier); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); };
  for (let k = 0; k < 3; k++) {
    barre(coin(k, 0.008), coin(k, H), 0.0019);
    for (let i = 0; i < 8; i++) { const y = 0.008 + (i / 8) * (H - 0.008), y2 = 0.008 + ((i + 1) / 8) * (H - 0.008); barre(coin(k, y), coin(k + 1, y2), 0.0011); barre(coin(k, y2), coin(k + 1, y2), 0.0011); }
    const pan = new Group(); pan.add(piece(new RoundedBoxGeometry(0.014, 0.055, 0.007, 3, 0.002), blanc, 0, 0, 0.024)); pan.position.y = H - 0.022; pan.rotation.y = (k * Math.PI * 2) / 3 + 0.5; g.add(pan);
  }
  const feu = std(ROUGE, 0.4, { emissive: new Color(ROUGE), emissiveIntensity: 0.4 });
  g.add(piece(new CylinderGeometry(0.0016, 0.0016, 0.04, 8), acier, 0, H + 0.018, 0), piece(new SphereGeometry(0.0055, 16, 12), feu, 0, H + 0.04, 0), piece(new CylinderGeometry(0.043, 0.045, 0.009, 40), std(ENCRE, 0.5), 0, 0.0045, 0));
  const ondes = [0, 1, 2].map(() => { const m = new Mesh(new TorusGeometry(1, 0.022, 8, 72), new MeshBasicMaterial({ color: ROUGE, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = Math.PI / 2; m.position.y = H - 0.01; m.userData.sansOmbre = true; g.add(m); return m; });
  return { slug: 'anfr', groupe: g, boite: [0.12, 0.35, 0.12], animer: (t, _dt, a) => { feu.emissiveIntensity = Math.sin(t * 2.6) > 0.2 ? 1.6 : 0.2; ondes.forEach((m, i) => { const f = (t * 0.55 + i / 3) % 1; m.scale.setScalar(0.035 + f * 0.11); m.material.opacity = a * (1 - f) * 0.75; m.visible = a > 0.01; }); } };
}

/** Lampe de bureau : elle s'allume au survol, et reste allumée en mode sombre. */
function lampe(): Objet {
  const g = new Group(), jaune = std(JAUNE, 0.45, { side: DoubleSide }), sombre = std(ENCRE, 0.45);
  const socle = tour([[0, 0], [0.05, 0], [0.051, 0.005], [0.046, 0.011], [0, 0.012]], jaune), A = [0, 0.012, 0], B = [-0.055, 0.17, 0], C = [0.045, 0.3, 0];
  g.add(socle, tube([A, B], 0.0042, sombre), tube([B, C], 0.0042, sombre));
  for (const [x, y, z] of [B, C]) g.add(piece(new SphereGeometry(0.0085, 20, 14), jaune, x, y, z));
  const tete = new Group(); tete.position.set(C[0], C[1], 0); tete.rotation.z = 0.62;
  tete.add(tour([[0.012, 0.004], [0.017, 0], [0.024, -0.022], [0.047, -0.062], [0.0455, -0.062], [0.0225, -0.024], [0.012, -0.004]], jaune));
  const verre = new MeshBasicMaterial({ color: '#fff0c4' }), ampoule = piece(new SphereGeometry(0.0165, 24, 16), verre, 0, -0.04, 0); ampoule.userData.sansOmbre = true; tete.add(ampoule);
  const faisceau = new SpotLight('#ffdf9e', 0, 1.1, 0.85, 0.75, 1.4); faisceau.position.set(0, -0.05, 0); faisceau.target.position.set(0, -0.5, 0); tete.add(faisceau, faisceau.target);
  g.add(tete); g.rotation.y = -0.45;
  const eteint = new Color('#cfc8b4'), allume = new Color('#fff2cc'); let f = 0;
  return { slug: 'consommation', groupe: g, boite: [0.17, 0.35, 0.12], animer: (_t, dt, a, nuit) => { const but = Math.max(a, nuit ? 0.7 : 0); f += (but - f) * Math.min(1, dt * 9 || 1); verre.color.copy(eteint).lerp(allume, f); faisceau.intensity = f * (nuit ? 1.1 : 0.9); } };
}

/** Rover sur un extrait de la carte de coûts du projet. */
function rover(couts: number[][]): Objet {
  const g = new Group(), NX = 6, NZ = 4, C = 0.027, x0 = 3, z0 = 0, extrait = Array.from({ length: NZ }, (_, j) => couts[z0 + j].slice(x0, x0 + NX)).flat(), min = Math.min(...extrait), max = Math.max(...extrait);
  g.add(piece(new RoundedBoxGeometry(NX * C + 0.01, 0.007, NZ * C + 0.01, 3, 0.002), std(ENCRE, 0.6), 0, 0.0035, 0));
  const bas = new Color('#efe6d6'), haut = new Color('#a9512c');
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    const v = (couts[z0 + j][x0 + i] - min) / (max - min), h = 0.003 + v * 0.007, m = std('#fff', 0.85); m.color.copy(bas).lerp(haut, v);
    g.add(piece(new BoxGeometry(C * 0.94, h, C * 0.94), m, (i - (NX - 1) / 2) * C, 0.007 + h / 2, (j - (NZ - 1) / 2) * C));
  }
  const v = new Group(), blanc = std(PAPIER, 0.45), sombre = std(ENCRE, 0.55), roues: Object3D[] = [];
  v.add(piece(new RoundedBoxGeometry(0.056, 0.014, 0.034, 3, 0.003), blanc, 0, 0.021, 0)); const pan = piece(new BoxGeometry(0.05, 0.002, 0.046), std(BLEU, 0.3), -0.004, 0.031, 0); v.add(pan);
  for (const x of [-0.021, 0, 0.021]) for (const s of [-1, 1]) { const w = new Group(); w.add(new Mesh(new CylinderGeometry(0.0085, 0.0085, 0.008, 20).rotateX(Math.PI / 2), sombre), piece(new BoxGeometry(0.012, 0.0024, 0.0086), std('#8f959e'))); w.position.set(x, 0.0085, s * 0.021); v.add(w); roues.push(w); }
  const mat = new Group(); mat.position.set(0.02, 0.028, 0); mat.add(piece(new CylinderGeometry(0.0018, 0.0018, 0.03, 10), sombre, 0, 0.015, 0), piece(new RoundedBoxGeometry(0.011, 0.01, 0.018, 3, 0.002), blanc, 0, 0.033, 0));
  for (const s of [-1, 1]) mat.add(piece(new SphereGeometry(0.0029, 12, 8), sombre, 0.0055, 0.033, s * 0.0045)); v.add(mat);
  v.position.y = 0.016; g.add(v); g.rotation.y = 0.12; let s = 0, avant = 0;
  return { slug: 'roverrun', groupe: g, boite: [0.18, 0.09, 0.13], animer: (t, dt, a) => { s += dt * a; const x = Math.sin(s * 1.5) * 0.042; v.position.x = x; v.position.y = 0.016 + a * Math.abs(Math.sin(s * 9)) * 0.0012; for (const w of roues) w.rotation.z -= (x - avant) / 0.0085; avant = x; mat.rotation.y = Math.sin(t * 0.8) * 0.5; } };
}

/** Dataframe : trois colonnes de cases qui grandissent, comme les tableaux réalloués en C. */
function colonnes(): Objet {
  const g = new Group(), C = 0.024, tailles = [4, 2, 3], couleurs = [BLEU, JAUNE, VERT], cases: { m: Mesh; j: number; n: number }[] = [];
  g.add(piece(new RoundedBoxGeometry(0.115, 0.01, 0.045, 3, 0.003), std(ENCRE, 0.55), 0, 0.005, 0));
  tailles.forEach((n, i) => { for (let j = 0; j < 5; j++) { const m = piece(new RoundedBoxGeometry(C, C * 0.92, C, 3, 0.003), std(couleurs[i], 0.5), (i - 1) * 0.034, 0.01 + C * (j + 0.5), 0); g.add(m); cases.push({ m, j, n }); } });
  g.rotation.y = 0.35; let f = 0;
  return { slug: 'cdataframe', groupe: g, boite: [0.14, 0.15, 0.08], animer: (_t, dt, a) => { f += (a - f) * Math.min(1, dt * 5 || 1); for (const { m, j, n } of cases) { const k = Math.min(1, Math.max(0, n + f * (5 - n) - j)); m.visible = k > 0.01; m.scale.setScalar(Math.max(0.01, k)); m.position.y = 0.01 + C * (j + 0.5) + (1 - k) * 0.03; } } };
}

/** Monoplace sur un bout de piste : au survol, les roues tournent et elle braque d'un vibreur à l'autre. */
function monoplace(): Objet {
  const g = new Group(), v = new Group(), rouge = std(ROUGE, 0.32), blanc = std(PAPIER, 0.45), sombre = std(ENCRE, 0.55), pneu = std('#17181b', 0.85), jante = std('#8d94a1', 0.35, { metalness: 0.35 });
  const L = 0.168, l = 0.092;
  g.add(piece(new RoundedBoxGeometry(L, 0.006, l, 3, 0.002), std('#45474d', 0.9), 0, 0.003, 0));
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) g.add(piece(new BoxGeometry(L / 12 - 0.0006, 0.0022, 0.008), i % 2 ? blanc : rouge, (i - 5.5) * (L / 12) * 0.985, 0.0068, s * (l / 2 - 0.0052)));
  for (let i = 0; i < 4; i++) g.add(piece(new BoxGeometry(0.018, 0.0006, 0.0022), blanc, (i - 1.5) * 0.04, 0.0063, 0));
  // Carrosserie : l'avant pointe vers +x
  const coque = tour([[0, 0.066], [0.0042, 0.064], [0.0062, 0.05], [0.0098, 0.024], [0.0125, 0.006], [0.0125, -0.014], [0.0088, -0.036], [0.0045, -0.053], [0, -0.054]], rouge, 32);
  coque.rotation.z = -Math.PI / 2; coque.scale.z = 0.86; coque.position.y = 0.0145; v.add(coque);
  v.add(piece(new RoundedBoxGeometry(0.078, 0.0026, 0.036, 2, 0.001), sombre, -0.008, 0.0058, 0));
  for (const s of [-1, 1]) { const p = piece(new RoundedBoxGeometry(0.038, 0.0125, 0.0115, 4, 0.004), rouge, -0.014, 0.0125, s * 0.0145); v.add(p); }
  const capot = tour([[0, 0.02], [0.0035, 0.018], [0.0062, 0.006], [0.0055, -0.012], [0, -0.03]], rouge, 24); capot.rotation.z = -Math.PI / 2; capot.position.set(-0.02, 0.0265, 0); v.add(capot);
  v.add(piece(new CylinderGeometry(0.0072, 0.0072, 0.003, 24), sombre, 0.006, 0.0255, 0), piece(new SphereGeometry(0.0062, 24, 16), blanc, 0.005, 0.0295, 0), piece(new BoxGeometry(0.0035, 0.0026, 0.0092), sombre, 0.0098, 0.0296, 0));
  const arceau = piece(new TorusGeometry(0.0098, 0.0011, 8, 28, Math.PI * 1.25), sombre, 0.0055, 0.0315, 0); arceau.rotation.set(Math.PI / 2, 0, -Math.PI * 0.625); v.add(arceau, tube([[0.015, 0.0315], [0.019, 0.024]], 0.001, sombre));
  // Ailerons
  v.add(piece(new RoundedBoxGeometry(0.014, 0.0022, 0.058, 2, 0.0009), rouge, 0.064, 0.0082, 0), piece(new RoundedBoxGeometry(0.006, 0.0018, 0.056, 2, 0.0008), blanc, 0.0575, 0.0122, 0));
  v.add(piece(new RoundedBoxGeometry(0.013, 0.0022, 0.044, 2, 0.0009), rouge, -0.0625, 0.0345, 0), piece(new BoxGeometry(0.004, 0.018, 0.003), sombre, -0.0585, 0.0245, 0));
  for (const s of [-1, 1]) v.add(piece(new RoundedBoxGeometry(0.016, 0.009, 0.0016, 2, 0.0006), sombre, 0.0635, 0.0105, s * 0.029), piece(new RoundedBoxGeometry(0.018, 0.019, 0.0016, 2, 0.0006), sombre, -0.0625, 0.0285, s * 0.022));
  // Roues découvertes ; celles de devant braquent
  const roues: Object3D[] = [], avant: Object3D[] = [];
  for (const [rx, r, e] of [[0.041, 0.0118, 0.0105], [-0.043, 0.0128, 0.0135]]) for (const s of [-1, 1]) {
    const pivot = new Group(), w = new Group(); pivot.position.set(rx, r, s * 0.0285);
    w.add(new Mesh(new CylinderGeometry(r, r, e, 32).rotateX(Math.PI / 2), pneu), new Mesh(new CylinderGeometry(r * 0.56, r * 0.56, e + 0.0008, 24).rotateX(Math.PI / 2), jante));
    for (let i = 0; i < 3; i++) { const b = new Mesh(new BoxGeometry(r * 1.05, 0.0016, e + 0.0016), sombre); b.rotation.z = (i * Math.PI) / 3; w.add(b); }
    pivot.add(w); v.add(pivot, piece(new CylinderGeometry(0.0009, 0.0009, 0.022, 6).rotateX(Math.PI / 2), sombre, rx, r + 0.001, s * 0.015)); roues.push(w); if (rx > 0) avant.push(pivot);
  }
  v.position.y = 0.006; g.add(v); g.rotation.y = -0.62; let s = 0;
  return { slug: 'racing', groupe: g, boite: [0.17, 0.065, 0.11], recul: 0.14, animer: (_t, dt, a) => {
    s += dt * a; const cap = Math.cos(s * 2.6) * 0.13 * a; v.position.z = Math.sin(s * 2.6) * 0.0085 * a; v.position.x = Math.sin(s * 1.3) * 0.008 * a; v.rotation.y = -cap;
    for (const w of roues) w.rotation.z -= dt * a * 24; for (const p of avant) p.rotation.y = -cap * 1.8;
  } };
}

export function creerObjets(couts: number[][]): Objet[] {
  const poses: [Objet, number, number][] = [[lampe(), -0.53, 0.2], [moteur(), -0.44, 0.38], [monoplace(), -0.275, 0.455], [carte(), -0.05, 0.475], [colonnes(), 0.17, 0.44], [cerveau(), 0.27, 0.27], [antenne(), 0.52, 0.2], [rover(couts), 0.42, 0.44]];
  return poses.map(([o, x, z]) => { o.groupe.position.set(x, 0, z); return o; });
}
