(() => {
  // Gana y pierde contra cada familia y cada esencia (9 × 5), uno contra uno, con el reloj fijo.
  const W = __mundo, K = W.combate, J = W.jugador, R = { errores: [], gana: {}, pierde: {}, pies: {} };
  const av = (s) => __juego.avanzar(s, false);
  const ir = (ang) => { const y = W.camaraTP.yawMov, s = Math.sin(y), c = Math.cos(y), dx = Math.sin(ang), dz = Math.cos(ang); __juego.entrada({ x: dx * c - dz * s, y: -(dx * s + dz * c) }); };
  const quieto = () => __juego.entrada({ x: 0, y: 0 });
  const curar = () => { K.J.vida = K.J.vidaMax; K.J.aguante = 100; K.EF.frio = 0; K.EF.venenoTicks = 0; };
  const limpiar = () => { K.bloquear(false); quieto(); let n = 0; while (K.J.muerto && n++ < 40) av(0.25); for (const e of [...K.enemigos]) { e.vida = 0; e.estado = 'muere'; e.t = 9; } av(0.2); for (const z of K.zonas) z.t = 0; av(3); curar(); };
  W.diaNoche.hora = 11; __juego.detener(); av(1);
  const familias = window.SOLO_FAMILIAS || Object.keys(K.FAMILIAS), esencias = window.SOLO_ESENCIAS || Object.keys(K.ESENCIAS);
  // (lejos de la fogata: ahí no atacan)
  const nuevo = (f, es) => { J.teletransportar(K.CLARO.x, K.CLARO.z + 8, 0); av(0.2); curar(); return K.crearEnemigo(f, K.CLARO.x, K.CLARO.z + 14, { esencia: es }); };
  for (const f of familias) for (const es of esencias) {
    const id = f + '/' + es;
    try {
      // ---- ganar ----
      let e = nuevo(f, es), t = 0, golpes = 0, min = 12; const vistos = new Set();
      while (!e.quitado && !K.J.muerto && t < 90) {
        vistos.add(e.estado); min = Math.min(min, K.J.vida);
        const p = J.pos, dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
        if (e.estado === 'muere') { quieto(); av(0.2); t += 0.2; continue; }
        if (!K.J.fijado && !e.invisible) K.fijar();
        const mala = K.zonas.find((z) => Math.hypot(z.x - p.x, z.z - p.z) < z.r + 0.3);
        if (e.estado === 'aviso' && d < 6) { if (e.T.jefe && e.t > e.T.aviso - 0.1 && !K.J.accion && K.J.aguante > 25) { ir(ang + Math.PI); K.esquivar(); av(0.45); quieto(); t += 0.45; } else if (!e.T.jefe && e.t > e.T.aviso - 0.15 && !K.J.accion) { quieto(); K.bloquear(true); av(0.4); K.bloquear(false); t += 0.4; } else { quieto(); av(0.033); t += 0.033; } continue; }
        if (mala && !K.J.accion) { ir(Math.atan2(p.x - mala.x, p.z - mala.z)); av(0.2); t += 0.2; continue; }
        if (d > 1.5 + e.T.radio * 0.6) { ir(ang); av(0.1); t += 0.1; continue; }
        quieto(); if (K.J.aguante > 20) { K.golpe(); golpes++; } av(0.1); t += 0.1;
      }
      R.gana[id] = (e.quitado && !K.J.muerto ? 'GANA ' : 'NO ') + t.toFixed(0) + 's vidaMin' + min;
      if (es === esencias[0]) R.gana[id] += ' [' + [...vistos].join(',') + ']';
      limpiar();
      // ---- perder: quedarse quieto ----
      const danar = K.danar; K.danar = () => {}; // (sin la ayuda de Brasa, que si no los mata)
      e = nuevo(f, es); t = 0; quieto(); let pegadas = 0, v = 12;
      while (!K.J.muerto && t < 150) { av(0.1); t += 0.1; if (K.J.vida < v) pegadas++; v = K.J.vida; }
      K.danar = danar;
      R.pierde[id] = (K.J.muerto ? 'PIERDE ' : 'NO vida' + K.J.vida + ' ' + e.estado + ' d' + Math.hypot(e.x - J.pos.x, e.z - J.pos.z).toFixed(1) + ' ') + t.toFixed(0) + 's golpes' + pegadas;
      limpiar();
    } catch (x) { R.errores.push(id + ': ' + String(x && x.stack || x).slice(0, 300)); limpiar(); }
  }
  R.vidaFinal = K.J.vida; R.quedan = K.enemigos.length;
  return JSON.stringify(R);
})()
