(() => {
  const W = __mundo, Tg = W.tigre, K = W.combate, J = W.jugador, B = Tg.B, R = { errores: [] };
  const av = (s) => __juego.avanzar(s, false);
  const ir = (ang, f = 1, correr = false) => { const y = W.camaraTP.yawMov, s = Math.sin(y), c = Math.cos(y), dx = Math.sin(ang) * f, dz = Math.cos(ang) * f; __juego.entrada({ x: dx * c - dz * s, y: -(dx * s + dz * c), correr }); };
  const quieto = () => __juego.entrada({ x: 0, y: 0 });
  try {
    av(2); R.cargado = B.listo; R.etapaInicial = Tg.etapa;
    // 1) te sigue: caminar 25 m hacia el norte
    J.teletransportar(-25, 100, Math.PI); av(0.5);
    ir(Math.PI, 1, true); av(4); quieto(); av(2.5);
    R.sigue = { jugadorRecorrio: +Math.hypot(J.pos.x + 25, J.pos.z - 100).toFixed(1), distBrasa: +Math.hypot(B.x - J.pos.x, B.z - J.pos.z).toFixed(1) };
    // 2) pelea a tu lado (etapa 2): oleada 1, vos solo fijás y esperás
    Tg.etapa = 2;
    J.teletransportar(K.CLARO.x, K.CLARO.z - 3, 0); B.x = K.CLARO.x + 1; B.z = K.CLARO.z - 4; av(0.5);
    const danarOrig = K.danar; let golpesBrasa = 0; K.danar = (...a) => { golpesBrasa++; return danarOrig(...a); };
    const exp0 = Tg.exp;
    K.empezarOleada(1); let t = 0;
    while (K.oleada && t < 40) { if (!K.J.fijado) K.fijar(); av(0.25); t += 0.25; if (K.J.vida < 6) { K.J.vida = 12; } }
    R.pelea = { segundos: t, oleadaGanada: !K.oleada, golpesDeBrasa: golpesBrasa, expGanada: Tg.exp - exp0 };
    // 3) rugido: 3 slimes alrededor de Brasa
    for (const e of [...K.enemigos]) { e.quitado = true; W.escena.remove(e.g); W.escena.remove(e.barra.s); } K.enemigos.length = 0;
    const ss = [0, 2, 4].map((a) => K.crearEnemigo('parasito', B.x + Math.cos(a) * 3, B.z + Math.sin(a) * 3)); av(1);
    B.tRugido = 0; const n = Tg.rugir(); av(0.1);
    R.rugido = { aturdidos: n, estados: ss.map((e) => e.estado) };
    av(1.5); R.rugidoEnfriando = Tg.rugir() === false;
    // 4) rastreo hacia el monstruo más cercano
    J.teletransportar(K.CLARO.x - 30, K.CLARO.z - 10, 0); av(0.5);
    const d = Tg.rastrear(); R.rastreo = { destino: d ? d.que : null, huellas: Tg.huellas };
    // 5) crecer: experiencia hasta adulto
    Tg.etapa = 2; const antes = Tg.etapa; Tg.ganarExp(40); R.crecer = { antes, despues: Tg.etapa };
    for (const e of [...K.enemigos]) { e.quitado = true; W.escena.remove(e.g); W.escena.remove(e.barra.s); } K.enemigos.length = 0;
    av(3);
    // 6) montar: correr 4 s, saltar, bajar
    J.teletransportar(-25, 100, Math.PI); B.x = -25; B.z = 101.5; av(0.6);
    R.montar = { ok: Tg.montar(), montado: J.montado };
    const x0 = B.x, z0 = B.z; __juego.entrada({ x: 0, y: 1, correr: true }); av(4);
    const y0 = B.y; __juego.entrada({ x: 0, y: 1, correr: true, saltar: true }); HP.entrada.saltar = true; av(0.3); const subio = B.y - y0;
    quieto(); av(1.2);
    R.montar.recorrio = +Math.hypot(B.x - x0, B.z - z0).toFixed(1); R.montar.vel = +B.vel.toFixed(1); R.montar.salto = +subio.toFixed(2);
    R.montar.jugadorSigueAlTigre = +Math.hypot(J.pos.x - B.x, J.pos.z - B.z).toFixed(2);
    Tg.bajar(); av(0.5); R.bajar = { montado: J.montado, distBrasa: +Math.hypot(J.pos.x - B.x, J.pos.z - B.z).toFixed(1) };
    // 7) manejando: Brasa se esconde y vuelve al bajar
    const cam = W.vehiculos.porId('camioneta');
    R.manejar = { hay: !!cam };
  } catch (e) { R.errores.push(String(e && e.stack || e).slice(0, 400)); }
  return JSON.stringify(R);
})()
