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
    alta:  { nombre: 'alta',  celdas: 300, pasoTerreno: 2,   radioTerreno: 3, sombra: 2048, pixeles: 1.75, niebla: 0.0011, antialias: true, radioArboles: 110, radioPasto: 32 },
    media: { nombre: 'media', celdas: 260, pasoTerreno: 2.4, radioTerreno: 3, sombra: 1024, pixeles: 1.25, niebla: 0.0013, antialias: true, radioArboles: 70, radioPasto: 24 },
    baja:  { nombre: 'baja',  celdas: 200, pasoTerreno: 3,   radioTerreno: 2, sombra: 512,  pixeles: 1.0,  niebla: 0.0019, antialias: false, radioArboles: 45, radioPasto: 14 },
  };
  const pedida = new URLSearchParams(location.search).get('calidad');
  const inicial = PRESETS[pedida] ? pedida : (esTactil ? 'media' : 'alta');

  HP.esTactil = esTactil;
  HP.calidad = Object.assign({}, PRESETS[inicial]);
  // fija = no se ajusta sola (pruebas automáticas o pedido explícito)
  HP.calidad.fija = !!PRESETS[pedida] || navigator.webdriver === true;

  // Gobernador: mide 3 s seguidos; si el promedio queda bajo la meta, baja nitidez
  // primero, después acerca el detalle de la vegetación y achica las sombras.
  const META = esTactil ? 30 : 50;
  let cuadros = 0, t0 = 0, bajadas = 0;
  HP.gobernarCalidad = function (ahora, renderizador, luzSol, streaming) {
    if (HP.calidad.fija) return;
    if (!t0) { t0 = ahora; return; }
    cuadros++;
    if (ahora - t0 < 3000) return;
    const fps = cuadros * 1000 / (ahora - t0);
    cuadros = 0; t0 = ahora;
    if (fps >= META || bajadas >= 6) return;
    bajadas++;
    const pr = renderizador.getPixelRatio();
    if (pr > 1.01) {
      renderizador.setPixelRatio(Math.max(1, pr - 0.25));
      console.info('[calidad] ' + fps.toFixed(0) + ' fps: nitidez ' + pr.toFixed(2) + ' → ' + renderizador.getPixelRatio().toFixed(2));
    } else if (streaming && bajadas % 2 === 1) {
      // menos árboles y pasto con detalle alrededor (los lejanos siguen como siluetas)
      streaming.escalar(0.75);
      console.info('[calidad] ' + fps.toFixed(0) + ' fps: detalle de vegetación más cerca');
    } else if (luzSol && luzSol.shadow.mapSize.x > 512) {
      const n = luzSol.shadow.mapSize.x / 2;
      luzSol.shadow.mapSize.set(n, n);
      if (luzSol.shadow.map) { luzSol.shadow.map.dispose(); luzSol.shadow.map = null; }
      console.info('[calidad] ' + fps.toFixed(0) + ' fps: sombras a ' + n + ' px');
    }
  };
})();
