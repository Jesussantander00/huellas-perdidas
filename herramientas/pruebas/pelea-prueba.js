(() => {
  const W = __mundo, K = W.combate, J = W.jugador, R = { errores: [] };
  const av = (s) => __juego.avanzar(s, false);
  // moverse hacia un ángulo del mundo (convertido a la palanca, que es relativa a la cámara)
  const ir = (ang, f = 1) => { const y = W.camaraTP.yawMov, s = Math.sin(y), c = Math.cos(y), dx = Math.sin(ang) * f, dz = Math.cos(ang) * f; const mx = dx * c - dz * s, mz = dx * s + dz * c; __juego.entrada({ x: mx, y: -mz }); };
  const quieto = () => __juego.entrada({ x: 0, y: 0 });
  try {
    av(2);
    R.fogatas = K.fogatas.map((f) => f.id + '@' + Math.round(f.x) + ',' + Math.round(f.z));
    // ---- A) ganar la oleada 1 jugando ----
    J.teletransportar(K.CLARO.x, K.CLARO.z - 4, 0); av(0.5);
    K.empezarOleada(1); av(1);
    R.enemigosOleada = K.enemigos.length;
    let t = 0, golpes = 0, contras = 0, bloqueos = 0, esquives = 0, vidaMin = 12;
    const recibirOrig = K.recibir;
    while (K.oleada && t < 90) {
      const vivos = K.enemigos.filter((e) => e.estado !== 'muere' && e.estado !== 'aparece');
      if (!vivos.length) { av(0.2); t += 0.2; continue; }
      const p = J.pos, e = vivos.reduce((a, b) => (Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a));
      const d = Math.hypot(e.x - p.x, e.z - p.z), ang = Math.atan2(e.x - p.x, e.z - p.z);
      if (!K.J.fijado) K.fijar();
      // si alguno avisa que salta y está cerca: bloquear (a veces) o esquivar
      const amenaza = vivos.find((q) => q.estado === 'aviso' && Math.hypot(q.x - p.x, q.z - p.z) < 3.2 && q.t > q.T.aviso - 0.2);
      if (amenaza && !K.J.accion) {
        quieto();
        if ((bloqueos + esquives) % 2 === 0) { K.bloquear(true); av(0.45); K.bloquear(false); bloqueos++; }
        else { ir(Math.atan2(p.x - amenaza.x, p.z - amenaza.z)); K.esquivar(); av(0.5); quieto(); esquives++; }
        t += 0.5; continue;
      }
      if (d > 2.0) { ir(ang); av(0.15); t += 0.15; continue; }
      quieto(); K.golpe(); golpes++; av(0.3); t += 0.3;
      vidaMin = Math.min(vidaMin, K.J.vida);
      if (K.J.contra > 0) contras++;
    }
    quieto(); av(1);
    R.ganar = { segundos: +t.toFixed(1), oleadaTerminada: !K.oleada, oleadaMax: HP.guardado.datos.combate.oleadaMax, golpes, bloqueos, esquives, cuadrosConContra: contras, vidaMinima: vidaMin, vidaFinal: K.J.vida, gemas: K.gemas };
    // ---- B) perder: quedarse quieto en la oleada 3 ----
    K.descansar(K.fogatas[0]);
    J.teletransportar(K.CLARO.x, K.CLARO.z, 0); av(0.3);
    K.empezarOleada(3); quieto();
    let murio = false; t = 0;
    while (t < 60) { av(0.25); t += 0.25; if (K.J.muerto) { murio = true; break; } }
    const tMuerte = t; av(3.2);
    const f = K.fogatas[0];
    R.perder = { murio, segundosHastaDesmayo: tMuerte, reaparecio: !K.J.muerto, vida: K.J.vida, cercaDeFogata: +Math.hypot(J.pos.x - f.x, J.pos.z - f.z).toFixed(1), oleadaCancelada: !K.oleada };
    // ---- C) honda: un slime quieto a 10 m ----
    J.teletransportar(K.CLARO.x, K.CLARO.z - 8, 0); av(0.4);
    const s = K.crearEnemigo('parasito', K.CLARO.x, K.CLARO.z + 2); s.T = Object.assign({}, s.T, { detecta: 0.1 }); av(1);
    const vida0 = s.vida; K.fijar();
    for (let i = 0; i < 3; i++) { K.honda(); av(0.9); }
    R.honda = { vidaAntes: vida0, vidaDespues: s.quitado ? 0 : +s.vida.toFixed(2), fijado: !!K.J.fijado || s.quitado };
    // ---- D) golpe fuerte y combo de 3 ----
    const s2 = K.crearEnemigo('parasito', J.pos.x, J.pos.z + 1.8); s2.T = Object.assign({}, s2.T, { detecta: 0.1, vida: 10 }); s2.vida = 10; av(0.8);
    K.J.fijado = s2; K.golpe(); av(0.3); K.golpe(); av(0.3); K.golpe(); av(0.7);
    const trasCombo = s2.vida; K.fuerte(); av(0.9);
    R.combo = { danoCombo: +(10 - trasCombo).toFixed(2), danoFuerte: +(trasCombo - s2.vida).toFixed(2), aguante: Math.round(K.J.aguante) };
  } catch (e) { R.errores.push(String(e && e.stack || e).slice(0, 400)); }
  return JSON.stringify(R);
})()
