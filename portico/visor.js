/* visor.js — Visor 3D del pórtico de la estación de autobuses.
 * Monta la nave paso a paso, deja orbitar libremente y, para cada caso de carga, resuelve el pórtico en el navegador
 * (portico/solver.js) para dibujar la deformada, las reacciones y los esfuerzos del pórtico central. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

const S = window.PORTICO, SAP = window.PORTICO_SAP;
const cssRoot = getComputedStyle(document.documentElement);
const tok = n => cssRoot.getPropertyValue(n).trim();
const col = n => new THREE.Color(tok(n));
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const num = (v, d = 1) => { const r = Math.abs(v) < 0.5 * 10 ** -d ? 0 : v; return r.toFixed(d).replace('.', ',').replace('-', '−'); };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeOut = t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);                     // ≈ --ease-out (expo)
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;  // ≈ --ease-in-out

// ---------------------------------------------------------------- colores (tokens)
const COL = {
  bg: col('--gray-900'), acero: col('--gray-300'), horm: col('--gray-500'), zapata: col('--gray-700'),
  correa: col('--gray-600'), losa: col('--gray-700'), ref: col('--gray-500'), rejilla: col('--gray-800'), rejilla2: col('--gray-850'),
  acento: col('--accent'), terciario: col('--tertiary'), aviso: col('--warn'), acentoOsc: col('--accent-deep'), g600: col('--gray-600'),
};
const RAMPA = [COL.g600, COL.terciario, COL.aviso, COL.acento];                  // σ/fy de 0 a 1
function colorUtil(u, out = new THREE.Color()) {
  if (u > 1) return out.copy(COL.acentoOsc);
  const t = clamp(u, 0, 1) * (RAMPA.length - 1), k = Math.min(Math.floor(t), RAMPA.length - 2);
  return out.copy(RAMPA[k]).lerp(RAMPA[k + 1], t - k);
}

// ---------------------------------------------------------------- escena
const vp = $('#viewport');
const estrecho = () => vp.clientWidth < 560;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: /[?&]captura/.test(location.search) });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(COL.bg);
vp.prepend(renderer.domElement);
const labelR = new CSS2DRenderer();
labelR.domElement.className = 'labels';
vp.insertBefore(labelR.domElement, renderer.domElement.nextSibling);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 600);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.minDistance = 6; controls.maxDistance = 140; controls.maxPolarAngle = Math.PI * 0.495;
controls.enabled = false;

scene.add(new THREE.HemisphereLight(col('--gray-100'), col('--gray-950'), 2.2));
const sol = new THREE.DirectionalLight(col('--gray-50'), 2.4); sol.position.set(-18, 30, 22); scene.add(sol);
const sol2 = new THREE.DirectionalLight(col('--gray-300'), 0.6); sol2.position.set(20, 10, -25); scene.add(sol2);
const rejilla = new THREE.GridHelper(90, 45, COL.rejilla, COL.rejilla2); rejilla.position.y = -0.002; scene.add(rejilla);

const X0 = S.P.L1;                                   // el pilar central queda en x = 0
const NAVE = [-15, -10, -5, 0, 5, 10, 15], CEN = 3;  // pórticos cada 5 m; el central es el calculado
const V3 = (x, z, zf = 0) => new THREE.Vector3(x - X0, z, zf);

// ---------------------------------------------------------------- estado
const st = { caso: null, perf: 'final', vista: 'deformada', esf: 'M', amp: 50,
  ampNow: 0, mix: 1, from: null, to: null, sucio: true, montando: false, nudos: false };
const CACHE = {};
const resultado = (perf, caso) => CACHE[perf + caso] || (CACHE[perf + caso] = prepara(S.resolver(perf, caso)));
function prepara(res) {
  res.m = {}; let umax = 0, util = { v: 0, b: '' };
  for (const [nom, br] of Object.entries(res.barras)) {
    res.m[nom] = S.muestrear(br);
    if (br.sec.acero) { const u = res.m[nom].sigmax / S.FY; if (u > util.v) util = { v: u, b: nom }; }
  }
  for (const u of Object.values(res.u)) umax = Math.max(umax, Math.abs(u[0]), Math.abs(u[1]));
  res.umax = umax; res.util = util;
  return res;
}

// ---------------------------------------------------------------- barras (geometría extruida y deformable)
const NSEG = 40;
const BAR = {};                                       // nombre → datos estáticos + geometría compartida
for (const b of S.BARRAS) {
  const [xi, zi] = S.NODOS[b.i], [xj, zj] = S.NODOS[b.j];
  const L = Math.hypot(xj - xi, zj - zi), c = (xj - xi) / L, s = (zj - zi) / L;
  BAR[b.nombre] = { ...b, xi, zi, xj, zj, L, c, s, ang: Math.atan2(s, c), meshes: [] };
}
function contorno(sec) {
  let p;
  if (!sec.acero) { const a = sec.h / 2; p = [[-a, -a], [a, -a], [a, a], [-a, a]]; }
  else {
    const h2 = sec.h / 2, b2 = sec.bf / 2, w2 = sec.tw / 2, tf = sec.tf;
    p = [[-h2, -b2], [-h2, b2], [-h2 + tf, b2], [-h2 + tf, w2], [h2 - tf, w2], [h2 - tf, b2], [h2, b2], [h2, -b2],
      [h2 - tf, -b2], [h2 - tf, -w2], [-h2 + tf, -w2], [-h2 + tf, -b2]];
  }
  let a = 0; for (let k = 0; k < p.length; k++) { const [y1, z1] = p[k], [y2, z2] = p[(k + 1) % p.length]; a += y1 * z2 - y2 * z1; }
  return a < 0 ? p.reverse() : p;                     // antihorario en (y, z): normales hacia fuera
}
function geometriaBarra(B) {
  const sec = S.seccion(S.PERFILES[st.perf][B.fam]), cont = contorno(sec);
  const tris = THREE.ShapeUtils.triangulateShape(cont.map(([y, z]) => new THREE.Vector2(y, z)), []);
  const n = cont.length, nv = n * NSEG * 6 + tris.length * 6;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
  B.sec = sec; B.cont = cont; B.tris = tris; B.geo = g; B.ring = Array.from({ length: NSEG + 1 }, () => ({}));
  B.rcol = Array.from({ length: NSEG + 1 }, () => new THREE.Color());
  return g;
}
const Z3 = [0, 0, 0];
/** Desplazamiento local amplificado [u, v, θ] del punto s de la barra (mezcla entre el estado anterior y el nuevo). */
function campo(nom, s) {
  if (st.ampNow === 0) return Z3;
  const f = st.from && st.from.barras[nom], g = st.to && st.to.barras[nom];
  const a = f ? S.deformada(f, s) : Z3, b = g ? S.deformada(g, s) : Z3, m = st.mix, A = st.ampNow;
  return [A * (a[0] + (b[0] - a[0]) * m), A * (a[1] + (b[1] - a[1]) * m), A * (a[2] + (b[2] - a[2]) * m)];
}
/** Punto global deformado (x, z del pórtico) del eje de la barra en s, con un desplazamiento extra `off` según la normal. */
function puntoDef(B, s, off = 0, out = new THREE.Vector3(), zf = 0) {
  const [u, v, th] = campo(B.nombre, s), phi = Math.atan(th);
  const nx = -Math.sin(phi), ny = Math.cos(phi);           // normal local girada
  const lx = s + u + off * nx, ly = v + off * ny;
  return out.set(B.xi + lx * B.c - ly * B.s - X0, B.zi + lx * B.s + ly * B.c, zf);
}
function actualizarBarra(B) {
  const pos = B.geo.attributes.position.array, colr = B.geo.attributes.color.array, cont = B.cont, n = cont.length;
  for (let k = 0; k <= NSEG; k++) {
    const s = B.L * k / NSEG, [u, v, th] = campo(B.nombre, s), phi = Math.atan(th), r = B.ring[k];
    r.x = s + u; r.y = v; r.c = Math.cos(phi); r.s = Math.sin(phi);
  }
  let p = 0;
  const put = (k, y, z) => {
    const r = B.ring[k], c = B.rcol[k];
    pos[p] = r.x - y * r.s; pos[p + 1] = r.y + y * r.c; pos[p + 2] = z;
    colr[p] = c.r; colr[p + 1] = c.g; colr[p + 2] = c.b; p += 3;
  };
  for (let e = 0; e < n; e++) {
    const [ya, za] = cont[e], [yb, zb] = cont[(e + 1) % n];
    for (let k = 0; k < NSEG; k++) {
      put(k, ya, za); put(k, yb, zb); put(k + 1, yb, zb);
      put(k, ya, za); put(k + 1, yb, zb); put(k + 1, ya, za);
    }
  }
  for (const [k, sgn] of [[0, -1], [NSEG, 1]]) {
    for (const t of B.tris) {
      const [a, b, c] = t.map(i => cont[i]);
      const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const o = cr * sgn > 0 ? [a, b, c] : [a, c, b];
      for (const q of o) put(k, q[0], q[1]);
    }
  }
  B.geo.attributes.position.needsUpdate = true; B.geo.attributes.color.needsUpdate = true;
  B.geo.computeVertexNormals(); B.geo.computeBoundingSphere();
}
function coloresBarra(B) {
  const sig = st.vista === 'esfuerzos' && st.esf === 'sig' && st.to;
  const base = B.fam === 'hormigon' ? COL.horm : COL.acero;
  for (let k = 0; k <= NSEG; k++) {
    if (sig && B.sec.acero) colorUtil(S.esfuerzos(st.to.barras[B.nombre], B.L * k / NSEG).util, B.rcol[k]);
    else B.rcol[k].copy(sig ? COL.g600 : base);
  }
}

