(() => {
  const W = __mundo, J = W.jugador, MP = W.misPueblo, T = W.telefono, C = W.cine, R = { errores: [] };
  const av = (s) => __juego.avanzar(s, false);
  const ir = (x, z) => { J.teletransportar(x, z, 0); av(0.3); };
  const usar = () => { __juego.entrada({ usar: true }); av(0.25); };
  const esperarCine = () => { let n = 0; while (C.activa && n++ < 80) av(0.25); return n * 0.25; };
  try {
    av(2);
    R.mensajesAlEntrar = T.mensajes.map((m) => m.de);
    // obstáculos: ningún punto de misión adentro de algo sólido
    const dentro = [];
    for (const p of [...MP.SITIOS_CARTEL, ...MP.ENTREGAS, MP.INICIO_NEGRO]) { const v = new THREE.Vector3(p.x, 0, p.z); HP.mundo.colisiones.resolver(v, 0.4, null); if (Math.hypot(v.x - p.x, v.z - p.z) > 0.05) dentro.push([p.x, p.z]); }
    R.puntosTapados = dentro;
    // ---- 1) carteles ----
    const vet = W.pueblo.vecinos.find((v) => v.nombre.includes('Martín'));
    ir(vet.x + 1.2, vet.z + 0.6); MP.hablar('martin'); R.cineCarteles = C.activa; R.cineDura = esperarCine();
    R.cartelesFase1 = MP.estado.carteles.fase;
    // el GPS: desde la otra punta del pueblo hasta el cartel más cercano, por las calles
    ir(30, -20); av(0.6); R.gpsRuta = T.ruta.length; R.gpsSigue = T.seguida();
    for (const s of MP.SITIOS_CARTEL) { ir(s.x + 0.9, s.z + 0.9); usar(); }
    R.pegados = MP.estado.carteles.pegados.length; R.cartelesFase2 = MP.estado.carteles.fase;
    ir(vet.x + 1.2, vet.z + 0.6); MP.hablar('martin'); esperarCine();
    R.cartelesFin = MP.estado.carteles.fase; R.chapita = W.misiones.estado.items.includes('chapita');
    // ---- 2) mandados: perder por tiempo y después ganar ----
    const pepe = W.pueblo.vecinos.find((v) => v.nombre.includes('Pepe'));
    ir(pepe.x + 1.2, pepe.z + 0.6); MP.hablar('pepe'); esperarCine();
    R.mandadoEmpezo = !!MP.mandado; av(57); R.mandadoSeVencio = !MP.mandado;
    ir(pepe.x + 1.2, pepe.z + 0.6); MP.hablar('pepe'); esperarCine();
    for (const e of MP.ENTREGAS) { ir(e.x, e.z + 0.5); usar(); }
    R.mandados = { veces: MP.estado.mandados.veces, mejor: MP.estado.mandados.mejor && +MP.estado.mandados.mejor.toFixed(1), propina: W.misiones.estado.items.includes('propina') };
    // ---- 3) auto negro: termina la historia, llega el mensaje ----
    W.misiones.estado.paso = W.misiones.FIN; av(1.5);
    R.negroFase = MP.estado.negro.fase; R.mensajeTomas = T.mensajes.some((m) => m.id === 'tomas-negro');
    // a) muy cerca: te ve
    ir(MP.INICIO_NEGRO.x, MP.INICIO_NEGRO.z); usar(); R.cineNegro = C.activa; esperarCine();
    let n = 0; while (MP.seguimiento && !MP.seguimiento.huye && n++ < 200) { const a = MP.seguimiento.auto; J.teletransportar(a.x - a.tx * 5 + a.tz * 2.5, a.z - a.tz * 5 - a.tx * 2.5, 0); av(0.2); }
    R.teVio = !!(MP.seguimiento && MP.seguimiento.huye) || MP.estado.negro.fase === 1;
    n = 0; while (MP.seguimiento && n++ < 100) { ir(MP.INICIO_NEGRO.x, MP.INICIO_NEGRO.z - 200); }
    R.seFue = !MP.seguimiento;
    // b) a buena distancia, hasta el final
    ir(MP.INICIO_NEGRO.x, MP.INICIO_NEGRO.z); usar(); esperarCine();
    n = 0; let dMin = 1e9, dMax = 0, maxSosp = 0;
    while (MP.seguimiento && !MP.seguimiento.fin && !MP.seguimiento.huye && n++ < 600) {
      const a = MP.seguimiento.auto; J.teletransportar(a.x - a.tx * 22, a.z - a.tz * 22, 0); av(0.25);
      if (!MP.seguimiento) break; const d = Math.hypot(J.pos.x - a.x, J.pos.z - a.z); dMin = Math.min(dMin, d); dMax = Math.max(dMax, d); maxSosp = Math.max(maxSosp, MP.seguimiento.sospecha);
    }
    R.persecucion = { segundos: n * 0.25, dMin: +dMin.toFixed(1), dMax: +dMax.toFixed(1), maxSospecha: +maxSosp.toFixed(2), paroAlmacen: MP.seguimiento ? MP.seguimiento.paro : 'fin' };
    esperarCine(); av(0.5);
    R.negroFin = MP.estado.negro.fase; R.patente = W.misiones.estado.items.includes('patente');
    R.mensajes = T.mensajes.length; R.listaTel = T.listaMisiones().map((m) => m.id + (m.hecha ? '✔' : ''));
  } catch (e) { R.errores.push(String(e && e.stack || e).slice(0, 400)); }
  return JSON.stringify(R);
})()
