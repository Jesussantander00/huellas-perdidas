// Juega las cuatro grietas de punta a punta: entrar, pelear los 3 focos, vencer al jefe, sellar, perder y volver.
(async () => {
  const W = __mundo, K = W.combate, J = W.jugador, G = W.grietas, M = HP.mundo, R = { errores: [], zonas: [] };
  const av = (s) => __juego.avanzar(s, false);
  const ir = (ang) => { const y = W.camaraTP.yawMov, s = Math.sin(y), c = Math.cos(y), dx = Math.sin(ang), dz = Math.cos(ang); __juego.entrada({ x: dx * c - dz * s, y: -(dx * s + dz * c), correr: true }); };
  const quieto = () => __juego.entrada({ x: 0, y: 0 });
  const dist = (o) => Math.hypot(o.x - J.pos.x, o.z - J.pos.z);
  // camina de verdad hasta un punto; si se traba con algo, lo rodea
  function caminar(o, cerca, max = 80) {
    let t = 0, x0 = J.pos.x, z0 = J.pos.z, muertes = 0, desvio = 0, trabas = 0;
    while (dist(o) > cerca && t < max) {
      ir(Math.atan2(o.x - J.pos.x, o.z - J.pos.z) + desvio); av(0.3); t += 0.3; if (K.J.muerto) { muertes++; av(4); }
      if (Math.hypot(J.pos.x - x0, J.pos.z - z0) < 0.4) { desvio = desvio ? -desvio : 1.2; trabas++; } else if (Math.random() < 0.3) desvio = 0;
      x0 = J.pos.x; z0 = J.pos.z;
    }
    quieto(); return { ok: dist(o) <= cerca, t: +t.toFixed(0), trabas, muertes };
  }
  // pelea contra los de la lista (y contra el que se acerque)
  function pelear(lista, max = 150) {
    let t = 0, n = 0;
    while (lista().length && t < max && !K.J.muerto) {
      if (K.J.vida < 5) K.J.vida = K.J.vidaMax; // acá se prueba que se pueda terminar, no la dificultad
      const v = K.enemigos.filter((e) => e.estado !== 'muere' && e.estado !== 'aparece'); if (!v.length) { av(0.2); t += 0.2; continue; }
      const l = lista().filter((e) => e.estado !== 'aparece'), c = v.reduce((a, b) => (dist(b) < dist(a) ? b : a)), e = dist(c) < 4 || !l.length ? c : l.reduce((a, b) => (dist(b) < dist(a) ? b : a));
      const am = v.find((q) => q.estado === 'aviso' && dist(q) < 3.5 && q.t > q.T.aviso - 0.2);
      if (am && !K.J.accion) { quieto(); if (n++ % 2) { K.bloquear(true); av(0.45); K.bloquear(false); } else { ir(Math.atan2(J.pos.x - am.x, J.pos.z - am.z)); K.esquivar(); av(0.5); quieto(); } t += 0.5; continue; }
      if (dist(e) > 1.4 + e.T.radio) { ir(Math.atan2(e.x - J.pos.x, e.z - J.pos.z)); av(0.15); t += 0.15; continue; }
      quieto(); K.J.fijado = e; J.fijarRumbo && J.fijarRumbo(Math.atan2(e.x - J.pos.x, e.z - J.pos.z)); K.golpe(); av(0.3); t += 0.3;
    }
    quieto(); return +t.toFixed(0);
  }
  try {
    av(1); HP.diaNoche.hora = 0;
    const D = HP.guardado.datos.grietas; D.selladas = []; D.rango = [0, 0, 0, 0];
    R.portal2Cerrado = W.vivo.entrarPortal(1) === false;
    for (let i = 0; i < 4; i++) {
      for (const t of new Set([...G.DATOS[i].guardias.flat(), ...G.DATOS[i].sueltos, G.DATOS[i].jefe.tipo])) await K.modelo(t);
      const r = { zona: M.ZONAS[i].nombre }; R.zonas.push(r);
      const p0 = W.vivo.portales[i]; J.teletransportar(p0.x + p0.nx * 3, p0.z + p0.nz * 3, 0); av(0.1);
      G.entrar(i, true); av(0.3);
      r.dentro = !!G.estado && G.estado.i === i; r.dia = +HP.diaNoche.dia.toFixed(2);
      r.focos = [];
      for (const q of G.estado.focos) {
        const c = caminar(q.f, 9); if (!c.ok) { r.noLlego = [Math.round(J.pos.x - M.ZONAS[i].x), Math.round(J.pos.z - 1000)]; J.teletransportar(q.f.x + 7, q.f.z, 0); av(0.5); }
        const t = pelear(() => q.lista.filter((e) => !e.quitado && e.vida > 0)); av(2);
        r.focos.push({ llego: c.ok, camino: c.t, trabas: c.trabas, muertes: c.muertes, pelea: t, cerrado: q.cerrado });
      }
      r.fase = G.estado.fase; const cj = caminar(M.ZONAS[i], 12); av(2.5); r.llegoJefe = cj.ok; r.jefe = G.estado.jefe && G.estado.jefe.nombre;
      r.peleaJefe = pelear(() => (G.estado.jefe && G.estado.jefe.vida > 0 ? [G.estado.jefe] : []), 240); av(3);
      r.despues = G.estado.fase; r.sellada = D.selladas.includes(i); r.rango = D.rango[i]; r.monstruosMax = K.enemigos.length;
      av(14); r.sueltosDespues = K.enemigos.filter((e) => e.suelto).length;
      G.volver(true); av(0.3); r.volvio = !G.estado && dist(W.vivo.portales[i]) < 5; r.limpio = !K.enemigos.some((e) => e.zona); r.noche = +HP.diaNoche.dia.toFixed(2);
    }
    // perder adentro: hay que reaparecer en la entrada de la zona, con los focos cerrados todavía cerrados
    G.entrar(0, true); av(0.3); const e0 = G.estado; const q = e0.focos[0]; J.teletransportar(q.f.x + 3, q.f.z, 0); av(1);
    for (const e of [...q.lista]) K.quitar(Object.assign(e, { vida: 0 })); av(0.5); const cerrado = q.cerrado;
    J.teletransportar(e0.focos[1].f.x, e0.focos[1].f.z, 0); K.J.vida = 1; K.J.inv = 0; quieto(); let t = 0; while (!K.J.muerto && t < 60) { av(0.25); t += 0.25; } const murio = K.J.muerto; av(4);
    R.perder = { murio, reaparecio: !K.J.muerto, enZona: G.estado === e0, aFogata: +dist(M.ZONAS[0].entrada).toFixed(1), sigueCerrado: cerrado && q.cerrado, fogataGuardada: HP.guardado.datos.combate.fogata || K.J.fogata || null };
    // salir caminando por el portal de vuelta
    J.teletransportar(e0.G.portal.x, e0.G.portal.z - 3, 0); av(0.1); for (let k = 0; k < 30 && !G.viajando; k++) { ir(Math.atan2(e0.G.portal.x - J.pos.x, 1)); av(0.1); } quieto(); R.portalCaminando = G.viajando;
  } catch (e) { R.errores.push(String((e && e.stack) || e).slice(0, 500)); }
  return JSON.stringify(R);
})()