// ---------------------------------------------------------------- pórticos de la nave
const FR = [];                                           // por pórtico: grupo, materiales, mallas
const geoZapata = new THREE.BoxGeometry(1.3, 0.7, 1.3).translate(0, 0.35, 0);
const geoPlaca = new THREE.BoxGeometry(0.6, 0.04, 0.6).translate(0, 0.02, 0);
const triangulo = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.26, -0.34), new THREE.Vector2(-0.26, -0.34)]);
const geoRotula = new THREE.ExtrudeGeometry(triangulo, { depth: 0.36, bevelEnabled: false }).translate(0, 0, -0.18);
for (const B of Object.values(BAR)) geometriaBarra(B);
NAVE.forEach((zf, k) => {
  const g = new THREE.Group(); g.position.z = zf;
  const mats = {
    barra: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.62, metalness: 0.18 }),
    zapata: new THREE.MeshStandardMaterial({ color: COL.zapata, roughness: 0.95, metalness: 0 }),
    apoyo: new THREE.MeshStandardMaterial({ color: COL.acero, roughness: 0.6, metalness: 0.2 }),
  };
  const F = { g, zf, mats, barras: [], zapatas: [], apoyos: [] };
  for (const B of Object.values(BAR)) {
    const m = new THREE.Mesh(B.geo, mats.barra);
    m.position.copy(V3(B.xi, B.zi)); m.rotation.z = B.ang; m.userData = { B, k };
    B.meshes[k] = m; F.barras.push(m); g.add(m);
  }
  for (const [n, r] of Object.entries(S.APOYOS)) {
    const [x] = S.NODOS[n], rot = !r[2], top = rot ? -0.34 : 0;
    const z = new THREE.Mesh(geoZapata, mats.zapata); z.position.copy(V3(x, top - 0.7)); z.userData.top = top - 0.7;
    const a = new THREE.Mesh(rot ? geoRotula : geoPlaca, mats.apoyo); a.position.copy(V3(x, rot ? 0 : 0));
    F.zapatas.push(z); F.apoyos.push(a); g.add(z, a);
  }
  FR.push(F); scene.add(g);
});
function opacidad(mat, o) {
  mat.opacity = o; const t = o < 0.999;
  if (mat.transparent !== t) { mat.transparent = t; mat.depthWrite = !t; mat.needsUpdate = true; }
}

// ---------------------------------------------------------------- elementos ilustrativos: correas, atado y losa
const ILU = { correas: [], losa: null, mat: new THREE.MeshStandardMaterial({ color: COL.correa, roughness: 0.7, metalness: 0.15 }) };
const LNAVE = NAVE[NAVE.length - 1] - NAVE[0];
{
  const sitios = [];
  for (const nom of ['2-3', '3-4', '4-10', '10-11']) for (const f of [0, 0.25, 0.5, 0.75]) sitios.push([nom, f, 'cub']);
  sitios.push(['10-11', 1, 'cub']);
  for (const [nom, f] of [['9-7', 0], ['7-5', 0], ['7-5', 1], ['5-14', 1], ['14-13', 1]]) sitios.push([nom, f, 'forj']);
  const gCub = new THREE.BoxGeometry(0.07, 0.16, LNAVE), gForj = new THREE.BoxGeometry(0.1, 0.2, LNAVE);
  for (const [nom, f, tipo] of sitios) {
    const B = BAR[nom], m = new THREE.Mesh(tipo === 'cub' ? gCub : gForj, ILU.mat);
    m.rotation.z = tipo === 'cub' ? B.ang : 0;
    ILU.correas.push({ B, s: f * B.L, tipo, m }); scene.add(m);
  }
  const ancho = 2 * (S.P.L2 + S.P.vol);
  ILU.matLosa = new THREE.MeshStandardMaterial({ color: COL.losa, roughness: 0.9, metalness: 0, transparent: true, opacity: 0.55, depthWrite: false });
  ILU.losa = new THREE.Mesh(new THREE.BoxGeometry(ancho, 0.12, LNAVE), ILU.matLosa);
  ILU.losa.position.set(0, S.P.h + 0.1 + 0.06, 0); scene.add(ILU.losa);
}
function actualizarCorreas() {
  const p = new THREE.Vector3();
  for (const c of ILU.correas) {
    const off = c.tipo === 'cub' ? BAR[c.B.nombre].sec.h / 2 + 0.08 : 0;
    puntoDef(c.B, c.s, off, p); c.m.position.set(p.x, p.y, 0);
  }
}

