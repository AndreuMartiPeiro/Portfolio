/* solver.js — Pórtico plano de la estación de autobuses por el método de la rigidez (2D, Euler-Bernoulli, sin cortante).
 *
 * Traducción a JavaScript del programa en Python del trabajo: mismo modelo de barras que SAP2000 (15 nudos, 14 barras,
 * 45 grados de libertad, 32 libres), mismas cargas y mismo convenio de esfuerzos:
 *   · ejes globales X (horizontal) y Z (vertical); giros y momentos de reacción positivos en sentido antihorario
 *     (el RY de SAP2000 es positivo horario: tiene el signo contrario);
 *   · axil positivo de tracción; M(x) = −Mi + x·Vi + qy·x²/2 en ejes locales de la barra (i → j); V = dM/dx.
 * Funciona en el navegador (window.PORTICO) y en Node (module.exports) para las pruebas de tests/portico.test.js.
 */
(function (raiz, fabrica) {
  const api = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else raiz.PORTICO = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------------------------------------------------------------- datos del grupo (ya derivados)
  const ALFA = 37;                       // inclinación de los faldones [°]
  const P = {
    alfa: ALFA, H: 6.6, h: 3.5, L1: 13.0, L2: 4.3, vol: 1.0, b: 5.0,   // m
    cm: 1.5, nieve: 3.3, forjado: 7.5,                                 // kN/m²
  };
  P.zc = P.H + (P.L1 / 2) * Math.tan(ALFA * Math.PI / 180);           // cota de cumbrera ≈ 11,50 m
  const COS = Math.cos(ALFA * Math.PI / 180);
  // cargas lineales verticales por metro de barra (cubierta: sobre proyección horizontal × cos α)
  const W = { CM_CUB: P.cm * P.b * COS, NIEVE: P.nieve * P.b * COS, FORJADO: P.forjado * P.b };
  // las mismas por metro de proyección horizontal (lo que se rotula en las flechas)
  const W_PROY = { CM_CUB: P.cm * P.b, NIEVE: P.nieve * P.b, FORJADO: P.forjado * P.b };

  const E_ACERO = 2.1e8, E_HORM = 3.3e7, FY = 355e3;                    // kN/m²
  // A (cm²), Iy (cm⁴), Wel (cm³), h, b, tw, tf (mm) — catálogo de perfiles laminados europeos
  const IPE = {
    IPE200: [28.5, 1943, 194.3, 200, 100, 5.6, 8.5],
    IPE330: [62.6, 11770, 713.1, 330, 160, 7.5, 11.5],
    IPE400: [84.5, 23130, 1156, 400, 180, 8.6, 13.5],
  };
  function seccion(nombre) {
    if (nombre === 'H25x25') { const a = 0.25; return { nombre, A: a * a, I: a ** 4 / 12, W: a ** 3 / 6, h: a, bf: a, E: E_HORM, acero: false }; }
    const [A, I, Wel, h, b, tw, tf] = IPE[nombre];
    return { nombre, A: A * 1e-4, I: I * 1e-8, W: Wel * 1e-6, h: h / 1000, bf: b / 1000, tw: tw / 1000, tf: tf / 1000, E: E_ACERO, acero: true };
  }
  const PERFILES = {
    inicial: { cub: 'IPE400', col_ext: 'IPE400', forjado: 'IPE200', hormigon: 'H25x25' },
    final:   { cub: 'IPE330', col_ext: 'IPE330', forjado: 'IPE200', hormigon: 'H25x25' },
  };
  const CASOS = {
    cm:      { nombre: 'Carga muerta', patrones: ['CM_CUB'] },
    nieve:   { nombre: 'Nieve', patrones: ['NIEVE'] },
    forjado: { nombre: 'Forjado', patrones: ['FORJADO'] },
    total:   { nombre: 'Total', patrones: ['CM_CUB', 'NIEVE', 'FORJADO'] },
  };

  // ---------------------------------------------------------------- geometría
  const { H, h, L1, L2, vol, zc } = P;
  const NODOS = {
    1: [0, 0], 2: [0, H], 3: [L1 / 2, zc], 4: [L1, H], 5: [L1, h], 6: [L1, 0],
    7: [L1 - L2, h], 8: [L1 - L2, 0], 9: [L1 - L2 - vol, h], 10: [1.5 * L1, zc],
    11: [2 * L1, H], 12: [2 * L1, 0], 13: [L1 + L2 + vol, h], 14: [L1 + L2, h], 15: [L1 + L2, 0],
  };
  const BARRAS = [
    [1, 2, 'col_ext'], [11, 12, 'col_ext'],
    [2, 3, 'cub'], [3, 4, 'cub'], [4, 10, 'cub'], [10, 11, 'cub'],
    [4, 5, 'hormigon'], [5, 6, 'hormigon'], [7, 8, 'hormigon'], [14, 15, 'hormigon'],
    [9, 7, 'forjado'], [7, 5, 'forjado'], [5, 14, 'forjado'], [14, 13, 'forjado'],
  ].map(([i, j, fam]) => ({ nombre: i + '-' + j, i, j, fam }));
  // 1 = coaccionado [ux, uz, θ]: empotramientos en 1, 6 y 12; articulaciones en 8 y 15
  const APOYOS = { 1: [1, 1, 1], 6: [1, 1, 1], 12: [1, 1, 1], 8: [1, 1, 0], 15: [1, 1, 0] };
  const CARGADAS = { cub: ['CM_CUB', 'NIEVE'], forjado: ['FORJADO'] };
  const IDS = Object.keys(NODOS).map(Number).sort((a, b) => a - b);

  function kLocal(E, A, I, L) {
    const a = E * A / L, b = 12 * E * I / L ** 3, c = 6 * E * I / L ** 2, d = 4 * E * I / L, e = 2 * E * I / L;
    return [[a, 0, 0, -a, 0, 0], [0, b, c, 0, -b, c], [0, c, d, 0, -c, e],
            [-a, 0, 0, a, 0, 0], [0, -b, -c, 0, b, -c], [0, c, e, 0, -c, d]];
  }
  function matT(c, s) {
    const T = Array.from({ length: 6 }, () => new Array(6).fill(0));
    for (const o of [0, 3]) { T[o][o] = c; T[o][o + 1] = s; T[o + 1][o] = -s; T[o + 1][o + 1] = c; T[o + 2][o + 2] = 1; }
    return T;
  }
  const mulMV = (M, v) => M.map(f => f.reduce((s, x, k) => s + x * v[k], 0));
  const mulTtV = (T, v) => T[0].map((_, j) => T.reduce((s, f, k) => s + f[j] * v[k], 0));

  /** Eliminación de Gauss con pivotaje parcial (sistema pequeño y denso). */
  function resolverLineal(A, b) {
    const n = b.length, M = A.map((f, k) => f.slice().concat(b[k]));
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = c + 1; r < n; r++) {
        const f = M[r][c] / M[c][c]; if (!f) continue;
        for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
      }
    }
    const x = new Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
    return x;
  }

  /**
   * Resuelve el pórtico.
   * @param {string|object} perfiles 'inicial' | 'final' | {cub, col_ext, forjado, hormigon}
   * @param {string|string[]} caso   'cm' | 'nieve' | 'forjado' | 'total' o lista de patrones
   */
  function resolver(perfiles = 'final', caso = 'total') {
    const secs = typeof perfiles === 'string' ? PERFILES[perfiles] : perfiles;
    const patrones = Array.isArray(caso) ? caso : CASOS[caso].patrones;
    const idx = {}; IDS.forEach((n, k) => idx[n] = k);
    const N = 3 * IDS.length;
    const K = Array.from({ length: N }, () => new Array(N).fill(0)), F = new Array(N).fill(0);
    const info = {};
    for (const b of BARRAS) {
      const [xi, zi] = NODOS[b.i], [xj, zj] = NODOS[b.j];
      const L = Math.hypot(xj - xi, zj - zi), c = (xj - xi) / L, s = (zj - zi) / L;
      const sec = seccion(secs[b.fam]);
      const k = kLocal(sec.E, sec.A, sec.I, L), T = matT(c, s);
      const w = (CARGADAS[b.fam] || []).filter(p => patrones.includes(p)).reduce((a, p) => a + W[p], 0);
      const qx = -w * s, qy = -w * c;                  // carga vertical hacia abajo en ejes locales
      const f = [qx * L / 2, qy * L / 2, qy * L * L / 12, qx * L / 2, qy * L / 2, -qy * L * L / 12];
      const gd = [0, 1, 2].map(d => 3 * idx[b.i] + d).concat([0, 1, 2].map(d => 3 * idx[b.j] + d));
      // Ke = Tᵀ k T y Fe = Tᵀ f
      const kT = k.map(f_ => T[0].map((_, j) => f_.reduce((a, x, m) => a + x * T[m][j], 0)));
      for (let a = 0; a < 6; a++) {
        for (let bb = 0; bb < 6; bb++) { let v = 0; for (let m = 0; m < 6; m++) v += T[m][a] * kT[m][bb]; K[gd[a]][gd[bb]] += v; }
      }
      mulTtV(T, f).forEach((v, a) => F[gd[a]] += v);
      info[b.nombre] = { b, L, c, s, k, f, T, gd, sec, qx, qy, w };
    }
    const libres = new Array(N).fill(true);
    for (const [n, r] of Object.entries(APOYOS)) r.forEach((fijo, d) => { if (fijo) libres[3 * idx[n] + d] = false; });
    const L_ = [...Array(N).keys()].filter(k => libres[k]);
    const sol = resolverLineal(L_.map(a => L_.map(bb => K[a][bb])), L_.map(a => F[a]));
    const u = new Array(N).fill(0); L_.forEach((a, k) => u[a] = sol[k]);
    const Ru = mulMV(K, u).map((v, k) => v - F[k]);
    const res = { perfiles: secs, patrones, u: {}, R: {}, barras: {}, gdlLibres: L_.length, gdl: N };
    for (const n of IDS) res.u[n] = u.slice(3 * idx[n], 3 * idx[n] + 3);
    for (const n of Object.keys(APOYOS)) res.R[n] = Ru.slice(3 * idx[n], 3 * idx[n] + 3);
    for (const [nom, d] of Object.entries(info)) {
      const ul = mulMV(d.T, d.gd.map(g => u[g]));
      const kul = mulMV(d.k, ul), fe = kul.map((v, a) => v - d.f[a]);
      res.barras[nom] = { nombre: nom, i: d.b.i, j: d.b.j, fam: d.b.fam, L: d.L, c: d.c, s: d.s, sec: d.sec,
        qx: d.qx, qy: d.qy, w: d.w, ul, fe };
    }
    return res;
  }

  // ---------------------------------------------------------------- resultados a lo largo de la barra
  /** Esfuerzos en la abscisa local x (m) de la barra. */
  function esfuerzos(br, x) {
    const { fe, qx, qy, sec } = br;
    const Nx = -fe[0] - qx * x, Vx = fe[1] + qy * x, Mx = -fe[2] + x * fe[1] + qy * x * x / 2;
    const sig = Math.abs(Nx) / sec.A + Math.abs(Mx) / sec.W;
    return { N: Nx, V: Vx, M: Mx, sig, util: sec.acero ? sig / FY : null };
  }
  /** Muestra n+1 secciones equiespaciadas y devuelve máximos (como el informe: 201 secciones por barra). */
  function muestrear(br, n = 200) {
    const out = { x: [], N: [], V: [], M: [], sig: [] };
    for (let k = 0; k <= n; k++) {
      const x = br.L * k / n, e = esfuerzos(br, x);
      out.x.push(x); out.N.push(e.N); out.V.push(e.V); out.M.push(e.M); out.sig.push(e.sig);
    }
    const absMax = a => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    out.Nmax = absMax(out.N); out.Vmax = absMax(out.V); out.Mmax = absMax(out.M); out.sigmax = absMax(out.sig);
    return out;
  }
  /**
   * Deformada en ejes locales por interpolación de Hermite (flexión) y lineal (axil), como en el informe.
   * Devuelve [u(x), v(x), θ(x)] en m y rad: u a lo largo de la barra, v perpendicular (eje local y), θ = dv/dx.
   */
  function deformada(br, x) {
    const [u1, v1, t1, u2, v2, t2] = br.ul, L = br.L, t = x / L;
    const v = (1 - 3 * t * t + 2 * t ** 3) * v1 + L * (t - 2 * t * t + t ** 3) * t1
            + (3 * t * t - 2 * t ** 3) * v2 + L * (-t * t + t ** 3) * t2;
    const dv = ((-6 * t + 6 * t * t) * v1 + L * (1 - 4 * t + 3 * t * t) * t1
             + (6 * t - 6 * t * t) * v2 + L * (-2 * t + 3 * t * t) * t2) / L;
    return [u1 + t * (u2 - u1), v, dv];
  }
  /** Suma de cargas verticales del caso (kN), para la comprobación de equilibrio ΣRz. */
  function cargaTotal(caso = 'total') {
    const patrones = Array.isArray(caso) ? caso : CASOS[caso].patrones;
    let tot = 0;
    for (const b of BARRAS) {
      const w = (CARGADAS[b.fam] || []).filter(p => patrones.includes(p)).reduce((a, p) => a + W[p], 0);
      const [xi, zi] = NODOS[b.i], [xj, zj] = NODOS[b.j];
      tot += w * Math.hypot(xj - xi, zj - zi);
    }
    return tot;
  }

  return { P, W, W_PROY, FY, E_ACERO, E_HORM, NODOS, BARRAS, APOYOS, CARGADAS, PERFILES, CASOS,
    seccion, resolver, esfuerzos, muestrear, deformada, cargaTotal };
});
