/* Pruebas del solver del pórtico (portico/solver.js) frente a los resultados exportados de SAP2000.
 *
 *   node tests/portico.test.js
 *
 * Sin dependencias (node:assert). tests/portico-referencias.json contiene las reacciones, desplazamientos y esfuerzos
 * del caso TOTAL de los dos modelos de SAP2000 (perfiles iniciales y definitivos), extraídos del fichero de resultados
 * del trabajo. Convenio de SAP2000: RY positivo horario (el solver usa antihorario) y ejes locales 2-3 propios de cada
 * barra, por eso los cortantes y flectores se comparan en valor absoluto y los axiles con signo.
 * Tolerancias: reacciones 1e-3 kN y kN·m (lo exigido); desplazamientos 1e-6 m; esfuerzos 1e-3.
 */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

const S = require(path.join(__dirname, '..', 'portico', 'solver.js'));
const REF = JSON.parse(fs.readFileSync(path.join(__dirname, 'portico-referencias.json'), 'utf8'));

let ok = 0, fallos = 0;
function prueba(nombre, fn) {
  try { fn(); ok++; console.log('  ok   ' + nombre); }
  catch (err) { fallos++; console.log('  FALLO ' + nombre + '\n        ' + String(err.message).split('\n').join('\n        ')); }
}
function cerca(x, ref, tol, que) { assert.ok(Math.abs(x - ref) <= tol, `${que || ''}: ${x} frente a ${ref} (tol ${tol})`); }

for (const juego of ['inicial', 'final']) {
  const res = S.resolver(juego, 'total'), sap = REF[juego];
  let dR = 0, dU = 0, dE = 0;
  prueba(`${juego}: 45 GDL, 32 libres`, () => { assert.equal(res.gdl, 45); assert.equal(res.gdlLibres, 32); });
  prueba(`${juego}: reacciones del caso TOTAL = SAP2000 (≤ 1e-3)`, () => {
    for (const [n, r] of Object.entries(sap.R)) {
      const js = res.R[n];
      cerca(js[0], r[0], 1e-3, `Rx nudo ${n}`); cerca(js[1], r[1], 1e-3, `Rz nudo ${n}`);
      cerca(-js[2], r[2], 1e-3, `M nudo ${n} (RY de SAP = −M)`);
      dR = Math.max(dR, Math.abs(js[0] - r[0]), Math.abs(js[1] - r[1]), Math.abs(-js[2] - r[2]));
    }
  });
  prueba(`${juego}: desplazamientos de los 15 nudos = SAP2000 (≤ 1e-6 m, rad)`, () => {
    for (const [n, U] of Object.entries(sap.U)) {
      const js = res.u[n];
      cerca(js[0], U[0], 1e-6, `ux ${n}`); cerca(js[1], U[1], 1e-6, `uz ${n}`); cerca(-js[2], U[2], 1e-6, `θ ${n}`);
      dU = Math.max(dU, Math.abs(js[0] - U[0]), Math.abs(js[1] - U[1]), Math.abs(-js[2] - U[2]));
    }
  });
  prueba(`${juego}: N, |V| y |M| en todas las estaciones de SAP2000 (≤ 1e-3)`, () => {
    for (const [nom, est] of Object.entries(sap.F)) {
      const br = res.barras[nom]; assert.ok(br, 'barra ' + nom);
      for (const [x, N, V, M] of est) {
        const e = S.esfuerzos(br, x);
        cerca(e.N, N, 1e-3, `N ${nom} x=${x}`);
        cerca(Math.abs(e.V), Math.abs(V), 1e-3, `|V| ${nom} x=${x}`);
        cerca(Math.abs(e.M), Math.abs(M), 1e-3, `|M| ${nom} x=${x}`);
        dE = Math.max(dE, Math.abs(e.N - N), Math.abs(Math.abs(e.V) - Math.abs(V)), Math.abs(Math.abs(e.M) - Math.abs(M)));
      }
    }
  });
  console.log(`        máx. |Δ| ${juego}: reacciones ${dR.toExponential(1)} · desplazamientos ${dU.toExponential(1)} · esfuerzos ${dE.toExponential(1)}`);
}