// ---------------------------------------------------------------- geometría sin deformar (referencia)
const refGeo = new THREE.BufferGeometry().setFromPoints(Object.values(BAR).flatMap(B => [V3(B.xi, B.zi), V3(B.xj, B.zj)]));
const refLin = new THREE.LineSegments(refGeo, new THREE.LineDashedMaterial({ color: COL.ref, dashSize: 0.25, gapSize: 0.18, transparent: true, opacity: 0.9 }));
refLin.computeLineDistances(); refLin.visible = false; scene.add(refLin);

// ---------------------------------------------------------------- etiquetas
/** CSS2DRenderer no hereda la visibilidad del grupo: se propaga a mano a las etiquetas. */
function visible(g, v) { g.visible = v; g.traverse(o => { if (o.isCSS2DObject) o.visible = v; }); }
function etiqueta(html, cls, pos, parent, abajo) {
  const d = document.createElement('div'), e = document.createElement('div');
  e.className = 'lbl ' + (cls || ''); e.innerHTML = html; d.append(e);
  if (abajo) e.style.transform = 'translateY(calc(50% + 6px))';   // cuelga por debajo del punto
  const o = new CSS2DObject(d); o.position.copy(pos); (parent || scene).add(o); return o;
}
const gNudos = new THREE.Group(); scene.add(gNudos);
for (const [n, [x, z]] of Object.entries(S.NODOS)) etiqueta(n, 'nd', V3(x, z).add(new THREE.Vector3(0.35, 0.35, 0)), gNudos);
visible(gNudos, false);

// ---------------------------------------------------------------- cotas del enunciado (pórtico central)
const gCotas = new THREE.Group(); gCotas.position.z = NAVE[NAVE.length - 1]; scene.add(gCotas);   // en el pórtico delantero: misma geometría, sin nada delante
{
  const { H, h, L1, L2, vol, zc, alfa } = S.P, seg = [], tic = 0.22;
  const cota = (x1, z1, x2, z2, txt, dx = 0, dz = 0) => {
    const a = V3(x1, z1), b = V3(x2, z2), d = b.clone().sub(a).normalize(), n = new THREE.Vector3(-d.y, d.x, 0).multiplyScalar(tic);
    seg.push(a, b, a.clone().add(n), a.clone().sub(n), b.clone().add(n), b.clone().sub(n));
    etiqueta(txt, 'ct', a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(dx, dz, 0)), gCotas);
  };
  cota(0, -1.1, L1, -1.1, 'L1 = 13,0 m'); cota(L1, -1.1, 2 * L1, -1.1, 'L1 = 13,0 m');
  cota(L1 - L2, -2.2, L1, -2.2, 'L2 = 4,30 m'); cota(L1, -2.2, L1 + L2, -2.2, 'L2 = 4,30 m');
  cota(-1.4, 0, -1.4, H, 'H = 6,6 m', -0.2); cota(2 * L1 + 1.4, 0, 2 * L1 + 1.4, zc, '11,50 m', 0.2);
  cota(L1 + L2 + vol + 1.2, 0, L1 + L2 + vol + 1.2, h, 'h = 3,5 m', 0.2);
  cota(L1 - L2 - vol, h + 0.9, L1 - L2, h + 0.9, '1,0 m', 0, 0.35);
  // ángulo de los faldones en el nudo 2
  const c2 = V3(0, H), r = 1.8, arc = [];
  for (let k = 0; k <= 16; k++) { const t = alfa * Math.PI / 180 * k / 16; arc.push(c2.clone().add(new THREE.Vector3(r * Math.cos(t), r * Math.sin(t), 0))); }
  for (let k = 0; k < 16; k++) seg.push(arc[k], arc[k + 1]);
  seg.push(c2.clone(), c2.clone().add(new THREE.Vector3(r + 0.5, 0, 0)));
  etiqueta('α = 37°', 'ct', c2.clone().add(new THREE.Vector3(r + 0.9, 0.55, 0)), gCotas);
  const lc = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg),
    new THREE.LineBasicMaterial({ color: col('--gray-400'), transparent: true, opacity: 0.8, depthTest: false }));
  lc.renderOrder = 7; gCotas.add(lc);
}
let cotasVis = null;
function verCotas() {
  const t = st.montando ? (performance.now() - mont.t0) / 1000 : Infinity;
  const v = $('#cotas').checked && st.vista === 'deformada' && t >= 4.6;
  if (v !== cotasVis) { cotasVis = v; visible(gCotas, v); }
}

