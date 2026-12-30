// ============================================================
// Mundo abierto · rendimiento y prueba de fluidez (plan de realismo, fase 8)
// ============================================================
// · Distancia de dibujo: lo chico (menos de 3 m: gallinas, carteles, huesos, gente, autos…)
//   deja de dibujarse lejos (70 m en baja, 110 en media, 150 en alta) y lo mediano un poco más allá. No toca si un
//   objeto está visible (eso lo usan las misiones): lo pasa a una capa que la cámara no mira,
//   así tampoco da sombra.
// · Sombras: en calidad baja se recalculan 15 veces por segundo en vez de en cada cuadro.
// · Prueba de fluidez (⚙️ Ajustes → «Medir fluidez»): recorre 4 lugares pesados durante
//   ~44 s con la cámara girando, mide las imágenes por segundo reales de ESTE aparato y muestra
//   un resultado para copiar y mandar.
(function () {
  const HP = (window.HP = window.HP || {});

  HP.crearRendimiento = function (escena, camara, renderizador, jugador, Q, cine) {
    const LEJOS = {
      baja: { chico: 70, mediano: 130 },
      media: { chico: 110, mediano: 190 },
      alta: { chico: 150, mediano: 260 },
    }[Q.nombre] || { chico: 150, mediano: 260 };
    const CAPA_LEJOS = 3;
    const caja = new THREE.Box3(), esf = new THREE.Sphere();
    // tamaño de cada objeto (una vez); los muy grandes (terreno, cielo, el pueblo) no se tocan nunca
    function radioDe(o) {
      const u = o.userData;
      if (u.radioDib !== undefined) return u.radioDib;
      let r = -1, vacio = false;
      if (!(o.isLight || o.isInstancedMesh || o.name === 'pueblo' || o.isSprite || o.isPoints)) {
        try {
          o.updateMatrixWorld(true); caja.setFromObject(o);
          if (caja.isEmpty()) vacio = true;
          else { caja.getBoundingSphere(esf); r = esf.radius; u.dxDib = esf.center.x - o.position.x; u.dzDib = esf.center.z - o.position.z; }
        } catch (e) { r = -1; }
      }
      // los modelos que cargan después (vecinos, peatones) empiezan vacíos: se reintenta un rato
      if (vacio && (u.intentosDib = (u.intentosDib || 0) + 1) < 20) return -1;
      if (r > 10) r = -1; // grande: siempre se dibuja
      u.radioDib = r; return r;
    }
    const ponerCapa = (o, lejos) => o.traverse((n) => { if (lejos) { n.layers.disable(0); n.layers.enable(CAPA_LEJOS); } else { n.layers.enable(0); n.layers.disable(CAPA_LEJOS); } });
    const excluidos = new Set();
    let tRev = 0, escondidos = 0;
    function revisarLejos() {
      const cx = camara.position.x, cz = camara.position.z; escondidos = 0;
      for (const o of escena.children) {
        if (excluidos.has(o)) continue;
        const r = radioDe(o); if (r <= 0) continue;
        // el centro de sus piezas, siguiendo al objeto si se mueve (autos, gente, gallinas)
        const p = o.position, d = Math.hypot(p.x + (o.userData.dxDib || 0) - cx, p.z + (o.userData.dzDib || 0) - cz) - r;
        const lejos = d > (r < 3 ? LEJOS.chico : LEJOS.mediano);
        if (lejos !== !!o.userData.lejos) { o.userData.lejos = lejos; ponerCapa(o, lejos); }
        if (lejos) escondidos++;
      }
    }
    // cada cuadro three.js recalcula la posición de miles de piezas, también de las escondidas: lo que no se ve
    // (oculto o lejos) se calcula una sola vez y se vuelve a calcular recién cuando aparece
    escena.updateMatrixWorld = function (fuerza) {
      if (this.matrixAutoUpdate) this.updateMatrix();
      if (this.matrixWorldNeedsUpdate || fuerza) { this.matrixWorld.copy(this.matrix); this.matrixWorldNeedsUpdate = false; }
      for (const o of this.children) {
        const u = o.userData, dormido = !o.visible || u.lejos;
        if (dormido && u.matLista && !fuerza) continue;
        u.matLista = dormido; o.updateMatrixWorld(fuerza);
      }
    };
    // el jugador, el perro y lo que maneja la cámara (cielo, lluvia) nunca se esconden
    function excluir(...objs) { for (const o of objs) if (o) excluidos.add(o); }

    // ---------- sombras a 15 por segundo en calidad baja ----------
    const sombraLenta = Q.nombre === 'baja';
    if (sombraLenta) renderizador.shadowMap.autoUpdate = false;
    let tSombra = 0;

    function actualizar(dt) {
      if ((tRev -= dt) <= 0) { tRev = 0.25; revisarLejos(); }
      if (sombraLenta && (tSombra -= dt) <= 0) { tSombra = 1 / 15; renderizador.shadowMap.needsUpdate = true; }
    }

    // =====================================================================
    // prueba de fluidez
    // =====================================================================
    const SITIOS = [
      { nombre: 'el pueblo', x: -30, z: -45, alto: 7, radio: 14 },
      { nombre: 'el bosque', x: 118, z: -40, alto: 6, radio: 12 },
      { nombre: 'la granja', x: 58, z: -140, alto: 9, radio: 18 },
      { nombre: 'el desierto', x: 700, z: -240, alto: 8, radio: 16 },
    ];
    let SEG = 11; const DESCARTE = 1.5;
    let prueba = null;
    function gpu() {
      try { const gl = renderizador.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch (e) { return '?'; }
    }
    function aparato() {
      const ua = navigator.userAgent, movil = /Android|iPhone|iPad|Mobile/i.test(ua);
      const so = /Android [\d.]+/.exec(ua) || /iPhone OS [\d_]+/.exec(ua) || /Windows NT [\d.]+/.exec(ua) || /Mac OS X [\d_]+/.exec(ua) || ['?'];
      const nav = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : '?';
      return { tipo: movil ? 'celular' : 'computadora', so: so[0].replace(/_/g, '.'), nav, pantalla: screen.width + '×' + screen.height + ' @' + devicePixelRatio, memoria: navigator.deviceMemory || '?', nucleos: navigator.hardwareConcurrency || '?' };
    }
    function medirSitio(i) {
      const s = SITIOS[i], y = HP.mundo.alturaEn(s.x, s.z);
      jugador.teletransportar(s.x, s.z, 0);
      // la cámara da una vuelta alrededor, mirando el lugar
      const tomas = []; const pasos = 4;
      for (let k = 0; k < pasos; k++) {
        const a0 = k / pasos * Math.PI * 2, a1 = (k + 1) / pasos * Math.PI * 2;
        tomas.push({ de: [s.x + Math.cos(a0) * s.radio, y + s.alto, s.z + Math.sin(a0) * s.radio], a: [s.x + Math.cos(a1) * s.radio, y + s.alto, s.z + Math.sin(a1) * s.radio],
          mira: [s.x - Math.cos(a0) * 30, y + 2, s.z - Math.sin(a0) * 30], mira2: [s.x - Math.cos(a1) * 30, y + 2, s.z - Math.sin(a1) * 30], seg: SEG / pasos });
      }
      prueba.sitio = i; prueba.t0 = performance.now(); prueba.cuadros[i] = [];
      cine.reproducir({ tomas, lineas: [['Prueba de fluidez', 'Lugar ' + (i + 1) + ' de ' + SITIOS.length + ': ' + s.nombre + '. No toques nada.', SEG]],
        alTerminar: (saltada) => { if (!prueba) return; if (saltada) return cancelar(); i + 1 < SITIOS.length ? medirSitio(i + 1) : terminar(); } });
    }
    let ultimo = 0;
    function cuadro(ahora) {
      if (!prueba) return;
      const dtms = ahora - ultimo; ultimo = ahora;
      if (prueba.sitio >= 0 && (ahora - prueba.t0) / 1000 > DESCARTE && dtms > 0 && dtms < 1000) {
        prueba.cuadros[prueba.sitio].push(dtms);
        if ((prueba.n = (prueba.n || 0) + 1) % 30 === 0) { const i = renderizador.info.render; prueba.llamadas.push(i.calls); prueba.tri.push(i.triangles); }
      }
      requestAnimationFrame(cuadro);
    }
    function empezar(seg) {
      if (prueba) return;
      SEG = typeof seg === 'number' ? seg : 11; // (más corta solo para las pruebas automáticas)
      prueba = { cuadros: [], llamadas: [], tri: [], sitio: -1, antes: { x: jugador.pos.x, z: jugador.pos.z, r: jugador.rumbo }, calidad: HP.calidad.nombre, pixeles: renderizador.getPixelRatio() };
      for (const id of ['panel-ajustes', 'panel-mapa', 'panel-inv', 'panel-tel']) { const p = document.getElementById(id); if (p) p.hidden = true; }
      ultimo = performance.now(); requestAnimationFrame(cuadro);
      medirSitio(0);
    }
    function cancelar() { if (!prueba) return; const a = prueba.antes; prueba = null; jugador.teletransportar(a.x, a.z, a.r); if (HP.misiones) HP.misiones.mensaje('Prueba de fluidez cancelada.'); }
    const pct = (arr, p) => { const s = arr.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))] || 0; };
    function terminar() {
      const P = prueba; prueba = null; const a = P.antes; jugador.teletransportar(a.x, a.z, a.r);
      const ap = aparato(), meta = ap.tipo === 'celular' ? 30 : 60;
      const lugares = SITIOS.map((s, i) => {
        const c = P.cuadros[i] || [], prom = c.reduce((x, y) => x + y, 0) / Math.max(1, c.length);
        return { lugar: s.nombre, fps: c.length ? +(1000 / prom).toFixed(1) : 0, fpsPeor1: c.length ? +(1000 / pct(c, 0.99)).toFixed(1) : 0, lentos: Math.round(100 * c.filter((d) => d > 1000 / (meta - 5)).length / Math.max(1, c.length)) };
      });
      const todos = [].concat(...P.cuadros), prom = todos.reduce((x, y) => x + y, 0) / Math.max(1, todos.length);
      const fpsDe = (ms) => (ms > 0 ? +(1000 / ms).toFixed(1) : 0); // 0 = sin datos
      const res = {
        fecha: new Date().toISOString().slice(0, 16).replace('T', ' '), aparato: ap, gpu: gpu(),
        calidad: P.calidad + (HP.calidad.nombre !== P.calidad ? ' → bajó sola a ' + HP.calidad.nombre : ''), pixeles: P.pixeles + (renderizador.getPixelRatio() !== P.pixeles ? ' → ' + renderizador.getPixelRatio() : ''),
        fps: todos.length ? fpsDe(prom) : 0, fpsPeor1: todos.length ? fpsDe(pct(todos, 0.99)) : 0, meta,
        dibujos: Math.round(P.llamadas.reduce((x, y) => x + y, 0) / Math.max(1, P.llamadas.length)), triangulos: Math.round(P.tri.reduce((x, y) => x + y, 0) / Math.max(1, P.tri.length) / 1000) + 'k',
        lugares,
      };
      try { const l = JSON.parse(localStorage.getItem('hp-fluidez') || '[]'); l.push(res); localStorage.setItem('hp-fluidez', JSON.stringify(l.slice(-10))); } catch (e) {}
      mostrar(res);
      return res;
    }
    // ---------- el resultado ----------
    const css = document.createElement('style');
    css.textContent = `#panel-fluidez{width:min(460px,92vw)} #panel-fluidez table{width:100%;border-collapse:collapse;font-size:14px;margin:8px 0}
      #panel-fluidez td,#panel-fluidez th{padding:4px 6px;text-align:left;border-bottom:1px solid rgba(255,255,255,.12)} #panel-fluidez .bien{color:#8bd88b} #panel-fluidez .mal{color:#ff8a65}
      #panel-fluidez textarea{width:100%;height:70px;font:11px monospace;background:#0e1410;color:#cfe;border:0;border-radius:8px;padding:6px}
      #panel-fluidez[hidden]{display:none} #b-fluidez{margin-top:6px}`;
    document.head.appendChild(css);
    const panel = document.createElement('div'); panel.id = 'panel-fluidez'; panel.className = 'panel'; panel.hidden = true; document.body.appendChild(panel);
    function mostrar(r) {
      const ok = (v) => (v >= r.meta - 3 ? 'bien' : 'mal');
      const texto = 'Huellas Perdidas · prueba de fluidez\n' + JSON.stringify(r);
      panel.innerHTML = `<button class="cerrar-panel" aria-label="Cerrar">✕</button><h2>Prueba de fluidez</h2>
        <p>${r.aparato.tipo === 'celular' ? '📱' : '💻'} ${r.aparato.so} · ${r.aparato.nav}<br><small>${r.gpu}</small></p>
        <p>Promedio: <b class="${ok(r.fps)}">${r.fps} imágenes por segundo</b> (meta: ${r.meta}) · peor 1 %: <b class="${ok(r.fpsPeor1)}">${r.fpsPeor1}</b><br><small>Calidad ${r.calidad} · ${r.dibujos} dibujos y ${r.triangulos} triángulos por cuadro</small></p>
        <table><tr><th>Lugar</th><th>fps</th><th>peor 1 %</th><th>tirones</th></tr>${r.lugares.map((l) => `<tr><td>${l.lugar}</td><td class="${ok(l.fps)}">${l.fps}</td><td class="${ok(l.fpsPeor1)}">${l.fpsPeor1}</td><td>${l.lentos} %</td></tr>`).join('')}</table>
        <p><small>Copiá este texto y mandámelo por el chat:</small></p><textarea readonly>${texto}</textarea><button id="b-copiar-fluidez">📋 Copiar</button>`;
      panel.hidden = false;
      panel.querySelector('.cerrar-panel').addEventListener('click', () => { panel.hidden = true; });
      const ta = panel.querySelector('textarea');
      panel.querySelector('#b-copiar-fluidez').addEventListener('click', (e) => {
        ta.select(); let bien = false;
        try { bien = document.execCommand('copy'); } catch (x) {}
        if (navigator.clipboard) navigator.clipboard.writeText(texto).then(() => { e.target.textContent = '✔ Copiado'; }).catch(() => { if (!bien) e.target.textContent = 'Seleccioná el texto y copialo'; });
        else e.target.textContent = bien ? '✔ Copiado' : 'Seleccioná el texto y copialo';
      });
    }
    // botón en Ajustes
    const aj = document.getElementById('panel-ajustes');
    if (aj) {
      const fila = document.createElement('div'); fila.className = 'fila-aj';
      fila.innerHTML = '<b>Fluidez</b><span><button id="b-fluidez">▶ Medir fluidez (45 s)</button></span>';
      const ref = aj.querySelector('#aj-estado'); aj.insertBefore(fila, ref);
      fila.querySelector('#b-fluidez').addEventListener('click', () => empezar());
    }

    const api = { actualizar, excluir, empezar, cancelar, terminar, SITIOS, get midiendo() { return !!prueba; }, get escondidos() { return escondidos; }, LEJOS, mostrar };
    HP.rendimiento = api;
    return api;
  };
})();
