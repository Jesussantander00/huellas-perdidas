(() => {
  const W = __mundo, J = W.jugador, R = { errores: [] };
  try {
    // envolver el actualizar de cada parte para medir cuánto tarda
    const partes = { jugador: W.jugador, perro: W.perro, misiones: W.misiones, vehiculos: W.vehiculos, vivo: W.vivo, pueblo: W.pueblo, trafico: W.trafico, luz: W.luz, agua: W.agua, camara: W.camaraTP, diaNoche: W.diaNoche, clima: W.clima, streaming: W.streaming, terreno: W.terreno, audio: W.audioMundo, telefono: W.telefono, misPueblo: W.misPueblo };
    const ms = {};
    for (const [k, o] of Object.entries(partes)) {
      if (!o || typeof o.actualizar !== 'function') continue;
      const f = o.actualizar.bind(o); ms[k] = 0;
      o.actualizar = function () { const t0 = performance.now(); const r = f.apply(null, arguments); ms[k] += performance.now() - t0; return r; };
    }
    if (W.entorno && W.entorno.seguir) { const f = W.entorno.seguir.bind(W.entorno); ms.entorno = 0; W.entorno.seguir = function () { const t0 = performance.now(); const r = f.apply(null, arguments); ms.entorno += performance.now() - t0; return r; }; }
    const sitios = window.__sitios;
    for (const s of sitios) {
      if (s.hora != null) HP.diaNoche.hora = s.hora;
      J.teletransportar(s.x, s.z, s.r || 0); __juego.avanzar(3, false);
      for (const k in ms) ms[k] = 0;
      const N = 120, t0 = performance.now(); __juego.avanzar(N / 60, false); const total = (performance.now() - t0) / N;
      const porParte = Object.entries(ms).map(([k, v]) => [k, +(v / N).toFixed(3)]).filter(([, v]) => v >= 0.02).sort((a, b) => b[1] - a[1]);
      // lo que se dibuja: un cuadro real
      const info = W.renderizador.info; info.autoReset = false; info.reset();
      W.post && W.post.render ? W.post.render() : W.renderizador.render(W.escena, W.camara);
      const dib = { llamadas: info.render.calls, triangulos: info.render.triangles, texturas: info.memory.textures, geometrias: info.memory.geometries };
      info.autoReset = true;
      let objetos = 0, visibles = 0; W.escena.traverse((o) => { if (o.isMesh || o.isSprite || o.isPoints) { objetos++; if (o.visible) visibles++; } });
      R[s.n] = { msCuadroJS: +total.toFixed(2), porParte: porParte.slice(0, 8), dib, objetos, visibles, autos: W.trafico.autos.length, gente: W.trafico.gente.length };
    }
    R.calidad = HP.calidad && HP.calidad.nombre;
  } catch (e) { R.errores.push(String(e && e.stack || e).slice(0, 300)); }
  return JSON.stringify(R);
})()