// ---------------------------------------------------------------- flechas de carga (pórtico central)
const K_CARGA = 0.06;                                    // m de flecha por kN/m de proyección horizontal
const CARGA = { g: new THREE.Group(), flechas: [], lineas: null, conos: null, labels: [] };
scene.add(CARGA.g);
const matCarga = new THREE.LineBasicMaterial({ color: COL.acento, transparent: true });
const matCono = new THREE.MeshBasicMaterial({ color: COL.acento, transparent: true });
const geoCono = new THREE.ConeGeometry(0.075, 0.24, 10).rotateX(Math.PI).translate(0, 0.12, 0);   // punta en el origen, hacia abajo
function construirCargas() {
  CARGA.g.clear(); CARGA.flechas = []; CARGA.labels = []; CARGA.conos = CARGA.lineas = null;
  if (!st.caso) return;
  const pats = S.CASOS[st.caso].patrones;
  for (const B of Object.values(BAR)) {
    const q = (S.CARGADAS[B.fam] || []).filter(p => pats.includes(p)).reduce((a, p) => a + S.W_PROY[p], 0);
    if (!q) continue;
    const dx = Math.abs(B.L * B.c), n = Math.max(2, Math.round(dx / 0.7) + 1);
    for (let k = 0; k < n; k++) CARGA.flechas.push({ B, s: B.L * k / (n - 1), len: K_CARGA * q, q, borde: k === 0 || k === n - 1 });
  }
  const nf = CARGA.flechas.length;
  CARGA.lineas = new THREE.LineSegments(new THREE.BufferGeometry(), matCarga);
  CARGA.lineas.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nf * 4 * 3), 3));
  CARGA.conos = new THREE.InstancedMesh(geoCono, matCono, nf);
  CARGA.g.add(CARGA.lineas, CARGA.conos);
  // rótulos: uno por faldón izquierdo y derecho y otro en el forjado
  const rot = (nom, f, txt) => { const B = BAR[nom]; CARGA.labels.push({ B, s: f * B.L, o: etiqueta(txt, 'q', new THREE.Vector3(), CARGA.g) }); };
  const qc = pats.filter(p => p !== 'FORJADO').reduce((a, p) => a + S.W_PROY[p], 0);
  const nombre = { cm: 'Carga muerta', nieve: 'Nieve', forjado: 'Forjado', total: 'Cubierta' }[st.caso];
  if (qc) { rot('2-3', 0.5, `${nombre} · ${num(qc)} kN/m`); rot('4-10', 0.5, `${num(qc)} kN/m`); }
  if (pats.includes('FORJADO')) rot('7-5', 0.35, `Forjado · ${num(S.W_PROY.FORJADO)} kN/m`);
  CARGA.aparece = 0;
  tween(CARGA, 'aparece', 1, 450, easeOut);
}
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _sc = new THREE.Vector3();
function actualizarCargas() {
  if (!CARGA.conos) return;
  const pos = CARGA.lineas.geometry.attributes.position.array, a = CARGA.aparece ?? 1;
  const prev = {};
  CARGA.flechas.forEach((f, k) => {
    puntoDef(f.B, f.s, f.B.sec.h / 2 + 0.04, _p);
    const L = f.len * a, top = _p.y + L;
    pos.set([_p.x, _p.y + 0.2 * a, 0, _p.x, top, 0], k * 12);
    // tramo de la envolvente hasta la flecha anterior de la misma barra
    const pr = prev[f.B.nombre];
    if (pr) pos.set([pr[0], pr[1], 0, _p.x, top, 0], k * 12 + 6); else pos.set([_p.x, top, 0, _p.x, top, 0], k * 12 + 6);
    prev[f.B.nombre] = [_p.x, top];
    _sc.set(a, a, a); _m.compose(_p, _q, _sc); CARGA.conos.setMatrixAt(k, _m);
  });
  CARGA.lineas.geometry.attributes.position.needsUpdate = true; CARGA.lineas.geometry.computeBoundingSphere();
  CARGA.conos.instanceMatrix.needsUpdate = true; CARGA.conos.computeBoundingSphere();
  for (const l of CARGA.labels) { puntoDef(l.B, l.s, 0, _p); l.o.position.set(_p.x, _p.y + CARGA.flechas.find(f => f.B === l.B).len + 0.55, 0); }
  matCarga.opacity = matCono.opacity = a;
}

// ---------------------------------------------------------------- reacciones (pórtico central)
const REAC = { g: new THREE.Group() }; REAC.g.visible = false; scene.add(REAC.g);
const matReac = new THREE.LineBasicMaterial({ color: COL.terciario, depthTest: false, transparent: true });
const matReacC = new THREE.MeshBasicMaterial({ color: COL.terciario, depthTest: false, transparent: true });
function flecha(desde, hasta, g) {
  const d = hasta.clone().sub(desde), L = d.length(); if (L < 1e-6) return;
  const head = 0.42, dir = d.clone().normalize();
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([desde, hasta.clone().addScaledVector(dir, -head)]), matReac);
  const c = new THREE.Mesh(new THREE.ConeGeometry(0.14, head, 14).translate(0, -head / 2, 0), matReacC);
  c.position.copy(hasta); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().negate());
  line.renderOrder = c.renderOrder = 10; g.add(line, c);
}
function arco(centro, M, g) {
  const r = 0.8, a0 = -Math.PI * 0.15, sweep = Math.PI * 1.35, sg = Math.sign(M), pts = [];
  for (let k = 0; k <= 40; k++) { const a = a0 + sg * sweep * k / 40; pts.push(new THREE.Vector3(centro.x + r * Math.cos(a), centro.y + r * Math.sin(a), 0)); }
  const fin = pts.pop(), prev = pts[pts.length - 1];
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), matReac); line.renderOrder = 10; g.add(line);
  const dir = fin.clone().sub(prev).normalize(), head = 0.38;
  const c = new THREE.Mesh(new THREE.ConeGeometry(0.13, head, 14).translate(0, -head / 2, 0), matReacC);
  c.position.copy(prev.clone().addScaledVector(dir, head)); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().negate());
  c.renderOrder = 10; g.add(c);
}
function construirReacciones() {
  REAC.g.clear();
  if (!st.caso) return;
  const R = resultado(st.perf, st.caso).R, rzMax = Math.max(...Object.values(R).map(r => Math.abs(r[1])), 1e-9);
  for (const [n, [rx, rz, m]] of Object.entries(R)) {
    const [x, z] = S.NODOS[n], P = V3(x, z), Lz = 1.3 + 2.6 * Math.abs(rz) / rzMax;
    const lineas = [];
    if (Math.abs(rz) > 0.005) { flecha(P.clone().add(new THREE.Vector3(0, -Math.sign(rz) * Lz, 0)), P, REAC.g); lineas.push(`Rz ${num(rz)} kN`); }
    if (Math.abs(rx) > 0.005) { const Lx = 1.1 + 1.2 * Math.min(1, Math.abs(rx) / 60); flecha(P.clone().add(new THREE.Vector3(-Math.sign(rx) * Lx, 0.0, 0)), P, REAC.g); lineas.push(`Rx ${num(rx)} kN`); }
    if (Math.abs(m) > 0.005) { arco(P, m, REAC.g); lineas.push(`M ${num(m)} kN·m`); }
    if (!lineas.length) lineas.push('≈ 0');
    if (estrecho()) etiqueta(n, 'r', P.clone().add(new THREE.Vector3(0, -Lz - 0.1, 0)), REAC.g, true);   // móvil: tabla en la leyenda
    else etiqueta(`<span>Nudo ${n}</span><br>${lineas.join('<br>')}`, 'r', P.clone().add(new THREE.Vector3(0, -Lz - 0.1, 0)), REAC.g, true);
  }
}