// Reacciones por supuesto de carga del modelo inicial (Tabla 6 del informe, SAP2000, 2 decimales; M = RY de SAP)
const TABLA6 = {
  cm:      { 1: [18.42, 48.78, 60.83], 6: [0, 97.27, 0], 8: [0.04, 0.08, 0] },
  nieve:   { 1: [40.53, 107.33, 133.82], 6: [0, 214.00, 0], 8: [0.10, 0.17, 0] },
  forjado: { 1: [0.04, 0.05, 0.07], 6: [0, 169.04, 0], 8: [7.91, 114.18, 0] },
};
for (const [caso, tabla] of Object.entries(TABLA6)) {
  prueba(`inicial, ${caso}: reacciones = Tabla 6 de SAP2000 (2 decimales)`, () => {
    const r = S.resolver('inicial', caso).R;
    for (const [n, v] of Object.entries(tabla)) {
      cerca(r[n][0], v[0], 0.0051, `Rx ${n}`); cerca(r[n][1], v[1], 0.0051, `Rz ${n}`); cerca(-r[n][2], v[2], 0.0051, `M ${n}`);
    }
  });
}

prueba('equilibrio: ΣRz = carga total (1021,50 kN) y ΣRx = 0', () => {
  for (const juego of ['inicial', 'final']) {
    const R = Object.values(S.resolver(juego, 'total').R);
    cerca(R.reduce((a, r) => a + r[1], 0), 1021.5, 1e-6, 'ΣRz');
    cerca(R.reduce((a, r) => a + r[0], 0), 0, 1e-8, 'ΣRx');
  }
  cerca(S.cargaTotal('total'), 1021.5, 1e-9, 'carga total');
});

prueba('predimensionado (Navier): σmáx por familia como en el informe', () => {
  const fam = juego => {
    const res = S.resolver(juego, 'total'), m = {};
    for (const br of Object.values(res.barras)) if (br.sec.acero) m[br.fam] = Math.max(m[br.fam] || 0, S.muestrear(br).sigmax / 1e3);
    return m;
  };
  const a = fam('inicial'), b = fam('final');
  cerca(a.cub, 185.0, 0.051, 'cubierta inicial'); cerca(a.col_ext, 186.9, 0.051, 'pilares inicial'); cerca(a.forjado, 326.0, 0.051, 'forjado');
  cerca(b.cub, 295.1, 0.051, 'cubierta definitiva'); cerca(b.col_ext, 298.4, 0.051, 'pilares definitiva');
});

prueba('flecha del nudo 3: 20,97 → 40,13 mm (×1,91) y voladizo 9 +1,73 mm', () => {
  const w3i = S.resolver('inicial').u[3][1] * 1e3, w3f = S.resolver('final').u[3][1] * 1e3;
  cerca(w3i, -20.97, 0.005, 'w3 inicial'); cerca(w3f, -40.13, 0.005, 'w3 definitivo'); cerca(w3f / w3i, 1.91, 0.005, 'cociente');
  cerca(S.resolver('final').u[9][1] * 1e3, 1.73, 0.005, 'w9');
});

prueba('Hermite: la deformada reproduce los desplazamientos nodales en los extremos', () => {
  const res = S.resolver('final', 'total');
  for (const br of Object.values(res.barras)) {
    const a = S.deformada(br, 0), b = S.deformada(br, br.L);
    cerca(a[0], br.ul[0], 1e-12); cerca(a[1], br.ul[1], 1e-12); cerca(a[2], br.ul[2], 1e-12);
    cerca(b[0], br.ul[3], 1e-12); cerca(b[1], br.ul[4], 1e-12); cerca(b[2], br.ul[5], 1e-12);
  }
});

console.log(`\n${ok} pruebas correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
