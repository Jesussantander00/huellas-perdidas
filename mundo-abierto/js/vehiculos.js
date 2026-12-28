// ============================================================
// Mundo abierto · vehículos: subir, manejar y bajar
// ============================================================
// Dos vehículos hechos con las mismas formas que el coche de la carrera
// (carrocería de una pieza con los pasos de rueda, neumáticos de tacos,
// paragolpes cromados), pasados a esta versión de three.js:
//   · la camioneta de la granja (cabina cerrada y caja atrás, donde va el perro)
//   · el buggy de la carrera (abierto, con jaula; el perro va de acompañante)
// Manejo de arcade como en la carrera: acelera, frena, marcha atrás, freno de
// mano, sube y baja lomas (puede saltar en los médanos), se frena fuera del
// camino y choca con árboles, rocas, casas, cercas y el otro vehículo.
// El rumbo usa la misma convención que el jugador: adelante = (sin h, cos h).
(function () {
  const HP = window.HP = window.HP || {};
  const G = 22;

  // ---------- modelos ----------
  function perfil(puntos) {
    const pts = [...puntos, [2.1, 0.42]];
    const arco = (cz) => { pts.push([cz + 0.56, 0.42], [cz + 0.56, 0.46]); for (let k = 1; k < 12; k++) { const a = k / 12 * Math.PI; pts.push([cz + 0.56 * Math.cos(a), 0.46 + 0.56 * Math.sin(a)]); } pts.push([cz - 0.56, 0.46], [cz - 0.56, 0.42]); };
    arco(1.3); arco(-1.3);
    pts.push([-2.1, 0.42]);
    return new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  }
  function extruir(forma, ancho, bisel) {
    const g = new THREE.ExtrudeGeometry(forma, { depth: ancho - 2 * bisel, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel * 0.8, bevelSegments: 3, curveSegments: 6 });
    g.rotateY(-Math.PI / 2); g.translate((ancho - 2 * bisel) / 2, 0, 0); g.computeVertexNormals();
    return g;
  }
  let geoGoma = null;
  function neumatico() {
    if (geoGoma) return geoGoma;
    const p = [[0.27, -0.22], [0.4, -0.225], [0.455, -0.2], [0.47, -0.12], [0.47, 0.12], [0.455, 0.2], [0.4, 0.225], [0.27, 0.22]].map(([r, y]) => new THREE.Vector2(r, y));
    geoGoma = new THREE.LatheGeometry(p, 26); geoGoma.rotateZ(Math.PI / 2);
    return geoGoma;
  }
  function materiales(color) {
    return {
      pintura: new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.25, envMapIntensity: 0.9 }),
      oxido: new THREE.MeshStandardMaterial({ color: 0x5c4030, roughness: 0.95 }),
      oscuro: new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: 0.7 }),
      cromo: new THREE.MeshStandardMaterial({ color: 0xd6d6d6, roughness: 0.22, metalness: 1, envMapIntensity: 1.2 }),
      goma: new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.92 }),
      cristal: new THREE.MeshStandardMaterial({ color: 0x14202a, roughness: 0.06, metalness: 0.2, envMapIntensity: 1.4 }),
      faro: new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffe3b0, emissiveIntensity: 1.2, roughness: 0.2 }),
      piloto: new THREE.MeshStandardMaterial({ color: 0x7a0d08, emissive: 0xff2a10, emissiveIntensity: 0.8, roughness: 0.3 }),
      fuego: new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }),
    };
  }
  function construir(tipo) {
    const g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo);
    const buggy = tipo === 'buggy';
    const m = materiales(buggy ? 0xa8381a : tipo === 'negro' ? 0x141518 : 0x2b5274);
    const malla = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; cuerpo.add(o); return o; };
    const caja = (w, h, d, mat, x, y, z) => malla(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
    // carrocería (z hacia atrás, el frente está en -Z)
    if (buggy) malla(extruir(perfil([[-2.2, 0.6], [-2.24, 0.86], [-2.1, 1.04], [-1.2, 1.1], [-0.6, 1.14], [-0.48, 0.9], [1.08, 0.9], [1.2, 1.18], [1.95, 1.18], [2.2, 1.06], [2.24, 0.62]]), 1.96, 0.07), m.pintura, 0, 0, 0);
    else malla(extruir(perfil([[-2.2, 0.6], [-2.24, 0.86], [-2.1, 1.04], [-0.8, 1.12], [-0.62, 1.16], [0.62, 1.16], [0.7, 0.92], [2.1, 0.92], [2.24, 0.86], [2.24, 0.62]]), 1.96, 0.07), m.pintura, 0, 0, 0);
    caja(1.7, 0.16, 3.7, m.oxido, 0, 0.4, 0);
    for (const sx of [-1, 1]) caja(0.14, 0.1, 1.16, m.oxido, sx * 0.99, 0.47, 0);
    // faros, pilotos, rejilla y paragolpes
    const geoFaro = new THREE.CylinderGeometry(0.13, 0.13, 0.08, 16); geoFaro.rotateX(Math.PI / 2);
    for (const sx of [-0.68, 0.68]) { malla(geoFaro, m.faro, sx, 0.84, -2.27); caja(0.3, 0.12, 0.06, m.piloto, sx, buggy ? 0.92 : 0.8, 2.28); }
    for (let i = 0; i < 5; i++) caja(0.86, 0.04, 0.06, m.oscuro, 0, 0.66 + i * 0.065, -2.25);
    caja(2.15, 0.2, 0.26, m.cromo, 0, 0.5, -2.32); caja(2.15, 0.2, 0.26, m.cromo, 0, 0.5, 2.32);
    const asientos = {};
    if (buggy) {
      // bañera abierta, parabrisas, jaula, volante y toma de aire
      caja(0.56, 0.16, 0.7, m.pintura, 0, 1.18, -1.25);
      for (const sx of [-1, 1]) caja(0.08, 0.3, 1.5, m.pintura, sx * 0.93, 1.03, 0.3);
      caja(1.7, 0.24, 0.3, m.oscuro, 0, 1.08, -0.38);
      caja(1.6, 0.05, 0.05, m.cromo, 0, 1.55, -0.62);
      const cr = malla(new THREE.BoxGeometry(1.5, 0.36, 0.02), m.cristal.clone(), 0, 1.36, -0.58); cr.rotation.x = -0.25; cr.material.transparent = true; cr.material.opacity = 0.35; cr.castShadow = false;
      const tubo = (largo, x, y, z, rx, rz) => { const o = malla(new THREE.CylinderGeometry(0.045, 0.045, largo, 10), m.cromo, x, y, z); o.rotation.set(rx, 0, rz); };
      for (const sx of [-0.78, 0.78]) { tubo(0.95, sx, 1.4, 1.22, 0, 0); tubo(1.0, sx, 1.42, 1.62, -0.75, 0); }
      tubo(1.56, 0, 1.87, 1.22, 0, Math.PI / 2);
      caja(0.56, 0.4, 0.12, m.oscuro, -0.36, 1.1, 1.06); caja(0.56, 0.4, 0.12, m.oscuro, 0.38, 1.1, 1.06);
      const volante = malla(new THREE.TorusGeometry(0.19, 0.035, 8, 22), m.goma, -0.36, 1.3, -0.2); volante.rotation.x = -0.55;
      asientos.conductor = { pos: new THREE.Vector3(-0.36, 0.28, 0.5), ver: true };
      asientos.perro = { pos: new THREE.Vector3(0.4, 0.72, 0.55) };
    } else {
      // cabina con vidrios y techo, y la caja de carga atrás (abierta)
      const casa = new THREE.Shape([[-0.62, 1.12], [-0.2, 1.7], [0.6, 1.72], [0.66, 1.12]].map(([z, y]) => new THREE.Vector2(z, y)));
      malla(extruir(casa, 1.6, 0.05), m.cristal, 0, 0, 0);
      caja(1.62, 0.07, 0.84, m.pintura, 0, 1.74, 0.22);
      for (const sx of [-1, 1]) { caja(0.07, 0.56, 0.1, m.pintura, sx * 0.78, 1.42, 0.6); caja(0.18, 0.1, 0.06, m.pintura, sx * 1.07, 1.28, -0.55); }
      caja(1.86, 0.05, 1.5, m.oxido, 0, 0.93, 1.42);                 // piso de la caja
      for (const sx of [-1, 1]) caja(0.07, 0.38, 1.56, m.pintura, sx * 0.94, 1.1, 1.42);
      caja(1.94, 0.38, 0.07, m.pintura, 0, 1.1, 2.18);               // portón
      caja(1.94, 0.1, 0.1, m.cromo, 0, 1.33, 0.66);                  // barra detrás de la cabina
      asientos.conductor = { pos: new THREE.Vector3(-0.4, 0.5, -0.05), ver: false };
      asientos.perro = { pos: new THREE.Vector3(0.15, 0.96, 1.45) };
      if (tipo === 'negro') {
        // jaula en la caja: barrotes y techo de rejas
        const barro = new THREE.CylinderGeometry(0.025, 0.025, 0.9, 6);
        for (const sx of [-0.85, 0.85]) for (let k = 0; k < 6; k++) malla(barro, m.cromo, sx, 1.38, 0.78 + k * 0.27);
        for (const z of [0.72, 2.1]) for (let k = 0; k < 6; k++) malla(barro, m.cromo, -0.7 + k * 0.28, 1.38, z);
        for (let k = 0; k < 6; k++) { const b = malla(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), m.cromo, 0, 1.83, 0.72 + k * 0.276); b.rotation.z = Math.PI / 2; }
      }
    }
    // escapes con fuego (el buggy) o un caño simple (la camioneta)
    const fuegos = [];
    const geoEsc = new THREE.CylinderGeometry(0.08, 0.1, 0.5, 10, 1, true); geoEsc.rotateX(Math.PI / 2);
    const geoFuego = new THREE.ConeGeometry(0.1, 0.55, 10, 1, true); geoFuego.rotateX(-Math.PI / 2); geoFuego.translate(0, 0, 0.28);
    for (const sx of buggy ? [-0.6, 0.6] : [0.6]) {
      malla(geoEsc, m.cromo, sx, 0.52, 2.38);
      if (buggy) { const f = new THREE.Mesh(geoFuego, m.fuego); f.position.set(sx, 0.52, 2.62); f.visible = false; cuerpo.add(f); fuegos.push(f); }
    }
    // ruedas: neumático de tacos + llanta con rayos
    const ruedas = [];
    const geoLlanta = new THREE.CylinderGeometry(0.27, 0.27, 0.3, 20); geoLlanta.rotateZ(Math.PI / 2);
    const geoRayo = new THREE.BoxGeometry(0.06, 0.2, 0.06);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const r = new THREE.Group(), gira = new THREE.Group(); r.add(gira);
      const goma = new THREE.Mesh(neumatico(), m.goma); goma.castShadow = true; gira.add(goma);
      gira.add(new THREE.Mesh(geoLlanta, buggy ? m.oscuro : m.cromo));
      for (let k = 0; k < 5; k++) { const rd = new THREE.Mesh(geoRayo, m.cromo); const a = k / 5 * Math.PI * 2; rd.position.set(sx * 0.16, Math.cos(a) * 0.15, Math.sin(a) * 0.15); rd.rotation.x = -a; gira.add(rd); }
      r.position.set(sx * 1.0, 0.47, sz * 1.3); g.add(r);
      ruedas.push({ r, gira, delantera: sz < 0 });
    }
    return { g, cuerpo, ruedas, fuegos, asientos };
  }

  const DATOS = {
    camioneta: { nombre: 'la camioneta', de: 'de la camioneta', vmax: 26, acel: 15, atras: 7, fueraCamino: 0.1, giroK: 1.5 },
    negro: { nombre: 'el auto negro', de: 'del auto negro', vmax: 27, acel: 16, atras: 7, fueraCamino: 0.1, giroK: 1.6 },
    buggy: { nombre: 'el buggy', de: 'del buggy', vmax: 33, acel: 19, atras: 8, fueraCamino: 0.05, giroK: 1.75 },
  };

  HP.crearVehiculos = function (escena, jugador, perro, camaraTP) {
    const M = HP.mundo, D = HP.guardado.datos;
    D.vehiculos = D.vehiculos || {};
    const LUGARES = [
      { id: 'camioneta', tipo: 'camioneta', x: 95, z: -138, h: 0.6 },     // en la granja, junto al camino
      { id: 'buggy', tipo: 'buggy', x: 461.5, z: -206, h: 1.82 },         // al bajar del paso, a la entrada del desierto
      { id: 'negro', tipo: 'negro', x: -136, z: -103, h: 2.68 },          // el del secuestrador, junto al campamento
    ];
    const lista = LUGARES.map((L) => {
      const g0 = D.vehiculos[L.id] || L;
      const mod = construir(L.tipo);
      escena.add(mod.g);
      const v = Object.assign({ id: L.id, tipo: L.tipo, x: g0.x, z: g0.z, h: g0.h, y: 0, vy: 0, v: 0, giro: 0, pitch: 0, roll: 0, enAire: false, gas: 0 }, DATOS[L.tipo], mod);
      v.y = M.alturaEn(v.x, v.z);
      return v;
    });
    let conduciendo = null, cerca = null, tAviso = 0;
    // faros: una sola luz (siempre en la escena, así no se recompilan los materiales) que va con el vehículo que manejás
    const faro = new THREE.SpotLight(0xfff0d0, 0, 75, 0.55, 0.55, 1.1);
    escena.add(faro, faro.target);
    const mFaros = lista.map((v) => { let m = null; v.cuerpo.traverse((o) => { if (o.isMesh && o.material.emissive && o.material.emissive.getHex() === 0xffe3b0) m = o.material; }); return m; });
    const vel = new THREE.Vector3();

    // altura de las cuatro ruedas → altura, cabeceo y balanceo
    function apoyo(v, x, z, h) {
      const fx = Math.sin(h), fz = Math.cos(h), rx = -Math.cos(h), rz = Math.sin(h);
      const a = (l, s) => M.alturaEn(x + fx * l + rx * s, z + fz * l + rz * s);
      const dI = a(1.3, -1), dD = a(1.3, 1), tI = a(-1.3, -1), tD = a(-1.3, 1);
      return { y: (dI + dD + tI + tD) / 4, pitch: Math.atan2((dI + dD) - (tI + tD), 5.2), roll: Math.atan2((dD + tD) - (dI + tI), 4) };
    }

    // piloto automático: sigue una ruta (lista de puntos) mirando 12 m adelante, a la velocidad pedida
    function piloto(v) {
      const A = v.ai, R = A.ruta;
      while (A.i < R.length - 1 && Math.hypot(R[A.i].x - v.x, R[A.i].z - v.z) < 12) A.i++;
      const o = R[A.i], fin = A.i >= R.length - 1 && Math.hypot(o.x - v.x, o.z - v.z) < 14;
      let d = Math.atan2(o.x - v.x, o.z - v.z) - v.h; d = Math.atan2(Math.sin(d), Math.cos(d));
      const vObj = fin ? 0 : A.vObj;
      A.llego = fin;
      return { gas: v.v < vObj - 0.5 ? 1 : 0, freno: v.v > vObj + 2 ? 0.6 : 0, mano: false, volante: Math.max(-1, Math.min(1, -d * 2.5)) };
    }
    function mando(v, E) {
      if (conduciendo === v) return { gas: Math.max(0, -E.mz), freno: Math.max(0, E.mz), mano: !!(E.frenoMano || E.saltar), volante: E.mx };
      if (v.ai) return piloto(v);
      return { gas: 0, freno: 0, mano: false, volante: 0 };
    }
    function fisica(v, dt, E) {
      const { gas, freno, mano, volante } = mando(v, E);
      const enCamino = M.leerMapa(v.x, v.z)[0] > 0.3;
      let a = 0;
      if (!v.enAire) {
        if (gas) a += v.acel * gas * (1 - Math.max(v.v, 0) / v.vmax) + 2 * gas;
        if (freno) a -= v.v > 0.5 ? 30 * freno : 7 * freno;
        if (mano) a -= Math.sign(v.v) * Math.min(Math.abs(v.v) / dt, 26);
        a -= v.v * (0.04 + (enCamino ? 0 : v.fueraCamino) + Math.min(0.9, (M.agua ? M.agua(v.x, v.z) : 0) * 0.8)) + Math.sign(v.v) * 1.2; // el agua frena mucho
        a -= 9.8 * Math.sin(v.pitch) * 0.9;                         // la pendiente ayuda o frena
      }
      v.v = Math.max(-v.atras, Math.min(v.vmax, v.v + a * dt));
      if (!gas && !freno && Math.abs(v.v) < 0.35 && Math.abs(Math.sin(v.pitch)) < 0.12) v.v = 0;
      v.gas = gas;
      v.giro += (volante - v.giro) * (1 - Math.exp(-8 * dt));
      const agarre = v.enAire ? 0 : Math.min(1, Math.abs(v.v) / 6) * (1 - 0.4 * Math.abs(v.v) / v.vmax);
      v.h -= v.giro * v.giroK * agarre * dt * Math.sign(v.v || 1) * (mano ? 1.5 : 1);

      let nx = v.x + Math.sin(v.h) * v.v * dt, nz = v.z + Math.cos(v.h) * v.v * dt;
      // demasiado empinado para subir: rebota
      const hA = M.alturaEn(v.x, v.z), hN = M.alturaEn(nx, nz);
      if (hN > hA + 0.02 && M.normalEn(nx, nz).y < 0.62) { if (Math.abs(v.v) > 6 && HP.sonido) HP.sonido.golpe(Math.min(1, Math.abs(v.v) / 20)); v.v *= -0.25; nx = v.x; nz = v.z; }
      // límite del mundo: se desliza por el borde
      if (!M.dentro(nx, nz)) {
        if (M.dentro(nx, v.z)) nz = v.z; else if (M.dentro(v.x, nz)) nx = v.x; else { nx = v.x; nz = v.z; }
        v.v *= 0.96;
      }
      // choques: dos círculos (adelante y atrás) contra árboles, rocas, casas y cercas
      let mx = 0, mz = 0;
      const p = new THREE.Vector3();
      for (const l of [1.25, -1.25]) {
        const cx = nx + Math.sin(v.h) * l, cz = nz + Math.cos(v.h) * l;
        p.set(cx, 0, cz);
        if (M.colisiones.resolver(p, 1.05, v.y + 0.3)) { mx += p.x - cx; mz += p.z - cz; }
      }
      // y contra el otro vehículo
      for (const o of lista) if (o !== v && !o.oculto) {
        const dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz);
        if (d < 2.6 && d > 1e-3) { mx += dx / d * (2.6 - d); mz += dz / d * (2.6 - d); o.v *= 0.7; }
      }
      if (mx || mz) {
        nx += mx; nz += mz;
        const golpe = Math.abs(v.v);
        if (golpe > 5 && HP.sonido && conduciendo === v) HP.sonido.golpe(Math.min(1, golpe / 22));
        v.v *= 0.35;
      }
      v.x = nx; v.z = nz;
      // vertical: pegado al suelo, salvo que el suelo "se vaya" (salta en las crestas)
      const ap = apoyo(v, v.x, v.z, v.h);
      const prevista = v.y + v.vy * dt - 0.5 * G * dt * dt;
      if (prevista > ap.y + 0.04) { v.enAire = true; v.y = prevista; v.vy -= G * dt; }
      else {
        if (v.enAire && v.vy < -6 && HP.sonido && conduciendo === v) HP.sonido.golpe(Math.min(1, -v.vy / 16));
        v.enAire = false; v.vy = Math.max(-15, Math.min(12, (ap.y - v.y) / dt)); v.y = ap.y;
      }
      const k = 1 - Math.exp(-(v.enAire ? 2 : 10) * dt);
      if (!v.enAire) { v.pitch += (ap.pitch - v.pitch) * k; v.roll += (ap.roll - v.roll) * k; }
    }

    function colocar(v, dt) {
      v.g.position.set(v.x, v.y, v.z);
      v.g.rotation.set(v.pitch, v.h + Math.PI, v.roll, 'YXZ');
      // la carrocería se inclina un poco al acelerar y al doblar
      v.cuerpo.rotation.x += ((v.gas ? -0.02 : 0) - v.cuerpo.rotation.x) * 0.15;
      v.cuerpo.rotation.z += (v.giro * Math.min(1, Math.abs(v.v) / v.vmax) * 0.05 - v.cuerpo.rotation.z) * 0.15;
      for (const r of v.ruedas) { r.gira.rotation.x -= v.v * dt / 0.46; if (r.delantera) r.r.rotation.y = -v.giro * 0.4; }
      for (const f of v.fuegos) { f.visible = v.gas > 0 && v.v > 2; f.scale.set(1, 1, 0.6 + Math.random() * 0.7); }
    }

    // ---------- subir y bajar ----------
    function subir(v) {
      conduciendo = v; v.vy = 0;
      jugador.montar(v.cuerpo, v.asientos.conductor.pos, v.asientos.conductor.ver);
      camaraTP.seguir({ pos: new THREE.Vector3(), vel, get rumbo() { return v.h; }, alto: 1.6, dist: 9 });
      // el perro, si te sigue y está cerca, se sube también
      if (perro.estado === 'sigue' && !perro.montado && perro.pos.distanceTo(jugador.pos) < 30) perro.montar(v.cuerpo, v.asientos.perro.pos);
      HP.sonido && HP.sonido.puerta();
      if (H() && H().alSubir) H().alSubir(v);
      aviso('Al volante ' + v.de + '. ' + (HP.esTactil ? 'Palanca: manejar · ⤒ freno de mano · ✋ bajar' : 'W/S: acelerar y frenar · A/D: doblar · Espacio: freno de mano · E: bajar'));
    }
    function bajar() {
      const v = conduciendo;
      if (Math.abs(v.v) > 4) { aviso('Frená para bajar'); return; }
      // sale por la puerta del conductor (izquierda); si está tapado, por la derecha
      const lx = Math.cos(v.h), lz = -Math.sin(v.h);
      let px = v.x + lx * 2, pz = v.z + lz * 2;
      const p = new THREE.Vector3(px, 0, pz);
      if (!M.dentro(px, pz) || M.colisiones.resolver(p, 0.4, null)) { px = v.x - lx * 2; pz = v.z - lz * 2; }
      v.v = 0; conduciendo = null;
      jugador.desmontar(px, pz, v.h);
      camaraTP.seguir(null);
      if (perro.montadoEn === v.cuerpo) perro.bajar(v.x - lx * 2 + Math.sin(v.h) * -2.5, v.z - lz * 2 + Math.cos(v.h) * -2.5);
      HP.sonido && HP.sonido.puerta(); HP.sonido && HP.sonido.motor(0, false, 0);
      guardar();
    }
    const H = () => HP.historia;
    function usar() {
      if (conduciendo) { bajar(); return true; }
      if (cerca) {
        if (H() && !H().disponible(cerca.id)) { aviso(H().motivo(cerca.id)); return true; }
        subir(cerca); return true;
      }
      return false;
    }
    function aviso(t) { const el = document.getElementById('mensaje'); if (!el) return; el.textContent = t; el.classList.add('visible'); tAviso = 4; }
    function guardar() { for (const v of lista) D.vehiculos[v.id] = { x: +v.x.toFixed(1), z: +v.z.toFixed(1), h: +v.h.toFixed(2), oculto: !!v.oculto }; }
    HP.guardado.registrar(guardar);

    const velo = document.getElementById('velocimetro');
    function actualizar(dt, E) {
      for (const v of lista) { if (v.oculto) continue; if (v === conduciendo || v.ai || Math.abs(v.v) > 0.01 || v.enAire) fisica(v, dt, E); colocar(v, dt); }
      // de noche se prenden los faros
      const noche = HP.diaNoche ? 1 - HP.diaNoche.dia : 0;
      mFaros.forEach((m, i) => { if (m) m.emissiveIntensity = 1.2 + noche * 4 * (lista[i] === conduciendo || lista[i].ai ? 1 : 0.15); });
      if (conduciendo && noche > 0.05) {
        const v = conduciendo, fx = Math.sin(v.h), fz = Math.cos(v.h);
        faro.position.set(v.x + fx * 2.3, v.y + 0.95, v.z + fz * 2.3);
        faro.target.position.set(v.x + fx * 22, M.alturaEn(v.x + fx * 22, v.z + fz * 22), v.z + fz * 22);
        faro.intensity = 3.2 * noche;
      } else faro.intensity = 0;
      if (conduciendo) {
        E.saltar = false; // el salto no se acumula mientras manejás
        const v = conduciendo;
        // el jugador "está" donde está el vehículo (para la cámara, las regiones, el mapa y las misiones)
        jugador.pos.set(v.x, v.y, v.z);
        vel.set(Math.sin(v.h) * v.v, v.vy, Math.cos(v.h) * v.v);
        jugador.vel.copy(vel);
        jugador.fijarRumbo(v.h);
        camaraTP.objetivo.pos.set(v.x, v.y, v.z);
        HP.sonido && HP.sonido.motor(Math.min(1, Math.abs(v.v) / v.vmax), true, v.gas);
        if (velo) { velo.hidden = false; velo.textContent = Math.round(Math.abs(v.v) * 3.6) + ' km/h'; }
      } else {
        if (velo) velo.hidden = true;
        // el jugador choca con los vehículos estacionados
        for (const v of lista) if (!v.oculto) for (const l of [1.25, -1.25]) {
          const cx = v.x + Math.sin(v.h) * l, cz = v.z + Math.cos(v.h) * l;
          const dx = jugador.pos.x - cx, dz = jugador.pos.z - cz, d = Math.hypot(dx, dz);
          if (d < 1.4 && d > 1e-3) { jugador.pos.x = cx + dx / d * 1.4; jugador.pos.z = cz + dz / d * 1.4; }
        }
      }
      // ¿hay un vehículo al alcance? (el aviso de la misión tiene prioridad)
      cerca = null;
      if (!conduciendo) {
        // distancia al punto más cercano de la carrocería (el eje del vehículo, de la trompa a la cola)
        let dMin = 2.9;
        for (const v of lista) {
          if (v.oculto || v.id === 'negro') continue;
          const fx = Math.sin(v.h), fz = Math.cos(v.h), dx = jugador.pos.x - v.x, dz = jugador.pos.z - v.z;
          const l = Math.max(-1.6, Math.min(1.6, dx * fx + dz * fz)), d = Math.hypot(dx - fx * l, dz - fz * l);
          if (d < dMin) { dMin = d; cerca = v; }
        }
      }
      const av = document.getElementById('aviso'), ba = document.getElementById('b-accion');
      if (av && av.hidden) {
        const libre = cerca && (!H() || H().disponible(cerca.id));
        const texto = cerca ? (libre ? (cerca.tipo === 'buggy' ? 'Subir al buggy' : 'Subir a la camioneta') : 'Mirar ' + cerca.nombre) : conduciendo && Math.abs(conduciendo.v) < 4 ? 'Bajar' : null;
        if (texto) { av.hidden = false; ba.hidden = false; av.textContent = (HP.esTactil ? '✋ ' : 'E · ') + texto; }
      }
      if (conduciendo && ba) ba.hidden = false;
      if (tAviso > 0 && (tAviso -= dt) <= 0) document.getElementById('mensaje').classList.remove('visible');
    }
    const porId = (id) => lista.find((v) => v.id === id);
    // la historia mueve al auto negro: lo esconde, lo pone en un lugar o lo hace manejar por una ruta
    function ocultar(v, si) { v.oculto = si; v.g.visible = !si; if (si) { v.v = 0; v.ai = null; } }
    function poner(v, x, z, h) { v.x = x; v.z = z; v.h = h; v.v = 0; v.vy = 0; v.enAire = false; v.y = M.alturaEn(x, z); const a = apoyo(v, x, z, h); v.pitch = a.pitch; v.roll = a.roll; colocar(v, 0); }
    function manejarPor(v, ruta, vObj) {
      let i = 0, dMin = Infinity; ruta.forEach((q, k) => { const d = Math.hypot(q.x - v.x, q.z - v.z); if (d < dMin) { dMin = d; i = k; } });
      v.ai = { ruta, i, vObj, llego: false };
    }
    const api = { actualizar, usar, lista, porId, ocultar, poner, manejarPor, get conduciendo() { return conduciendo; }, get cerca() { return cerca; } };
    return api;
  };
})();