// ---------------------------------------------------------------- diagramas N, V, M (pórtico central)
const DIAG = { g: new THREE.Group() }; DIAG.g.visible = false; scene.add(DIAG.g);
const matRelleno = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
const matContorno = new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true });
function construirDiagramas() {
  DIAG.g.clear();
  if (!st.caso || st.esf === 'sig') return;
  const res = resultado(st.perf, st.caso), key = st.esf;
  let vmax = 0; for (const m of Object.values(res.m)) vmax = Math.max(vmax, m[key + 'max']);
  if (vmax < 1e-6) return;
  const k = 1.7 / vmax, signo = key === 'M' ? -1 : 1;    // M del lado de la fibra traccionada (−y local)
  const tri = [], triC = [], lin = [], linC = [], usados = [];
  const cPos = COL.terciario, cNeg = COL.acento;
  for (const B of Object.values(BAR)) {
    const br = res.barras[B.nombre], m = res.m[B.nombre];
    // muestras con los cruces por cero insertados
    const xs = [], vs = [];
    for (let i = 0; i < m.x.length; i += 4) {
      if (i) { const v0 = vs[vs.length - 1], v1 = m[key][i]; if (v0 * v1 < 0) { const x0 = xs[xs.length - 1], x1 = m.x[i]; xs.push(x0 + (x1 - x0) * v0 / (v0 - v1)); vs.push(0); } }
      xs.push(m.x[i]); vs.push(m[key][i]);
    }
    const ax = s => V3(B.xi + s * B.c, B.zi + s * B.s), nrm = new THREE.Vector3(-B.s, B.c, 0);
    const tip = (s, v) => ax(s).addScaledVector(nrm, signo * k * v);
    for (let i = 0; i + 1 < xs.length; i++) {
      const a0 = ax(xs[i]), a1 = ax(xs[i + 1]), t0 = tip(xs[i], vs[i]), t1 = tip(xs[i + 1], vs[i + 1]);
      const c = (vs[i] + vs[i + 1]) >= 0 ? cPos : cNeg;
      for (const p of [a0, t0, t1, a0, t1, a1]) { tri.push(p.x, p.y, p.z); triC.push(c.r, c.g, c.b); }
      for (const p of [t0, t1]) { lin.push(p.x, p.y, p.z); linC.push(c.r, c.g, c.b); }
      if (i % 3 === 0 && Math.abs(vs[i]) > 0.02 * vmax) { for (const p of [a0, t0]) { lin.push(p.x, p.y, p.z); linC.push(c.r, c.g, c.b); } }
    }
    // rótulos: extremos (algo hacia dentro, como en el informe) y máximo interior
    const n_ = m.x.length - 1, aIn = Math.max(1, Math.round(0.18 * n_)), sitios = [[0, aIn], [n_, n_ - aIn]];
    // extremo relativo interior (para M, donde V = 0), como en el informe
    const a = m[key]; let km = -1;
    for (let i = 2; i < n_ - 1; i++) if ((a[i] - a[i - 1]) * (a[i + 1] - a[i]) < 0 && (km < 0 || Math.abs(a[i]) > Math.abs(a[km]))) km = i;
    if (km > 0) sitios.push([km, km]);
    for (const [kv, kp] of sitios) {
      const v = m[key][kv]; if (Math.abs(v) < (estrecho() ? 0.45 : 0.1) * vmax) continue;   // menos rótulos en móvil
      const p = tip(m.x[kp], m[key][kp]).addScaledVector(nrm, signo * Math.sign(m[key][kp] || 1) * 0.3);
      const txt = num(v);                                               // evita rótulos repetidos o solapados
      if (usados.some(q => q.p.distanceTo(p) < (q.txt === txt ? 1.6 : 0.5))) continue;
      usados.push({ p, txt }); etiqueta(txt, 'd', p, DIAG.g);
    }
  }
  const gt = new THREE.BufferGeometry();
  gt.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); gt.setAttribute('color', new THREE.Float32BufferAttribute(triC, 3));
  const gl = new THREE.BufferGeometry();
  gl.setAttribute('position', new THREE.Float32BufferAttribute(lin, 3)); gl.setAttribute('color', new THREE.Float32BufferAttribute(linC, 3));
  const mt = new THREE.Mesh(gt, matRelleno), ml = new THREE.LineSegments(gl, matContorno);
  mt.renderOrder = 8; ml.renderOrder = 9; DIAG.g.add(mt, ml);
}
const gUtil = new THREE.Group(); scene.add(gUtil);       // rótulos de σ/fy máximo por barra
function construirUtil() {
  gUtil.clear();
  if (!(st.vista === 'esfuerzos' && st.esf === 'sig' && st.caso)) return;
  const res = resultado(st.perf, st.caso);
  for (const B of Object.values(BAR)) {
    if (!B.sec.acero) continue;
    const m = res.m[B.nombre], k = m.sig.indexOf(Math.max(...m.sig)), s = m.x[k];
    const p = V3(B.xi + s * B.c, B.zi + s * B.s).add(new THREE.Vector3(-B.s, B.c, 0).multiplyScalar(B.sec.h / 2 + 0.45));
    etiqueta(num(m.sigmax / S.FY, 2), 'd', p, gUtil);
  }
}

