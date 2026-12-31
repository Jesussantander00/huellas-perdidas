// ============================================================
// Mundo abierto · calidad gráfica
// ============================================================
// Elige cuánto detalle dibujar según el equipo: en PC "alta", en celular "media".
// Se puede forzar con ?calidad=alta|media|baja. Mientras se juega, si los
// cuadros por segundo caen, baja un escalón sola (y lo avisa en la consola).
(function () {
  const HP = window.HP = window.HP || {};
  const esTactil = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  const PRESETS = {
    //            celdas del terreno lejano, metros entre puntos y baldosas alrededor del terreno cercano, sombras, nitidez máx., distancia de niebla
    // ultra: computadoras con placa de video buena. Es "alta" con más nitidez, sombras finas, rincones con sombra y rayos de sol
    ultra: { nombre: 'alta', ultra: true, celdas: 340, pasoTerreno: 2, radioTerreno: 3, sombra: 4096, pixeles: 2, niebla: 0.0011, antialias: false },
    alta:  { nombre: 'alta',  celdas: 300, pasoTerreno: 2,   radioTerreno: 3, sombra: 2048, pixeles: 1.75, niebla: 0.0011, antialias: true },
    media: { nombre: 'media', celdas: 260, pasoTerreno: 2.4, radioTerreno: 3, sombra: 1024, pixeles: 1.25, niebla: 0.0013, antialias: true },
    baja:  { nombre: 'baja',  celdas: 200, pasoTerreno: 3,   radioTerreno: 2, sombra: 512,  pixeles: 1.0,  niebla: 0.0019, antialias: false },
  };
  // ajustes elegidos por el jugador (botón ⚙️): calidad, efectos y fps
  let AJ = {}; try { AJ = JSON.parse(localStorage.getItem('hp_ajustes_mundo') || '{}') || {}; } catch (e) {}
  HP.ajustes = AJ;
  // menos movimiento: lo que eligió el jugador o, si nunca eligió, lo que pide la computadora
  HP.menosMovimiento = typeof AJ.menosMovimiento === 'boolean' ? AJ.menosMovimiento : !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // dificultad: cuánto pegan los monstruos, cuánto descansan entre golpes y cuánto avisan antes de pegar
  const DIF = { facil: { dano: 0.5, enfriar: 1.5, aviso: 1.25, inv: 1.5 }, normal: { dano: 1, enfriar: 1, aviso: 1, inv: 1 }, dificil: { dano: 1.5, enfriar: 0.75, aviso: 0.9, inv: 0.8 } };
  HP.dificultad = () => DIF[AJ.dificultad] || DIF.normal;
  HP.guardarAjustes = () => { try { localStorage.setItem('hp_ajustes_mundo', JSON.stringify(AJ)); } catch (e) {} };
  const pedida = new URLSearchParams(location.search).get('calidad') || (PRESETS[AJ.calidad] ? AJ.calidad : null);
  // qué placa de video dibuja: la integrada (la que viene dentro del procesador) o una de verdad
  HP.placa = (() => { try { const gl = document.createElement('canvas').getContext('webgl', { powerPreference: 'high-performance' }), x = gl.getExtension('WEBGL_debug_renderer_info'), n = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; const f = gl.getExtension('WEBGL_lose_context'); if (f) f.loseContext(); return n; } catch (e) { return ''; } })();
  HP.placaIntegrada = /Radeon\(TM\) (Vega \d+ )?Graphics|Intel.*(HD|UHD|Iris)|Vega \d+ Graphics/i.test(HP.placa);
  const placaBuena = !HP.placaIntegrada && /GeForce (GTX|RTX)|Quadro|Radeon (RX|Pro)|\bArc\b|Apple M\d/i.test(HP.placa);
  const inicial = PRESETS[pedida] ? pedida : (esTactil ? 'media' : placaBuena ? 'ultra' : 'alta');

  HP.esTactil = esTactil;
  HP.calidad = Object.assign({}, PRESETS[inicial]);
  // texturas de 1024 puntos (texturas-polyhaven/web). El archivo único lleva las chicas adentro por el límite de 32 MB
  HP.nitida = inicial !== 'baja' && !window.TEX_VALLE;
  HP.finura = HP.calidad.ultra ? 16 : esTactil || HP.placaIntegrada ? 4 : 8; // que el piso no se ponga borroso al mirarlo de costado
  // fija = no se ajusta sola (pruebas automáticas o pedido explícito)
  HP.calidad.fija = !!PRESETS[pedida] || navigator.webdriver === true;
  // posprocesado: 3 = lo de 2 + sombra en los rincones + rayos de sol, 2 = antialias ×4 + brillo, 1 = FXAA + brillo, 0 = apagado.
  // En celular arranca apagado (se puede prender en ⚙️); ?post=0|1|2 lo fija.
  const postPedido = new URLSearchParams(location.search).get('post');
  HP.calidad.post = postPedido != null ? +postPedido : AJ.efectos === 'no' ? 0 : AJ.efectos === 'si' ? (inicial === 'baja' ? 1 : inicial === 'ultra' ? 3 : 2) : esTactil ? 0 : { ultra: 3, alta: 2, media: 1, baja: 0 }[inicial];

  // placa integrada: el suavizado ×4 le cuesta casi un tercio del tiempo; arranca con el liviano
  if (HP.placaIntegrada && postPedido == null && AJ.efectos !== 'si' && HP.calidad.post === 2) HP.calidad.post = 1;

  // Gobernador: mide 3 s seguidos; si el promedio queda bajo la meta, baja nitidez
  // primero, después acerca el detalle de la vegetación y achica las sombras.
  const META = esTactil ? 30 : 50;
  let cuadros = 0, t0 = 0, bajadas = 0;
  HP.cambiosCalidad = []; // lo que el gobernador fue bajando (se ve en ⚙️)
  HP.gobernarCalidad = function (ahora, renderizador, luzSol, streaming) {
    if (HP.calidad.fija) return;
    if (!t0) { t0 = ahora; return; }
    cuadros++;
    if (ahora - t0 < 3000) return;
    const fps = cuadros * 1000 / (ahora - t0);
    cuadros = 0; t0 = ahora;
    if (fps >= META || bajadas >= 6) return;
    bajadas++;
    // primero se baja el posprocesado (cada efecto pierde calidad antes de tocar lo demás)
    // (placa integrada: antes de quedarse sin efectos dibuja un poco más chico y lo agranda; casi no se nota y rinde mucho)
    const pr0 = renderizador.getPixelRatio();
    if (!esTactil && HP.post && HP.post.nivel === 1 && pr0 > 0.76 && innerHeight * pr0 > 640) {
      const n = Math.max(0.75, +(Math.min(pr0, 1.1) - 0.125).toFixed(3)); renderizador.setPixelRatio(n); bajadas--;
      HP.cambiosCalidad.push(fps.toFixed(0) + ' fps: tamaño del dibujo ' + Math.round(n * 100) + ' %'); return;
    }
    const efecto = HP.bajarEfectos && HP.bajarEfectos();
    if (efecto) { bajadas--; console.info('[calidad] ' + fps.toFixed(0) + ' fps: posprocesado ' + efecto); HP.cambiosCalidad.push(fps.toFixed(0) + ' fps → posprocesado ' + efecto); return; }
    const pr = renderizador.getPixelRatio();
    if (pr > 1.01) {
      renderizador.setPixelRatio(Math.max(1, pr - 0.25));
      console.info('[calidad] ' + fps.toFixed(0) + ' fps: nitidez ' + pr.toFixed(2) + ' → ' + renderizador.getPixelRatio().toFixed(2)); HP.cambiosCalidad.push(fps.toFixed(0) + ' fps: nitidez ' + pr.toFixed(2) + ' → ' + renderizador.getPixelRatio().toFixed(2));
    } else if (streaming && bajadas % 2 === 1) {
      // menos árboles y pasto con detalle alrededor (los lejanos siguen como siluetas)
      streaming.escalar(0.75);
      console.info('[calidad] ' + fps.toFixed(0) + ' fps: detalle de vegetación más cerca'); HP.cambiosCalidad.push(fps.toFixed(0) + ' fps: detalle de vegetación más cerca');
    } else if (luzSol && luzSol.shadow.mapSize.x > 512) {
      const n = luzSol.shadow.mapSize.x / 2;
      luzSol.shadow.mapSize.set(n, n);
      if (luzSol.shadow.map) { luzSol.shadow.map.dispose(); luzSol.shadow.map = null; }
      console.info('[calidad] ' + fps.toFixed(0) + ' fps: sombras a ' + n + ' px'); HP.cambiosCalidad.push(fps.toFixed(0) + ' fps: sombras a ' + n + ' px');
    }
  };
})();
