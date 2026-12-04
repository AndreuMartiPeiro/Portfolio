/**
 * lezg-fases.js — Fases del estudio del lado aire del Aeropuerto de Zaragoza (LEZG)
 * Fase 2: aeronave crítica (Tema 3) · Fase 3: pistas y vientos (Tema 4)
 * Fase 4: rodaje y plataforma (Tema 5), con calculadora de los tres segmentos y semáforo del dictamen
 * Fase 5: servidumbres y OLS (Tema 6), con calculadora de penetración en la aproximación de la 30R
 * Fase 6: ayudas visuales (Tema 7) · Fase 7: edificio terminal (Tema 8) · Fase 8: lado tierra (Tema 9)
 * Pestaña inicial «Resumen»: la respuesta global y el hilo entre temas. Las pestañas se numeran como los temas (02 = Tema 2…).
 */

(function () {
  'use strict';

  // ==========================================
  // Fases del proyecto (pestañas)
  // ==========================================
  window.LEZG_FASES = [
    { id: 'resumen', label: 'Resumen' },
    { id: 'demanda', label: 'Demanda' },
    { id: 't3', label: 'Aeronave' },
    { id: 't4', label: 'Pistas' },
    { id: 't5', label: 'Rodaje' },
    { id: 't6', label: 'Servidumbres' },
    { id: 't7', label: 'Ayudas visuales' },
    { id: 't8', label: 'Terminal' },
    { id: 't9', label: 'Lado tierra' }
  ];

  // ==========================================
  // Utilidades
  // ==========================================
  // Formato español con punto de miles también en cifras de cuatro dígitos (2.679)
  const fmt = (x, d = 0) => {
    const [ent, dec] = Math.abs(x).toFixed(d).split('.');
    return (x < 0 && +x.toFixed(d) !== 0 ? '−' : '') + ent.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (dec ? ',' + dec : '');
  };

  function header(pill, title, summary) {
    return `
      <div class="methodology-block lezg-phase-header">
        <span class="methodology-pill">${pill}</span>
        <h2 class="lezg-phase-title">${title}</h2>
        <p class="block-description">${summary}</p>
      </div>`;
  }

  function kpis(items) {
    return `<div class="lezg-kpi-grid">${items.map(k => `
      <div class="runway-card ${k.glow ? 'highlight-glow' : ''}">
        <span class="runway-card-lbl">${k.lbl}</span>
        <span class="runway-card-val ${k.cls || ''}">${k.val}</span>
        <span class="runway-card-sub">${k.sub}</span>
      </div>`).join('')}</div>`;
  }

  function figura(src, caption, extra = '') {
    return `
      <figure class="lezg-figure ${extra}">
        <img src="${src}" alt="${caption.replace(/<[^>]+>/g, '')}" loading="lazy" />
        <figcaption>${caption}</figcaption>
      </figure>`;
  }

  function dictamen(texto, tipo = 'restricciones') {
    return `
      <div class="lezg-dictamen lezg-dictamen-${tipo}">
        <span class="lezg-dictamen-lbl">Dictamen</span>
        <p>${texto}</p>
      </div>`;
  }

  // ==========================================
  // Fase 2 · Tema 3: aeronave crítica
  // ==========================================
  function renderT3(container) {
    container.innerHTML = `
      <div class="lezg-phase">
        ${header('Fase 2 · Tema 3 · La aeronave como usuario',
          'Impacto del Boeing 787-9 como aeronave crítica',
          'Una nueva ruta de largo radio obliga a comprobar si el Boeing 787-9 cabe en la clave del aeropuerto, si puede maniobrar en sus calles de rodaje y si la pista permite el despegue a peso máximo en los días más calurosos de Zaragoza. Se combinan el AIP de ENAIRE, el manual de planificación de Boeing (ACAP) y diez años de temperaturas diarias de la estación del aeropuerto.')}

        ${kpis([
          { lbl: 'Clave de referencia', val: '4E', sub: '60,12 m de envergadura · compatible con LEZG', cls: 'accent' },
          { lbl: 'Pista necesaria a peso máximo', val: '3.911 m', sub: 'T<sub>ref</sub> = 32 °C · TORA 12R/30L: 3.718 m (−193 m)', cls: 'highlight', glow: true },
          { lbl: 'Peso máximo al despegue (RTOW)', val: '246,8 t', sub: '7,9 t de carga en tierra por la pista 12R/30L' },
          { lbl: 'Ancho en el giro A-1/TA', val: '24,2 m', sub: 'necesarios frente a 22,5 m disponibles' }
        ])}

        <div class="methodology-block lezg-note">
          <div class="block-header"><span class="block-number">i</span><h3 class="block-title">Dos pistas, dos funciones</h3></div>
          <p class="block-description">La <strong>12L/30R</strong> (3.032 m, único ILS con CAT II/III por la 30R) es la que se usa para aterrizar y rodar; la <strong>12R/30L</strong> (3.718 m de TORA) es la que se reserva para el despegue pesado del 787-9. Por eso las fases de pistas y de peso al despegue hablan de la 12R/30L, y las de rodaje, plataforma y ayudas visuales, de la 12L/30R.</p>
        </div>

        <div class="methodology-block">
          <div class="block-header"><span class="block-number">B.2</span><h3 class="block-title">Temperatura de referencia</h3></div>
          <p class="block-description">El AIP publica una temperatura de referencia de 32 °C. Con la media de las máximas de julio de 2016 a 2025 se obtienen <strong>33,8 °C</strong>: casi dos grados más, lo que alarga la pista necesaria unos 60 m.</p>
          ${figura('img/lezg/t3_tref.jpg', 'Media de las temperaturas máximas de julio (2016–2025) frente a la temperatura de referencia del AIP.')}
        </div>

        <div class="methodology-block">
          <div class="block-header"><span class="block-number">B.3–B.4</span><h3 class="block-title">Longitud de pista y penalización de carga</h3></div>
          <p class="block-description">Con las curvas del ACAP corregidas por altitud y temperatura, el 787-9 a peso máximo necesita <strong>3.911 m</strong> (3.971 m con la temperatura calculada). Ninguna de las dos pistas llega: por la 12R/30L hay que dejar en tierra <strong>7,9–10,4 t</strong>, y por la 12L/30R, de 3.032 m, <strong>19,7–21,5 t</strong>.</p>
          ${figura('img/lezg/t3_rtow.jpg', 'Longitud de campo necesaria frente al peso al despegue para tres temperaturas, con los TORA de ambas pistas.')}
        </div>

        <div class="methodology-block">
          <div class="block-header"><span class="block-number">A.2</span><h3 class="block-title">Off-tracking en la curva más desfavorable</h3></div>
          <p class="block-description">En el giro entre A-1 y TA, el tren principal del 787-9 recorta la curva y exige <strong>24,22 m</strong> de pavimento, frente a los 22,5 m disponibles. Se resuelve ensanchando el acuerdo o fijando un procedimiento de rodaje.</p>
          ${figura('img/lezg/t3_giro_a1.jpg', 'Geometría del giro A-1/TA sobre la carta del AIP: bordes del pavimento y eje de la curva.', 'lezg-figure-narrow')}
        </div>

        ${dictamen('<strong>Operación viable con restricciones operativas.</strong> El 787-9 es compatible con la clave 4E del aeropuerto, pero no puede despegar a peso máximo en los días de calor de referencia. Se recomienda operar por la pista 12R/30L, limitar el peso al despegue en verano y corregir o gestionar por procedimiento el giro A-1/TA.')}
      </div>`;
  }

  // ==========================================
  // Fase 3 · Tema 4: pistas y vientos
  // ==========================================
  function renderT4(container) {
    container.innerHTML = `
      <div class="lezg-phase">
        ${header('Fase 3 · Tema 4 · Configuración de pistas',
          'Orientación por vientos, cabeceras y perfil longitudinal',
          'Con 120.282 observaciones horarias de viento (METAR de 2010 a 2024) se construye la rosa de vientos de Zaragoza y se busca, grado a grado con el método de Valenzuela, la orientación que maximiza el coeficiente de utilización. Después se designan las cabeceras y se verifica el perfil longitudinal publicado en el AIP con los criterios del Anexo 14.')}

        ${kpis([
          { lbl: 'Utilización del eje actual (120°)', val: '99,96 %', sub: 'Viento cruzado ≤ 20 kt · mínimo OACI 95 %', cls: 'accent', glow: true },
          { lbl: 'Orientación óptima', val: '110°', sub: '99,98 % · se designaría 11/29' },
          { lbl: 'Cambios de pendiente en 12R/30L', val: '403 m', sub: 'de separación frente a 599 m recomendados', cls: 'highlight' },
          { lbl: 'TORA para despegue a peso máximo', val: '−193 m', sub: '3.911 m necesarios frente a 3.718 m' }
        ])}

        <div class="lezg-figure-grid">
          <div class="methodology-block">
            <div class="block-header"><span class="block-number">A.2</span><h3 class="block-title">Cierzo y bochorno</h3></div>
            <p class="block-description">Los vientos dominantes son el <strong>cierzo</strong> (WNW) y el <strong>bochorno</strong> (E-ESE), casi alineados con las pistas.</p>
            ${figura('img/lezg/t4_rosa.jpg', 'Rosa de vientos de LEZG (2010–2024) con el eje de las pistas 12/30 y la orientación óptima de 110°.')}
          </div>
          <div class="methodology-block">
            <div class="block-header"><span class="block-number">A.3</span><h3 class="block-title">Barrido de Valenzuela</h3></div>
            <p class="block-description">Con 20 kt la curva es muy plana: <strong>145 de los 180 rumbos</strong> superan el 95 %. El eje real está dentro de la banda casi óptima (104°–117°), así que no se justifica reorientar.</p>
            ${figura('img/lezg/t4_valenzuela.jpg', 'Coeficiente de utilización en función del rumbo para límites de 10, 13 y 20 kt de viento cruzado.')}
          </div>
        </div>

        <div class="methodology-block">
          <div class="block-header"><span class="block-number">C</span><h3 class="block-title">Perfil longitudinal de la 12R/30L</h3></div>
          <p class="block-description">Las pendientes total y local, los cambios de pendiente y la visibilidad cumplen. El único incumplimiento: dos cambios de pendiente a 1.693 m y 2.096 m del umbral 12R están separados <strong>403 m</strong>, y el Anexo 14 recomienda 599 m. Se corrige recreciendo <strong>1,05 m</strong> el punto bajo en la próxima rehabilitación del firme.</p>
          ${figura('img/lezg/t4_perfil_12r.jpg', 'Perfil longitudinal de la pista 12R/30L según el AIP, con pendientes por tramo.')}
        </div>

        ${dictamen('<strong>Configuración validada en lo esencial.</strong> Se mantienen la orientación y la designación 12/30, se recomienda corregir el punto bajo de la 12R/30L y se confirma la limitación de peso al despegue del 787-9 en los días calurosos.')}
      </div>`;
  }

  // ==========================================
  // Fase 4 · Tema 5: rodaje y plataforma
  // ==========================================
  const RWY = {
    '30R': { lda: 3032, exits: [['A-4', 820.7], ['A-3', 1521], ['A-2', 2270], ['A-1', 3030]], end: 'A-1' },
    '12L': { lda: 3032, exits: [['A-2', 762], ['A-3', 1511], ['A-4', 2211.3], ['A-5', 3027]], end: 'A-5' }
  };
  const S1 = 450, DT = 10, VEX_RET = 95, VEX_ORT = 25;
  const RET_AVANCE = 550 * Math.sin(Math.PI / 6) + (276 - 550 * (1 - Math.cos(Math.PI / 6))) / Math.tan(Math.PI / 6); // 625,4 m
  const PRESETS = [
    { lbl: 'Grupo C · 240 km/h', v: 240, a: 1.5 },
    { lbl: 'Grupo D · 260 km/h', v: 260, a: 1.5, def: true },
    { lbl: '787-9 · 153 kt', v: 283.4, a: 1.5 },
    { lbl: 'Pista seca · 3,0 m/s²', v: 260, a: 3.0 }
  ];
  let calc = { v: 260, a: 1.5, thr: '30R' };

  const SEMAFORO = [
    { el: 'Salidas de la pista 12L/30R', est: 'ambar', res: 'Conformidad con restricciones', act: 'El 787-9 sale por A-1 (30R) o A-5 (12L); unos 32 s más de ocupación de pista' },
    { el: 'Calle de salida rápida (RET) para el 787-9', est: 'rojo', res: 'No viable', act: 'Enlazaría con TA 272 m más allá del extremo; reservar una RET de clase C a 2.370 m' },
    { el: 'Curvas de salida A-1 a A-5', est: 'verde', res: 'Conformidad', act: 'Radio de 60 m, acuerdos y tramo recto adecuados para salidas ortogonales' },
    { el: 'Puntos de espera de la 12L/30R', est: 'verde', res: 'Conformidad', act: '121 m pintados frente a 65–95 m exigidos; válidos incluso para letra F' },
    { el: 'Puntos de espera de la 12R/30L', est: 'ambar', res: 'En el límite', act: 'Retranquearlos a 90–100 m si se implanta un ILS CAT I en la 12R' },
    { el: 'Separación pista–TA y objetos', est: 'verde', res: 'Conformidad', act: '276 m frente a 172,5 m; primer objeto a 64 m de TA (mínimo 43,5 m)' },
    { el: 'Anchura de A-1 y A-5', est: 'rojo', res: 'Inconformidad menor', act: '22,3 y 22,6 m frente a 23 m; ensanchar en la próxima rehabilitación' },
    { el: 'Márgenes, franjas y sobreanchos de TA', est: 'verde', res: 'Conformidad', act: '44 m de calle con márgenes frente a 38 m; acuerdos de A-4 suficientes' },
    { el: 'Puentes-pista', est: 'gris', res: 'No aplica', act: 'Diseño futuro: 38 m de ancho y 51,7 m de recta a cada lado' },
    { el: 'Puesto de estacionamiento PRKG 4', est: 'ambar', res: 'Conformidad con restricciones', act: 'Push-back obligatorio: el giro autónomo invade los puestos 1 y 5A' },
    { el: 'Cota de la plataforma civil en el AIP', est: 'ambar', res: 'Errata', act: 'Comunicar a ENAIRE la cota de 296 m (real: 245–247 m)' }
  ];
  const EST_LBL = { verde: 'Cumple', ambar: 'Con restricción', rojo: 'No cumple', gris: 'No aplica' };
  let filtroSemaforo = 'todos';

  function renderT5(container) {
    container.innerHTML = `
      <div class="lezg-phase">
        ${header('Fase 4 · Tema 5 · Calles de rodaje y plataformas',
          'Auditoría del sistema de rodadura y plataforma',
          'Se auditan las salidas de pista, los puntos de espera, las separaciones del Anexo 14 y el puesto de estacionamiento para el 787-9. Las distancias que el AIP no publica se han medido sobre ortofoto rectificada a los ejes de la pista con las coordenadas de los umbrales.')}

        ${kpis([
          { lbl: 'Eje de pista a eje de TA', val: '276 m', sub: 'mínimo Anexo 14: 172,5 m', cls: 'accent' },
          { lbl: 'Puntos de espera pintados', val: '121 m', sub: 'exigidos 90–95 m con corrección por cota', cls: 'accent' },
          { lbl: 'Ocupación de pista del 787-9', val: '79 s', sub: 'sale por A-1: 32 s más que con una RET', cls: 'highlight', glow: true },
          { lbl: 'Sobre con push-back', val: '4.035 m²', sub: 'frente a 8.300 m² con giro autónomo' }
        ])}

        ${figura('img/lezg/t5_layout.jpg', 'Pista 12L/30R y calle paralela TA sobre ortofoto rectificada: salidas reales, posiciones teóricas, RET propuesta, separación pista–TA y puntos de espera.')}

        <!-- Calculadora de los tres segmentos -->
        <div class="methodology-block lezg-calc" id="lezg-calc">
          <div class="block-header"><span class="block-number">A.1</span><h3 class="block-title">Calculadora de los tres segmentos</h3></div>
          <p class="block-description">La distancia del umbral a la salida es <strong>S = S<sub>1</sub> + S<sub>2</sub> + S<sub>3</sub></strong>: 450 m hasta la toma de contacto, 10 s de transición a velocidad V<sub>ba</sub> y frenado hasta 95 km/h (salida rápida) o 25 km/h (salida ortogonal). Mueve los controles y mira por qué salida abandona la pista el avión.</p>

          <div class="lezg-calc-presets">${PRESETS.map((p, i) => `<button class="toggle-btn ${p.def ? 'active' : ''}" data-preset="${i}">${p.lbl}</button>`).join('')}</div>

          <div class="lezg-calc-controls">
            <label class="lezg-slider">
              <span>Velocidad al inicio del frenado V<sub>ba</sub> <strong id="calc-v-lbl"></strong></span>
              <input type="range" class="custom-range" id="calc-v" min="200" max="300" step="1" value="260" />
            </label>
            <label class="lezg-slider">
              <span>Deceleración media a <strong id="calc-a-lbl"></strong></span>
              <input type="range" class="custom-range" id="calc-a" min="1" max="3.5" step="0.05" value="1.5" />
            </label>
            <div class="lezg-slider">
              <span>Cabecera de aterrizaje</span>
              <div class="button-toggle-group">
                <button class="toggle-btn active" data-thr="30R">30R (ILS CAT II/III)</button>
                <button class="toggle-btn" data-thr="12L">12L</button>
              </div>
            </div>
          </div>

          <div class="lezg-kpi-grid" id="calc-results"></div>
          <div class="lezg-runway-svg" id="calc-svg"></div>
          <div id="calc-chart" class="lezg-calc-chart"></div>
          <div class="lezg-calc-bottom">
            <div class="table-responsive">
              <table class="compact-table" id="calc-table"></table>
            </div>
            <div class="runway-conclusion-box" id="calc-conclusion"></div>
          </div>
        </div>

        <div class="lezg-figure-grid">
          ${figura('img/lezg/t5_a4.jpg', 'Salida A-4: línea de salida de unos 60 m de radio (≤ 32 km/h) y punto de espera pintado a 121 m del eje.')}
          ${figura('img/lezg/t5_puesto4.jpg', 'Puesto PRKG 4: sobres de estacionamiento con push-back y círculo de giro autónomo de 102,8 m, que invade los puestos contiguos.')}
        </div>

        <!-- Semáforo del dictamen -->
        <div class="methodology-block" id="lezg-semaforo">
          <div class="block-header"><span class="block-number">D</span><h3 class="block-title">Dictamen por elemento</h3></div>
          <p class="block-description">Resolución técnica de cada elemento auditado. Filtra por estado para ver qué cumple, qué funciona con restricciones y qué requiere obra.</p>
          <div class="lezg-sem-summary" id="sem-summary"></div>
          <div class="table-responsive">
            <table class="compact-table lezg-sem-table" id="sem-table"></table>
          </div>
        </div>

        ${dictamen('<strong>Conformidad con restricciones.</strong> El lado aire de LEZG admite el 787-9 sin obras imprescindibles. El avión abandonará la pista por el extremo y el puesto PRKG 4 solo admite salida remolcada. Una RET para el 787-9 no cabe en la pista; la medida eficaz, si creciera el tráfico, sería una RET para la flota de clase C a 2.370 m del umbral 30R.')}
      </div>`;

    setupCalculator(container);
    renderSemaforo();
    container.querySelector('#sem-summary').addEventListener('click', e => {
      const b = e.target.closest('[data-filtro]');
      if (!b) return;
      filtroSemaforo = b.dataset.filtro;
      renderSemaforo();
    });
  }

  // ---------- Calculadora ----------
  function tresSegmentos(vKmh, a) {
    const vba = vKmh / 3.6;
    const s2 = DT * vba;
    const sRet = S1 + s2 + (vba ** 2 - (VEX_RET / 3.6) ** 2) / (2 * a);
    const sOrt = S1 + s2 + (vba ** 2 - (VEX_ORT / 3.6) ** 2) / (2 * a);
    return { vba, s2, sRet, sOrt };
  }

  function aRequerida(s, vba, s12, vexKmh) {
    return s > s12 + 1 ? (vba ** 2 - (vexKmh / 3.6) ** 2) / (2 * (s - s12)) : null;
  }

  function setupCalculator(root) {
    const vIn = root.querySelector('#calc-v');
    const aIn = root.querySelector('#calc-a');
    const presetBtns = root.querySelectorAll('[data-preset]');
    const thrBtns = root.querySelectorAll('[data-thr]');

    const sync = () => { vIn.value = calc.v; aIn.value = calc.a; updateCalculator(); };
    vIn.addEventListener('input', () => { calc.v = +vIn.value; presetBtns.forEach(b => b.classList.remove('active')); updateCalculator(); });
    aIn.addEventListener('input', () => { calc.a = +aIn.value; presetBtns.forEach(b => b.classList.remove('active')); updateCalculator(); });
    presetBtns.forEach(b => b.addEventListener('click', () => {
      const p = PRESETS[+b.dataset.preset];
      calc.v = p.v; calc.a = p.a;
      presetBtns.forEach(x => x.classList.toggle('active', x === b));
      sync();
    }));
    thrBtns.forEach(b => b.addEventListener('click', () => {
      calc.thr = b.dataset.thr;
      thrBtns.forEach(x => x.classList.toggle('active', x === b));
      updateCalculator();
    }));
    sync();
  }

  function updateCalculator() {
    const rwy = RWY[calc.thr];
    const r = tresSegmentos(calc.v, calc.a);
    const s12 = S1 + r.s2;
    const salida = rwy.exits.find(([, s]) => s >= r.sOrt);
    const ultima = rwy.exits[rwy.exits.length - 1];
    const usada = salida || ultima;
    const forzada = !salida;
    const vexRot = 25 / 3.6;
    let rot = S1 / r.vba + DT + (r.vba - vexRot) / calc.a;
    if (!forzada && usada[1] > r.sOrt) rot += (usada[1] - r.sOrt) / vexRot;
    if (forzada) {
      const aNec = aRequerida(usada[1], r.vba, s12, 25);
      rot = S1 / r.vba + DT + (r.vba - vexRot) / aNec;
    }
    const rotRet = S1 / r.vba + DT + (r.vba - VEX_RET / 3.6) / calc.a;
    const enlace = r.sRet + RET_AVANCE;
    const retViable = enlace <= rwy.lda;

    document.getElementById('calc-v-lbl').textContent = `${fmt(calc.v, calc.v % 1 ? 1 : 0)} km/h (${fmt(r.vba, 1)} m/s)`;
    document.getElementById('calc-a-lbl').textContent = `${fmt(calc.a, 2)} m/s²`;

    document.getElementById('calc-results').innerHTML = [
      { lbl: 'RET teórica (95 km/h)', val: `${fmt(r.sRet)} m`, sub: retViable ? `enlace con TA a ${fmt(enlace)} m: cabe` : `enlace con TA a ${fmt(enlace)} m: más allá del extremo`, cls: retViable ? 'accent' : 'highlight' },
      { lbl: 'Salida ortogonal teórica (25 km/h)', val: `${fmt(r.sOrt)} m`, sub: r.sOrt > rwy.lda ? 'más allá del extremo de pista' : `S₂ = ${fmt(r.s2)} m · S₃ = ${fmt(r.sOrt - s12)} m` },
      { lbl: 'Salida utilizada', val: usada[0], sub: forzada ? `forzada en el extremo: exige ${fmt(aRequerida(usada[1], r.vba, s12, 25), 2)} m/s²` : `a ${fmt(usada[1])} m del umbral ${calc.thr}`, cls: forzada ? 'highlight' : 'accent', glow: true },
      { lbl: 'Ocupación de pista', val: `${fmt(rot)} s`, sub: `${fmt(rot - rotRet)} s más que con una RET teórica (rodando a 25 km/h hasta la salida)` }
    ].map(k => `
      <div class="runway-card ${k.glow ? 'highlight-glow' : ''}">
        <span class="runway-card-lbl">${k.lbl}</span>
        <span class="runway-card-val ${k.cls || ''}">${k.val}</span>
        <span class="runway-card-sub">${k.sub}</span>
      </div>`).join('');

    renderRunwaySvg(rwy, r, s12, usada, enlace);
    renderCalcChart(rwy, r, s12, usada);

    document.getElementById('calc-table').innerHTML = `
      <thead><tr><th>Salida</th><th>Desde THR ${calc.thr}</th><th>a necesaria a 25 km/h</th><th>Valoración</th></tr></thead>
      <tbody>${rwy.exits.map(([n, s]) => {
        const a = aRequerida(s, r.vba, s12, 25);
        let val, cls;
        if (a === null) { val = 'antes de empezar a frenar'; cls = 'lezg-txt-muted'; }
        else if (a <= calc.a + 1e-9) { val = 'utilizable con la a elegida'; cls = 'lezg-txt-ok'; }
        else if (a <= 3.0) { val = 'requiere frenada más fuerte'; cls = 'lezg-txt-warn'; }
        else { val = 'no utilizable'; cls = 'lezg-txt-bad'; }
        return `<tr class="${n === usada[0] ? 'lezg-row-active' : ''}"><td><strong>${n}</strong></td><td>${fmt(s)} m</td><td>${a === null ? '—' : fmt(a, 2) + ' m/s²'}</td><td class="${cls}">${val}</td></tr>`;
      }).join('')}</tbody>`;

    const anterior = rwy.exits[rwy.exits.indexOf(usada) - 1];
    const aAnt = anterior ? aRequerida(anterior[1], r.vba, s12, 25) : null;
    document.getElementById('calc-conclusion').innerHTML = `
      <span class="conclusion-icon ${forzada ? '' : 'is-ok'}"></span>
      <div class="conclusion-text">
        ${forzada
          ? `Con ${fmt(calc.a, 2)} m/s² el avión no baja a 25 km/h antes del final de la pista: tendría que frenar más fuerte para salir por <strong>${usada[0]}</strong>, en el extremo.`
          : `El avión abandona la pista por <strong>${usada[0]}</strong>, a ${fmt(usada[1])} m del umbral ${calc.thr}.`}
        ${aAnt ? ` Para usar ${anterior[0]} necesitaría frenar a ${fmt(aAnt, 2)} m/s².` : ''}
        ${retViable
          ? ` Una RET a ${fmt(r.sRet)} m sí cabría: enlaza con TA a ${fmt(enlace)} m, antes del extremo.`
          : ` Una RET en su posición teórica no cabe: enlazaría con TA ${fmt(enlace - rwy.lda)} m más allá del extremo de pista.`}
      </div>`;
  }

  function renderRunwaySvg(rwy, r, s12, usada, enlace) {
    const L = 3400, X = s => 40 + (s / L) * 920;
    const exits = rwy.exits.map(([n, s]) => `
      <line x1="${X(s)}" y1="52" x2="${X(s)}" y2="88" class="svg-exit ${n === usada[0] ? 'used' : ''}" />
      <text x="${X(s)}" y="104" class="svg-exit-lbl ${n === usada[0] ? 'used' : ''}">${n}</text>`).join('');
    const seg = (a, b, cls, lbl) => b > a ? `
      <rect x="${X(a)}" y="20" width="${Math.max(X(Math.min(b, L)) - X(a), 0)}" height="12" class="${cls}" />
      <text x="${(X(a) + X(Math.min(b, L))) / 2}" y="14" class="svg-seg-lbl">${lbl}</text>` : '';
    const mark = (s, cls, lbl, y) => s <= L ? `
      <path d="M ${X(s)} 42 l -6 -9 h 12 z" class="${cls}" />
      <text x="${X(s)}" y="${y}" class="svg-mark-lbl ${cls}">${lbl}</text>` : '';
    document.getElementById('calc-svg').innerHTML = `
      <svg viewBox="0 0 1000 120" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Esquema de la pista con los tres segmentos y las salidas">
        <rect x="${X(0)}" y="44" width="${X(rwy.lda) - X(0)}" height="8" class="svg-runway" />
        <rect x="${X(rwy.lda)}" y="44" width="${X(L) - X(rwy.lda)}" height="8" class="svg-overrun" />
        <text x="${X(0)}" y="70" class="svg-thr">THR ${calc.thr}</text>
        <text x="${(X(rwy.lda) + X(L)) / 2}" y="40" class="svg-thr">fuera de pista</text>
        ${seg(0, S1, 'svg-s1', 'S₁')}
        ${seg(S1, s12, 'svg-s2', 'S₂')}
        ${seg(s12, r.sOrt, 'svg-s3', 'S₃ (hasta 25 km/h)')}
        ${exits}
        ${mark(r.sRet, 'svg-ret', 'RET', 118)}
        ${mark(r.sOrt, 'svg-ort', '25 km/h', 118)}
      </svg>`;
  }

  function renderCalcChart(rwy, r, s12, usada) {
    const el = document.getElementById('calc-chart');
    if (!el || typeof Plotly === 'undefined') return;
    const xs = [], ys = [];
    for (let s = 0; s <= 3400; s += 10) {
      xs.push(s);
      ys.push(s <= s12 ? r.vba * 3.6 : Math.sqrt(Math.max(r.vba ** 2 - 2 * calc.a * (s - s12), 0)) * 3.6);
    }
    const shapes = [
      ...rwy.exits.map(([n, s]) => ({ type: 'line', x0: s, x1: s, y0: 0, y1: 1, yref: 'paper', line: { color: n === usada[0] ? '#e8552b' : 'rgba(255,255,255,0.18)', width: n === usada[0] ? 2 : 1 } })),
      { type: 'rect', x0: rwy.lda, x1: 3400, y0: 0, y1: 1, yref: 'paper', fillcolor: 'rgba(255,255,255,0.05)', line: { width: 0 } },
      ...[95, 25].map(v => ({ type: 'line', x0: 0, x1: 3400, y0: v, y1: v, line: { color: 'rgba(255,255,255,0.3)', width: 1, dash: 'dot' } }))
    ];
    const annotations = [
      ...rwy.exits.map(([n, s]) => ({ x: s, y: 1.04, yref: 'paper', text: n, showarrow: false, font: { color: n === usada[0] ? '#e8552b' : '#8e8e93', size: 11 } })),
      { x: 60, y: 95, text: '95 km/h', showarrow: false, xanchor: 'left', yanchor: 'bottom', font: { color: '#8e8e93', size: 10 } },
      { x: 60, y: 25, text: '25 km/h', showarrow: false, xanchor: 'left', yanchor: 'bottom', font: { color: '#8e8e93', size: 10 } },
      { x: 3215, y: 0.5, yref: 'paper', text: 'fuera de<br>pista', showarrow: false, font: { color: '#6e6e73', size: 10 } }
    ];
    const layout = {
      paper_bgcolor: 'transparent', plot_bgcolor: 'transparent',
      margin: { l: 50, r: 15, t: 25, b: 45 }, height: 300, showlegend: false,
      xaxis: { title: { text: `Distancia desde el umbral ${calc.thr} (m)`, font: { color: '#8e8e93', size: 12 } }, range: [0, 3400], color: '#8e8e93', gridcolor: 'rgba(255,255,255,0.06)', zeroline: false },
      yaxis: { title: { text: 'Velocidad (km/h)', font: { color: '#8e8e93', size: 12 } }, range: [0, 320], color: '#8e8e93', gridcolor: 'rgba(255,255,255,0.06)', zeroline: false },
      shapes, annotations
    };
    const data = [{ x: xs, y: ys, type: 'scatter', mode: 'lines', line: { color: '#e8552b', width: 3 }, hovertemplate: '%{x:.0f} m · %{y:.0f} km/h<extra></extra>' }];
    Plotly.react(el, data, layout, { responsive: true, displayModeBar: false });
  }

  // ---------- Semáforo ----------
  function renderSemaforo() {
    const cuenta = est => SEMAFORO.filter(s => s.est === est).length;
    document.getElementById('sem-summary').innerHTML = [
      { f: 'todos', lbl: 'Todos', n: SEMAFORO.length },
      { f: 'verde', lbl: EST_LBL.verde, n: cuenta('verde') },
      { f: 'ambar', lbl: EST_LBL.ambar, n: cuenta('ambar') },
      { f: 'rojo', lbl: EST_LBL.rojo, n: cuenta('rojo') },
      { f: 'gris', lbl: EST_LBL.gris, n: cuenta('gris') }
    ].map(c => `
      <button class="lezg-sem-chip ${filtroSemaforo === c.f ? 'active' : ''}" data-filtro="${c.f}">
        ${c.f !== 'todos' ? `<span class="lezg-dot lezg-dot-${c.f}"></span>` : ''}${c.lbl}<span class="lezg-sem-n">${c.n}</span>
      </button>`).join('');
    const filas = SEMAFORO.filter(s => filtroSemaforo === 'todos' || s.est === filtroSemaforo);
    document.getElementById('sem-table').innerHTML = `
      <thead><tr><th></th><th>Elemento</th><th>Resolución</th><th>Actuación propuesta</th></tr></thead>
      <tbody>${filas.map(s => `
        <tr>
          <td><span class="lezg-dot lezg-dot-${s.est}" title="${EST_LBL[s.est]}"></span></td>
          <td><strong>${s.el}</strong></td>
          <td class="lezg-sem-res lezg-sem-res-${s.est}">${s.res}</td>
          <td>${s.act}</td>
        </tr>`).join('')}</tbody>`;
  }

  // ==========================================
  // Fase 5 · Tema 6: servidumbres aeronáuticas y OLS
  // ==========================================
  // Superficies de aproximación y transición de la cabecera 30R (clave 4, umbral a 254 m)
  const OLS30R = { zThr: 254, zShi: 308, w0: 280, ini: 60, div: 0.15, p1: 0.02, l1: 3000, p2: 0.025, l2: 3600, ltot: 15000, trans: 1 / 7 };
  const OBST_T6 = [
    { lbl: 'Edificio de 45,5 m (A)', x: 1061.71, y: 298.34, z: 248.02, h: 45.52, def: true },
    { lbl: 'Antena de 22 m en el eje (B)', x: 1458.82, y: 4.58, z: 250.0, h: 22.01 },
    { lbl: 'Poste de 10,5 m', x: 694, y: 184, z: 250.4, h: 10.5 }
  ];
  let obst = Object.assign({}, OBST_T6[0]);

  const SEMAFORO_T6 = [
    { el: 'Superficies de aproximación (4 cabeceras)', est: 'verde', res: 'Libres', act: 'Ningún obstáculo no frangible las penetra; margen mínimo de 0,7 m en la 12L (vegetación podable). No hace falta umbral desplazado' },
    { el: 'OFZ de la 30R (CAT II/III)', est: 'verde', res: 'Libre', act: 'Aproximación interna, transición interna y aterrizaje interrumpido sin objetos' },
    { el: 'Transición de la 30R', est: 'rojo', res: 'Edificio de 45,5 m', act: 'Penetra 18,4 m y el plano de la senda de descenso 17,5 m; señalizar, estudio ante AESA y limitar construcciones en 430 m a cada lado' },
    { el: 'Ascenso en el despegue (12L y 12R)', est: 'ambar', res: 'CWY declarada demasiado larga', act: '13 objetos penetran hasta 5,3 m; reducir la CWY a 420 m (12L) y 570 m (12R). No afecta al 787-9: se calcula con el TORA' },
    { el: 'Relieve del suroeste (La Muela)', est: 'rojo', res: 'Supera las OLS', act: 'Hasta 184 m sobre la externa circular y 42 m sobre la horizontal interna; es relieve natural y debe constar en el plan de servidumbres' },
    { el: 'Localizador y senda del ILS 30R', est: 'verde', res: 'Zonas próximas libres', act: 'Ningún objeto supera 20 m (LOC) ni 5 m (GP) en su zona plana; seis objetos de más de 70 m en el sector lejano del LOC' },
    { el: 'VOR/DME ZAR y aerogeneradores', est: 'rojo', res: 'Cinco superan 52 m', act: 'Uno a 9,6 km y otro a 10,01 km del VOR; no autorizar más aerogeneradores en 10 km y pedir estudio de interferencias' },
    { el: 'Servidumbres acústicas', est: 'gris', res: 'No analizadas', act: 'No se dispone de las huellas de ruido del aeropuerto' }
  ];

  function renderT6(container) {
    container.innerHTML = `
      <div class="lezg-phase">
        ${header('Fase 5 · Tema 6 · Servidumbres aeronáuticas',
          'Superficies limitadoras de obstáculos y servidumbres',
          'Con las pistas tal como están en el AIP, se dimensionan las diez superficies limitadoras de obstáculos para la clave 4E del 787-9 y se cruzan con los 949 obstáculos publicados por ENAIRE, con el relieve del IGN y con las zonas de protección del ILS y del VOR/DME. El resultado dice qué construcciones impide la servidumbre y qué se puede dejar como está.')}

        ${kpis([
          { lbl: 'Obstáculos en aproximación', val: '0', sub: 'ninguno penetra · no hace falta umbral desplazado', cls: 'accent' },
          { lbl: 'Edificio sobre la transición 30R', val: '+18,4 m', sub: '45,5 m de altura · sin señalizar', cls: 'highlight', glow: true },
          { lbl: 'Terreno sobre las OLS', val: '116,5 km²', sub: 'de 811,7 km² · meseta de La Muela, hasta 184 m' },
          { lbl: 'Aerogeneradores sobre el límite del VOR', val: '5', sub: 'superan los 52 m · uno a 9,6 km' }
        ])}

        <div class="methodology-block">
          <div class="block-header"><span class="block-number">A</span><h3 class="block-title">Fichas de las superficies</h3></div>
          <p class="block-description">La horizontal interna queda a <strong>308 m</strong>, la cónica sube hasta 408 m y la aproximación pasa de 314 m a 404 m en tres secciones (2 %, 2,5 % y horizontal). La horizontal interna corta la sección primera a 2.760 m del umbral 30R. La cota de cada punto del eje se interpola con el perfil del AIP.</p>
          ${figura('img/lezg/t6_perfil_tipo.jpg', 'Perfil tipo de la superficie de aproximación de la 30R (clave 4): 2 % en 3.000 m, 2,5 % en 3.600 m y sección horizontal hasta 15 km.')}
        </div>

        <div class="methodology-block">
          <div class="block-header"><span class="block-number">B</span><h3 class="block-title">Plano de servidumbres</h3></div>
          <p class="block-description">Las huellas sobre el mapa del IGN: la horizontal interna llega a 4 km de las pistas e incluye Utebo, Casetas y Garrapinillos. Las aproximaciones atraviesan al sureste la plataforma logística y los barrios del sur de Zaragoza.</p>
          ${figura('img/lezg/t6_plano_general.jpg', 'Superficies limitadoras de obstáculos de LEZG sobre el mapa del IGN, con los aerogeneradores del AIP.', 'lezg-figure-narrow')}
          ${figura('img/lezg/t6_plano_detalle.jpg', 'Detalle del entorno: obstáculos que penetran, los cuatro verificados (A a D), radioayudas y terreno por encima de la superficie.')}
        </div>

        <!-- Calculadora de penetración -->
        <div class="methodology-block lezg-calc" id="lezg-calc-t6">
          <div class="block-header"><span class="block-number">C</span><h3 class="block-title">¿Penetra tu obstáculo en la aproximación de la 30R?</h3></div>
          <p class="block-description">Cota límite = cota de la superficie de aproximación, o la de la transición si el obstáculo queda fuera de su ancho. Es el procedimiento de los ejercicios de clase: <strong>ΔZ = (Z<sub>terreno</sub> + h) − Z<sub>lim</sub></strong>. Elige un caso real o mueve los controles.</p>
          <div class="lezg-calc-presets">${OBST_T6.map((p, i) => `<button class="toggle-btn ${p.def ? 'active' : ''}" data-obst="${i}">${p.lbl}</button>`).join('')}</div>
          <div class="lezg-calc-controls">
            <label class="lezg-slider"><span>Distancia al umbral 30R, antes de pista <strong id="t6-x-lbl"></strong></span>
              <input type="range" class="custom-range" id="t6-x" min="100" max="6000" step="10" value="1062" /></label>
            <label class="lezg-slider"><span>Distancia lateral al eje <strong id="t6-y-lbl"></strong></span>
              <input type="range" class="custom-range" id="t6-y" min="0" max="1500" step="5" value="298" /></label>
            <label class="lezg-slider"><span>Cota del terreno <strong id="t6-z-lbl"></strong></span>
              <input type="range" class="custom-range" id="t6-z" min="240" max="300" step="0.5" value="248" /></label>
            <label class="lezg-slider"><span>Altura del obstáculo <strong id="t6-h-lbl"></strong></span>
              <input type="range" class="custom-range" id="t6-h" min="1" max="80" step="0.5" value="45.5" /></label>
          </div>
          <div class="lezg-kpi-grid" id="t6-results"></div>
          <div class="runway-conclusion-box" id="t6-conclusion"></div>
        </div>

        <div class="methodology-block">
          <div class="block-header"><span class="block-number">D</span><h3 class="block-title">Obstáculos críticos y relieve</h3></div>
          <p class="block-description">El edificio A supera la transición 18,4 m y se podría construir hasta 27,2 m en ese punto. La antena B penetra 5,3 m el ascenso en el despegue de la 12L por la zona libre de 690 m; con 420 m deja de hacerlo.</p>
          <div class="lezg-figure-grid">
            ${figura('img/lezg/t6_seccion_a.jpg', 'Sección a 1.062 m del umbral 30R: el edificio A penetra la transición lateral de la aproximación.')}
            ${figura('img/lezg/t6_perfil_se.jpg', 'Perfil del sector sureste: obstáculos y ascenso en el despegue con la zona libre de 690 m y de 420 m.')}
          </div>
          ${figura('img/lezg/t6_relieve.jpg', 'Altura del terreno sobre la superficie limitadora más restrictiva (MDT25 del IGN).', 'lezg-figure-narrow')}
        </div>

        <div class="methodology-block">
          <div class="block-header"><span class="block-number">E</span><h3 class="block-title">Servidumbres radioeléctricas</h3></div>
          <p class="block-description">Las zonas planas del localizador y la senda del ILS 30R están libres; en el VOR/DME, cinco aerogeneradores del AIP superan el límite de 52 m, y el más cercano está a 9,6 km, dentro del cilindro de 10 km.</p>
          ${figura('img/lezg/t6_radio.jpg', 'Zonas de protección del ILS 30R y cilindros y cono del VOR/DME con los aerogeneradores.')}
        </div>

        <div class="methodology-block" id="lezg-semaforo-t6">
          <div class="block-header"><span class="block-number">F</span><h3 class="block-title">Dictamen por elemento</h3></div>
          <div class="table-responsive">
            <table class="compact-table lezg-sem-table">
              <thead><tr><th></th><th>Elemento</th><th>Resolución</th><th>Actuación propuesta</th></tr></thead>
              <tbody>${SEMAFORO_T6.map(s => `
                <tr>
                  <td><span class="lezg-dot lezg-dot-${s.est}" title="${EST_LBL[s.est]}"></span></td>
                  <td><strong>${s.el}</strong></td>
                  <td class="lezg-sem-res lezg-sem-res-${s.est}">${s.res}</td>
                  <td>${s.act}</td>
                </tr>`).join('')}</tbody>
            </table>
          </div>
        </div>

        ${dictamen('<strong>Compatible, con incumplimientos localizados.</strong> La configuración actual admite el 787-9 sin umbral desplazado. Hay que señalizar el edificio de 45,5 m y pedir el estudio aeronáutico a AESA, recortar las zonas libres de obstáculos declaradas de la 12L y la 12R, no autorizar más aerogeneradores en el entorno del VOR/DME y dejar constancia del relieve del suroeste en el plan de servidumbres.')}
      </div>`;

    setupObstacleCalc(container);
  }

  // ---------- Calculadora de penetración (30R) ----------
  function limiteAprox30R(x, y) {
    const o = OLS30R;
    const d = x - o.ini;
    if (d < 0 || d > o.ltot) return null;
    const zAp = o.zThr + o.p1 * Math.min(d, o.l1) + o.p2 * Math.min(Math.max(d - o.l1, 0), o.l2);
    const semi = o.w0 / 2 + o.div * d;
    if (Math.abs(y) <= semi) return { sup: 'Aproximación', zLim: zAp, semi, zAp, d };
    const zTr = zAp + (Math.abs(y) - semi) * o.trans;
    return { sup: zTr >= o.zShi ? 'Horizontal interna' : 'Transición', zLim: Math.min(zTr, o.zShi), semi, zAp, d };
  }

  function setupObstacleCalc(root) {
    const ids = ['x', 'y', 'z', 'h'];
    const inp = {};
    ids.forEach(k => { inp[k] = root.querySelector('#t6-' + k); });
    const btns = root.querySelectorAll('[data-obst]');
    const sync = () => { ids.forEach(k => { inp[k].value = obst[k]; }); updateObstacleCalc(root); };
    ids.forEach(k => inp[k].addEventListener('input', () => {
      obst[k] = +inp[k].value;
      btns.forEach(b => b.classList.remove('active'));
      updateObstacleCalc(root);
    }));
    btns.forEach(b => b.addEventListener('click', () => {
      obst = Object.assign({}, OBST_T6[+b.dataset.obst]);
      btns.forEach(x => x.classList.toggle('active', x === b));
      sync();
    }));
    sync();
  }

  function updateObstacleCalc(root) {
    const set = (id, v) => { root.querySelector(id).textContent = v; };
    set('#t6-x-lbl', fmt(obst.x, 0) + ' m'); set('#t6-y-lbl', fmt(obst.y, 0) + ' m');
    set('#t6-z-lbl', fmt(obst.z, 1) + ' m'); set('#t6-h-lbl', fmt(obst.h, 1) + ' m');
    const r = limiteAprox30R(obst.x, obst.y);
    const zObst = obst.z + obst.h;
    const res = root.querySelector('#t6-results'), concl = root.querySelector('#t6-conclusion');
    if (!r) {
      res.innerHTML = '';
      concl.innerHTML = '<p>El punto queda fuera de la superficie de aproximación (más allá de 15 km o antes del borde interior). Compruébalo contra el resto de superficies.</p>';
      return;
    }
    const dz = zObst - r.zLim;
    const hMax = r.zLim - obst.z;
    const tarjetas = [
      { lbl: 'Superficie que gobierna', val: r.sup, sub: 'semiancho de la aproximación: ' + fmt(r.semi, 1) + ' m' },
      { lbl: 'Cota límite', val: fmt(r.zLim, 2) + ' m', sub: 'cota del obstáculo: ' + fmt(zObst, 2) + ' m' },
      { lbl: dz > 0 ? 'Penetración' : 'Margen', val: (dz > 0 ? '+' : '−') + fmt(Math.abs(dz), 2) + ' m', cls: dz > 0 ? 'accent' : 'highlight', glow: dz > 0, sub: dz > 0 ? 'vulnera la servidumbre' : 'por debajo de la superficie' },
      { lbl: 'Altura máxima permitida', val: fmt(Math.max(hMax, 0), 1) + ' m', sub: 'sobre un terreno de ' + fmt(obst.z, 1) + ' m' }
    ];
    res.innerHTML = tarjetas.map(k => `
      <div class="runway-card ${k.glow ? 'highlight-glow' : ''}">
        <span class="runway-card-lbl">${k.lbl}</span>
        <span class="runway-card-val ${k.cls || ''}">${k.val}</span>
        <span class="runway-card-sub">${k.sub}</span>
      </div>`).join('');
    concl.innerHTML = dz > 0
      ? `<p><strong>Vulnera la servidumbre</strong> en ${fmt(dz, 2)} m. Debe reducirse a ${fmt(Math.max(hMax, 0), 1)} m, reubicarse o justificarse con un estudio aeronáutico o por apantallamiento.</p>`
      : `<p><strong>No penetra.</strong> Queda ${fmt(-dz, 2)} m por debajo de la superficie de ${r.sup.toLowerCase()}.</p>`;
  }

  // ==========================================
  // Utilidades compartidas por las fases nuevas (resumen, T7, T8, T9)
  // ==========================================
  const irAFase = id => {
    const i = (window.LEZG_FASES || []).findIndex(f => f.id === id);
    const tabs = document.querySelectorAll('#section-tabs .section-tab');
    if (i >= 0 && tabs[i]) tabs[i].click();
  };

  // Tabla con chips que filtran por una clave de cada fila
  function tablaFiltrable(root, sel, o) {
    const el = root.querySelector(sel);
    let f = 'todos';
    const n = k => (k === 'todos' ? o.rows.length : o.rows.filter(r => r[o.key] === k).length);
    const pinta = () => {
      el.innerHTML = `
        <div class="lezg-sem-summary">${[{ k: 'todos', l: 'Todos' }].concat(o.chips).filter(c => n(c.k)).map(c => `
          <button class="lezg-sem-chip ${f === c.k ? 'active' : ''}" data-f="${c.k}">${c.dot ? `<span class="lezg-dot lezg-dot-${c.k}"></span>` : ''}${c.l}<span class="lezg-sem-n">${n(c.k)}</span></button>`).join('')}</div>
        <div class="table-responsive">
          <table class="compact-table ${o.cls || 'lezg-sem-table'}">
            <thead><tr>${o.head.map(h => `<th>${h}</th>`).join('')}</tr></thead>
            <tbody>${o.rows.filter(r => f === 'todos' || r[o.key] === f).map(o.row).join('')}</tbody>
          </table>
        </div>`;
    };
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-f]');
      if (b) { f = b.dataset.f; pinta(); }
    });
    pinta();
  }

  const chipsEstado = lbl => ['verde', 'ambar', 'rojo', 'gris'].map(k => ({ k, l: lbl[k], dot: true }));
  const filaDictamen = lbl => s => `
    <tr>
      <td><span class="lezg-dot lezg-dot-${s.est}" title="${lbl[s.est]}"></span></td>
      <td><strong>${s.el}</strong></td>
      <td class="lezg-sem-res lezg-sem-res-${s.est}">${s.res}</td>
      <td>${s.act}</td>
    </tr>`;

  function tarjetas(el, items) {
    el.innerHTML = items.map(k => `
      <div class="runway-card ${k.glow ? 'highlight-glow' : ''}">
        <span class="runway-card-lbl">${k.lbl}</span>
        <span class="runway-card-val ${k.cls || ''}">${k.val}</span>
        <span class="runway-card-sub">${k.sub}</span>
      </div>`).join('');
  }

  // Barra horizontal con marcas de referencia (valores en las unidades de `max`)
  function barra(lbl, val, max, o = {}) {
    const pct = v => Math.min(100, (v / max) * 100);
    return `
      <div class="lezg-bar-row ${o.activo ? 'active' : ''}">
        <span class="lezg-bar-lbl">${lbl}</span>
        <span class="lezg-bar-track">
          <span class="lezg-bar-fill lezg-bar-${o.est || 'gris'}" style="width:${pct(val)}%"></span>
          ${(o.marcas || []).map(m => `<span class="lezg-bar-mark" style="left:${pct(m.v)}%" title="${m.t}"><i>${m.t}</i></span>`).join('')}
        </span>
        <span class="lezg-bar-val">${o.txt || ''}</span>
      </div>`;
  }

  // ==========================================
  // Resumen del proyecto
  // ==========================================
  const FLUJO = [
    { id: 'demanda', n: '02', t: 'Demanda', est: 'verde', r: '1,05 M de pasajeros en 2050; basta una pista' },
    { id: 't3', n: '03', t: 'Aeronave', est: 'ambar', r: 'Clave 4E; 7,9–10,4 t se quedan en tierra a peso máximo' },
    { id: 't4', n: '04', t: 'Pistas', est: 'verde', r: 'Se mantiene la orientación 12/30; faltan 193 m de TORA' },
    { id: 't5', n: '05', t: 'Rodaje y plataforma', est: 'ambar', r: 'Sin RET para el 787-9; push-back en el puesto PRKG 4' },
    { id: 't6', n: '06', t: 'Servidumbres', est: 'ambar', r: 'Aproximaciones libres; un edificio de 45,5 m por señalizar' },
    { id: 't7', n: '07', t: 'Ayudas visuales', est: 'verde', r: 'Conforme en lo verificable; marcas de espera por confirmar' },
    { id: 't8', n: '08', t: 'Terminal', est: 'ambar', r: 'Suficiente salvo el control de pasaportes: 4 puestos' },
    { id: 't9', n: '09', t: 'Lado tierra', est: 'ambar', r: 'Holgado; el 787-9 exige SEI de categoría 9' }
  ];

  const LIMITES_787 = [
    { id: 't3', t: 'Peso al despegue', v: '7,9–10,4 t', s: 'se quedan en tierra los días de calor, aun usando la 12R/30L' },
    { id: 't5', t: 'Salida de pista', v: '79 s', s: 'sin RET útil: sale por el extremo, 32 s más que con una RET' },
    { id: 't5', t: 'Puesto PRKG 4', v: 'Push-back', s: 'el giro autónomo (Ø 102,8 m) invade los puestos vecinos' },
    { id: 't8', t: 'Control de pasaportes', v: '40,6 min', s: 'espera P95 con 2 cabinas; con 4 baja a 11,7 min' },
    { id: 't9', t: 'Servicio contra incendios', v: 'Cat. 9', s: 'frente a la 7 actual; 194 s de respuesta en la 12R (límite 180 s)' }
  ];

  const TIPO_ACT = { operativa: 'Operativa', obra: 'Obra puntual', tramite: 'Trámite o reserva' };
  const ACTUACIONES = [
    { t: 'Tablas de peso al despegue según la temperatura y salidas pesadas en horas frescas', f: 't3', tema: 'T3', tipo: 'operativa' },
    { t: 'Ensanchar A-1 y A-5 a 23 m y el giro A-1/TA', f: 't5', tema: 'T3 · T5', tipo: 'obra' },
    { t: 'Recrecer 1,05 m el punto bajo de la 12R/30L en la próxima rehabilitación del firme', f: 't4', tema: 'T4', tipo: 'obra' },
    { t: 'Salir por el extremo (A-1 o A-5) y aceptar unos 79 s de ocupación de pista', f: 't5', tema: 'T5', tipo: 'operativa' },
    { t: 'Push-back obligatorio en el puesto PRKG 4', f: 't5', tema: 'T5', tipo: 'operativa' },
    { t: 'Reservar suelo para una RET de clase C a 2.370 m del umbral 30R', f: 't5', tema: 'T5', tipo: 'tramite' },
    { t: 'Señalizar el edificio de 45,5 m y pedir el estudio aeronáutico a AESA', f: 't6', tema: 'T6', tipo: 'tramite' },
    { t: 'Reducir las zonas libres de obstáculos a 420 m (12L) y 570 m (12R)', f: 't6', tema: 'T6', tipo: 'tramite' },
    { t: 'No autorizar más aerogeneradores en los 10 km del VOR/DME', f: 't6', tema: 'T6', tipo: 'tramite' },
    { t: 'Comprobar en campo las marcas de punto de espera antes del 31-12-2026', f: 't7', tema: 'T7', tipo: 'tramite' },
    { t: 'Ampliar el control de pasaportes a 4 puestos (cabinas o controles automáticos)', f: 't8', tema: 'T8', tipo: 'obra' },
    { t: 'No hacer coincidir dos llegadas no Schengen en 30 min; el 787-9, solo', f: 't8', tema: 'T8', tipo: 'operativa' },
    { t: 'SEI de categoría 9 en las ventanas del 787-9 con convenio con el SEI militar', f: 't9', tema: 'T9', tipo: 'operativa' },
    { t: 'Estación satélite o vial de emergencia hacia el extremo 12R', f: 't9', tema: 'T9', tipo: 'obra' },
    { t: 'Toma fija de 400 Hz en el puesto PRKG 4', f: 't9', tema: 'T9', tipo: 'obra' }
  ];

  function renderResumen(container) {
    container.innerHTML = `
      <div class="lezg-phase">
        ${header('Resumen del proyecto · Aeropuerto de Zaragoza (LEZG)',
          '¿Puede Zaragoza absorber el 787-9 y la demanda de 2050 sin grandes obras?',
          '<strong>Sí, con restricciones operativas y actuaciones puntuales.</strong> La demanda no es el problema: la pista, la terminal y el lado tierra tienen reserva. Los límites los pone el propio Boeing 787-9, y cada uno de ellos tiene su solución. Ocho estudios encadenados, de la demanda al lado tierra; pulsa cualquiera para ver el detalle.')}

        ${kpis([
          { lbl: 'Pasajeros en 2050', val: '1,05 M', sub: 'frente a 707.493 en 2025 · 444 pax/h en la hora punta', cls: 'accent' },
          { lbl: 'Uso de la pista en la punta', val: '13 %', sub: 'de la capacidad de una pista; basta con la existente' },
          { lbl: 'Condicionantes del 787-9', val: '5', sub: 'peso, salida de pista, puesto, pasaportes y bomberos', cls: 'highlight', glow: true },
          { lbl: 'Grandes obras necesarias', val: '0', sub: 'ni ampliar ni reorientar la pista, ni ampliar la terminal', cls: 'accent' }
        ])}

        <div class="methodology-block">
          <div class="block-header"><span class="block-number">A</span><h3 class="block-title">El recorrido, paso a paso</h3></div>
          <p class="block-description">Cada tarjeta resume la conclusión de un tema. El punto indica si el aeropuerto cumple tal cual, cumple con una restricción o necesita actuar.</p>
          <div class="lezg-flow">${FLUJO.map(p => `
            <button class="lezg-flow-card" data-goto="${p.id}">
              <span class="lezg-flow-top"><span class="lezg-flow-n">${p.n}</span><span class="lezg-dot lezg-dot-${p.est}"></span></span>
              <strong>${p.t}</strong>
              <span>${p.r}</span>
            </button>`).join('')}
          </div>
        </div>

        <div class="methodology-block">
          <div class="block-header"><span class="block-number">B</span><h3 class="block-title">Lo que impone el 787-9</h3></div>
          <p class="block-description">El avión es compatible con la clave 4E del aeropuerto. Lo que cambia con él son cinco condicionantes concretos, repartidos por los distintos temas.</p>
          <div class="lezg-flow lezg-flow-5">${LIMITES_787.map(l => `
            <button class="lezg-flow-card" data-goto="${l.id}">
              <span class="lezg-flow-top"><span class="lezg-flow-n">${l.t}</span></span>
              <strong class="lezg-flow-val">${l.v}</strong>
              <span>${l.s}</span>
            </button>`).join('')}
          </div>
        </div>

        <div class="methodology-block">
          <div class="block-header"><span class="block-number">C</span><h3 class="block-title">Qué habría que hacer</h3></div>
          <p class="block-description">Las actuaciones que proponen los estudios, agrupadas por la dificultad de ponerlas en marcha. Casi todas son de gestión: solo una minoría exige obra, y siempre puntual.</p>
          <div id="res-act"></div>
        </div>

        <div class="methodology-block">
          <div class="block-header"><span class="block-number">D</span><h3 class="block-title">Método común</h3></div>
          <p class="block-description">Todos los estudios parten de fuentes oficiales (AIP de ENAIRE, Aena, el manual de planificación de Boeing, NOAA, IGN) y aplican los criterios del Anexo 14 tal como se explican en clase. Cada tema usa una hoja de cálculo reproducible, termina en un dictamen y declara los límites de sus datos. Dos pistas se reparten el trabajo: la 12L/30R (ILS, aterrizaje y rodaje) y la 12R/30L (despegue pesado).</p>
        </div>

        ${dictamen('<strong>Viable sin grandes obras.</strong> El aeropuerto está sobredimensionado para la demanda de 2050 y admite el 787-9 con tablas de peso, push-back, un cuarto puesto de pasaportes, el servicio contra incendios reforzado y unas pocas actuaciones puntuales de firme y de servidumbres.', 'ok')}
      </div>`;

    container.querySelector('.lezg-phase').addEventListener('click', e => {
      const b = e.target.closest('[data-goto]');
      if (b) irAFase(b.dataset.goto);
    });
    tablaFiltrable(container, '#res-act', {
      rows: ACTUACIONES, key: 'tipo', cls: 'lezg-act-table',
      chips: Object.keys(TIPO_ACT).map(k => ({ k, l: TIPO_ACT[k] })),
      head: ['Actuación', 'Tema', 'Tipo'],
      row: a => `
        <tr>
          <td>${a.t}</td>
          <td><button class="lezg-link-tema" data-goto="${a.f}">${a.tema}</button></td>
          <td><span class="lezg-tipo lezg-tipo-${a.tipo}">${TIPO_ACT[a.tipo]}</span></td>
        </tr>`
    });
  }

  // ==========================================
  // Fase 6 · Tema 7: ayudas visuales
  // ==========================================
  const LBL_T7 = { verde: 'Cumple', ambar: 'A confirmar', rojo: 'No cumple', gris: 'No verificable' };
  const SEMAFORO_T7 = [
    { el: 'Fajas de umbral', est: 'verde', res: 'Cumple', act: '12 fajas en las dos cabeceras, como exige una pista de 45 m' },
    { el: 'Eje de pista', est: 'verde', res: 'Cumple', act: 'Trazo de 30,0 m y hueco de 20,1 m' },
    { el: 'Fajas laterales', est: 'verde', res: 'Cumple', act: 'Continuas, de unos 1,0 m de anchura' },
    { el: 'Prolongación del eje de A-1', est: 'verde', res: 'Cumple', act: 'Entre 58 y 63 m, a unos 0,9 m del eje, frente a los 60 m exigidos' },
    { el: 'Umbral desplazado', est: 'verde', res: 'No existe', act: 'No hace falta; coherente con el estudio de servidumbres' },
    { el: 'Marca de verificación del VOR', est: 'verde', res: 'Coherente', act: 'El AIP declara «VOR: No» y no se ve ninguna' },
    { el: 'Pares de la zona de contacto', est: 'ambar', res: 'Coincide con la figura', act: '5 pares en las posiciones de la figura de clase; falta el de 450 m, a confirmar' },
    { el: 'Punto de visada', est: 'ambar', res: 'Desviación a explicar', act: '389,6 m (30R) y 490,1 m (12L) frente a 400 m; quizá coordinado con el PAPI' },
    { el: 'Marca de punto de espera', est: 'ambar', res: 'Válida hasta el 31-12-2026', act: 'Marca de 1,2–1,3 m a unos 120 m: posible variante A1/B1, comprobar en campo' },
    { el: 'Anchura del eje (CAT II/III)', est: 'gris', res: 'No concluyente', act: 'Unos 0,9 m con ±0,25 m de incertidumbre en la ortofoto' },
    { el: 'Señal designadora', est: 'gris', res: 'Tamaño no verificable', act: '«30R» y «12L» con caracteres de 15,2 m; el tema no da la altura' },
    { el: 'Líneas rojas de plataforma', est: 'gris', res: 'No se distinguen', act: 'La ortofoto no permite auditarlas; pedir fotografías' }
  ];
  // Marcado de la zona de aterrizaje (distancias desde el umbral del AIP, m)
  const ZONA_T7 = {
    '30R': { visada: 389.6, papi: 383.5 },
    '12L': { visada: 490.1, papi: 504.3 }
  };
  const PARES_T7 = [[150, 3], [300, 3], [450, 0], [600, 2], [750, 1], [900, 1]];
  let zonaT7 = '30R';

  function renderT7(container) {
    container.innerHTML = `
      <div class="lezg-phase">
        ${header('Fase 6 · Tema 7 · Ayudas visuales',
          'Auditoría del marcado de la pista 12L/30R',
          'Se audita sobre ortofoto de 0,34 m por píxel el marcado de la pista civil, la del ILS, frente a los criterios del tema y al AIP: umbral, eje, zona de contacto, punto de visada y puntos de espera. Lo que la imagen no permite medir se declara como no verificable en lugar de darlo por bueno.')}

        ${kpis([
          { lbl: 'Fajas de umbral', val: '12', sub: 'en las dos cabeceras · es lo que exige una pista de 45 m', cls: 'accent' },
          { lbl: 'Punto de visada', val: '390 · 490 m', sub: 'en 30R y 12L frente a 400 m de la tabla', cls: 'highlight', glow: true },
          { lbl: 'Puntos de espera', val: '119,8 m', sub: 'al eje de pista; el estudio de rodaje midió 121 m' },
          { lbl: 'Cartas con GNSS', val: '0 de 15', sub: 'todas las aproximaciones publicadas son convencionales' }
        ])}

        <div class="methodology-block lezg-calc" id="lezg-calc-t7">
          <div class="block-header"><span class="block-number">A</span><h3 class="block-title">Zona de aterrizaje: lo previsto frente a lo medido</h3></div>
          <p class="block-description">Para una pista de más de 2.400 m la tabla coloca el inicio del punto de visada a <strong>400 m</strong> del umbral y seis pares de zona de contacto cada 150 m. Elige la cabecera y compara con lo que muestra la ortofoto.</p>
          <div class="lezg-calc-presets">
            <button class="toggle-btn active" data-z="30R">Cabecera 30R</button>
            <button class="toggle-btn" data-z="12L">Cabecera 12L</button>
          </div>
          <div class="lezg-zona-svg" id="t7-svg"></div>
          <div class="lezg-kpi-grid" id="t7-res"></div>
          <div class="runway-conclusion-box" id="t7-concl"></div>
        </div>

        <div class="lezg-figure-grid">
          <div class="methodology-block">
            <div class="block-header"><span class="block-number">B</span><h3 class="block-title">Umbral y eje</h3></div>
            <p class="block-description">Las dos cabeceras tienen <strong>12 fajas</strong> y un eje de <strong>30 m de trazo y 20 m de hueco</strong>, medidos con perfiles de intensidad sobre la imagen rectificada.</p>
            ${figura('img/lezg/t7_umbral.jpg', 'Umbrales de la 30R y la 12L sobre la ortofoto rectificada, con la escala en metros desde el umbral.')}
          </div>
          <div class="methodology-block">
            <div class="block-header"><span class="block-number">C</span><h3 class="block-title">Punto de espera</h3></div>
            <p class="block-description">La marca queda a <strong>119,8 m</strong> del eje y mide 1,2–1,3 m de grosor, posible variante A1/B1 que solo es válida hasta el 31 de diciembre de 2026.</p>
            ${figura('img/lezg/t7_espera.jpg', 'Marca de punto de espera de la salida A-1 a unos 120 m del eje de pista, con el punto de espera de la calle.')}
          </div>
        </div>

        <div class="methodology-block">
          <div class="block-header"><span class="block-number">D</span><h3 class="block-title">Dictamen por elemento</h3></div>
          <p class="block-description">Doce comprobaciones. Filtra por resultado para ver qué cumple, qué hay que confirmar y qué la ortofoto no permite verificar.</p>
          <div id="t7-sem"></div>
        </div>

        ${dictamen('<strong>Conforme en lo verificable.</strong> No falta ninguna ayuda obligatoria en la pista. Antes del 31 de diciembre de 2026 conviene comprobar en campo las marcas de espera, pedir a Aena el criterio del punto de visada y obtener fotografías de los letreros y de las líneas de plataforma.', 'ok')}
      </div>`;

    container.querySelectorAll('[data-z]').forEach(b => b.addEventListener('click', () => {
      zonaT7 = b.dataset.z;
      container.querySelectorAll('[data-z]').forEach(x => x.classList.toggle('active', x === b));
      pintaZonaT7(container);
    }));
    pintaZonaT7(container);
    tablaFiltrable(container, '#t7-sem', {
      rows: SEMAFORO_T7, key: 'est', chips: chipsEstado(LBL_T7),
      head: ['', 'Elemento', 'Resolución', 'Detalle'], row: filaDictamen(LBL_T7)
    });
  }

  function pintaZonaT7(root) {
    const z = ZONA_T7[zonaT7];
    const X0 = 40, K = 680 / 950, x = m => X0 + m * K;
    const esp = '30R' === zonaT7 ? 'desviación probable, a confirmar' : 'desviación clara';
    const pares = PARES_T7.map(([m, n]) => {
      const falta = n === 0;
      return `<rect class="svg-pair ${falta ? 'missing' : ''}" x="${x(m)}" y="84" width="${22.7 * K}" height="46" rx="1" />` +
        `<text class="svg-seg-lbl" x="${x(m) + 11.35 * K}" y="76">${falta ? '—' : n}</text>`;
    }).join('');
    const ticks = [0, 200, 400, 600, 800].map(m =>
      `<text class="svg-thr" x="${x(m)}" y="162">${m} m</text>`).join('');
    root.querySelector('#t7-svg').innerHTML = `
      <svg viewBox="0 0 760 215" role="img" aria-label="Marcado de la zona de aterrizaje de la cabecera ${zonaT7}">
        <rect class="svg-runway" x="${X0}" y="70" width="690" height="74" />
        ${pares}
        <rect class="svg-aim" x="${x(z.visada)}" y="78" width="${45 * K}" height="58" />
        <line class="svg-ref-line" x1="${x(400)}" x2="${x(400)}" y1="44" y2="150" />
        <line class="svg-papi-line" x1="${x(z.papi)}" x2="${x(z.papi)}" y1="64" y2="150" />
        <text class="svg-mark-lbl svg-ref-lbl" x="${x(400)}" y="38">previsto: 400 m</text>
        ${ticks}
        <text class="svg-mark-lbl svg-aim-lbl" x="${x(z.visada) + 22 * K}" y="184">visada medida: ${fmt(z.visada, 1)} m</text>
        <text class="svg-mark-lbl svg-papi-lbl" x="${x(z.papi)}" y="204">origen del PAPI: ${fmt(z.papi, 1)} m</text>
      </svg>`;
    const dev = z.visada - 400;
    tarjetas(root.querySelector('#t7-res'), [
      { lbl: 'Inicio del punto de visada', val: fmt(z.visada, 1) + ' m', sub: 'medido sobre la ortofoto', cls: 'accent' },
      { lbl: 'Desviación respecto a 400 m', val: (dev > 0 ? '+' : '−') + fmt(Math.abs(dev), 1) + ' m', sub: esp, cls: 'highlight', glow: Math.abs(dev) > 50 },
      { lbl: 'Distancia al origen del PAPI', val: fmt(Math.abs(z.visada - z.papi), 1) + ' m', sub: 'aproximado con los datos del AIP' },
      { lbl: 'Par de zona de contacto a 450 m', val: 'No pintado', sub: 'cae a menos de 50 m de la visada' }
    ]);
    root.querySelector('#t7-concl').innerHTML = zonaT7 === '12L'
      ? '<p><strong>Desviación clara.</strong> La visada empieza a 490 m: queda a 14 m del origen de la senda del PAPI y a 90 m de los 400 m de la tabla. Es coherente con una coordinación con el PAPI, pero es hipótesis propia que debe confirmar Aena.</p>'
      : '<p><strong>Desviación probable de unos 10 m.</strong> La visada está a 6 m del origen del PAPI y a 10 m de los 400 m: la comparación no es concluyente con la precisión de la imagen, de ±0,4 m entre señales y ±8,5 m en posición absoluta.</p>';
  }

  // ==========================================
  // Fase 7 · Tema 8: edificio terminal
  // ==========================================
  const LBL_T8 = { verde: 'Con reserva', ambar: 'Ajustado', rojo: 'Déficit', gris: 'No verificable' };
  const SEMAFORO_T8 = [
    { el: 'Control de pasaportes', est: 'rojo', res: 'Déficit', act: 'Espera P95 de 20,8 min (B737) y 40,6 min (B787-9) con 2 cabinas. Ampliar a 4 puestos con controles automáticos' },
    { el: 'Carruseles de equipaje', est: 'gris', res: 'Número suficiente', act: '2 necesarios de 3; el frente útil (92 m, y 141 m para el 787-9) no está publicado' },
    { el: 'Salas de embarque y de recogida', est: 'gris', res: 'No verificables', act: 'Necesidad de 411 + 316 m² y 463 m²; Aena no publica las superficies' },
    { el: 'Filtro de seguridad', est: 'verde', res: 'Reserva de 2 líneas', act: 'Se agota solo en el escenario de estrés con 120 pax/h; abrir 2 de 4 líneas en la punta' },
    { el: 'Facturación, puertas y puestos', est: 'verde', res: 'Reserva amplia', act: '4 mostradores necesarios de 15; reasignar el espacio sobrante y abrir solo los precisos' }
  ];
  const ESC_T8 = [
    { k: 'pes', lbl: 'Pesimista', php: 389, mos: 4, l180: 2, l120: 2 },
    { k: 'base', lbl: 'Base', php: 444, mos: 4, l180: 2, l120: 3, def: true },
    { k: 'opt', lbl: 'Optimista corregido', php: 533, mos: 5, l180: 2, l120: 3 },
    { k: 'est', lbl: 'Estrés', php: 671, mos: 6, l180: 3, l120: 4 }
  ];
  const CAP_T8 = { fact: 1797, seg180: 1222, seg120: 815, puertas: 2454, carr: 1970 };
  const PASAP = {
    b737: { nombre: 'B737-800', sub: '161 pasajeros no Schengen', casos: {
      2: { m: 10.8, p: 20.8, c: 94, n: 'Subóptimo', est: 'ambar' },
      3: { m: 4.3, p: 8.6, c: 60, n: 'Óptimo', est: 'verde' } } },
    b787: { nombre: 'B787-9', sub: '290 plazas, no Schengen', casos: {
      2: { m: 21.5, p: 40.6, c: 180, n: 'Infradimensionado', est: 'rojo' },
      3: { m: 11.3, p: 21.1, c: 143, n: 'Subóptimo', est: 'ambar' },
      4: { m: 6.2, p: 11.7, c: 106, n: 'Óptimo', est: 'verde' } } }
  };
  let t8 = { esc: 'base', seg: 180, avi: 'b787', cab: 2 };

  function renderT8(container) {
    container.innerHTML = `
      <div class="lezg-phase">
        ${header('Fase 7 · Tema 8 · Edificio terminal',
          'Dimensionamiento y diagnóstico de la terminal',
          'Con la demanda del tema 2 (444 pasajeros en la hora punta, 222 en cada sentido) se calculan los recursos necesarios en cada eslabón del proceso (facturación, seguridad, pasaportes, salas, carruseles) y se comprueban las esperas con tres herramientas: la fórmula de Erlang, una tabla temporal y una simulación de Monte Carlo. Después se compara con lo que hay.')}

        ${kpis([
          { lbl: 'Capacidad actual de la terminal', val: '1.220 pax/h', sub: 'limitada por seguridad · 2,8 veces la hora punta de 2050', cls: 'accent' },
          { lbl: 'Mostradores de facturación', val: '4 de 15', sub: 'necesarios frente a existentes' },
          { lbl: 'Espera P95 en pasaportes', val: '40,6 min', sub: 'con 2 cabinas y un 787-9 · objetivo 15 min', cls: 'highlight', glow: true },
          { lbl: 'Puestos de pasaportes propuestos', val: '4', sub: 'la espera baja a 11,7 min', cls: 'accent' }
        ])}

        <div class="methodology-block lezg-calc" id="lezg-calc-t8a">
          <div class="block-header"><span class="block-number">A</span><h3 class="block-title">¿Aguanta el edificio la demanda de 2050?</h3></div>
          <p class="block-description">La capacidad de cada subsistema se expresa en pasajeros en hora punta equivalentes y se compara con la demanda del escenario elegido. Cambia también el rendimiento de las líneas de seguridad, que es el parámetro más incierto.</p>
          <div class="lezg-calc-controls lezg-calc-controls-2">
            <div class="lezg-slider"><span>Escenario de demanda 2050</span>
              <div class="button-toggle-group">${ESC_T8.map(e => `<button class="toggle-btn ${e.def ? 'active' : ''}" data-esc="${e.k}">${e.lbl}</button>`).join('')}</div></div>
            <div class="lezg-slider"><span>Rendimiento de una línea de seguridad</span>
              <div class="button-toggle-group">
                <button class="toggle-btn active" data-seg="180">180 pax/h</button>
                <button class="toggle-btn" data-seg="120">120 pax/h</button>
              </div></div>
          </div>
          <div class="lezg-kpi-grid" id="t8a-res"></div>
          <div class="lezg-bars" id="t8a-bars"></div>
          <div class="runway-conclusion-box" id="t8a-concl"></div>
        </div>

        <div class="methodology-block lezg-calc" id="lezg-calc-t8b">
          <div class="block-header"><span class="block-number">B</span><h3 class="block-title">El cuello de botella: el control de pasaportes</h3></div>
          <p class="block-description">Simulación de Monte Carlo (3.000 réplicas) de la llegada de un vuelo no Schengen, con un servicio de 30 s por pasajero. Elige el avión y el número de cabinas: el objetivo es que el 95 % de los pasajeros espere menos de <strong>15 min</strong>. Hoy hay 2 cabinas.</p>
          <div class="lezg-calc-controls lezg-calc-controls-2">
            <div class="lezg-slider"><span>Avión</span>
              <div class="button-toggle-group">
                <button class="toggle-btn" data-avi="b737">B737-800</button>
                <button class="toggle-btn active" data-avi="b787">B787-9</button>
              </div></div>
            <div class="lezg-slider"><span>Cabinas de pasaportes</span>
              <div class="button-toggle-group" id="t8b-cab"></div></div>
          </div>
          <div class="lezg-kpi-grid" id="t8b-res"></div>
          <div class="lezg-bars" id="t8b-bars"></div>
          <div class="runway-conclusion-box" id="t8b-concl"></div>
        </div>

        <div class="lezg-figure-grid">
          <div class="methodology-block">
            <div class="block-header"><span class="block-number">C</span><h3 class="block-title">La cola, minuto a minuto</h3></div>
            <p class="block-description">Llegadas al filtro de seguridad frente a la capacidad de 2 y 4 líneas, y cola pendiente en pasaportes tras un vuelo no Schengen.</p>
            ${figura('img/lezg/t8_esperas.jpg', 'Comprobación temporal por intervalos de 10 min: (a) seguridad, (b) cola en pasaportes con 2 y 3 cabinas.')}
          </div>
          <div class="methodology-block">
            <div class="block-header"><span class="block-number">D</span><h3 class="block-title">Esquema funcional</h3></div>
            <p class="block-description">Cada flujo con sus recursos: salidas, llegadas y los controles Schengen y no Schengen que comparten el edificio de 2008.</p>
            ${figura('img/lezg/t8_esquema.jpg', 'Esquema funcional de la terminal con los flujos de salida y de llegada y los recursos de cada eslabón.')}
          </div>
        </div>

        <div class="methodology-block">
          <div class="block-header"><span class="block-number">E</span><h3 class="block-title">Prioridades de actuación</h3></div>
          <div id="t8-sem"></div>
        </div>

        ${dictamen('<strong>Suficiente en 2050, salvo el control de pasaportes.</strong> No hay que ampliar el edificio: basta ampliar pasaportes a 4 puestos por fases en el espacio ya ganado en la reforma de 2026, separar las llegadas no Schengen y abrir solo los recursos necesarios en cada franja. Conviene reservar suelo para una ampliación modular.', 'ok')}
      </div>`;

    const act = (sel, attr, val) => container.querySelectorAll(sel).forEach(b => b.classList.toggle('active', b.dataset[attr] === String(val)));
    container.querySelectorAll('[data-esc]').forEach(b => b.addEventListener('click', () => { t8.esc = b.dataset.esc; act('[data-esc]', 'esc', t8.esc); pintaT8a(container); }));
    container.querySelectorAll('[data-seg]').forEach(b => b.addEventListener('click', () => { t8.seg = +b.dataset.seg; act('[data-seg]', 'seg', t8.seg); pintaT8a(container); }));
    container.querySelectorAll('[data-avi]').forEach(b => b.addEventListener('click', () => {
      t8.avi = b.dataset.avi;
      if (!PASAP[t8.avi].casos[t8.cab]) t8.cab = 3;
      act('[data-avi]', 'avi', t8.avi); pintaT8b(container);
    }));
    container.querySelector('#t8b-cab').addEventListener('click', e => {
      const b = e.target.closest('[data-cab]');
      if (b) { t8.cab = +b.dataset.cab; pintaT8b(container); }
    });
    pintaT8a(container);
    pintaT8b(container);
    tablaFiltrable(container, '#t8-sem', {
      rows: SEMAFORO_T8, key: 'est', chips: chipsEstado(LBL_T8),
      head: ['', 'Subsistema', 'Situación', 'Actuación'], row: filaDictamen(LBL_T8)
    });
  }

  function pintaT8a(root) {
    const e = ESC_T8.find(x => x.k === t8.esc);
    const lin = t8.seg === 180 ? e.l180 : e.l120;
    const capSeg = t8.seg === 180 ? CAP_T8.seg180 : CAP_T8.seg120;
    const filas = [
      { l: 'Facturación · 15 mostradores', v: CAP_T8.fact },
      { l: 'Seguridad · 4 líneas', v: capSeg },
      { l: 'Puertas · 6 puertas', v: CAP_T8.puertas },
      { l: 'Carruseles · 3', v: CAP_T8.carr }
    ];
    const min = Math.min(...filas.map(f => f.v));
    tarjetas(root.querySelector('#t8a-res'), [
      { lbl: 'Hora punta de 2050', val: fmt(e.php) + ' pax/h', sub: 'escenario ' + e.lbl.toLowerCase(), cls: 'accent' },
      { lbl: 'Mostradores necesarios', val: e.mos + ' de 15', sub: 'con un 40 % de pasajeros en mostrador' },
      { lbl: 'Líneas de seguridad necesarias', val: lin + ' de 4', sub: 'a ' + t8.seg + ' pax/h por línea', cls: lin >= 4 ? 'highlight' : '', glow: lin >= 4 },
      { lbl: 'Margen del eslabón más débil', val: fmt(min / e.php, 1) + ' ×', sub: 'capacidad dividida por la demanda', cls: 'highlight' }
    ]);
    const max = 2600;
    root.querySelector('#t8a-bars').innerHTML = filas.map(f => barra(f.l, f.v, max, {
      est: f.v === min ? 'ambar' : 'gris',
      txt: fmt(f.v) + ' pax/h',
      marcas: [{ v: e.php, t: 'Demanda ' + fmt(e.php) }]
    })).join('') + '<p class="lezg-bars-leg"><span class="lezg-bars-leg-mark"></span> demanda del escenario · el naranja marca el cuello de botella</p>';
    root.querySelector('#t8a-concl').innerHTML = min > e.php
      ? `<p><strong>El edificio tiene reserva en todos los eslabones medidos.</strong> El filtro de seguridad es el más justo, con ${fmt(min / e.php, 1)} veces la demanda. Esta comprobación no incluye el control de pasaportes, que depende del tamaño de cada vuelo y no de la hora punta.</p>`
      : '<p><strong>Algún eslabón queda por debajo de la demanda.</strong></p>';
  }

  function pintaT8b(root) {
    const a = PASAP[t8.avi], c = a.casos[t8.cab];
    root.querySelector('#t8b-cab').innerHTML = Object.keys(a.casos).map(k => `<button class="toggle-btn ${+k === t8.cab ? 'active' : ''}" data-cab="${k}">${k} cabinas</button>`).join('');
    tarjetas(root.querySelector('#t8b-res'), [
      { lbl: 'Espera media', val: fmt(c.m, 1) + ' min', sub: a.nombre + ' · ' + a.sub },
      { lbl: 'Espera del percentil 95', val: fmt(c.p, 1) + ' min', sub: 'objetivo: 15 min como máximo', cls: c.est === 'verde' ? 'accent' : 'highlight', glow: c.est === 'rojo' },
      { lbl: 'Cola máxima (P95)', val: fmt(c.c) + ' pax', sub: 'dimensiona el área de espera' },
      { lbl: 'Nivel de servicio', val: c.n, sub: t8.cab === 2 ? 'es la dotación actual' : 'propuesta' }
    ]);
    root.querySelector('#t8b-bars').innerHTML = Object.keys(a.casos).map(k => {
      const x = a.casos[k];
      return barra(k + ' cabinas', x.p, 45, { est: x.est, activo: +k === t8.cab, txt: fmt(x.p, 1) + ' min', marcas: [{ v: 15, t: 'Objetivo 15 min' }] });
    }).join('') + '<p class="lezg-bars-leg"><span class="lezg-bars-leg-mark"></span> objetivo de 15 min · espera del percentil 95</p>';
    const ok = c.est === 'verde';
    root.querySelector('#t8b-concl').innerHTML = ok
      ? `<p><strong>Cumple el objetivo.</strong> Con ${t8.cab} cabinas el 95 % de los pasajeros del ${a.nombre} espera menos de ${fmt(c.p, 1)} min.</p>`
      : `<p><strong>No cumple el objetivo de 15 min.</strong> Con ${t8.cab} cabinas el percentil 95 llega a ${fmt(c.p, 1)} min; hacen falta ${t8.avi === 'b787' ? 4 : 3} puestos.</p>`;
  }

  // ==========================================
  // Fase 8 · Tema 9: lado tierra e instalaciones
  // ==========================================
  const LBL_T9 = { verde: 'Suficiente', ambar: 'Con restricción', rojo: 'Insuficiente', gris: 'Incertidumbre alta' };
  const SEMAFORO_T9 = [
    { el: 'Viales y glorieta de acceso', est: 'verde', res: 'Holgados', act: 'Relación volumen/capacidad de 0,13 (0,17 en la glorieta)' },
    { el: 'Autobús urbano (línea 505)', est: 'verde', res: 'Suficiente', act: 'Cubre la demanda sin necesidad de servicio las 24 h' },
    { el: 'Aparcamiento P1', est: 'verde', res: 'Con reserva', act: '817 plazas frente a 502 necesarias; en el escenario de estrés quedan 56' },
    { el: 'Combustible', est: 'verde', res: 'Suficiente', act: 'Depósito de Exolum de 1.200 m³; una cisterna basta, tres en la hora del 787-9' },
    { el: 'Servicio de extinción de incendios (SEI)', est: 'rojo', res: 'Categoría insuficiente', act: 'El 787-9 exige la 9 y el servicio civil es de 7 (8/9 a demanda); 194 s al umbral 12R' },
    { el: 'Energía en plataforma', est: 'ambar', res: 'Con restricción', act: '2 GPU, 4 con el 787-9; 400 Hz fijo en PRKG 4' },
    { el: 'Pasajeros de movilidad reducida', est: 'gris', res: 'No verificable', act: '6,7 PMR por hora; 2 ambulifts, uno de fuselaje ancho. Faltan datos públicos' },
    { el: 'Terminal de carga', est: 'gris', res: 'Incertidumbre alta', act: '182.886 t en 2025: 7.357 m² totales necesarios frente a ≥ 10.000 m²' }
  ];
  const PARQUES_T9 = [
    { u: '30R', civil: 876, mil: 4150 },
    { u: '12L', civil: 2214, mil: 1836 },
    { u: '30L', civil: 2588, mil: 1206 },
    { u: '12R', civil: 5941, mil: 2810 }
  ];
  const SEI_T9 = { LIM: 180, OBJ: 120, K: 1.15 };
  const PARKING_T9 = [
    { k: 'pes', lbl: 'Pesimista', n: 440 },
    { k: 'base', lbl: 'Base', n: 502, def: true },
    { k: 'opt', lbl: 'Optimista corregido', n: 604 },
    { k: 'est', lbl: 'Estrés', n: 761 }
  ];
  let t9 = { v: 60, park: 'base' };

  function renderT9(container) {
    container.innerHTML = `
      <div class="lezg-phase">
        ${header('Fase 8 · Tema 9 · Lado tierra e instalaciones',
          'Accesos, aparcamiento y servicios del aeropuerto',
          'Se dimensionan los servicios que rodean a la terminal y a la plataforma: viales de acceso, transporte público, aparcamiento, movilidad reducida, carga, energía en plataforma, combustible y servicio de extinción de incendios (SEI). El 787-9 solo cambia la categoría del SEI y la energía en su puesto; todo lo demás tiene reserva.')}

        ${kpis([
          { lbl: 'Viales: volumen / capacidad', val: '0,13', sub: 'en la glorieta de acceso, 0,17', cls: 'accent' },
          { lbl: 'Reserva del aparcamiento P1', val: '+315', sub: '817 plazas frente a 502 necesarias' },
          { lbl: 'Categoría SEI del 787-9', val: 'Cat. 9', sub: 'el servicio civil es de categoría 7 (8/9 a demanda)', cls: 'highlight' },
          { lbl: 'Respuesta al umbral 12R', val: '194 s', sub: 'frente a 180 s de límite y 120 s de objetivo', cls: 'accent', glow: true }
        ])}

        <div class="methodology-block lezg-calc" id="lezg-calc-t9a">
          <div class="block-header"><span class="block-number">A</span><h3 class="block-title">¿Llegan a tiempo los bomberos a cada cabecera?</h3></div>
          <p class="block-description">El tiempo de respuesta es el recorrido desde el parque de bomberos hasta cada umbral (distancia en línea recta × 1,15) a la velocidad elegida. Hay dos parques: el civil, junto a la plataforma, y el militar, al sur. El límite es de <strong>180 s</strong> y el objetivo, de <strong>120 s</strong>.</p>
          <div class="lezg-calc-controls lezg-calc-controls-2">
            <label class="lezg-slider">
              <span>Velocidad del vehículo <strong id="t9-v-lbl"></strong></span>
              <input type="range" class="custom-range" id="t9-v" min="40" max="100" step="5" value="60" />
            </label>
            <div class="lezg-slider"><span>Atajos</span>
              <div class="button-toggle-group">
                <button class="toggle-btn active" data-v="60">60 km/h · cálculo</button>
                <button class="toggle-btn" data-v="80">80 km/h · vial de emergencia</button>
              </div></div>
          </div>
          <div class="lezg-bars" id="t9a-bars"></div>
          <div class="runway-conclusion-box" id="t9a-concl"></div>
          ${figura('img/lezg/t9_sei.jpg', 'Parques de bomberos civil y militar con la distancia en línea recta al umbral más cercano de cada uno (círculos de 2.000 m), sobre la carta del AIP.')}
          <div class="table-responsive">
            <table class="compact-table">
              <thead><tr><th>Dotación mínima</th><th>Categoría 7 (actual)</th><th>Categoría 9 (787-9)</th></tr></thead>
              <tbody>
                <tr><td>Agua</td><td>12.100 L</td><td>24.300 L</td></tr>
                <tr><td>Caudal de espuma</td><td>5.300 L/min</td><td>9.000 L/min</td></tr>
                <tr><td>Agente complementario (polvo)</td><td>225 kg</td><td>450 kg</td></tr>
                <tr><td>Vehículos</td><td>2</td><td>3</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="methodology-block lezg-calc" id="lezg-calc-t9b">
          <div class="block-header"><span class="block-number">B</span><h3 class="block-title">Aparcamiento: necesidad frente a oferta</h3></div>
          <p class="block-description">Plazas necesarias en 2050 (en el caso base, 65 de corta estancia y 437 de larga) frente a las <strong>817</strong> del aparcamiento P1.</p>
          <div class="lezg-calc-presets">${PARKING_T9.map(p => `<button class="toggle-btn ${p.def ? 'active' : ''}" data-park="${p.k}">${p.lbl}</button>`).join('')}</div>
          <div class="lezg-bars" id="t9b-bars"></div>
          <div class="runway-conclusion-box" id="t9b-concl"></div>
        </div>

        <div class="methodology-block">
          <div class="block-header"><span class="block-number">C</span><h3 class="block-title">Accesos y conflictos</h3></div>
          <p class="block-description">Los flujos de pasajeros, vehículos, mercancías y emergencias del lado tierra y sus puntos de conflicto.</p>
          ${figura('img/lezg/t9_accesos.jpg', 'Esquema de accesos y flujos del lado tierra con los puntos de conflicto señalados.')}
        </div>

        <div class="methodology-block">
          <div class="block-header"><span class="block-number">D</span><h3 class="block-title">Dictamen por servicio</h3></div>
          <div id="t9-sem"></div>
        </div>

        ${dictamen('<strong>Lado tierra holgado; el límite es el SEI.</strong> Las prioridades son el servicio contra incendios de categoría 9 en las ventanas del 787-9 mediante convenio con el SEI militar, una estación satélite o un vial de emergencia hacia el extremo 12R, y una toma fija de 400 Hz en PRKG 4. Movilidad reducida, carga y energía quedan con incertidumbre alta por falta de datos públicos.', 'ok')}
      </div>`;

    const v = container.querySelector('#t9-v');
    const btns = container.querySelectorAll('[data-v]');
    v.addEventListener('input', () => {
      t9.v = +v.value;
      btns.forEach(b => b.classList.toggle('active', +b.dataset.v === t9.v));
      pintaT9a(container);
    });
    btns.forEach(b => b.addEventListener('click', () => {
      t9.v = +b.dataset.v; v.value = t9.v;
      btns.forEach(x => x.classList.toggle('active', x === b));
      pintaT9a(container);
    }));
    container.querySelectorAll('[data-park]').forEach(b => b.addEventListener('click', () => {
      t9.park = b.dataset.park;
      container.querySelectorAll('[data-park]').forEach(x => x.classList.toggle('active', x === b));
      pintaT9b(container);
    }));
    pintaT9a(container);
    pintaT9b(container);
    tablaFiltrable(container, '#t9-sem', {
      rows: SEMAFORO_T9, key: 'est', chips: chipsEstado(LBL_T9),
      head: ['', 'Servicio', 'Resolución', 'Detalle'], row: filaDictamen(LBL_T9)
    });
  }

  function pintaT9a(root) {
    root.querySelector('#t9-v-lbl').textContent = t9.v + ' km/h';
    const t = d => (d * SEI_T9.K) / (t9.v / 3.6);
    const filas = PARQUES_T9.map(p => {
      const tc = t(p.civil), tm = t(p.mil);
      const mejor = Math.min(tc, tm);
      return { u: p.u, tc, tm, mejor, park: tc <= tm ? 'civil' : 'militar' };
    });
    const estado = s => (s > SEI_T9.LIM ? 'rojo' : s > SEI_T9.OBJ ? 'ambar' : 'verde');
    root.querySelector('#t9a-bars').innerHTML = filas.map(f => barra('Umbral ' + f.u, f.mejor, 320, {
      est: estado(f.mejor),
      txt: fmt(f.mejor) + ' s · SEI ' + f.park,
      marcas: [{ v: SEI_T9.OBJ, t: 'Objetivo 120 s' }, { v: SEI_T9.LIM, t: 'Límite 180 s' }]
    })).join('') + '<p class="lezg-bars-leg"><span class="lezg-bars-leg-mark"></span> objetivo de 120 s y límite de 180 s · se toma el parque más rápido en cada cabecera</p>';
    const fuera = filas.filter(f => f.mejor > SEI_T9.LIM);
    const lento = filas.reduce((a, b) => (b.mejor > a.mejor ? b : a));
    root.querySelector('#t9a-concl').innerHTML = fuera.length
      ? `<p><strong>${fuera.map(f => f.u).join(' y ')} supera${fuera.length > 1 ? 'n' : ''} el límite de 180 s.</strong> El umbral más desfavorable es el ${lento.u}, con ${fmt(lento.mejor)} s desde el parque ${lento.park}. Por eso se propone una estación satélite o un vial de emergencia hacia ese extremo.</p>`
      : `<p><strong>Todas las cabeceras quedan dentro del límite de 180 s</strong> a ${t9.v} km/h; la más lenta es la ${lento.u}, con ${fmt(lento.mejor)} s${lento.mejor > SEI_T9.OBJ ? ', aún por encima del objetivo de 120 s' : ''}.</p>`;
  }

  function pintaT9b(root) {
    const OFERTA = 817;
    const p = PARKING_T9.find(x => x.k === t9.park);
    const reserva = OFERTA - p.n;
    root.querySelector('#t9b-bars').innerHTML =
      barra('Plazas necesarias', p.n, 900, { est: 'ambar', txt: fmt(p.n) + ' plazas' }) +
      barra('Plazas del P1', OFERTA, 900, { est: 'gris', txt: fmt(OFERTA) + ' plazas' });
    root.querySelector('#t9b-concl').innerHTML = `<p><strong>Quedan ${fmt(reserva)} plazas libres</strong> en el escenario ${p.lbl.toLowerCase()}${reserva < 100 ? ': la reserva casi se agota y convendría vigilar la ocupación' : ''}. El aparcamiento no necesita ampliarse.</p>`;
  }

  window.renderLezgFase = function (id, container) {
    ({ resumen: renderResumen, t3: renderT3, t4: renderT4, t5: renderT5, t6: renderT6, t7: renderT7, t8: renderT8, t9: renderT9 }[id] || renderResumen)(container);
  };
})();