// ---------------------------------------------------------------- tweens y cámara
const TW = [];
function tween(obj, key, to, dur, ease = easeOut, onDone) {
  for (let i = TW.length - 1; i >= 0; i--) if (TW[i].obj === obj && TW[i].key === key) TW.splice(i, 1);
  if (REDUCED || dur <= 0) { obj[key] = to; st.sucio = true; onDone && onDone(); return; }
  TW.push({ obj, key, from: obj[key], to, t0: performance.now(), dur, ease, onDone });
}
function pasoTweens(now) {
  for (let i = TW.length - 1; i >= 0; i--) {
    const t = TW[i], p = clamp((now - t.t0) / t.dur, 0, 1);
    t.obj[t.key] = t.from + (t.to - t.from) * t.ease(p); st.sucio = true;
    if (p >= 1) { TW.splice(i, 1); t.onDone && t.onDone(); }
  }
}
const OBJ = new THREE.Vector3(-2.5, 4.6, 0);
const VISTAS = {
  iso: [new THREE.Vector3(-35.5, 21, 41), OBJ], frontal: [new THREE.Vector3(0, 5, 54), new THREE.Vector3(0, 4.6, 0)],
  lateral: [new THREE.Vector3(48, 8, 0.01), OBJ], planta: [new THREE.Vector3(0, 58, 0.01), new THREE.Vector3(0, 0, 0)],
};
/** Aleja la cámara en pantallas estrechas para que quepa la nave entera. */
function ajustada(p, o, ref = 1.0) { const f = clamp(ref / camera.aspect, 1, 2.3); return o.clone().addScaledVector(p.clone().sub(o), f); }
const camT = { t: 1, p0: new THREE.Vector3(), p1: new THREE.Vector3(), o0: new THREE.Vector3(), o1: new THREE.Vector3() };
function irA(nombre, dur = 900) {
  const [p, o] = VISTAS[nombre];
  camT.p0.copy(camera.position); camT.o0.copy(controls.target); camT.p1.copy(ajustada(p, o, nombre === 'iso' ? 1.7 : 1.25)); camT.o1.copy(o);
  camT.t = 0; camT.activo = true; tween(camT, 't', 1, dur, easeInOut);
  $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === nombre));
}
function pasoCamara() {
  if (!camT.activo) return;
  camera.position.lerpVectors(camT.p0, camT.p1, camT.t); controls.target.lerpVectors(camT.o0, camT.o1, camT.t);
  if (camT.t >= 1) camT.activo = false;
}
controls.addEventListener('start', () => { const i = TW.findIndex(t => t.obj === camT); if (i >= 0) TW.splice(i, 1); camT.t = 1; camT.activo = false;
  $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', 'false')); });

// ---------------------------------------------------------------- montaje paso a paso
const PASOS = [
  [0.0, '01', 'Cimentación y apoyos'], [1.1, '02', 'Pilares'], [2.55, '03', 'Forjado'], [3.55, '04', 'Faldones de cubierta'],
  [4.95, '05', 'Resto de pórticos, cada 5 m'], [7.05, '06', 'Correas, atado y losa (ilustrativos)'],
];
const FIN = 9.0;
const CRECE = {   // [inicio, duración, crece desde el nudo j]
  '1-2': [1.1, .9, 0], '11-12': [1.2, .9, 1], '5-6': [1.3, .7, 1], '4-5': [1.85, .7, 1], '7-8': [1.4, .8, 1], '14-15': [1.45, .8, 1],
  '7-5': [2.55, .6, 1], '5-14': [2.55, .6, 0], '9-7': [2.95, .45, 1], '14-13': [2.95, .45, 0],
  '2-3': [3.55, 1.1, 0], '3-4': [3.55, 1.1, 1], '4-10': [3.55, 1.1, 0], '10-11': [3.55, 1.1, 1],
};
const ORDEN_FR = { 2: 4.95, 4: 4.95, 1: 5.55, 5: 5.55, 0: 6.15, 6: 6.15 };
const CAM0 = [new THREE.Vector3(-8, 5.5, 25), new THREE.Vector3(0, 4.2, 0)];
const mont = { t0: 0, paso: -1 };
function aplicarMontaje(t) {
  const F = FR[CEN];
  F.zapatas.forEach((z, k) => { const p = easeOut(clamp((t - 0.1 - 0.12 * k) / 0.6, 0, 1)); z.scale.y = Math.max(p, 1e-3); z.visible = p > 0;
    F.apoyos[k].visible = p > 0.5; F.apoyos[k].scale.setScalar(Math.max(easeOut(clamp((t - 0.5 - 0.12 * k) / 0.5, 0, 1)), 1e-3)); });
  for (const B of Object.values(BAR)) {
    const [t0, d, desdeJ] = CRECE[B.nombre], p = easeOut(clamp((t - t0) / d, 0, 1)), m = B.meshes[CEN];
    m.visible = p > 0; m.scale.x = Math.max(p, 1e-3);
    const P = V3(B.xi, B.zi); if (desdeJ) P.add(new THREE.Vector3(B.c, B.s, 0).multiplyScalar((1 - p) * B.L));
    m.position.copy(P);
  }
  FR.forEach((Fk, k) => {
    if (k === CEN) return;
    const p = easeOut(clamp((t - ORDEN_FR[k]) / 0.9, 0, 1));
    Fk.g.visible = p > 0; Fk.g.position.y = 1.4 * (1 - p);
    for (const m of Object.values(Fk.mats)) opacidad(m, p);
  });
  ILU.correas.forEach((c, k) => { const p = easeOut(clamp((t - 7.05 - 0.04 * k) / 1.2, 0, 1)); c.m.visible = p > 0; c.m.scale.z = Math.max(p, 1e-3); });
  const pl = easeOut(clamp((t - 7.6) / 1.0, 0, 1)); ILU.losa.visible = pl > 0; ILU.matLosa.opacity = 0.55 * pl;
  // cámara: de cerca del pórtico central a la vista isométrica de toda la nave
  const pc = easeInOut(clamp(t / FIN, 0, 1));
  camera.position.lerpVectors(ajustada(...CAM0, 1.5), ajustada(...VISTAS.iso, 1.7), pc); controls.target.lerpVectors(CAM0[1], VISTAS.iso[1], pc);
  let k = 0; while (k + 1 < PASOS.length && t >= PASOS[k + 1][0]) k++;
  verCotas();
  if (k !== mont.paso) { mont.paso = k; $('#mpaso').innerHTML = `<b>${PASOS[k][1]}</b>${PASOS[k][2]}`; }
}
function iniciarMontaje() {
  if (st.caso) seleccionarCaso(null, true);
  st.vista = 'deformada'; reflejarBotones();
  st.montando = true; mont.paso = -1; controls.enabled = false;
  $('#panel').classList.add('is-busy'); $('#mbtn').textContent = 'Saltar';
  $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', 'false'));
  mont.t0 = performance.now();
  if (REDUCED) terminarMontaje(); else aplicarMontaje(0);
}
function terminarMontaje() {
  aplicarMontaje(FIN + 1);
  st.montando = false; controls.enabled = true; verCotas();
  $('#panel').classList.remove('is-busy'); $('#mbtn').textContent = 'Repetir montaje';
  $('#mpaso').innerHTML = '<b>●</b>Pórtico central calculado · el resto, ilustrativo';
  $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === 'iso'));
}
$('#mbtn').addEventListener('click', () => st.montando ? terminarMontaje() : iniciarMontaje());

// ---------------------------------------------------------------- interacción y estado
// Amplificación única para todos los casos (no se reajusta al cambiar de carga, para que las deformadas sean comparables)
const AMP_MAX = 150, LMAX = Math.log10(AMP_MAX);
const ampDe = v => Math.max(1, Math.round(Math.pow(10, LMAX * v / 100)));          // deslizador logarítmico ×1–×150
const sliderDe = a => clamp(Math.round(100 * Math.log10(Math.max(a, 1)) / LMAX), 0, 100);
function ampObjetivo() { return st.caso && st.vista !== 'esfuerzos' ? st.amp : 0; }

