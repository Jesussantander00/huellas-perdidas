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
    const g = new THREE.ExtrudeGeometry(forma, { depth: ancho - 2 * bisel, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel * 0.8, bevelSegments: 3, curveSegments: 6, steps: 10 }); // steps: más puntos para las abolladuras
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
      pintura: (HP.calidad && HP.calidad.nombre === 'baja') ? new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.25, envMapIntensity: 0.9 }) : new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, metalness: 0.3, envMapIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.07 }), // laca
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
    // tablero con velocímetro y tacómetro (se ve desde la vista de adentro)
    const lzT = document.createElement('canvas'); lzT.width = 256; lzT.height = 128;
    const texT = new THREE.CanvasTexture(lzT); texT.encoding = THREE.sRGBEncoding;
    const tablero = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.4), m.oscuro); tablero.position.set(0, buggy ? 1.16 : 1.24, buggy ? -0.62 : -0.5); tablero.scale.set(1, buggy ? 1 : 0.6, buggy ? 1 : 0.6); cuerpo.add(tablero);
    const reloj = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ map: texT })); reloj.position.set(-0.4, tablero.position.y + (buggy ? 0.14 : 0.1), tablero.position.z + 0.06); reloj.rotation.set(-0.5, Math.PI, 0); cuerpo.add(reloj);
    // menos dibujos: se juntan las piezas quietas que comparten material
    if (HP.fusionar) {
      let menos = 0; for (const rd of ruedas) menos += HP.fusionar(rd.gira);
      menos += HP.fusionar(cuerpo, { directos: true, excluir: (o) => o.material === m.pintura || fuegos.includes(o) || o === reloj });
      HP.fusionadas = (HP.fusionadas || 0) + menos;
    }
    return { g, cuerpo, ruedas, fuegos, asientos, tablero: { lz: lzT, tex: texT, malla: reloj }, mats: m };
  }
  // la moto (moto.js), con el cajón de atrás para el perro
  function construirMoto() {
    const o = HP.crearMoto({ color: 0x7a1712, cajon: true }), V = THREE.Vector3;
    return Object.assign(o, { moto: true, lados: o.ruedas, mats: Object.assign(o.mats, { cristal: null }), tablero: null, caja: { x: 0.35, z0: 1, z1: 1 },
      asientos: { conductor: { pos: new V(0, 0.05, 0.2), ver: true }, perro: { pos: new V(0, 0.825, 1.05), escala: 0.72 } } });
  }
  // la camioneta y el auto negro con el modelo realista (autos-reales.js); si no carga, queda la forma de antes
  // autos del pueblo: modelo, altura del ojo del conductor y del tablero
  const DEL_PUEBLO = { sedan: ['sedan', -0.26, 0.05], hatch: ['chico', -0.2, 0.02], familiar: ['familiar', -0.2, 0.05], furgon: ['furgon', 0.22, -0.55] };
  function construirReal(tipo, colorPropio) {
    const negro = tipo === 'negro', color = colorPropio != null ? colorPropio : negro ? 0x0b0c0e : 0x2b5274, dp = DEL_PUEBLO[tipo];
    const g = new THREE.Group(), cuerpo = new THREE.Group(), sombra = HP.sombraAuto(); g.add(cuerpo, sombra);
    const m = materiales(color), ruedas = []; m.pintura = HP.pinturaAuto(color);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const r = new THREE.Group(), gira = new THREE.Group(); r.add(gira); r.position.set(sx * 0.706, 0.351, sz * 1.507); g.add(r); ruedas.push({ r, gira, delantera: sz < 0, sx, sz }); }
    if (negro) { // jaula en la caja: barrotes, piso y techo de rejas
      const fierro = new THREE.MeshStandardMaterial({ color: 0x8d9094, roughness: 0.4, metalness: 0.85 }), b = (largo, x, y, z, rx, rz, r = 0.016) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, largo, 6), fierro); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; cuerpo.add(o); };
      const X = 0.62, Z0 = 0.72, Z1 = 2.38, Y0 = 0.72, Y1 = 1.78, H = Y1 - Y0, Y = (Y0 + Y1) / 2, Q = Math.PI / 2;
      for (const sx of [-X, X]) { for (let k = 0; k <= 9; k++) b(H, sx, Y, Z0 + (Z1 - Z0) * k / 9, 0, 0, k % 9 ? 0.012 : 0.026); for (const y of [Y0, Y1]) b(Z1 - Z0, sx, y, (Z0 + Z1) / 2, Q, 0, 0.024); }
      for (const z of [Z0, Z1]) { for (let k = 1; k < 7; k++) b(H, -X + 2 * X * k / 7, Y, z, 0, 0, 0.012); for (const y of [Y0, Y1]) b(2 * X, 0, y, z, 0, Q, 0.024); }
      for (let k = 1; k < 9; k++) b(2 * X, 0, Y1, Z0 + (Z1 - Z0) * k / 9, 0, Q, 0.012);
      if (HP.fusionar) HP.fusionar(cuerpo, { directos: true });
    }
    const lzT = document.createElement('canvas'); lzT.width = 256; lzT.height = 128;
    const texT = new THREE.CanvasTexture(lzT); texT.encoding = THREE.sRGBEncoding;
    // por dentro: tablero y paneles de las puertas (de afuera no se ven)
    const forro = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 1, envMapIntensity: 0.35 });
    for (const [w, h, d, x, y, z] of [[1.4, 0.5, 0.4, 0, 0.95, -0.72], [0.04, 0.62, 1.3, -0.71, 0.83, 0.05], [0.04, 0.62, 1.3, 0.71, 0.83, 0.05]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), forro); o.position.set(x, y, z); cuerpo.add(o); }
    const reloj = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18), new THREE.MeshBasicMaterial({ map: texT })); reloj.position.set(-0.36, 1.15, -0.5); reloj.rotation.set(-0.3, 0, 0); cuerpo.add(reloj);
    const dentro = cuerpo.children.filter((o) => o === reloj || o.material === forro);
    if (dp) for (const o of dentro) { o.position.y += dp[1]; o.position.z += dp[2]; if (tipo === 'hatch') o.position.x *= 0.85; o.visible = false; } // (solo se ve manejando)
    const v = { g, cuerpo, ruedas, fuegos: [], tablero: { lz: lzT, tex: texT, malla: reloj }, mats: m, radio: 0.351, caja: { x: 0.9, z0: 2.4, z1: 2.8 },
      asientos: { conductor: { pos: new THREE.Vector3(-0.36, 0.45, 0.05), ver: false }, perro: { pos: new THREE.Vector3(0, 0.74, 1.5) } } };
    if (dp) { v.dentro = dentro; v.asientos.conductor.pos.set(tipo === 'hatch' ? -0.3 : -0.36, 0.45 + dp[1], 0.05 + dp[2]); v.asientos.perro.pos.set(0.34, 0.42 + dp[1] * 0.5, 0.75 + dp[2]); }
    v.listo = HP.vestirAuto(dp ? dp[0] : 'camioneta', { cuerpo, sombra, pintura: m.pintura, faro: m.faro, piloto: m.piloto, vidrio: m.cristal, propio: true, ruedas: ruedas.map((r) => ({ sitio: r.r, gira: r.gira, sx: r.sx, sz: r.sz })) }).then((D) => { if (dp) { v.radio = D.radio; v.caja = { x: D.ancho / 2, z0: D.frente, z1: D.largo - D.frente }; } }).catch(() => {
      const w = construir(tipo); while (cuerpo.children.length) cuerpo.remove(cuerpo.children[0]); while (w.cuerpo.children.length) cuerpo.add(w.cuerpo.children[0]);
      ruedas.forEach((r, i) => { r.r.position.copy(w.ruedas[i].r.position); while (w.ruedas[i].gira.children.length) r.gira.add(w.ruedas[i].gira.children[0]); });
      Object.assign(m, w.mats); Object.assign(v.tablero, w.tablero); v.caja.x = 0.99; v.caja.z0 = v.caja.z1 = 2.25;
      for (const k in w.asientos) v.asientos[k].pos.copy(w.asientos[k].pos);
    });
    return v;
  }
  // los dos relojes del tablero (velocidad y vueltas del motor)
  function pintarTablero(T, kmh, rpm, marcha) {
    const x = T.lz.getContext('2d'); x.fillStyle = '#0c0d10'; x.fillRect(0, 0, 256, 128);
    const dial = (cx, frac, max, txt) => {
      x.strokeStyle = '#3a3e46'; x.lineWidth = 6; x.beginPath(); x.arc(cx, 70, 48, Math.PI * 0.8, Math.PI * 2.2); x.stroke();
      x.strokeStyle = frac > 0.85 && max === 7 ? '#ff4a3d' : '#ffd36b'; x.beginPath(); x.arc(cx, 70, 48, Math.PI * 0.8, Math.PI * (0.8 + 1.4 * Math.min(1, frac))); x.stroke();
      const a = Math.PI * (0.8 + 1.4 * Math.min(1, frac)); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, 70); x.lineTo(cx + Math.cos(a) * 40, 70 + Math.sin(a) * 40); x.stroke();
      x.fillStyle = '#e8eef5'; x.font = 'bold 18px system-ui'; x.textAlign = 'center'; x.fillText(txt, cx, 112);
    };
    dial(64, kmh / 140, 140, kmh + ' km/h'); dial(192, rpm / 7000, 7, marcha + ' · ' + Math.round(rpm / 100) * 100);
    T.tex.needsUpdate = true;
  }

  const DATOS = {
    camioneta: { nombre: 'la camioneta', de: 'de la camioneta', vmax: 26, acel: 15, atras: 7, fueraCamino: 0.1, giroK: 1.5 },
    negro: { nombre: 'el auto negro', de: 'del auto negro', vmax: 27, acel: 16, atras: 7, fueraCamino: 0.1, giroK: 1.6 },
    buggy: { nombre: 'el buggy', de: 'del buggy', vmax: 33, acel: 19, atras: 8, fueraCamino: 0.05, giroK: 1.75 },
    // la moto: liviana, acelera más que todos y anda bien por el pasto; el choque la voltea
    moto: { nombre: 'la moto', de: 'de la moto', vmax: 31, acel: 18, atras: 3, fueraCamino: 0.05, giroK: 1.8, rCol: 0.42, lCol: 0.55, rv: 0.55, paso: 2.1 },
    sedan: { nombre: 'el auto', de: 'del auto', vmax: 28, acel: 14, atras: 7, fueraCamino: 0.16, giroK: 1.5 },
    hatch: { nombre: 'el auto', de: 'del auto', vmax: 25, acel: 13, atras: 7, fueraCamino: 0.17, giroK: 1.6 },
    familiar: { nombre: 'el auto', de: 'del auto', vmax: 27, acel: 13, atras: 7, fueraCamino: 0.16, giroK: 1.4 },
    furgon: { nombre: 'el furgón', de: 'del furgón', vmax: 23, acel: 11, atras: 6, fueraCamino: 0.14, giroK: 1.3 },
  };

  // cómo agarra cada suelo: agarre (lateral), tracción, frenado y resistencia
  const SUELOS = {
    asfalto: { agarre: 1.15, traccion: 1, freno: 1, rodadura: 0, nombre: 'asfalto' },
    tierra: { agarre: 0.8, traccion: 0.92, freno: 0.82, rodadura: 0.012, nombre: 'tierra' },
    pasto: { agarre: 0.68, traccion: 0.85, freno: 0.7, rodadura: 1, nombre: 'pasto' },     // rodadura: 1 = la del vehículo fuera del camino
    arena: { agarre: 0.55, traccion: 0.75, freno: 0.62, rodadura: 1.25, nombre: 'arena' },
    agua: { agarre: 0.45, traccion: 0.6, freno: 0.5, rodadura: 0, nombre: 'agua' },
  };
  // cinco marchas: hasta qué parte de la velocidad máxima llega cada una
  const MARCHAS = [0, 0.2, 0.38, 0.58, 0.8, 1.02];
  // rampas de tierra y tablas: { x, z, dx, dz (dirección), largo, ancho, alto, baja }. Suben el piso donde están
  HP.rampas = HP.rampas || [];
  const piso = HP.piso = (x, z) => {
    let y = HP.mundo.alturaEn(x, z);
    for (const r of HP.rampas) { const ex = x - r.x, ez = z - r.z; if (Math.abs(ex) > 9 || Math.abs(ez) > 9) continue; const a = ex * r.dx + ez * r.dz, l = Math.abs(ex * r.dz - ez * r.dx); if (l < r.ancho / 2 && a > -r.largo && a < r.baja) y += r.alto * (a < 0 ? 1 + a / r.largo : 1 - a / r.baja); }
    return y;
  };
  // antes acá viajaba el perro; los vehículos siguen preguntando por un pasajero y nunca hay
  HP.sinPerro = () => ({ estado: 'ausente', montado: false, montadoEn: null, pos: new THREE.Vector3(0, -999, 0), montar() {}, bajar() {} });
  HP.crearVehiculos = function (escena, jugador, perro, camaraTP) {
    const M = HP.mundo, D = HP.guardado.datos;
    D.vehiculos = D.vehiculos || {};
    const LUGARES = [
      { id: 'camioneta', tipo: 'camioneta', x: 95, z: -138, h: 0.6 },     // en la granja, junto al camino
      { id: 'buggy', tipo: 'buggy', x: 461.5, z: -206, h: 1.82 },         // al bajar del paso, a la entrada del desierto
      { id: 'negro', tipo: 'negro', x: -136, z: -103, h: 2.68 },          // el del secuestrador, junto al campamento
      { id: 'moto', tipo: 'moto', x: 26.5, z: -50.6, h: 1.2 },            // la del abuelo, en la vereda del taller Ruedas
    ];
    const nuevo = (L) => {
      const g0 = (!L.prestado && D.vehiculos[L.id]) || L;
      const mod = L.tipo === 'moto' ? construirMoto() : HP.vestirAuto && L.tipo !== 'buggy' ? construirReal(L.tipo, L.color) : construir(L.tipo);
      escena.add(mod.g);
      const v = Object.assign({ id: L.id, tipo: L.tipo, x: g0.x, z: g0.z, h: g0.h, y: 0, vy: 0, v: 0, vl: 0, giro: 0, pitch: 0, roll: 0, enAire: false, gas: 0,
        marcha: 1, rpm: 850, tCambio: 0, aLong: 0, yaw: 0, susP: 0, susPv: 0, susR: 0, susRv: 0, susY: 0, susYv: 0, suelo: 'pasto', danio: 0, cab: 0, cabV: 0, tCab: 0, corria: false, ladeo: 0, tirada: false, casa: L.prestado ? L : null }, DATOS[L.tipo], mod);
      v.y = piso(v.x, v.z);
      return v;
    };
    const lista = LUGARES.filter((L) => L.tipo !== 'moto' || HP.crearMoto).map(nuevo);
    // los autos estacionados del pueblo (los pone trafico.js): te los prestan; si los dejás tirados lejos, vuelven solos a su lugar
    function agregar(L) { const v = nuevo(Object.assign({ prestado: true }, L)); lista.push(v); poner(v, v.x, v.z, v.h); return v; }
    let conduciendo = null, cerca = null, tAviso = 0;
    // en la moto el chico va sentado de verdad: manos en el manubrio y pies en los estribos
    const jinete = { g: jugador.objeto, huesos: null, alza: 0.05, tobillo: 0.075 };
    const SB = HP.crearSubirse(jugador); // subirse y bajarse con el cuerpo (subirse.js)
    jugador.poseMontado = (N, dt) => {
      const v = conduciendo; if (!v || !N || !N.huesos) return;
      if (SB.poseSubiendo(N, dt, () => sentarEnMoto(N, v))) return;
      if (v.moto) sentarEnMoto(N, v);
    };
    const sentarEnMoto = (N, v) => {
      jinete.huesos = N.huesos; HP.jineteEnMoto(jinete, v, { agacha: 0.22 + 0.3 * Math.min(1, Math.abs(v.v) / v.vmax), atras: v.cab * 0.35 });
    };
    // faros: una sola luz (siempre en la escena, así no se recompilan los materiales) que va con el vehículo que manejás
    const faro = new THREE.SpotLight(0xfff0d0, 0, 75, 0.55, 0.55, 1.1);
    escena.add(faro, faro.target);
    const vel = new THREE.Vector3();

    // ¿qué suelo hay en (x, z)? asfalto en las calles y rutas del pueblo, tierra en los caminos,
    // arena en el desierto, agua en la laguna y pasto en el resto
    const P = M.PUEBLO, tramos = [];
    if (P) for (const ruta of P.rutas) for (let i = 0; i < ruta.length - 1; i++) tramos.push([ruta[i], ruta[i + 1]]);
    function enRuta(x, z) {
      for (const [[ax, az], [bx, bz]] of tramos) { const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2)); if (Math.hypot(x - ax - ex * t, z - az - ez * t) < P.anchoRuta / 2 + 0.3) return true; }
      return false;
    }
    function tipoSuelo(x, z) {
      if (HP.sueloDePrueba) return HP.sueloDePrueba; // solo para las pruebas: el mismo lugar con distinto suelo
      if (M.agua && M.agua(x, z) > 0.15) return 'agua';
      if (P && M.pesoPueblo(x, z) > 0.999) return 'asfalto';                 // calles, veredas y patios del pueblo
      if (P && Math.hypot(x - P.x, z - P.z) < 200 && enRuta(x, z)) return 'asfalto';
      if (M.leerMapa(x, z)[0] > 0.3) return 'tierra';
      if (M.mascaraDesierto && M.mascaraDesierto(x, z) > 0.5) return 'arena';
      return 'pasto';
    }

    // ---------- efectos del derrape: polvo en la tierra y marcas negras en el asfalto ----------
    const lzPolvo = document.createElement('canvas'); lzPolvo.width = lzPolvo.height = 64;
    { const x = lzPolvo.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
    const texPolvo = new THREE.CanvasTexture(lzPolvo), polvo = [];
    for (let i = 0; i < 48; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texPolvo, color: 0xb59a74, transparent: true, depthWrite: false, opacity: 0 })); sp.visible = false; escena.add(sp); polvo.push({ sp, t: 0 }); }
    let iPolvo = 0;
    function soltarPolvo(x, y, z, color) {
      const p = polvo[iPolvo++ % polvo.length]; p.t = 1.3; p.sp.visible = true; p.sp.material.color.set(color);
      p.sp.position.set(x + (Math.random() - 0.5) * 0.4, y + 0.3, z + (Math.random() - 0.5) * 0.4); p.sp.scale.setScalar(0.8); p.vy = 0.6 + Math.random() * 0.5;
    }
    const N_MARCAS = 400, marcas = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 0.5), new THREE.MeshBasicMaterial({ color: 0x101010, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), N_MARCAS);
    marcas.count = 0; marcas.renderOrder = 1; escena.add(marcas);
    let iMarca = 0; const mM = new THREE.Matrix4(), qM = new THREE.Quaternion(), eM = new THREE.Euler(0, 0, 0, 'YXZ'), vM = new THREE.Vector3(), sM = new THREE.Vector3(1, 1, 1);
    function marcar(x, z, h) {
      eM.set(-Math.PI / 2, h, 0); qM.setFromEuler(eM); mM.compose(vM.set(x, M.alturaEn(x, z) + 0.12, z), qM, sM);
      marcas.setMatrixAt(iMarca % N_MARCAS, mM); iMarca++; marcas.count = Math.min(N_MARCAS, iMarca); marcas.instanceMatrix.needsUpdate = true;
    }

    // ---------- choques (choques.js): el vehículo como cuerpo con masa ----------
    const CQ = HP.crearChoques(escena);
    const medidas = (v) => v.moto ? { hl: 1, ha: 0.35 } : v.caja ? { hl: (v.caja.z0 + v.caja.z1) / 2, ha: v.caja.x } : { hl: 2.1, ha: 0.95 };
    const caja = (v) => { const q = medidas(v), adel = v.caja && !v.moto ? (v.caja.z0 - v.caja.z1) / 2 : 0; return { x: v.x + Math.sin(v.h) * adel, z: v.z + Math.cos(v.h) * adel, h: v.h, hl: q.hl, ha: q.ha }; };
    function cuerpoDe(v) {
      const fx = Math.sin(v.h), fz = Math.cos(v.h), m = CQ.masa(v.tipo) * (v.ai ? 6 : 1), q = medidas(v);
      return { x: v.x, z: v.z, vx: fx * v.v - fz * v.vl, vz: fz * v.v + fx * v.vl, w: v.w || 0, m, I: v.moto ? 1e9 : CQ.inercia(m, q.hl * 2, q.ha * 2) };
    }
    function deCuerpo(v, B) { // la velocidad nueva, y la carrocería que se sacude
      const fx = Math.sin(v.h), fz = Math.cos(v.h), a = v.v, l = v.vl; v.v = lim(B.vx * fx + B.vz * fz, -v.vmax, v.vmax); v.vl = -B.vx * fz + B.vz * fx; if (!v.moto) v.w = B.w;
      v.susPv = lim(v.susPv + (v.v - a) * 0.2, -3, 3); v.susRv = lim(v.susRv + (v.vl - l) * 0.2, -3, 3); v.susYv += Math.min(1.2, Math.hypot(v.v - a, v.vl - l) * 0.06);
    }
    const lim = (x, a, b) => Math.max(a, Math.min(b, x));
    function abollar(v, x, z, fuerza, dx, dz) {
      if (v.moto) return; if (dx == null) { dx = v.x - x; dz = v.z - z; }
      if ((v.tAbolla || 0) > 0 && fuerza < v.ultGolpe * 1.3) return; v.tAbolla = 0.3; v.ultGolpe = fuerza; v.propio = true; CQ.abollar(v, x, v.y + 0.7, z, dx, dz, fuerza);
    }
    // lo que siente el vehículo v después de un golpe en (x, z), con la normal hacia él
    function sentir(v, x, z, nx, nz, fuerza) {
      if (fuerza < 1.2) return; const mio = conduciendo === v; if ((v.tEfecto || 0) <= 0 || fuerza > 9) { v.tEfecto = 0.25; CQ.efectos(x, v.y + (v.moto ? 0.5 : 0.65), z, nx, nz, fuerza, mio); }
      if (fuerza > 4) abollar(v, x, z, fuerza, nx, nz); if (fuerza > 7) v.tAturde = Math.min(0.55, fuerza * 0.03);
    }

    // altura de las cuatro ruedas → altura, cabeceo y balanceo
    function apoyo(v, x, z, h) {
      const fx = Math.sin(h), fz = Math.cos(h), rx = -Math.cos(h), rz = Math.sin(h);
      const a = (l, s) => piso(x + fx * l + rx * s, z + fz * l + rz * s);
      if (v.moto) { const d = a(0.68, 0), t = a(-0.68, 0); return { y: (d + t) / 2, pitch: Math.atan2(d - t, 1.36), roll: 0 }; } // dos ruedas en fila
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
      const mio = conduciendo === v, { gas, freno, volante } = mando(v, E), mano = v.moto ? false : mando(v, E).mano;
      const suelo = v.suelo = tipoSuelo(v.x, v.z), S = SUELOS[suelo];
      // los autos que maneja el juego (el auto negro de la historia) agarran un poco más: la persecución no falla
      const extra = v.ai ? 1.45 : v.tipo === 'buggy' && suelo !== 'asfalto' ? 1.12 : 1;
      const rodadura = S.rodadura >= 1 ? v.fueraCamino * S.rodadura : S.rodadura;
      // marchas: suben y bajan solas; al cambiar se corta un instante la fuerza
      const vel01 = Math.abs(v.v) / v.vmax;
      if (v.v < -0.3) v.marcha = -1;
      else {
        if (v.marcha < 1) v.marcha = 1;
        if (v.marcha < 5 && vel01 > MARCHAS[v.marcha] * 0.97) { v.marcha++; v.tCambio = 0.22; if (conduciendo === v && HP.sonido && HP.sonido.cambio) HP.sonido.cambio(); }
        else if (v.marcha > 1 && vel01 < MARCHAS[v.marcha - 1] * 0.72) v.marcha--;
      }
      const lo = v.marcha > 1 ? MARCHAS[v.marcha - 1] * 0.62 : 0, hi = MARCHAS[Math.max(1, v.marcha)];
      const rpmObj = v.marcha === -1 ? 1500 + vel01 * 9000 : Math.abs(v.v) < 0.5 ? 850 + (gas ? 2600 : 0) : 1000 + Math.max(0, Math.min(1, (vel01 - lo) / (hi - lo))) * 5600;
      v.rpm += (rpmObj - v.rpm) * Math.min(1, dt * (v.tCambio > 0 ? 18 : 8));
      v.tCambio -= dt;
      let a = 0;
      if (!v.enAire) {
        if (gas) a += (v.acel * gas * (1 - Math.max(v.v, 0) / v.vmax) + 2 * gas) * S.traccion * (v.tCambio > 0 ? 0.25 : 1);
        if (freno) a -= v.v > 0.5 ? (v.ai ? 24 : 11) * freno * S.freno : 7 * freno; // frenada real: unos 11 m/s² en asfalto
        if (mano) a -= Math.sign(v.v) * Math.min(Math.abs(v.v) / dt, 9);   // freno de mano: traba atrás (frena poco y hace derrapar)
        a -= v.v * (0.04 + rodadura + Math.min(0.9, (M.agua ? M.agua(v.x, v.z) : 0) * 0.8)) + Math.sign(v.v) * 1.2; // el agua frena mucho
        a -= 9.8 * Math.sin(v.pitch) * 0.9;                         // la pendiente ayuda o frena
      }
      v.v = Math.max(-v.atras, Math.min(v.vmax, v.v + a * dt));
      if (!gas && !freno && Math.abs(v.v) < 0.35 && Math.abs(Math.sin(v.pitch)) < 0.12) { v.v = 0; v.vl *= 0.5; }
      v.aLong = v.enAire ? 0 : a; v.gas = gas;
      if (!mio && !v.ai && !v.enAire) v.v -= Math.sign(v.v) * Math.min(Math.abs(v.v), 5.5 * dt); // estacionado, con el freno puesto: si lo chocan, se arrastra y para
      v.giro += (volante * (v.tAturde > 0 ? 0.25 : 1) - v.giro) * (1 - Math.exp(-8 * dt));
      // dirección: como una bicicleta; menos ángulo a alta velocidad. El agarre del suelo limita cuánto puede doblar
      const hAnt = v.h;
      let yaw = 0;
      if (!v.enAire) {
        const ang = v.giro * 0.55 * (1 - 0.55 * Math.min(1, Math.abs(v.v) / v.vmax));
        yaw = v.v * Math.tan(ang) / (v.paso || 2.6) * (1 - 0.6 * Math.min(1, v.cab * 1.6)); // en caballito casi no dobla
        const tope = S.agarre * extra * 9.8 * 1.15 / Math.max(2, Math.abs(v.v)) + 0.15;
        yaw = Math.max(-tope, Math.min(tope, yaw));
        if (mano && Math.abs(v.v) > 4) yaw *= 1.6;                   // con el freno de mano la cola se va
        yaw += v.vl * 0.06 * Math.sign(v.v || 1) * (mano ? 1 : 0.3); // al derrapar, el auto sigue rotando un poco
        v.h -= yaw * dt;
      }
      // el giro que dejó un choque: las gomas lo van frenando
      if (v.w) { v.h += v.w * dt; v.w *= Math.exp(-(v.enAire ? 0.3 : 2.3) * dt); if (!v.enAire) v.w -= Math.sign(v.w) * Math.min(Math.abs(v.w), 1.5 * dt); }
      v.tAturde = Math.max(0, (v.tAturde || 0) - dt); v.tAbolla = (v.tAbolla || 0) - dt; v.tEfecto = (v.tEfecto || 0) - dt;
      v.yaw = yaw;
      // derrape: la velocidad no gira del todo con el auto; el agarre lateral la va enderezando
      const fx0 = Math.sin(hAnt), fz0 = Math.cos(hAnt), rx0 = -Math.cos(hAnt), rz0 = Math.sin(hAnt);
      const Vx = fx0 * v.v + rx0 * v.vl, Vz = fz0 * v.v + rz0 * v.vl;
      const fx = Math.sin(v.h), fz = Math.cos(v.h), rx = -Math.cos(v.h), rz = Math.sin(v.h);
      v.v = Vx * fx + Vz * fz; v.vl = Vx * rx + Vz * rz;
      if (!v.enAire) {
        const lat = S.agarre * extra * (mano ? 0.42 : 1) * (Math.abs(v.w || 0) > 0.6 ? 0.62 : 1) * 9.8 * 1.3 * dt;
        v.vl -= Math.sign(v.vl) * Math.min(Math.abs(v.vl), lat);
        v.v -= Math.sign(v.v) * Math.min(Math.abs(v.v), Math.abs(v.vl) * 0.35 * dt); // deslizar cuesta velocidad
      }
      // efectos del derrape (solo el que manejás)
      if (conduciendo === v && !v.enAire && Math.abs(v.vl) > 2.3) {
        const iz = v.x - fx * 1.3 + rx * 0.9, iz2 = v.z - fz * 1.3 + rz * 0.9, de = v.x - fx * 1.3 - rx * 0.9, de2 = v.z - fz * 1.3 - rz * 0.9;
        if (suelo === 'asfalto') { marcar(iz, iz2, v.h); marcar(de, de2, v.h); }
        else if (Math.random() < 0.6) soltarPolvo(Math.random() < 0.5 ? iz : de, v.y, Math.random() < 0.5 ? iz2 : de2, suelo === 'arena' ? 0xd8c08a : suelo === 'pasto' ? 0x8a8a5a : 0xb59a74);
      }
      if (conduciendo === v && HP.sonido && HP.sonido.chirrido) HP.sonido.chirrido(!v.enAire && suelo === 'asfalto' ? Math.max(0, Math.min(1, (Math.abs(v.vl) - 2) / 6)) : 0);

      let nx = v.x + (fx * v.v + rx * v.vl) * dt, nz = v.z + (fz * v.v + rz * v.vl) * dt;
      // demasiado empinado para subir: rebota
      const hA = M.alturaEn(v.x, v.z), hN = M.alturaEn(nx, nz);
      if (hN > hA + 0.02 && M.normalEn(nx, nz).y < 0.62) { if (Math.abs(v.v) > 6 && HP.sonido) HP.sonido.golpe(Math.min(1, Math.abs(v.v) / 20)); v.v *= -0.25; nx = v.x; nz = v.z; }
      // límite del mundo: se desliza por el borde
      if (!M.dentro(nx, nz)) {
        if (M.dentro(nx, v.z)) nz = v.z; else if (M.dentro(v.x, nz)) nx = v.x; else { nx = v.x; nz = v.z; }
        v.v *= 0.96;
      }
      // choques: dos círculos (adelante y atrás) contra árboles, rocas, casas, cercas y los otros vehículos
      const p = new THREE.Vector3(), RC = v.rCol || 1.0, LC = v.lCol || 1.25; let mx = 0, mz = 0;
      const golpear = (B, x, z, ex, ez) => { // la moto: de costado roza y sigue; de frente y fuerte, te caés
        const A = cuerpoDe(v); A.x = nx; A.z = nz; const rel = Math.max(0, -((A.vx - (B ? B.vx : 0)) * ex + (A.vz - (B ? B.vz : 0)) * ez)), frente = Math.abs(ex * fx + ez * fz);
        const f = CQ.impulso(A, B, x, z, ex, ez, v.moto ? 0.12 : 0.35);
        if (v.moto && mio && frente > 0.55 && Math.hypot(v.v, v.vl) > 11 && rel > 6) { caer(v, Math.max(rel, 11)); if (f) CQ.efectos(x, v.y + 0.5, z, ex, ez, f, true); return f; }
        if (f) { deCuerpo(v, A); if (v.moto) v.vl *= 0.3; sentir(v, x, z, ex, ez, f); } return f;
      };
      for (const l of [LC, -LC]) {
        const cx = nx + Math.sin(v.h) * l, cz = nz + Math.cos(v.h) * l; p.set(cx, 0, cz);
        if (M.colisiones.resolver(p, RC, v.y + 0.3)) { const ex = p.x - cx, ez = p.z - cz, d = Math.hypot(ex, ez); if (d < 1e-5) continue; mx = Math.abs(ex) > Math.abs(mx) ? ex : mx; mz = Math.abs(ez) > Math.abs(mz) ? ez : mz; golpear(null, cx - ex / d * RC, cz - ez / d * RC, ex / d, ez / d); }
      }
      nx += mx; nz += mz;
      for (const o of lista) if (o !== v && !o.oculto && Math.hypot(nx - o.x, nz - o.z) < 6 && Math.abs(o.y - v.y) < 1.6) for (const l of [LC, -LC]) {
        const q = CQ.circuloCaja(nx + Math.sin(v.h) * l, nz + Math.cos(v.h) * l, RC * 0.9, caja(o)); if (!q) continue;
        const B = cuerpoDe(o), cede = CQ.masa(v.tipo) / (CQ.masa(v.tipo) + B.m), f = golpear(B, q.x, q.z, q.nx, q.nz); nx += q.nx * q.hondo * (1 - cede); nz += q.nz * q.hondo * (1 - cede); // se corren los dos, el más liviano más
        if (f > 0.6) { o.x -= q.nx * q.hondo * cede; o.z -= q.nz * q.hondo * cede; deCuerpo(o, B); if (o.moto && f > 3.5 && o !== conduciendo) o.tirada = true; if (f > 4) abollar(o, q.x, q.z, f, -q.nx, -q.nz); } else { nx += q.nx * q.hondo * cede; nz += q.nz * q.hondo * cede; }
      }
      v.x = nx; v.z = nz;
      // vertical: pegado al suelo, salvo que el suelo "se vaya" (salta en las crestas)
      const ap = apoyo(v, v.x, v.z, v.h);
      // la moto salta (Espacio) y, al arrancar a correr (Shift), hace caballito
      if (v.moto) {
        if (mio) {
          if (E.saltar && !v.enAire && v.v > 1) { v.vy = Math.max(v.vy, 0) + 6.4; v.y += 0.06; v.susYv = 1.2; if (HP.sonido && HP.sonido.salto) HP.sonido.salto(); }
          const pide = !!E.correr; if (pide !== v.corria && (pide || HP.esTactil) && gas && v.v > 2) v.tCab = 1.7; if (!pide && !HP.esTactil) v.tCab = Math.min(v.tCab, 0.05); v.corria = pide;
        }
        v.tCab = gas && !freno ? v.tCab - dt : 0;
        const obj = v.tCab > 0 ? 0.62 : 0; v.cabV += ((obj - v.cab) * (obj ? 26 : 34) - v.cabV * (obj ? 8.5 : 7)) * dt; v.cab += v.cabV * dt;
        if (v.cab < 0) { if (v.cabV < -0.8) v.susPv -= 0.5; v.cab = 0; v.cabV = 0; }
      }
      const prevista = v.y + v.vy * dt - 0.5 * G * dt * dt;
      if (prevista > ap.y + 0.04) { v.enAire = true; v.y = prevista; v.vy -= G * dt; }
      else {
        if (v.enAire && v.vy < -6 && HP.sonido && conduciendo === v) HP.sonido.golpe(Math.min(1, -v.vy / 16));
        if (v.enAire) v.susYv -= Math.min(4, -v.vy * 0.35); // al caer, la carrocería rebota
        v.enAire = false; v.vy = Math.max(-15, Math.min(12, (ap.y - v.y) / dt)); v.y = ap.y;
      }
      const k = 1 - Math.exp(-(v.enAire ? 2 : 10) * dt);
      if (!v.enAire) { v.pitch += (ap.pitch - v.pitch) * k; v.roll += (ap.roll - v.roll) * k; }
      else if (v.moto) v.pitch += (Math.max(-0.5, Math.min(0.5, Math.atan2(v.vy, Math.max(6, v.v)) * 0.8 + (gas - freno) * 0.12)) - v.pitch) * (1 - Math.exp(-3 * dt)); // en el aire acompaña el salto
    }

    function colocar(v, dt) {
      v.g.position.set(v.x, v.y, v.z);
      if (v.moto) {
        // se inclina hacia adentro de la curva (lo justo para no caerse); parada, apoya en la pata; tirada, de costado
        const quieta = conduciendo !== v && !v.ai, obj = v.tirada ? 1.32 : quieta ? 0.15 : -Math.max(-0.88, Math.min(0.88, Math.atan((v.yaw || 0) * v.v / 9.8) * 1.05 + (v.enAire ? v.giro * 0.25 : v.giro * 0.05)));
        v.ladeo += (obj - v.ladeo) * (dt > 0 ? 1 - Math.exp(-(v.tirada ? 6 : 7.5) * dt) : 1);
        v.g.rotation.set(v.pitch, v.h + Math.PI, v.ladeo, 'YXZ'); v.inclina.rotation.x = v.cab;
        v.direccion.rotation.y = -v.giro * 0.5 * (1 - 0.8 * Math.min(1, Math.abs(v.v) / 12)) + (quieta ? 0.35 : 0);
        if (v.sombra) v.sombra.rotation.y = -v.ladeo, v.sombra.visible = !v.enAire && !v.tirada;
      } else v.g.rotation.set(v.pitch, v.h + Math.PI, v.roll, 'YXZ');
      // suspensión: resortes con amortiguación. Se hunde de trompa al frenar, se levanta al acelerar,
      // se inclina hacia afuera en las curvas y rebota al caer de un salto
      if (dt > 0) {
        const objP = Math.max(-0.075, Math.min(0.05, (v.aLong || 0) * 0.0045)), objR = v.moto ? 0 : Math.max(-0.085, Math.min(0.085, (v.yaw || 0) * Math.abs(v.v) * 0.0075));
        v.susPv += (90 * (objP - v.susP) - 11 * v.susPv) * dt; v.susP += v.susPv * dt;
        v.susRv += (80 * (objR - v.susR) - 10 * v.susRv) * dt; v.susR += v.susRv * dt;
        v.susYv += (140 * (0 - v.susY) - 13 * v.susYv) * dt; v.susY = Math.max(-0.18, Math.min(0.12, v.susY + v.susYv * dt));
      }
      v.cuerpo.rotation.x = v.susP; v.cuerpo.rotation.z = v.susR; v.cuerpo.position.y = v.susY;
      for (const r of v.ruedas) { r.gira.rotation.x -= v.v * dt / (v.radio || 0.46); if (r.delantera) r.r.rotation.y = -v.giro * 0.4 * (1 - 0.5 * Math.min(1, Math.abs(v.v) / v.vmax)); }
      for (const f of v.fuegos) { f.visible = v.gas > 0 && v.v > 2; f.scale.set(1, 1, 0.6 + Math.random() * 0.7); }
    }

    // ---------- subir y bajar ----------
    // tres vistas: cerca, lejos y desde adentro (con el tablero). Tecla C o el botón 🎥
    const VISTAS = [{ nombre: 'cerca', alto: 1.6, dist: 7.5 }, { nombre: 'lejos', alto: 2.6, dist: 12 }, { nombre: 'adentro', adentro: true }];
    let vista = 0; const vMV = new THREE.Vector3();
    const ojo = new THREE.Vector3(), mira = new THREE.Vector3(), arriba = new THREE.Vector3(), qArriba = new THREE.Quaternion();
    function objetivoCamara(v) {
      const V = VISTAS[vista];
      return { pos: new THREE.Vector3(v.x, v.y, v.z), vel, get rumbo() { return v.h; }, alto: (V.alto || 1.6) - (v.moto ? 0.35 : 0), dist: (V.dist || 9) * (v.moto ? 0.72 : 1),
        adentro: V.adentro ? () => { if (v.moto) { v.g.updateMatrixWorld(true); ojo.set(0, 1.42, 0.16); v.cuerpo.localToWorld(ojo); mira.set(0, -2.4, -12); v.cuerpo.localToWorld(mira); v.cuerpo.getWorldQuaternion(qArriba); arriba.set(0, 1, 0).applyQuaternion(qArriba).lerp(vMV.set(0, 1, 0), 0.45).normalize(); return { ojo, mira, arriba }; } const a = v.asientos.conductor.pos; v.g.updateMatrixWorld(true); ojo.set(a.x, a.y + (v.tipo === 'buggy' ? 0.95 : v.caja ? 0.98 : 1.02), a.z + 0.12); v.cuerpo.localToWorld(ojo); mira.set(a.x, a.y - 1.0, a.z - 12); v.cuerpo.localToWorld(mira); v.cuerpo.getWorldQuaternion(qArriba); arriba.set(0, 1, 0).applyQuaternion(qArriba); return { ojo, mira, arriba }; } : null };
    }
    function cambiarVista() {
      if (!conduciendo) return;
      vista = (vista + 1) % VISTAS.length;
      camaraTP.seguir(objetivoCamara(conduciendo));
      jugador.objeto.visible = conduciendo.asientos.conductor.ver && !VISTAS[vista].adentro; // desde adentro no se ve el propio cuerpo
      aviso('Vista: ' + VISTAS[vista].nombre);
    }
    addEventListener('keydown', (e) => { if (e.code === 'KeyC' && conduciendo) cambiarVista(); });
    // te caés de la moto: vos salís rodando para un costado y la moto queda tirada (nadie se lastima)
    function caer(v, golpe) {
      const lx = Math.cos(v.h), lz = -Math.sin(v.h), s = Math.random() < 0.5 ? 1 : -1; let px = v.x + lx * s * 1.3, pz = v.z + lz * s * 1.3; const p = new THREE.Vector3(px, 0, pz);
      if (!M.dentro(px, pz) || M.colisiones.resolver(p, 0.4, null)) { px = v.x - lx * s * 1.3; pz = v.z - lz * s * 1.3; }
      soltarJinete(v, px, pz); v.tirada = true; v.x -= Math.sin(v.h) * 1.1; v.z -= Math.cos(v.h) * 1.1; v.v = 0; v.vl = 0; v.cab = 0; v.tCab = 0; v.caidas = (v.caidas || 0) + 1;
      jugador.impulsar(4.5); if (jugador.empuje) jugador.empuje.set(-Math.sin(v.h) * 3, 0, -Math.cos(v.h) * 3); if (HP.sonido) HP.sonido.golpe(Math.min(1, golpe / 20));
      for (let k = 0; k < 6; k++) soltarPolvo(v.x, v.y, v.z, 0xb59a74);
      aviso('¡Te caíste! Levantá la moto y seguí (' + (HP.esTactil ? '✋' : 'E') + ')');
    }
    function soltarJinete(v, px, pz) {
      if (v.moto && jinete.huesos) HP.soltarDeMoto(jinete);
      conduciendo = null; if (v.dentro) for (const o of v.dentro) o.visible = false;
      jugador.desmontar(px, pz, v.h); jugador.objeto.visible = true; jugador.objeto.position.copy(jugador.pos);
      if (HP.sonido) { if (HP.sonido.chirrido) HP.sonido.chirrido(0); HP.sonido.motor(0, false, 0); }
      camaraTP.seguir(null);
      if (perro.montadoEn === v.cuerpo) { const lx = Math.cos(v.h), lz = -Math.sin(v.h); perro.bajar(v.x - lx * (v.moto ? 1 : 2) + Math.sin(v.h) * -2.5, v.z - lz * (v.moto ? 1 : 2) + Math.cos(v.h) * -2.5); }
      guardar();
    }
    function subir(v) {
      conduciendo = v; v.vy = 0; v.vl = 0; v.tirada = false; v.corria = true; v.tCab = 0; if (v.dentro) for (const o of v.dentro) o.visible = true;
      jugador.montar(v.cuerpo, v.asientos.conductor.pos, v.asientos.conductor.ver);
      camaraTP.seguir(objetivoCamara(v));
      jugador.objeto.visible = v.asientos.conductor.ver && !VISTAS[vista].adentro; // (en los autos cerrados no se ve: la gorra salía por el techo)
      // el perro, si te sigue y está cerca, se sube también
      if (perro.estado === 'sigue' && !perro.montado && perro.pos.distanceTo(jugador.pos) < 30) perro.montar(v.cuerpo, v.asientos.perro.pos, 'Idle', v.asientos.perro.escala || 1);
      if (!v.moto && HP.sonido && !callado) HP.sonido.puerta();
      if (H() && H().alSubir) H().alSubir(v);
      if (v.moto) { aviso('Arriba de la moto del abuelo. ' + (HP.esTactil ? 'Palanca: manejar · ⤒ saltar · » caballito · ✋ bajar' : 'W/S: acelerar y frenar · A/D: doblar · Espacio: saltar · Shift: caballito · E: bajar')); return; }
      aviso('Al volante ' + v.de + '. ' + (HP.esTactil ? 'Palanca: manejar · ⤒ freno de mano · ✋ bajar' : 'W/S: acelerar y frenar · A/D: doblar · Espacio: freno de mano · E: bajar'));
    }
    function bajar() {
      const v = conduciendo;
      if (Math.abs(v.v) > 4) { aviso('Frená para bajar'); return; }
      // sale por la puerta del conductor (izquierda); si está tapado, por la derecha
      const lx = Math.cos(v.h), lz = -Math.sin(v.h);
      const an = v.moto ? 0.95 : 2; let px = v.x + lx * an, pz = v.z + lz * an;
      const p = new THREE.Vector3(px, 0, pz);
      if (!M.dentro(px, pz) || M.colisiones.resolver(p, 0.4, null)) { px = v.x - lx * an; pz = v.z - lz * an; }
      v.v = 0; v.vl = 0; v.cab = 0; v.tCab = 0; soltarJinete(v, px, pz);
      if (!v.moto && HP.sonido && !callado) HP.sonido.puerta();
    }
    const H = () => HP.historia;
    let callado = false; // el portazo suena cuando la puerta se cierra de verdad
    function usar() {
      if (SB.activo) return true;
      if (conduciendo) {
        const v = conduciendo, foto = VISTAS[vista].adentro ? null : SB.antesDeBajar(v); callado = !!foto && !v.moto; bajar(); callado = false; if (!conduciendo && foto) SB.bajar(v, foto); return true;
      }
      if (cerca) {
        if (H() && !H().disponible(cerca.id)) { aviso(H().motivo(cerca.id)); return true; }
        const v = cerca, p0 = jugador.pos.clone(), h0 = jugador.rumbo, ver = !VISTAS[vista].adentro && !v.tirada && jugador.enSuelo; callado = ver && !v.moto; subir(v); callado = false;
        if (ver && conduciendo === v) SB.subir(v, p0, h0, () => { if (conduciendo === v) jugador.objeto.visible = v.asientos.conductor.ver && !VISTAS[vista].adentro; });
        return true;
      }
      return false;
    }
    function aviso(t) { const el = document.getElementById('mensaje'); if (!el) return; el.textContent = t; el.classList.add('visible'); tAviso = 4; }
    function guardar() { for (const v of lista) if (!v.casa) D.vehiculos[v.id] = { x: +v.x.toFixed(1), z: +v.z.toFixed(1), h: +v.h.toFixed(2), oculto: !!v.oculto }; }
    HP.guardado.registrar(guardar);

    const SIN_MANOS = (E) => Object.assign({}, E, { mx: 0, mz: 0, adelante: 0, atras: 0, izq: 0, der: 0, saltar: false, correr: false });
    const velo = document.getElementById('velocimetro'); let tCasa = 3;
    function actualizar(dt, E) {
      if ((tCasa -= dt) <= 0) { tCasa = 3; for (const v of lista) if (v.danio && v !== conduciendo && Math.hypot(v.x - jugador.pos.x, v.z - jugador.pos.z) > 90) CQ.reparar(v); for (const v of lista) if (v.casa && v !== conduciendo && Math.hypot(v.x - v.casa.x, v.z - v.casa.z) > 1 && Math.hypot(v.x - jugador.pos.x, v.z - jugador.pos.z) > 90 && Math.hypot(v.casa.x - jugador.pos.x, v.casa.z - jugador.pos.z) > 45) poner(v, v.casa.x, v.casa.z, v.casa.h); }
      for (const v of lista) { if (v.oculto) continue; if (v === conduciendo || v.ai || Math.abs(v.v) > 0.01 || Math.abs(v.vl) > 0.01 || Math.abs(v.w || 0) > 0.01 || Math.abs(v.susPv) + Math.abs(v.susRv) > 0.02 || v.enAire) fisica(v, dt, SB.activo === 'subir' && v === conduciendo ? SIN_MANOS(E) : E); colocar(v, dt); }
      SB.actualizar(dt); CQ.actualizar(dt, lista);
      if (conduciendo && jugador.nino && jugador.paloEnEspalda && !HP.sinPalo && (conduciendo.moto || SB.T)) jugador.paloEnEspalda(jugador.nino); // la espada viaja en la espalda
      for (const p of polvo) if (p.t > 0) { p.t -= dt; p.sp.position.y += p.vy * dt; p.sp.scale.setScalar(0.8 + (1.3 - p.t) * 2.2); p.sp.material.opacity = Math.min(0.5, p.t * 0.45); if (p.t <= 0) p.sp.visible = false; }
      // de noche se prenden los faros
      const noche = HP.diaNoche ? 1 - HP.diaNoche.dia : 0;
      for (const v of lista) v.mats.faro.emissiveIntensity = (v.casa ? 0.12 : v.caja ? 0.3 : 1.2) + noche * 4 * (v === conduciendo || v.ai ? 1 : 0.15) * ((v.trompa || 0) > 0.45 ? 0.35 + 0.25 * Math.sin(v.x * 3 + performance.now() * 0.02) : 1); // (un faro roto titila)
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
        HP.sonido && HP.sonido.motor(Math.min(1.25, v.rpm / 7000 * (v.moto ? 1.25 : 1)), true, v.gas, !!v.moto);
        const kmh = Math.round(Math.hypot(v.v, v.vl) * 3.6), marcha = v.marcha === -1 ? 'R' : v.marcha + 'ª';
        if (velo) { velo.hidden = false; velo.innerHTML = kmh + ' km/h <small>' + marcha + '</small><i style="display:block;height:4px;margin-top:4px;border-radius:2px;background:linear-gradient(90deg,#ffd36b ' + Math.round(v.rpm / 70) + '%,rgba(255,255,255,.18) 0)"></i>'; }
        if (v.tablero && VISTAS[vista].adentro && (v.tTab = (v.tTab || 0) - dt) <= 0) { v.tTab = 0.1; pintarTablero(v.tablero, kmh, v.rpm, marcha); }
      } else {
        if (velo) velo.hidden = true;
        // el jugador choca con los vehículos estacionados
        for (const v of lista) if (!v.oculto && !v.tirada) for (const l of v.moto ? [0.5, -0.5] : [1.25, -1.25]) {
          const cx = v.x + Math.sin(v.h) * l, cz = v.z + Math.cos(v.h) * l;
          const dx = jugador.pos.x - cx, dz = jugador.pos.z - cz, d = Math.hypot(dx, dz);
          const rj = v.moto ? 0.62 : 1.4; if (d < rj && d > 1e-3) { jugador.pos.x = cx + dx / d * rj; jugador.pos.z = cz + dz / d * rj; }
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
        const texto = cerca ? (libre ? (cerca.tirada ? 'Levantar la moto' : 'Subir ' + ('a ' + cerca.nombre).replace('a el ', 'al ')) : 'Mirar ' + cerca.nombre) : conduciendo && Math.abs(conduciendo.v) < 4 ? 'Bajar' : null;
        if (texto) { av.hidden = false; ba.hidden = false; av.textContent = (HP.esTactil ? '✋ ' : 'E · ') + texto; }
      }
      if (conduciendo && ba) ba.hidden = false;
      if (tAviso > 0 && (tAviso -= dt) <= 0) document.getElementById('mensaje').classList.remove('visible');
    }
    const porId = (id) => lista.find((v) => v.id === id);
    // la historia mueve al auto negro: lo esconde, lo pone en un lugar o lo hace manejar por una ruta
    function ocultar(v, si) { v.oculto = si; v.g.visible = !si; if (si) { v.v = 0; v.ai = null; } }
    function poner(v, x, z, h) { CQ.reparar(v); v.x = x; v.z = z; v.h = h; v.v = 0; v.vl = 0; v.w = 0; v.vy = 0; v.enAire = false; v.y = piso(x, z); v.tirada = false; const a = apoyo(v, x, z, h); v.pitch = a.pitch; v.roll = a.roll; colocar(v, 0); }
    function manejarPor(v, ruta, vObj) {
      let i = 0, dMin = Infinity; ruta.forEach((q, k) => { const d = Math.hypot(q.x - v.x, q.z - v.z); if (d < dMin) { dMin = d; i = k; } });
      v.ai = { ruta, i, vObj, llego: false };
    }
    const api = { actualizar, usar, lista, agregar, subir, bajar, caer, piso, porId, ocultar, poner, manejarPor, abollar, cuerpoDe, deCuerpo, sentir, cambiarVista, tipoSuelo, SUELOS, subirse: SB, get vista() { return VISTAS[vista].nombre; }, get conduciendo() { return conduciendo; }, get cerca() { return cerca; } };
    return api;
  };
})();
