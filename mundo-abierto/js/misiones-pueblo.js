// ============================================================
// Mundo abierto · misiones del pueblo (plan de realismo, fase 7)
// ============================================================
// Tres misiones en San Huellas, todas alrededor de la historia, con escenas de película
// al empezar y al terminar y mensajes al teléfono:
//  1) Carteles «Se busca» (Dr. Martín, veterinaria): pegá 4 carteles en faroles del pueblo.
//     Antes del rescate son de tu perro; después, de Pelusa, la gata de la señora Rosa.
//  2) Mandados de Don Pepe (almacén): 3 repartos contra reloj (a pie o en auto). Se repite
//     y guarda tu mejor tiempo.
//  3) Seguí al auto negro (después del rescate): entra al pueblo por la ruta del oeste.
//     Seguilo de lejos: si te acercás mucho te ve, si te alejás mucho lo perdés. Termina
//     frente al Taller Mecánico Ruedas… y ahí ves la patente.
(function () {
  const HP = (window.HP = window.HP || {});

  HP.crearMisionesPueblo = function (escena, jugador, misiones, pueblo, vivo, telefono, trafico, cine) {
    const M = HP.mundo, P = M.PUEBLO, D = HP.guardado.datos;
    const E = (D.misiones.pueblo = D.misiones.pueblo || {});
    E.carteles = E.carteles || { fase: 0, pegados: [] };   // 0 disponible · 1 pegando · 2 volver · 3 hecha
    E.mandados = E.mandados || { veces: 0, mejor: null };
    E.negro = E.negro || { fase: 0 };                       // 0 cerrada · 1 disponible · 2 en curso · 3 hecha
    const guardar = () => HP.guardado.guardar();
    const historiaTerminada = () => misiones.estado.paso >= misiones.FIN;
    const decir = (q, t, s) => (vivo && vivo.decir ? vivo.decir(q, t, s || 6) : misiones.mensaje(q + ': ' + t));
    const vec = (nombre) => pueblo.vecinos.find((v) => v.nombre.includes(nombre));
    const pepe = vec('Pepe'), martin = vec('Martín');
    const YV = (v) => v ? v.g.position.y : M.alturaEn(jugador.pos.x, jugador.pos.z);

    // ---------- sonidos del teléfono y de las escenas ----------
    if (HP.sonido) {
      const S = HP.sonido, tono = (f, t0, d, v) => { const c = S.contexto && S.contexto(); if (!c || c.state !== 'running') return; const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, c.currentTime + t0); g.gain.linearRampToValueAtTime(v, c.currentTime + t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + d); o.connect(g).connect(S.salida()); o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + d + 0.05); };
      S.mensaje = () => { tono(1318, 0, 0.12, 0.08); tono(1760, 0.13, 0.18, 0.08); };
      S.cine = () => { tono(196, 0, 1.2, 0.05); tono(294, 0.05, 1.1, 0.035); };
      S.exito = () => { [523, 659, 784, 1047].forEach((f, i) => tono(f, i * 0.1, 0.35, 0.07)); };
      S.fallo = () => { tono(330, 0, 0.3, 0.07); tono(247, 0.25, 0.5, 0.07); };
    }

    // ---------- escena de charla: plano y contraplano entre vos y quien habla ----------
    function charla(v, lineas, alTerminar) {
      const p = jugador.pos, y = YV(v), dx = v.x - p.x, dz = v.z - p.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, sx = -uz, sz = ux;
            const total = lineas.reduce((s, l) => s + (l[2] || Math.max(2.2, l[1].length / 16)), 0);
      cine.reproducir({
        tomas: [
          // por encima del hombro, de lejos y de costado, para que se vean los dos
          { de: [p.x - ux * 2.3 + sx * 1.5, p.y + 1.85, p.z - uz * 2.3 + sz * 1.5], a: [p.x - ux * 2.0 + sx * 1.3, p.y + 1.8, p.z - uz * 2.0 + sz * 1.3], mira: [(v.x * 2 + p.x) / 3, y + 1.35, (v.z * 2 + p.z) / 3], seg: total * 0.55 },
          { de: [v.x + ux * 0.9 - sx * 1.6, y + 1.75, v.z + uz * 0.9 - sz * 1.6], a: [v.x + ux * 0.7 - sx * 1.4, y + 1.7, v.z + uz * 0.7 - sz * 1.4], mira: [(p.x * 2 + v.x) / 3, p.y + 1.25, (p.z * 2 + v.z) / 3], seg: total * 0.45 },
        ],
        lineas, alTerminar,
      });
      if (jugador.gesto) jugador.gesto('asentir', 1.8);
    }

    // =====================================================================
    // 1) Carteles «Se busca»
    // =====================================================================
    const deQuien = () => historiaTerminada() ? 'gata' : 'perro';
    function texturaCartel(tipo) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 176; const x = c.getContext('2d');
      x.fillStyle = '#f7f2e4'; x.fillRect(0, 0, 128, 176);
      x.fillStyle = '#c62828'; x.font = '800 22px system-ui'; x.textAlign = 'center'; x.fillText('SE BUSCA', 64, 28);
      x.fillStyle = '#ddd2b8'; x.fillRect(16, 38, 96, 76);
      x.fillStyle = tipo === 'gata' ? '#8a8f96' : '#a0703f';
      if (tipo === 'gata') { x.beginPath(); x.arc(64, 82, 24, 0, 7); x.fill(); x.beginPath(); x.moveTo(44, 66); x.lineTo(48, 46); x.lineTo(58, 60); x.moveTo(84, 66); x.lineTo(80, 46); x.lineTo(70, 60); x.fill(); }
      else { x.beginPath(); x.ellipse(64, 84, 26, 22, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(40, 72, 9, 17, 0.4, 0, 7); x.ellipse(88, 72, 9, 17, -0.4, 0, 7); x.fill(); }
      x.fillStyle = '#222'; x.beginPath(); x.arc(55, 80, 3.5, 0, 7); x.arc(73, 80, 3.5, 0, 7); x.fill();
      x.font = '700 14px system-ui'; x.fillText(tipo === 'gata' ? 'GATA «PELUSA»' : 'PERRO MARRÓN', 64, 134);
      x.font = '11px system-ui'; x.fillStyle = '#444'; x.fillText('Avisar a la veterinaria', 64, 152); x.fillText('Patitas · San Huellas', 64, 166);
      const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
    }
    const geoCartel = new THREE.PlaneGeometry(0.42, 0.58);
    const matCartel = {};
    const cartelesMalla = [];
    // los 4 faroles: el más cercano a la veterinaria y después siempre el más lejos de los ya elegidos
    const SITIOS_CARTEL = (() => {
      const fs = (pueblo.faroles || []).filter(([x, z]) => M.pesoPueblo(x, z) > 0.95);
      if (!fs.length) return [];
      const ref = martin || { x: P.x, z: P.z }, el = [fs.reduce((a, b) => (Math.hypot(b[0] - ref.x, b[1] - ref.z) < Math.hypot(a[0] - ref.x, a[1] - ref.z) ? b : a))];
      while (el.length < 4 && el.length < fs.length) { let mejor = null, dm = -1; for (const f of fs) { const d = Math.min(...el.map((e) => Math.hypot(e[0] - f[0], e[1] - f[1]))); if (d > dm) { dm = d; mejor = f; } } el.push(mejor); }
      return el.map(([x, z]) => ({ x, z }));
    })();
    function ponerCartel(i, mx, mz) {
      const s = SITIOS_CARTEL[i], tipo = E.carteles.tipo || deQuien();
      if (!matCartel[tipo]) matCartel[tipo] = new THREE.MeshStandardMaterial({ map: texturaCartel(tipo), roughness: 0.9, side: THREE.DoubleSide });
      const dx = mx - s.x, dz = mz - s.z, L = Math.hypot(dx, dz) || 1;
      const c = new THREE.Mesh(geoCartel, matCartel[tipo]);
      c.position.set(s.x + dx / L * 0.13, M.alturaEn(s.x, s.z) + 0.15 + 1.65, s.z + dz / L * 0.13); c.rotation.y = Math.atan2(dx, dz);
      escena.add(c); cartelesMalla.push(c);
    }
    // los carteles ya pegados de una partida guardada
    for (const p of E.carteles.pegados) if (SITIOS_CARTEL[p.i]) ponerCartel(p.i, p.x, p.z);
    function hablarMartin() {
      const C = E.carteles;
      if (C.fase === 0) {
        C.tipo = deQuien();
        const lineas = C.tipo === 'perro'
          ? [['Dr. Martín', 'Imprimí estos carteles con la cara de tu perro.'], ['Dr. Martín', 'Pegalos en cuatro faroles del pueblo: alguien lo tiene que haber visto.'], ['Vos', '¡Gracias, doctor! Voy ya.', 1.8]]
          : [['Dr. Martín', 'La señora Rosa perdió a Pelusa, su gata. Está desconsolada.'], ['Dr. Martín', '¿Me ayudás a pegar estos carteles en cuatro faroles del pueblo?'], ['Vos', 'Dele, doctor. Ya vuelvo.', 1.8]];
        charla(martin, lineas, () => { C.fase = 1; guardar(); telefono.recibir('Dr. Martín', 'Te marqué los 4 faroles en el GPS 📍. Pegá un cartel en cada uno.', 'martin-gps'); });
        return true;
      }
      if (C.fase === 1) { decir('Dr. Martín, el veterinario', 'Te faltan ' + (4 - C.pegados.length) + ' carteles. Los faroles están marcados en tu teléfono.'); return true; }
      if (C.fase === 2) {
        const lineas = C.tipo === 'perro'
          ? [['Dr. Martín', '¡Excelente! Ya me llamaron: alguien vio un auto negro con un perro en la caja.'], ['Dr. Martín', 'Tomá esta chapita con tu teléfono. Cuando lo encuentres, ponésela en el collar.']]
          : [['Dr. Martín', '¡Gracias! La señora Rosa ya recibió un llamado: Pelusa estaba en la panadería.'], ['Dr. Martín', 'Tomá, una chapita con tu teléfono para el collar de tu perro. Por las dudas.']];
        charla(martin, lineas, () => { C.fase = 3; misiones.dar('chapita'); guardar(); HP.sonido && HP.sonido.exito && HP.sonido.exito(); misiones.mensaje('✔ Misión terminada: Carteles «Se busca»'); });
        return true;
      }
      return false; // terminada: charla normal
    }
    SITIOS_CARTEL.forEach((s, i) => HP.puntos.push({ extra: true, x: s.x, z: s.z, r: 2.4,
      aviso: 'Pegar el cartel «Se busca»',
      activo: () => E.carteles.fase === 1 && !E.carteles.pegados.some((p) => p.i === i),
      al: () => {
        const C = E.carteles; C.pegados.push({ i, x: jugador.pos.x, z: jugador.pos.z }); ponerCartel(i, jugador.pos.x, jugador.pos.z);
        HP.sonido && HP.sonido.objeto && HP.sonido.objeto(); if (jugador.gesto) jugador.gesto('agachado', 0.9);
        if (C.pegados.length >= 4) { C.fase = 2; misiones.mensaje('¡Listo, los 4 carteles! Volvé a la veterinaria.'); }
        else misiones.mensaje('Cartel ' + C.pegados.length + ' de 4 pegado.');
        guardar();
      } }));

    // =====================================================================
    // 2) Mandados de Don Pepe: 3 repartos contra reloj
    // =====================================================================
    const ENTREGAS = [
      { x: -38, z: -50.6, nombre: 'la Panadería La Espiga' },
      { x: 24, z: -39.4, nombre: 'el Servicentro El Valle' },
      { x: -2.5, z: -50.6, nombre: 'la Comisaría' },
    ];
    const TIEMPO_MANDADOS = 55;
    let mandado = null; // { i, t }
    function hablarPepe() {
      if (mandado) { decir('Don Pepe, el almacenero', '¡Dale que se enfría! Te quedan ' + Math.ceil(mandado.t) + ' segundos.'); return true; }
      const K = E.mandados, mejor = K.mejor ? ' Tu récord: ' + K.mejor.toFixed(1) + ' s.' : '';
      const lineas = K.veces === 0
        ? [['Don Pepe', 'Mi repartidor se enfermó y tengo tres pedidos que salen ya.'], ['Don Pepe', 'Panadería, servicentro y comisaría. Tenés ' + TIEMPO_MANDADOS + ' segundos: ¡corré o andá en auto!'], ['Vos', '¡Hecho!', 1.4]]
        : [['Don Pepe', '¿Otra vuelta? Los mismos tres pedidos, ' + TIEMPO_MANDADOS + ' segundos.' + mejor]];
      charla(pepe, lineas, () => { mandado = { i: 0, t: TIEMPO_MANDADOS }; misiones.mensaje('📦 Primer pedido: ' + ENTREGAS[0].nombre + '.'); });
      return true;
    }
    ENTREGAS.forEach((en, i) => HP.puntos.push({ extra: true, x: en.x, z: en.z, r: 3,
      aviso: 'Entregar el pedido 📦', activo: () => !!mandado && mandado.i === i,
      al: () => {
        mandado.i++; HP.sonido && HP.sonido.objeto && HP.sonido.objeto();
        if (mandado.i < ENTREGAS.length) { misiones.mensaje('📦 Entregado. Ahora: ' + ENTREGAS[mandado.i].nombre + ' (' + Math.ceil(mandado.t) + ' s).'); return; }
        const K = E.mandados, tiempo = TIEMPO_MANDADOS - mandado.t, record = !K.mejor || tiempo < K.mejor;
        K.veces++; if (record) K.mejor = tiempo; mandado = null; guardar();
        if (K.veces === 1) misiones.dar('propina');
        HP.sonido && HP.sonido.exito && HP.sonido.exito();
        misiones.mensaje('✔ ¡Los tres pedidos en ' + tiempo.toFixed(1) + ' s!' + (record ? ' Nuevo récord.' : ''));
        telefono.recibir('Don Pepe', record ? '¡Qué rápido! ' + tiempo.toFixed(1) + ' segundos. Cuando quieras, hay más repartos.' : 'Gracias por los repartos. Tu récord sigue siendo ' + K.mejor.toFixed(1) + ' s.', 'pepe-' + K.veces);
      } }));

    // =====================================================================
    // 3) Seguí al auto negro
    // =====================================================================
    const INICIO_NEGRO = { x: -92, z: -40 }; // al costado de la ruta del oeste, entrando al pueblo
    // el recorrido: entra por la ruta del oeste, avenida hacia el este, para en el almacén, dobla en la
    // Calle del Molino y estaciona frente al taller. Va por el carril derecho.
    const centro = [[-150, -88], [-142, -82], [-122, -66], [-100, -52], [-80, -45.5], [-60, -45], [-38, -45], [-15, -45], [4, -45], [9.6, -48.5], [10, -54], [10, -60.5]];
    const curvaNegro = new THREE.CatmullRomCurve3(centro.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    const LARGO_NEGRO = curvaNegro.getLength();
    const PN = [];
    for (let i = 0, n = Math.ceil(LARGO_NEGRO); i <= n; i++) { const p = curvaNegro.getPointAt(i / n), t = curvaNegro.getTangentAt(i / n); PN.push({ x: p.x - t.z * 2, z: p.z + t.x * 2, tx: t.x, tz: t.z, s: i / n * LARGO_NEGRO }); }
    const sAlmacen = PN.reduce((a, b, i) => (Math.abs(b.x + 38.5) < Math.abs(PN[a].x + 38.5) && b.z > -50 ? i : a), 0);
    const enNegro = (s) => { const i = Math.max(0, Math.min(PN.length - 2, Math.floor(s))), f = s - i, a = PN[i], b = PN[i + 1]; return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, tx: a.tx + (b.tx - a.tx) * f, tz: a.tz + (b.tz - a.tz) * f }; };
    // cuánto dobla más adelante (para frenar en las esquinas)
    const giroAdelante = (s) => { const a = enNegro(s), b = enNegro(Math.min(PN.length - 1, s + 8)); return Math.abs(Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz)); };
    let seg = null; // la persecución en curso
    function crearNegro() {
      const fab = trafico && trafico.crearAuto;
      const a = fab ? fab('furgon', 0x0d0e10) : { g: new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.3, 4.4), new THREE.MeshStandardMaterial({ color: 0x0d0e10 })), ruedas: [], T: { largo: 4.4, ancho: 1.8 } };
      escena.add(a.g); return a;
    }
    function colocarNegro() {
      const a = seg.auto, p = enNegro(seg.s), L = a.T.largo * 0.32;
      a.x = p.x; a.z = p.z; a.tx = p.tx; a.tz = p.tz;
      const yF = M.alturaEn(p.x + p.tx * L, p.z + p.tz * L), yA = M.alturaEn(p.x - p.tx * L, p.z - p.tz * L);
      a.g.position.set(p.x, (yF + yA) / 2, p.z); a.g.rotation.set(0, Math.atan2(-p.tx, -p.tz), 0); a.g.rotateX(Math.atan2(yF - yA, 2 * L) * -1);
    }
    HP.obstaculosTrafico = HP.obstaculosTrafico || [];
    function empezarNegro() {
      if (seg) return;
      seg = { auto: crearNegro(), s: 2, v: 0, sospecha: 0, tLejos: 0, tParado: 0, paro: false, fin: false, huye: false };
      colocarNegro(); HP.obstaculosTrafico.push(seg.auto);
      E.negro.fase = 2;
      // escena: desde el costado de la ruta se ve llegar el auto negro
      const a = seg.auto, y = M.alturaEn(INICIO_NEGRO.x, INICIO_NEGRO.z);
      cine.reproducir({
        tomas: [
          { de: [INICIO_NEGRO.x + 4, y + 2.2, INICIO_NEGRO.z + 5], a: [INICIO_NEGRO.x + 2, y + 1.9, INICIO_NEGRO.z + 4], mira: [a.x, y + 1, a.z], mira2: [-118, y + 1, -63], seg: 3.4 },
          { de: [jugador.pos.x - 2.5, jugador.pos.y + 1.8, jugador.pos.z + 2.5], mira: [-110, y + 1, -58], mira2: [-100, y + 1, -52], seg: 2.4 },
        ],
        lineas: [['Vos', 'Ahí viene… es el auto negro.', 2.6], ['Vos', 'Tengo que seguirlo sin que me vea.', 3]],
      });
    }
    function terminarNegro(bien) {
      if (!seg) return;
      if (bien) {
        const a = seg.auto, y = a.g.position.y;
        cine.reproducir({
          tomas: [
            { de: [a.x - 9, y + 2.4, a.z + 7], a: [a.x - 7, y + 2, a.z + 5], mira: [a.x, y + 1, a.z], mira2: [a.x + 6, y + 2.5, a.z - 2], seg: 3.2 },
            { de: [a.x - 1.6, y + 1.1, a.z + 3.6], a: [a.x - 1.2, y + 0.9, a.z + 3.0], mira: [a.x, y + 0.7, a.z + 2.2], seg: 2.8 },
          ],
          lineas: [['Vos', 'Estacionó frente al Taller Mecánico Ruedas…', 3], ['Vos', 'La patente: HP 482 SH. Ya sé dónde encontrarlo.', 3]],
          alTerminar: () => {
            E.negro.fase = 3; misiones.dar('patente'); guardar(); HP.sonido && HP.sonido.exito && HP.sonido.exito();
            misiones.mensaje('✔ Misión terminada: Seguí al auto negro');
            telefono.recibir('Tomás', '¡Bien ahí! ¿En el taller Ruedas? Se lo voy a contar a la comisaría. Sos un detective.', 'tomas-negro-fin');
          },
        });
        seg.fin = true;
      } else {
        seg.huye = true; E.negro.fase = 1; guardar(); HP.sonido && HP.sonido.fallo && HP.sonido.fallo();
      }
    }
    function quitarNegro() {
      if (!seg) return; escena.remove(seg.auto.g);
      const k = HP.obstaculosTrafico.indexOf(seg.auto); if (k >= 0) HP.obstaculosTrafico.splice(k, 1);
      seg = null;
    }
    HP.puntos.push({ extra: true, x: INICIO_NEGRO.x, z: INICIO_NEGRO.z, r: 3.2, aviso: 'Esperar al auto negro',
      activo: () => E.negro.fase === 1 && !seg, al: empezarNegro });
    function actualizarNegro(dt) {
      if (!seg) return;
      const a = seg.auto, pv = HP.vehiculos && HP.vehiculos.conduciendo, jx = pv ? pv.x : jugador.pos.x, jz = pv ? pv.z : jugador.pos.z;
      const d = Math.hypot(jx - a.x, jz - a.z);
      if (seg.fin) { seg.v = Math.max(0, seg.v - 8 * dt); if (!cine.activa && E.negro.fase === 3) { seg.fin = 'quieto'; } return; }
      // velocidad: rápido en las rectas, despacio en las esquinas, parada en el almacén, frena si tiene algo adelante
      let vObj = seg.huye ? 17 : 8.5 - Math.min(5, giroAdelante(seg.s) * 7);
      if (!seg.huye && !seg.paro && seg.s > sAlmacen - 12 && seg.s < sAlmacen) vObj = Math.min(vObj, Math.max(0, (sAlmacen - seg.s) * 0.7));
      if (!seg.huye && !seg.paro && seg.s >= sAlmacen - 0.6) { seg.paro = true; seg.tParado = 6; misiones.mensaje('Paró en el almacén… no te acerques.'); }
      if (seg.tParado > 0) { seg.tParado -= dt; vObj = 0; }
      const fin = PN.length - 1;
      if (!seg.huye && seg.s > fin - 10) vObj = Math.min(vObj, Math.max(0, (fin - 0.5 - seg.s) * 0.8));
      // lo que tiene adelante: autos del tráfico, vos
      // (si quedó trabado más de 4 s sin motivo, sigue igual: así nunca se bloquean dos autos entre sí)
      const libre = seg.trabado > 4;
      for (const o of (trafico && !libre ? trafico.autos : []).concat([{ x: jx, z: jz }])) {
        if (o.tx != null && o.tx * a.tx + o.tz * a.tz < -0.3) continue; // los que vienen de frente no lo frenan
        const rx = o.x - a.x, rz = o.z - a.z, adel = rx * a.tx + rz * a.tz, lat = Math.abs(rx * a.tz - rz * a.tx);
        if (adel > 0 && adel < 14 && lat < 2.2) vObj = Math.min(vObj, Math.max(0, (adel - 5) * 0.8));
      }
      seg.trabado = seg.v < 0.3 && seg.tParado <= 0 && seg.s < PN.length - 12 ? (seg.trabado || 0) + dt : 0;
      seg.v += Math.max(-9 * dt, Math.min(3.2 * dt, vObj - seg.v));
      seg.s = Math.min(fin, seg.s + seg.v * dt);
      colocarNegro();
      for (const r of a.ruedas || []) r.rotation.x -= seg.v * dt / (a.radio || 0.35);
      // no se atraviesan: tu vehículo choca con él
      if (pv && Math.hypot(pv.x - a.x, pv.z - a.z) < 3.2) { const ux = pv.x - a.x, uz = pv.z - a.z, l = Math.hypot(ux, uz) || 1; pv.x = a.x + ux / l * 3.2; pv.z = a.z + uz / l * 3.2; pv.v *= -0.25; seg.sospecha = 1; }
      if (!pv && d < 1.9) { jugador.pos.x = a.x + (jugador.pos.x - a.x) / d * 1.9; jugador.pos.z = a.z + (jugador.pos.z - a.z) / d * 1.9; }
      if (seg.huye) { if (d > 90 || seg.s >= fin) { quitarNegro(); misiones.mensaje('Se escapó. Esperalo otra vez en la entrada oeste del pueblo.'); } return; }
      if (cine.activa) return;
      // sospecha: muy cerca te ve (más si está parado y te ve por el espejo); muy lejos lo perdés
      const cerca = seg.v < 0.5 ? 12 : 9;
      if (d < cerca) seg.sospecha += dt * (seg.v < 0.5 ? 0.45 : 0.32) * (1 + (cerca - d) / cerca);
      else seg.sospecha = Math.max(0, seg.sospecha - dt * 0.08);
      if (d > 55) seg.tLejos += dt; else seg.tLejos = Math.max(0, seg.tLejos - dt * 2);
      if (seg.sospecha >= 1) { misiones.mensaje('¡Te vio! Aceleró y se fue. Esperalo de nuevo en la entrada oeste.'); terminarNegro(false); return; }
      if (seg.tLejos > 6) { misiones.mensaje('Lo perdiste de vista… Esperalo de nuevo en la entrada oeste.'); seg.huye = true; terminarNegro(false); return; }
      if (seg.s >= fin - 0.6 && seg.v < 0.2) terminarNegro(true);
    }

    // =====================================================================
    // charla con los vecinos: la misión va primero, si no, lo de siempre
    // =====================================================================
    const api = {
      hablar(quien) { if (cine.activa) return true; if (quien === 'martin') return hablarMartin(); if (quien === 'pepe') return hablarPepe(); return false; },
      estado: E, SITIOS_CARTEL, ENTREGAS, INICIO_NEGRO, get seguimiento() { return seg; }, get mandado() { return mandado; }, empezarNegro,
    };

    // ---------- el teléfono conoce estas misiones ----------
    telefono.registrar(() => {
      const C = E.carteles, l = [];
      const faltan = SITIOS_CARTEL.map((s, i) => ({ s, i })).filter(({ i }) => !C.pegados.some((p) => p.i === i));
      const masCerca = faltan.reduce((a, b) => (!a || Math.hypot(b.s.x - jugador.pos.x, b.s.z - jugador.pos.z) < Math.hypot(a.s.x - jugador.pos.x, a.s.z - jugador.pos.z) ? b : a), null);
      l.push({ id: 'carteles', icono: '📄', nombre: 'Carteles «Se busca»', hecha: C.fase === 3, activa: C.fase === 1 || C.fase === 2,
        objetivo: C.fase === 0 ? 'Hablá con el Dr. Martín en la veterinaria' : C.fase === 1 ? 'Pegá los carteles: ' + C.pegados.length + ' de 4' : 'Volvé a la veterinaria',
        x: C.fase === 1 && masCerca ? masCerca.s.x : martin ? martin.x : null, z: C.fase === 1 && masCerca ? masCerca.s.z : martin ? martin.z : null });
      const K = E.mandados;
      l.push({ id: 'mandados', icono: '📦', nombre: 'Mandados de Don Pepe', hecha: false, activa: !!mandado, extra: '',
        objetivo: mandado ? 'Llevá el pedido a ' + ENTREGAS[mandado.i].nombre + ' (' + Math.ceil(mandado.t) + ' s)' : K.veces ? 'Récord: ' + K.mejor.toFixed(1) + ' s · hablá con Don Pepe para repetir' : 'Hablá con Don Pepe en el almacén',
        x: mandado ? ENTREGAS[mandado.i].x : pepe ? pepe.x : null, z: mandado ? ENTREGAS[mandado.i].z : pepe ? pepe.z : null });
      if (E.negro.fase >= 1) l.push({ id: 'negro', icono: '🚗', nombre: 'Seguí al auto negro', hecha: E.negro.fase === 3, activa: E.negro.fase === 2,
        objetivo: seg ? 'Seguilo sin que te vea' : 'Esperalo en la entrada oeste del pueblo', x: seg ? seg.auto.x : INICIO_NEGRO.x, z: seg ? seg.auto.z : INICIO_NEGRO.z });
      return l;
    });

    // ---------- marcas en el mapa y en el mundo ----------
    const prevMarcas = HP.marcasMapa || (() => []);
    HP.marcasMapa = () => {
      const l = prevMarcas();
      if (E.carteles.fase === 0 && martin) l.push({ x: martin.x, z: martin.z, icono: '📄' });
      if (E.carteles.fase === 1) SITIOS_CARTEL.forEach((s, i) => { if (!E.carteles.pegados.some((p) => p.i === i)) l.push({ x: s.x, z: s.z, icono: '📄' }); });
      if (E.carteles.fase === 2 && martin) l.push({ x: martin.x, z: martin.z, icono: '❗' });
      if (pepe && !mandado) l.push({ x: pepe.x, z: pepe.z, icono: '📦' });
      if (mandado) l.push({ x: ENTREGAS[mandado.i].x, z: ENTREGAS[mandado.i].z, icono: '📦' });
      if (E.negro.fase === 1 && !seg) l.push({ x: INICIO_NEGRO.x, z: INICIO_NEGRO.z, icono: '🚗' });
      if (seg) l.push({ x: seg.auto.x, z: seg.auto.z, icono: '🚗' });
      return l;
    };
    // en el mundo: un «!» amarillo arriba de donde empieza cada misión y un aro en el piso donde hay que ir
    const lzE = document.createElement('canvas'); lzE.width = lzE.height = 64;
    { const x = lzE.getContext('2d'); x.fillStyle = '#ffd34d'; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fill(); x.fillStyle = '#3a2a00'; x.font = '900 44px system-ui'; x.textAlign = 'center'; x.fillText('!', 32, 48); }
    const matE = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(lzE), transparent: true }); // se tapa con paredes y techos
    const senal = (x, z, y) => { const s = new THREE.Sprite(matE); s.scale.set(1.1, 1.1, 1); s.position.set(x, y, z); s.renderOrder = 6; escena.add(s); return s; };
    const sMartin = martin ? senal(martin.x, martin.z, YV(martin) + 5.4) : null, sPepe = pepe ? senal(pepe.x, pepe.z, YV(pepe) + 5.4) : null;
    const sNegro = senal(INICIO_NEGRO.x, INICIO_NEGRO.z, M.alturaEn(INICIO_NEGRO.x, INICIO_NEGRO.z) + 3);
    const aro = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.45, 40), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
    aro.rotation.x = -Math.PI / 2; aro.renderOrder = 5; escena.add(aro);

    // ---------- mensajes que llegan solos al teléfono ----------
    let tRevisar = 0, tiempo = 0, enPuebloDesde = -1;
    function revisarMensajes() {
      const paso = misiones.estado.paso, dP = P ? Math.hypot(jugador.pos.x - P.x, jugador.pos.z - P.z) : 1e9;
      if (tiempo > 35 && paso <= 2) telefono.recibir('Tomás', '¿Tu perro no volvió? Anoche lo escuché ladrar para el lado del bosque. Si necesitás algo, estoy en la pradera.', 'tomas-intro');
      if (paso >= 6) telefono.recibir('Don Ramón', 'Las llaves están puestas en la camioneta. Cuidámela, ¿eh? Y traelo de vuelta a ese perro.', 'ramon-camioneta');
      if (paso >= 8 && paso < misiones.FIN) telefono.recibir('Tomás', 'Cuidado en el cañón: las curvas son traicioneras. ¡Vos podés!', 'tomas-canon');
      if (dP < 95) {
        if (enPuebloDesde < 0) enPuebloDesde = tiempo;
        if (E.carteles.fase === 0) telefono.recibir('Dr. Martín', historiaTerminada() ? 'Hola, soy el Dr. Martín de la veterinaria Patitas. Necesito una mano con unos carteles, ¿pasás?' : 'Hola, soy el Dr. Martín de la veterinaria Patitas. Me contaron lo de tu perro: imprimí carteles. Pasá a buscarlos.', 'martin-carteles');
        if (tiempo - enPuebloDesde > 25) telefono.recibir('Don Pepe', 'Necesito alguien rápido para unos repartos. Pasá por el almacén, te pago bien.', 'pepe-mandados');
      }
      if (historiaTerminada() && E.negro.fase === 0) {
        E.negro.fase = 1; guardar();
        telefono.recibir('Tomás', '¡Vi el auto negro otra vez! Entra al pueblo por la ruta del oeste. Esperalo en la entrada y seguilo de lejos, sin que te vea.', 'tomas-negro');
      }
    }

    // ---------- cada cuadro ----------
    function actualizar(dt, t) {
      tiempo += dt;
      if ((tRevisar -= dt) <= 0) { tRevisar = 1; revisarMensajes(); }
      if (mandado && !cine.activa) {
        mandado.t -= dt;
        if (mandado.t <= 0) { mandado = null; HP.sonido && HP.sonido.fallo && HP.sonido.fallo(); misiones.mensaje('⏰ Se terminó el tiempo. Hablá con Don Pepe para intentar de nuevo.'); }
      }
      actualizarNegro(dt);
      if (seg && seg.fin === 'quieto') { const q = seg; seg = null; const k = HP.obstaculosTrafico.indexOf(q.auto); if (k >= 0) HP.obstaculosTrafico.splice(k, 1); q.auto.estacionado = true; /* queda estacionado frente al taller */ }
      // señales
      const sube = 0.15 * Math.sin(t * 2.5);
      if (sMartin) { sMartin.visible = !cine.activa && (E.carteles.fase === 0 || E.carteles.fase === 2); sMartin.position.y = YV(martin) + 5.4 + sube; }
      if (sPepe) { sPepe.visible = !mandado && !cine.activa; sPepe.position.y = YV(pepe) + 5.4 + sube; }
      sNegro.visible = E.negro.fase === 1 && !seg;
      // aro donde hay que ir (cartel o entrega)
      let dest = null;
      if (mandado) dest = ENTREGAS[mandado.i];
      else if (E.carteles.fase === 1) { const o = telefono.objetivo(); if (o && o.id === 'carteles') dest = o; }
      else if (E.negro.fase === 1 && !seg) dest = INICIO_NEGRO;
      aro.visible = !!dest && !cine.activa;
      if (dest) { aro.position.set(dest.x, M.alturaEn(dest.x, dest.z) + (M.enManzana(dest.x, dest.z) ? 0.2 : 0.08), dest.z); aro.scale.setScalar(1 + 0.08 * Math.sin(t * 4)); }
      // la línea de arriba: qué hacer ahora
      const h = telefono.hud;
      if (mandado) { h.innerHTML = '📦 ' + ENTREGAS[mandado.i].nombre + ' · <em' + (mandado.t < 10 ? ' class="alerta"' : '') + '>⏱ ' + Math.ceil(mandado.t) + ' s</em> · ' + (mandado.i + 1) + '/3'; h.hidden = false; }
      else if (seg && !seg.huye && !seg.fin) {
        const pv = HP.vehiculos && HP.vehiculos.conduciendo, d = Math.hypot((pv ? pv.x : jugador.pos.x) - seg.auto.x, (pv ? pv.z : jugador.pos.z) - seg.auto.z);
        const barras = '▮'.repeat(Math.round(seg.sospecha * 5)) + '▯'.repeat(5 - Math.round(seg.sospecha * 5));
        h.innerHTML = '🚗 Auto negro a <em' + (d < 12 || d > 45 ? ' class="alerta"' : '') + '>' + Math.round(d) + ' m</em> · 👀 <span' + (seg.sospecha > 0.5 ? ' class="alerta"' : '') + '>' + barras + '</span>' + (d > 45 ? ' · ¡no lo pierdas!' : d < 12 ? ' · ¡muy cerca!' : '');
        h.hidden = false;
      } else if (E.carteles.fase === 1) { h.innerHTML = '📄 Carteles pegados <em>' + E.carteles.pegados.length + ' / 4</em>'; h.hidden = false; }
      else h.hidden = true;
    }
    api.actualizar = actualizar;
    HP.misionesPueblo = api;
    return api;
  };
})();