function seleccionarCaso(caso, instant) {
  const nuevo = caso ? resultado(st.perf, caso) : null;
  // se parte de lo que se ve ahora (si había una transición en curso, desde su estado final) hacia el caso nuevo
  st.from = st.to; st.to = nuevo; st.caso = caso;
  st.mix = 0; tween(st, 'mix', 1, instant ? 0 : 1300, easeOut, () => { st.from = null; });
  tween(st, 'ampNow', ampObjetivo(), instant ? 0 : (caso ? 500 : 900), easeOut);
  construirCargas(); refrescar();
}
function seleccionarPerfiles(perf) {
  if (perf === st.perf) return;
  const prev = st.caso ? resultado(st.perf, st.caso) : null;
  st.perf = perf;
  for (const B of Object.values(BAR)) if (B.fam === 'cub' || B.fam === 'col_ext') {
    const old = B.geo; geometriaBarra(B); B.meshes.forEach(m => m.geometry = B.geo); old.dispose();
  }
  if (st.caso) { st.from = prev; st.to = resultado(perf, st.caso); st.mix = 0; tween(st, 'mix', 1, 1100, easeOut, () => { st.from = null; }); }
  construirCargas(); refrescar();
}
function seleccionarVista(v) {
  if (v !== 'deformada' && !st.caso) { st.vista = v; seleccionarCaso('total'); }
  st.vista = v;
  tween(st, 'ampNow', ampObjetivo(), 600, easeOut);
  if ((v === 'reacciones' || (v === 'esfuerzos' && st.esf !== 'sig')) && !camT.activo && camera.position.distanceTo(ajustada(...VISTAS.frontal, 1.25)) > 25) irA('frontal');
  refrescar();
}
function reflejarBotones() {
  $$('[data-caso]').forEach(b => b.setAttribute('aria-pressed', b.dataset.caso === st.caso));
  $$('[data-perf]').forEach(b => b.setAttribute('aria-pressed', b.dataset.perf === st.perf));
  $$('[data-vista]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vista === st.vista));
  $$('[data-esf]').forEach(b => b.setAttribute('aria-pressed', b.dataset.esf === st.esf));
  $('#esf').hidden = st.vista !== 'esfuerzos';
  const bloq = st.vista === 'esfuerzos';                 // en esfuerzos se dibuja la geometría sin deformar
  $('#amp').disabled = bloq; $('#amp-grp').classList.toggle('is-off', bloq);
  $('#amp').title = bloq ? 'Los diagramas se dibujan sobre la geometría sin deformar' : '';
  $('#amp-val').textContent = '×' + st.amp;
}
/** Recalcula todo lo que depende del estado (salvo la deformada, que se anima en el bucle). */
function refrescar() {
  reflejarBotones();
  const fantasma = st.caso && (st.vista === 'reacciones' || (st.vista === 'esfuerzos' && st.esf !== 'sig'));
  if (!st.montando) FR.forEach((F, k) => { if (k !== CEN) for (const m of Object.values(F.mats)) opacidad(m, fantasma ? 0.06 : 1); });
  opacidad(ILU.mat, fantasma ? 0.04 : 1);
  if (!st.montando) ILU.matLosa.opacity = st.caso ? (fantasma ? 0.04 : 0.18) : 0.55;
  construirReacciones(); construirDiagramas(); construirUtil(); verCotas();
  visible(CARGA.g, !!st.caso && st.vista !== 'esfuerzos');
  visible(REAC.g, !!st.caso && st.vista === 'reacciones');
  visible(DIAG.g, !!st.caso && st.vista === 'esfuerzos');
  for (const B of Object.values(BAR)) coloresBarra(B);
  st.sucio = true;
  leyenda(); lectura();
}
$$('[data-caso]').forEach(b => b.addEventListener('click', () => seleccionarCaso(st.caso === b.dataset.caso ? null : b.dataset.caso)));
$$('[data-perf]').forEach(b => b.addEventListener('click', () => seleccionarPerfiles(b.dataset.perf)));
$$('[data-vista]').forEach(b => b.addEventListener('click', () => seleccionarVista(b.dataset.vista)));
$$('[data-esf]').forEach(b => b.addEventListener('click', () => { st.esf = b.dataset.esf; seleccionarVista('esfuerzos'); }));
$$('[data-view]').forEach(b => b.addEventListener('click', () => { if (!st.montando) irA(b.dataset.view); }));
$('#amp').addEventListener('input', e => {
  if (st.vista === 'esfuerzos') return;
  st.amp = ampDe(+e.target.value); $('#amp-val').textContent = '×' + st.amp;
  const i = TW.findIndex(t => t.obj === st && t.key === 'ampNow'); if (i >= 0) TW.splice(i, 1);
  st.ampNow = ampObjetivo(); st.sucio = true; leyenda();
});
$('#nudos').addEventListener('change', e => visible(gNudos, e.target.checked));
$('#cotas').addEventListener('change', verCotas);

// ---------------------------------------------------------------- leyenda y lecturas
function leyenda() {
  const el = $('#legend');
  if (!st.caso) { el.hidden = true; return; }
  el.hidden = false;
  const sw = (c, b, t) => `<div class="sw"><i style="background:${c};border-color:${b}"></i>${t}</div>`;
  if (st.vista === 'deformada') {
    el.innerHTML = `<div class="t">Deformada ×${st.amp} · ${S.CASOS[st.caso].nombre.toLowerCase()}</div>`
      + sw('transparent', 'var(--gray-500)', 'geometría sin deformar (pórtico central)')
      + sw('var(--accent)', 'var(--accent)', 'carga por m de proyección horizontal')
      + `<div class="n">Hermite (flexión) + axil lineal entre los desplazamientos nodales; todos los pórticos son iguales al central.</div>`;
  } else if (st.vista === 'reacciones') {
    el.innerHTML = `<div class="t">Reacciones · ${S.CASOS[st.caso].nombre.toLowerCase()}</div>`
      + sw('var(--tertiary)', 'var(--tertiary)', 'Rx, Rz en kN · M en kN·m')
      + `<div class="n">Rx + hacia +X, Rz + hacia arriba, M + antihorario (RY de SAP2000: signo contrario).</div>`;
  } else if (st.esf === 'sig') {
    el.innerHTML = `<div class="t">σ/fy por Navier · |N|/A + |M|/Wel</div><canvas width="256" height="1"></canvas>
      <div class="ticks"><span>0</span><span>0,25</span><span>0,5</span><span>0,75</span><span>1</span></div>
      <div class="n">fy = 355 MPa. Hormigón 25×25 en gris: no se comprueba.</div>`;
    const ctx = el.querySelector('canvas').getContext('2d'), img = ctx.createImageData(256, 1), c = new THREE.Color();
    for (let i = 0; i < 256; i++) { colorUtil(i / 255, c); const [r, g, b] = c.clone().convertLinearToSRGB().toArray().map(v => Math.round(v * 255)); img.data.set([r, g, b, 255], i * 4); }
    ctx.putImageData(img, 0, 0);
  } else {
    const t = { N: ['Axil N [kN]', 'tracción (+)', 'compresión (−)'], V: ['Cortante V [kN]', 'V > 0', 'V < 0'],
      M: ['Flector M [kN·m]', 'M > 0', 'M < 0'] }[st.esf];
    el.innerHTML = `<div class="t">${t[0]} · ${S.CASOS[st.caso].nombre.toLowerCase()}</div>`
      + sw('var(--tertiary-soft)', 'var(--tertiary)', t[1]) + sw('var(--accent-soft)', 'var(--accent)', t[2])
      + `<div class="n">${st.esf === 'M' ? 'Dibujado del lado de la fibra traccionada. ' : ''}Pórtico central; pasa el cursor por una barra para leer el valor.</div>`;
  }
}
function tablaReac() {
  const R = resultado(st.perf, st.caso).R;
  return `<table class="rt"><tr><th>Nudo</th><th>Rx</th><th>Rz</th><th>M</th></tr>${Object.keys(R).sort((a, b) => S.NODOS[a][0] - S.NODOS[b][0])
    .map(n => `<tr><td>${n}</td>${R[n].map(v => `<td>${num(v)}</td>`).join('')}</tr>`).join('')}</table>`;
}
function lectura() {
  const el = $('#lect');
  if (!st.caso) { el.innerHTML = '<span class="vacio">Elige una carga para ver la deformada, las reacciones y los esfuerzos.</span>'; return; }
  const r = resultado(st.perf, st.caso), u = r.u, sRz = Object.values(r.R).reduce((a, x) => a + x[1], 0);
  const otro = st.perf === 'final' ? 'inicial' : 'final', w3o = resultado(otro, st.caso).u[3][1];
  el.innerHTML = `<dt>Flecha del nudo 3</dt><dd>${num(u[3][1] * 1e3)} mm</dd>
    <dt>· con ${otro === 'inicial' ? 'IPE400' : 'IPE330'}</dt><dd>${num(w3o * 1e3)} mm (×${num(u[3][1] / w3o, 2)})</dd>
    <dt>Desplaz. horizontal nudo 2</dt><dd>${num(u[2][0] * 1e3)} mm</dd>
    <dt>Extremo del voladizo 9</dt><dd>${num(u[9][1] * 1e3, 2)} mm</dd>
    <dt>σmáx/fy (barra ${r.util.b || '—'})</dt><dd>${num(r.util.v, 3)}</dd>
    <dt>ΣRz = carga vertical</dt><dd>${num(sRz)} kN</dd>` + (st.vista === 'reacciones' && estrecho() ? tablaReac() : '');
}

// ---------------------------------------------------------------- sonda (valores al pasar el cursor)
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), tip = $('#tip');
function sonda(ev) {
  if (st.montando) { tip.style.display = 'none'; return; }
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const fantasma = st.caso && (st.vista === 'reacciones' || (st.vista === 'esfuerzos' && st.esf !== 'sig'));
  const objetivos = FR.flatMap((F, k) => fantasma && k !== CEN ? [] : F.barras);
  const hit = ray.intersectObjects(objetivos, false)[0];
  if (!hit) { tip.style.display = 'none'; return; }
  const B = hit.object.userData.B, loc = hit.object.worldToLocal(hit.point.clone());
  const s = clamp(loc.x - (campo(B.nombre, clamp(loc.x, 0, B.L))[0] || 0), 0, B.L);
  let html = `<b>Barra ${B.nombre}</b> · ${B.sec.nombre === 'H25x25' ? 'hormigón 25×25' : B.sec.nombre}<br>x = ${num(s, 2)} m de ${num(B.L, 2)} m`;
  if (st.caso) {
    const br = resultado(st.perf, st.caso).barras[B.nombre], e = S.esfuerzos(br, s), d = S.deformada(br, s);
    html += `<br>N = ${num(e.N)} kN · V = ${num(e.V)} kN<br>M = ${num(e.M)} kN·m`
      + (e.util !== null ? `<br>σ = ${num(e.sig / 1e3)} MPa · σ/fy = ${num(e.util, 3)}` : '')
      + `<br>δ = ${num(Math.hypot(d[0], d[1]) * 1e3, 1)} mm`;
  }
  tip.innerHTML = html; tip.style.display = 'block';
  const x = ev.clientX - r.left, y = ev.clientY - r.top, w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = (x + w + 30 > r.width ? x - w - 28 : x) + 'px'; tip.style.top = (y + h + 30 > r.height ? y - h - 28 : y) + 'px';
}
renderer.domElement.addEventListener('pointermove', sonda);
renderer.domElement.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') sonda(e); });
renderer.domElement.addEventListener('pointerleave', () => tip.style.display = 'none');

// ---------------------------------------------------------------- bucle
function actualizarDeformada() {
  for (const B of Object.values(BAR)) actualizarBarra(B);
  actualizarCorreas(); actualizarCargas();
  refLin.visible = st.ampNow > 0 && !!(st.to || st.from) && st.vista !== 'esfuerzos';
}
function resize() {
  const w = vp.clientWidth, h = vp.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); labelR.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  if (resize.estrecho !== undefined && resize.estrecho !== estrecho() && st.caso) refrescar();   // rótulos según el ancho
  resize.estrecho = estrecho();
}
new ResizeObserver(resize).observe(vp); resize();
renderer.setAnimationLoop(now => {
  if (st.montando) { const t = Math.max(0, (now - mont.t0) / 1000); if (t >= FIN) terminarMontaje(); else aplicarMontaje(t); }
  pasoTweens(now); pasoCamara();
  if (st.sucio) { st.sucio = false; actualizarDeformada(); }
  controls.update(); renderer.render(scene, camera); labelR.render(scene, camera);
});

// ---------------------------------------------------------------- validación en vivo (página completa)
(function validacion() {
  const box = $('#validacion'); if (!box || !SAP) return;
  let dmax = 0, html = '';
  for (const [perf, tit] of [['inicial', 'Perfiles iniciales · IPE400'], ['final', 'Perfiles definitivos · IPE330']]) {
    const R = S.resolver(perf, 'total').R;
    let filas = '';
    for (const n of ['1', '6', '8', '12', '15']) {
      const js = [R[n][0], R[n][1], -R[n][2]], sap = SAP[perf].R[n];
      const d = Math.max(...js.map((v, k) => Math.abs(v - sap[k]))); dmax = Math.max(dmax, d);
      filas += `<tr><td>${n}</td>${js.map((v, k) => `<td>${num(v, 3)}</td><td>${num(sap[k], 3)}</td>`).join('')}<td class="ok">${d.toExponential(1).replace('.', ',')}</td></tr>`;
    }
    html += `<div class="tablewrap"><table><caption>${tit}</caption><thead><tr><th>Nudo</th><th>Rx JS</th><th>Rx SAP</th><th>Rz JS</th><th>Rz SAP</th><th>M JS</th><th>M SAP</th><th>|Δ|máx</th></tr></thead><tbody>${filas}</tbody></table></div>`;
  }
  box.innerHTML = html;
  $('#val-resumen').textContent = `Diferencia máxima en las reacciones: ${dmax.toExponential(1).replace('.', ',')} kN o kN·m (SAP2000 exporta los resultados con 6 decimales). Tolerancia exigida: 1·10⁻³.`;
})();

// ---------------------------------------------------------------- arranque
$('#loading').remove();
$('#amp').value = sliderDe(st.amp);
refrescar();
// el montaje empieza cuando el visor está a la vista (incrustado en un paso plegado del portfolio puede cargarse antes)
const q = new URLSearchParams(location.search);
iniciarMontaje(); mont.t0 = Infinity;                      // estado inicial congelado hasta que se vea
if (q.has('captura')) terminarMontaje();
else {
  const io = new IntersectionObserver(es => {
    if (es.some(e => e.isIntersecting) && st.montando && mont.t0 === Infinity) { mont.t0 = performance.now(); io.disconnect(); }
  }, { threshold: 0.35 });
  io.observe(vp);
  // por si el navegador no informa de la intersección: arranca al primer toque sobre el visor
  vp.addEventListener('pointerdown', () => { if (st.montando && mont.t0 === Infinity) mont.t0 = performance.now(); }, { once: true });
}
window.__visor = { st, seleccionarCaso, seleccionarVista, seleccionarPerfiles, irA, terminarMontaje, renderer, camera, controls };
