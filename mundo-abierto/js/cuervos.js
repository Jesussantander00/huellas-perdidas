// ============================================================
// Mundo abierto · Los Cuervos y Mica: la persecución y la carrera (fase 4)
// ============================================================
//  1) Los Cuervos en San Huellas: tres motoqueros de campera negra preguntan por un tigre en la
//     avenida y se escapan. Hay que alcanzarlos (en moto o en auto) y darles un toque hasta que
//     se caigan. Dan la vuelta al valle por los caminos. Nadie se lastima: quedan sentados.
//  2) La carrera de Mica: desde la salida de la granja, por el paso y el cañón, con rampas de
//     madera. Gana el primero que llega al fondo. Se repite y guarda el mejor tiempo.
// Los rivales van por una curva (como el tránsito), con alturas, saltos e inclinación de verdad.
(function () {
  const HP = (window.HP = window.HP || {});
  const V3 = THREE.Vector3, lim = (v, a, b) => Math.max(a, Math.min(b, v));

  // curva → un punto por metro con dirección, curvatura (+ = dobla a la derecha) y metros recorridos
  function trazar(pts, cerrada) {
    const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new V3(x, 0, z)), !!cerrada, 'centripetal'); c.arcLengthDivisions = pts.length * 12;
    const L = c.getLength(), n = Math.ceil(L), P = [];
    for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n); P.push({ x: p.x, z: p.z, tx: t.x, tz: t.z, k: 0 }); }
    for (let i = 0; i <= n; i++) { const a = P[Math.max(0, i - 3)], b = P[Math.min(n, i + 3)]; P[i].k = (a.tx * b.tz - a.tz * b.tx) / 6; }
    return { P, L: n, cerrada: !!cerrada, en(s) { if (cerrada) s = ((s % n) + n) % n; s = lim(s, 0, n - 0.001); const i = Math.floor(s), f = s - i, a = P[i], b = P[i + 1], m = (q) => a[q] + (b[q] - a[q]) * f; return { x: m('x'), z: m('z'), tx: m('tx'), tz: m('tz'), k: m('k') }; } };
  }

  HP.crearCuervos = function (escena, jugador, misiones, trafico, telefono, cine) {
    const M = HP.mundo, V = HP.vehiculos, D = HP.guardado.datos, P = M.PUEBLO;
    if (!HP.crearMoto || !V || !P) return { actualizar() {} };
    const E = (D.misiones.motos = D.misiones.motos || { cuervos: 0, carrera: { veces: 0, ganadas: 0, mejor: null } }); // cuervos: 0 disponible · 1 en curso · 2 hecha
    if (E.cuervos === 1) E.cuervos = 0;
    const guardar = () => HP.guardado.guardar(), son = (n, ...a) => HP.sonido && HP.sonido[n] && HP.sonido[n](...a);
    const yo = () => V.conduciendo || jugador.pos;
    const motos = HP.motosRivales = []; // todos los que andan en moto (el sonido también los usa)

    // ---------- un motoquero: moto + persona ----------
    async function vestir(n) {
      const g = new THREE.Group(), j = { g, huesos: null, mixer: null, acc: {}, alza: 0.07, tobillo: 0.09 };
      if (n.quien === 'mica') { await trafico.armarMichelle(j); j.casco = HP.crearCasco(0xf2f2f0, false, 0.135); j.cascoPos = [0, 0.085, 0.015]; }
      else {
        const gltf = await HP.cargarGLB('GRANJERO_GLB', '../modelos/granjero.glb'), m = gltf.scene, h = (j.huesos = {});
        const ropa = { Red: [0.022, 0.022, 0.026], LightBlue: [0.03, 0.035, 0.05], Beige: [0.03, 0.03, 0.03], Brown: [0.02, 0.018, 0.016], Brown2: [0.02, 0.018, 0.016], Skin: [0.02, 0.02, 0.022] };
        m.traverse((o) => { if (o.isBone) h[o.name] = o; if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false; const v = [].concat(o.material).map((mt) => { const c = mt.clone(); c.metalness = 0; c.roughness = 0.6; c.envMapIntensity = 0.45; if (ropa[mt.name]) c.color.setRGB(...ropa[mt.name]); return c; }); o.material = v.length === 1 ? v[0] : v; });
        HP.juntarPersona(m); g.add(m); j.mixer = new THREE.AnimationMixer(m); for (const c of gltf.animations) j.acc[c.name] = j.mixer.clipAction(c);
        j.casco = HP.crearCasco(n.jefe ? 0x5a0d0d : 0x0b0c0e, true, 0.17); j.cascoPos = [0, 0.13, 0.02];
      }
      const H = j.huesos.Head, s = new V3(); g.updateMatrixWorld(true); H.getWorldScale(s); H.add(j.casco); j.casco.scale.setScalar(1 / s.x); j.casco.position.set(...j.cascoPos.map((v) => v / s.x)); j.casco.rotation.y = Math.PI;
      if (j.acc.Idle) j.acc.Idle.play();
      n.moto.cuerpo.add(g); g.rotation.y = Math.PI; n.j = j;
    }
    function crear(quien, color, o = {}) {
      const moto = HP.crearMoto({ color, fileteado: o.fileteado });
      const n = Object.assign({ quien, moto, j: null, x: 0, z: 0, y: 0, vy: 0, h: 0, v: 0, s: 0, lat: 0, latObj: 0, tx: 1, tz: 0, ladeo: 0.15, pitch: 0, golpes: 0, tGolpe: 0, estado: 'quieto', enAire: false, tCaido: 0, vida: 2 }, o);
      escena.add(moto.g); vestir(n).catch((e) => console.warn('[cuervos] sin piloto', e)); motos.push(n); return n;
    }
    function quitar(n) { escena.remove(n.moto.g); if (n.j) escena.remove(n.j.g); n.moto.mats.pintura.map.dispose(); const i = motos.indexOf(n); if (i >= 0) motos.splice(i, 1); const k = HP.obstaculosTrafico.indexOf(n); if (k >= 0) HP.obstaculosTrafico.splice(k, 1); }
    HP.obstaculosTrafico = HP.obstaculosTrafico || [];

    function plantar(n, x, z, h) { n.x = x; n.z = z; n.h = h; n.y = HP.piso(x, z); n.v = 0; n.enAire = false; n.tx = Math.sin(h); n.tz = Math.cos(h); colocar(n, 0); }
    // mueve al motoquero por la ruta a la velocidad que quiere
    function rodar(n, dt, R, vObj) {
      const q = R.en(n.s + n.v * 0.35), p = R.en(n.s);
      n.v += lim(vObj - n.v, -13 * dt, (vObj > 14 ? 9 : 7) * dt * (1.15 - n.v / 40)); if (n.v < 0.05 && vObj <= 0) n.v = 0;
      n.s += n.v * dt; const dLat = lim(n.latObj - n.lat, -3.2 * dt, 3.2 * dt) * Math.min(1, n.v / 5); n.lat += dLat;
      n.x = p.x - p.tz * n.lat; n.z = p.z + p.tx * n.lat; n.tx = p.tx; n.tz = p.tz;
      const hObj = Math.atan2(p.tx, p.tz) - (dt > 0 ? Math.atan2(dLat / dt, Math.max(4, n.v)) : 0); n.h += Math.atan2(Math.sin(hObj - n.h), Math.cos(hObj - n.h)) * Math.min(1, 9 * dt);
      const aLat = n.v * n.v * q.k + (dt > 0 ? dLat / dt * 1.6 : 0); n.ladeo += (-lim(Math.atan(aLat / 9.8) * 1.1, -0.85, 0.85) - n.ladeo) * (1 - Math.exp(-6 * dt)); n.yaw = n.v * q.k;
      caerAlPiso(n, dt); colocar(n, dt);
    }
    function caerAlPiso(n, dt) {
      const fx = Math.sin(n.h), fz = Math.cos(n.h), a = HP.piso(n.x + fx * 0.68, n.z + fz * 0.68), b = HP.piso(n.x - fx * 0.68, n.z - fz * 0.68), y = (a + b) / 2, prev = n.y + n.vy * dt - 11 * dt * dt;
      if (prev > y + 0.04) { n.enAire = true; n.y = prev; n.vy -= 22 * dt; } else { n.enAire = false; if (dt > 0) n.vy = lim((y - n.y) / dt, -15, 11); n.y = y; }
      n.pitch += ((n.enAire ? lim(n.vy * 0.03, -0.4, 0.4) : Math.atan2(a - b, 1.36)) - n.pitch) * (1 - Math.exp(-(n.enAire ? 3 : 12) * dt)) * (dt > 0 ? 1 : 0);
    }
    function colocar(n, dt) {
      const m = n.moto; m.g.position.set(n.x, n.y, n.z); m.g.rotation.set(n.pitch, n.h + Math.PI, n.ladeo, 'YXZ');
      for (const r of m.ruedas) r.gira.rotation.x -= n.v * dt / m.radio; m.direccion.rotation.y = -lim((n.yaw || 0) * 0.4, -0.35, 0.35); if (m.sombra) m.sombra.visible = !n.enAire && n.estado !== 'caido';
    }
    // la persona: acomodada en la moto, o en el piso después de caerse
    function animar(n, dt) {
      const j = n.j; if (!j) return; const cerca = Math.hypot(n.x - jugador.pos.x, n.z - jugador.pos.z) < 130; n.moto.g.visible = Math.hypot(n.x - jugador.pos.x, n.z - jugador.pos.z) < 320; if (!cerca) return;
      if (n.estado === 'caido') { n.tCaido += dt; const a = j.acc.Death; if (a && !n.dePie && n.tCaido > 1.9) { a.paused = false; a.timeScale = -1; if (a.time <= 0.05) { n.dePie = true; a.stop(); j.acc.Idle.reset().play(); } } /* se levanta solo: nadie se lastima */ j.mixer.update(dt); const p = j.g.position; if (n.vj > 0.1) { n.vj *= Math.exp(-2.6 * dt); p.x += n.dirX * n.vj * dt; p.z += n.dirZ * n.vj * dt; } n.yj = Math.max(HP.piso(p.x, p.z), (n.yj || p.y) + (n.vyj -= 20 * dt) * dt); p.y = n.yj; return; }
      j.mixer.update(dt); HP.jineteEnMoto(j, n.moto, { agacha: 0.2 + 0.4 * Math.min(1, n.v / 24) });
    }
    function voltear(n, dx, dz) {
      const j = n.j; n.estado = 'caido'; n.tCaido = 0; n.vCaida = n.v; const k = HP.obstaculosTrafico.indexOf(n); if (k >= 0) HP.obstaculosTrafico.splice(k, 1);
      if (j) { const p = new V3(); n.moto.cuerpo.getWorldPosition(p); escena.add(j.g); j.g.position.set(n.x + dx * 0.8, n.y + 0.3, n.z + dz * 0.8); j.g.rotation.set(0, n.h, 0); n.dirX = n.tx * 0.9 + dx * 0.4; n.dirZ = n.tz * 0.9 + dz * 0.4; n.vj = Math.min(8, n.v * 0.55); n.vyj = 3.2; n.yj = n.y + 0.3;
        HP.soltarDeMoto(j); if (j.acc.Death) { const a = j.acc.Death; j.acc.Idle.stop(); a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.play(); } }
      son('golpe', 0.7);
    }
    function deslizar(n, dt) { // la moto sola, de costado, hasta que para
      n.vCaida *= Math.exp(-1.8 * dt); n.v = 0; n.x += n.tx * n.vCaida * dt; n.z += n.tz * n.vCaida * dt; n.ladeo += (1.32 - n.ladeo) * (1 - Math.exp(-7 * dt)); n.h += n.vCaida * 0.05 * dt; n.y = HP.piso(n.x, n.z); n.pitch *= 0.9;
      const m = n.moto; m.g.position.set(n.x, n.y, n.z); m.g.rotation.set(n.pitch, n.h + Math.PI, n.ladeo, 'YXZ'); if (m.sombra) m.sombra.visible = false;
    }
    // no llevarse puesto un auto: si hay uno adelante en su carril, pasa por el costado
    function esquivar(n, base) {
      n.latObj = base; if (!trafico) return;
      for (const a of trafico.autos.concat(V.lista.filter((o) => o !== V.conduciendo && !o.oculto))) { const rx = a.x - n.x, rz = a.z - n.z, ad = rx * n.tx + rz * n.tz; if (ad < -3 || ad > 8 + n.v * 1.1) continue; const lt = -rx * n.tz + rz * n.tx + n.lat; if (Math.abs(lt) < 4.5 && Math.abs(lt - n.latObj) < 1.9) n.latObj = lt > 0 ? lt - 2.1 : lt + 2.1; }
    }

    // =====================================================================
    // 1) la persecución
    // =====================================================================
    const [RE, RW] = P.rutas, K = M.CAMINO, cercaK = (x, z) => K.reduce((m, p, i) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(K[m][0] - x, K[m][1] - z) ? i : m), 0);
    const PUNTO = { x: -27, z: -39.4 };
    // la vuelta al valle: avenida → bosque → granja → colina → campamento → ruta del oeste → avenida
    const VUELTA = (() => {
      const i0 = cercaK(94, -20) + 3, pts = [[-20, -45], [4, -45], [30, -45], ...RE.slice(1, -1)];
      const media = K.slice(i0).filter((p, i) => i % 6 === 0); pts.push(...media.slice(0, -1), ...RW.slice(1).reverse(), [-78, -45], [-50, -45]);
      return trazar(pts, true);
    })();
    let caza = null;
    const BANDA = [['cuervo', 0x0c0c0e, { fileteado: '#b9b9b9' }], ['cuervo', 0x15161a, { fileteado: '#8a2020', jefe: true, vida: 3 }], ['cuervo', 0x101a14, { fileteado: '#c9a85a' }]];
    let banda = null;
    function traerBanda() { banda = BANDA.map(([q, c, o], i) => { const n = crear(q, c, o); plantar(n, PUNTO.x + i * 2.2, PUNTO.z, Math.PI / 2 + 0.25); return n; }); }
    function charla(lineas, alTerminar) {
      const p = jugador.pos, a = banda[1], y = a.y, dx = a.x - p.x, dz = a.z - p.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
      cine.reproducir({ tomas: [{ de: [p.x - ux * 2.6 - uz * 1.4, p.y + 1.9, p.z - uz * 2.6 + ux * 1.4], a: [p.x - ux * 2 - uz * 1.2, p.y + 1.8, p.z - uz * 2 + ux * 1.2], mira: [a.x, y + 1.1, a.z], seg: 4.6 }, { de: [a.x + 3.4, y + 1.0, a.z + 2.6], a: [a.x + 2.7, y + 1.2, a.z + 2.2], mira: [a.x, y + 1.15, a.z], seg: 5 }], lineas, alTerminar });
    }
    function empezarCaza() {
      if (caza || !banda) return;
      charla([['El Cuervo', 'Eh, pibe. ¿Viste un tigre por acá? Uno chico, a rayas.', 3.2], ['Vos', '¿Un tigre? No… ¿Y ese cristal que llevás ahí?', 2.8], ['El Cuervo', '¡Vámonos, muchachos! ¡Ya hablamos de más!', 2.6]], () => {
        E.cuervos = 1; caza = { t: 0, lejos: 0, volteados: 0, arranco: false, tFin: 0 };
        banda.forEach((n, i) => { n.estado = 'huye'; n.s = i * 5 + 1; const p = VUELTA.en(n.s); n.lat = -(n.x - p.x) * p.tz + (n.z - p.z) * p.tx; n.carril = [1.2, 2.6, 1.9][i]; HP.obstaculosTrafico.push(n); });
        if (!V.conduciendo) { const mo = V.porId('moto'); if (mo && Math.hypot(mo.x - jugador.pos.x, mo.z - jugador.pos.z) > 18) V.poner(mo, jugador.pos.x - 1.6, jugador.pos.z + 0.4, Math.PI / 2); misiones.mensaje('¡Se escapan! Subite a la moto (' + (HP.esTactil ? '✋' : 'E') + ') y alcanzalos.'); }
        else misiones.mensaje('¡Se escapan! Alcanzalos y dales un toque para que se caigan.');
      });
    }
    function terminarCaza(bien) {
      if (bien) {
        const j = banda[1], p = j.j ? j.j.g.position : j.moto.g.position;
        caza.fin = true; E.cuervos = 2; misiones.dar('cristal'); guardar(); son('exito');
        cine.reproducir({ tomas: [{ de: [p.x - j.tx * 3.6 + 1.6, p.y + 1.5, p.z - j.tz * 3.6 + 1.6], a: [p.x - j.tx * 2.9 + 1.2, p.y + 1.3, p.z - j.tz * 2.9 + 1.2], mira: [p.x, p.y + 1.15, p.z], seg: 7.4 }], lineas: [['El Cuervo', '¡Bueno, bueno! Manejás bien, pibe… Tomá el cristal.', 3.2], ['El Cuervo', 'Pero el Coleccionista va a encontrar a ese tigre. Siempre encuentra.', 4]],
          alTerminar: () => { misiones.mensaje('✔ Misión terminada: Los Cuervos en San Huellas'); telefono.recibir('Mica', 'Vi cómo les ganaste a Los Cuervos. No está mal para un pibe. Te espero en la salida de la granja, donde empieza la ruta del paso: carrera hasta el fondo del cañón.', 'mica-reto'); caza.irse = 14; } });
      } else {
        E.cuervos = 0; son('fallo'); misiones.mensaje('Los perdiste… Van a volver a la avenida del pueblo.'); banda.forEach(quitar); banda = null; caza = null; tVuelve = 12;
      }
    }
    let tVuelve = 0;
    HP.puntos.push({ extra: true, manejando: true, get x() { return PUNTO.x + 2.2; }, z: PUNTO.z, r: 5.5, aviso: 'Hablar con Los Cuervos', activo: () => !!banda && !caza && !carrera && E.cuervos === 0, al: empezarCaza });
    function actualizarCaza(dt) {
      const dP = Math.hypot(jugador.pos.x - PUNTO.x, jugador.pos.z - PUNTO.z);
      if (tVuelve > 0) tVuelve -= dt;
      if (!banda && E.cuervos === 0 && HP.historia.desde('cuervos') && dP < 130 && tVuelve <= 0 && !carrera) traerBanda();
      if (!banda) return;
      if (!caza) { for (const n of banda) { n.moto.direccion.rotation.y = 0.3; animar(n, dt); } if (dP > 220) { banda.forEach(quitar); banda = null; } return; }
      const c = caza, mio = V.conduciendo, y = yo(); c.t += dt; let dMin = 1e9;
      banda.forEach((n, i) => {
        if (n.estado === 'caido') { deslizar(n, dt); animar(n, dt); return; }
        const d = Math.hypot(n.x - y.x, n.z - y.z); dMin = Math.min(dMin, d); n.tGolpe -= dt;
        const q = VUELTA.en(n.s + 8 + n.v * 0.7), pueblo = M.pesoPueblo(n.x, n.z) > 0.9;
        let v = Math.min(pueblo ? 14.5 : 19.5, Math.sqrt(8.5 / Math.max(0.004, Math.abs(q.k)))) * (1 - n.golpes * 0.05);
        if (!mio && !c.arranco) { if (n.s > 62) v = 0; } // te esperan un poco: todavía no te subiste
        else { c.arranco = true; v *= d > 110 ? 0.22 : d > 75 ? 0.5 : d > 40 ? 0.72 : d > 22 ? 0.88 : 1; }
        for (const o of banda) if (o !== n && o.estado === 'huye' && o.s > n.s && o.s - n.s < 5 && Math.abs(o.lat - n.lat) < 1) v = Math.min(v, o.v * 0.9);
        if (n.tGolpe > -1.2 && n.golpes) v *= 0.6; // tambalea: es el momento de darle otro
        esquivar(n, n.carril + (d < 14 && c.arranco ? Math.sin(c.t * 1.5 + i * 2) * 1.1 : 0)); n.latObj = lim(n.latObj, -3.2, 3.4);
        rodar(n, dt, VUELTA, v); if (n.tGolpe > 0.4) n.moto.g.rotation.z += Math.sin(n.tGolpe * 22) * 0.22 * n.tGolpe;
        // el toque
        if (mio && !cine.activa && d < (mio.moto ? 1.8 : 2.6) && Math.abs(mio.y - n.y) < 1.4) {
          const ux = (n.x - mio.x) / (d || 1), uz = (n.z - mio.z) / (d || 1); n.lat += (-ux * n.tz + uz * n.tx) * 0.5; if (n.tGolpe <= 0) {
            n.golpes++; n.tGolpe = 1.1; mio.vl *= 0.4; mio.v *= 0.94; son('golpe', 0.4);
            if (n.golpes >= n.vida) { voltear(n, ux, uz); c.volteados++; misiones.mensaje(c.volteados < 3 ? '¡Uno menos! Quedan ' + (3 - c.volteados) + '.' : '¡Los tres al piso!'); }
            else misiones.mensaje(['¡Buen toque! Tambalea…', '¡Otra vez, que ya cae!'][Math.min(1, n.golpes - 1)]);
          }
        }
        animar(n, dt);
      });
      if (c.fin) { if (c.irse != null && (c.irse -= dt) <= 0 && Math.hypot(banda[1].x - y.x, banda[1].z - y.z) > 45) { banda.forEach(quitar); banda = null; caza = null; } return; }
      if (c.volteados >= 3) { if ((c.tFin += dt) > 3.4) { if (mio) mio.v = 0; terminarCaza(true); } return; }
      c.lejos = c.arranco && dMin > 150 ? c.lejos + dt : 0; if (c.lejos > 9 || c.t > 600) { terminarCaza(false); return; }
      const v = banda.filter((n) => n.estado !== 'caido').sort((a, b) => Math.hypot(a.x - y.x, a.z - y.z) - Math.hypot(b.x - y.x, b.z - y.z))[0];
      hud('🏍️ Los Cuervos <em>' + c.volteados + ' / 3</em> · el más cercano a <em' + (dMin > 90 ? ' class="alerta"' : '') + '>' + Math.round(dMin) + ' m</em> ' + (v ? '▮'.repeat(v.vida - v.golpes) + '▯'.repeat(v.golpes) : '') + (dMin > 110 ? ' · ¡no los pierdas!' : ''));
    }

    // =====================================================================
    // 2) la carrera
    // =====================================================================
    const C = M.CARRETERA, iA = C.findIndex((c) => c.x > 150), iB = C.findIndex((c) => c.x > 962), PISTA = trazar(C.slice(iA, iB).filter((c, i) => i % 3 === 0).map((c) => [c.x, c.z]));
    const SALIDA = 14, META = PISTA.L - 8, pS = PISTA.en(SALIDA), lugar = (s, lat) => { const p = PISTA.en(s); return { x: p.x - p.tz * lat, z: p.z + p.tx * lat, h: Math.atan2(p.tx, p.tz), tx: p.tx, tz: p.tz }; };
    const sEspera = lugar(SALIDA + 1, -5.2);
    let carrera = null, mica = null;
    // rampas de madera (solo durante la carrera; con la historia terminada quedan para jugar)
    const RAMPAS = [];
    const matMadera = new THREE.MeshStandardMaterial({ color: 0x4a2f1a, roughness: 0.95 }), matTierra = new THREE.MeshStandardMaterial({ color: 0x4d3823, roughness: 1 });
    // cada rampa va en la parte más recta cerca del lugar pedido
    for (const f of [0.28, 0.56, 0.72, 0.87]) {
      let mejor = null; for (let s = PISTA.L * f - 30; s < PISTA.L * f + 30; s += 2) { let k = 0; for (let u = -10; u <= 40; u += 5) k += Math.abs(PISTA.en(s + u).k); if (!mejor || k < mejor.k) mejor = { s, k }; }
      const p = lugar(mejor.s, 1.7), r = { x: p.x, z: p.z, dx: p.tx, dz: p.tz, largo: 5, ancho: 3, alto: 1.15, baja: 1.9, s: mejor.s }, g = new THREE.Group(); g.position.set(p.x, M.alturaEn(p.x, p.z), p.z); g.rotation.y = p.h;
      const forma = new THREE.Shape([[-r.largo, -0.25], [0, -0.25], [r.baja, -0.25], [r.baja, 0], [0, r.alto], [-r.largo, 0]].map(([a, b]) => new THREE.Vector2(a, b))), geo = new THREE.ExtrudeGeometry(forma, { depth: r.ancho - 0.1, bevelEnabled: false }); geo.rotateY(-Math.PI / 2); geo.translate(r.ancho / 2 - 0.05, -0.05, 0); const cuerpo = new THREE.Mesh(geo, matTierra); cuerpo.castShadow = cuerpo.receiveShadow = true; g.add(cuerpo);
      const inc = Math.atan2(r.alto, r.largo), largoT = Math.hypot(r.alto, r.largo); for (let k = 0; k < 17; k++) { const t = (k + 0.5) / 17, b = new THREE.Mesh(new THREE.BoxGeometry(r.ancho, 0.05, largoT / 17 - 0.03), matMadera); b.position.set(Math.sin(k * 7.3) * 0.05, r.alto * t, -r.largo * (1 - t)); b.rotation.x = -inc; b.castShadow = b.receiveShadow = true; g.add(b); }
      if (HP.fusionar) HP.fusionar(g, { directos: true }); g.visible = false; escena.add(g); r.g = g; RAMPAS.push(r);
    }
    const ponerRampas = (si) => { for (const r of RAMPAS) { r.g.visible = si; const i = HP.rampas.indexOf(r); if (si && i < 0) HP.rampas.push(r); if (!si && i >= 0) HP.rampas.splice(i, 1); } };
    // arcos de largada y llegada
    function arco(s, texto) {
      const p = PISTA.en(s), g = new THREE.Group(), y = M.alturaEn(p.x, p.z), c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d');
      x.fillStyle = '#f1ede2'; x.fillRect(0, 0, 1024, 128); for (let i = 0; i < 64; i++) for (const f of [0, 1]) if ((i + f) % 2) { x.fillStyle = '#17181a'; x.fillRect(i * 16, f * 14, 16, 14); x.fillRect(i * 16, 100 + f * 14, 16, 14); } x.fillStyle = '#8c1c14'; x.font = '900 62px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, 512, 65);
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const tela = new THREE.Mesh(new THREE.PlaneGeometry(11, 1.3), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })), dorso = tela.clone(); dorso.rotation.y = Math.PI; tela.position.y = dorso.position.y = 4.6; dorso.position.z = 0.02; tela.position.z = -0.02; tela.rotation.y = Math.PI; dorso.rotation.y = 0;
      for (const l of [-5.6, 5.6]) { const h = M.alturaEn(p.x - p.tz * -l, p.z + p.tx * -l) - y, palo = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 6, 10), matMadera); palo.position.set(l, 2.4 + h, 0); palo.castShadow = true; g.add(palo); }
      tela.castShadow = true; g.add(tela, dorso); g.position.set(p.x, y, p.z); g.rotation.y = Math.atan2(p.tx, p.tz); escena.add(g); return g;
    }
    const arcos = [arco(SALIDA + 3, 'CARRERA DEL PASO'), arco(META, 'LLEGADA')];
    const libre = () => !caza && HP.historia.desde('portal') && !HP.historia.sinMica; // después de Los Cuervos
    function empezarCarrera() {
      if (carrera || !mica) return;
      const K0 = E.carrera, mo = V.conduciendo && V.conduciendo.moto ? V.conduciendo : null;
      const lineas = K0.veces === 0 ? [['Mica', 'Así que vos sos el de la moto vieja. Soy Mica.', 2.6], ['Mica', 'Por el paso, hasta el fondo del cañón. Ojo con las rampas.', 3], ['Vos', 'Dale. ¿Lista?', 1.6]] : [['Mica', '¿Otra? ' + (K0.mejor ? 'Tu mejor tiempo es ' + K0.mejor.toFixed(1) + ' segundos.' : 'Esta vez no me ganás.'), 2.8]];
      const y = M.alturaEn(sEspera.x, sEspera.z), t = pS;
      cine.reproducir({ tomas: [{ de: [sEspera.x + t.tx * 3.2 - t.tz * 1.6, y + 1.5, sEspera.z + t.tz * 3.2 + t.tx * 1.6], a: [sEspera.x + t.tx * 2.6 - t.tz * 1.2, y + 1.4, sEspera.z + t.tz * 2.6 + t.tx * 1.2], mira: [sEspera.x, y + 1.15, sEspera.z], seg: lineas.reduce((s, l) => s + l[2], 0) }], lineas, alTerminar: () => {
        const v = mo || V.porId('moto'); if (!v) return; if (V.conduciendo && V.conduciendo !== v) { V.conduciendo.v = 0; V.bajar(); }
        const p = lugar(SALIDA, 1.6); V.poner(v, p.x, p.z, p.h); if (V.conduciendo !== v) V.subir(v);
        carrera = { t: -3.4, s: SALIDA, fuera: 0, sinMoto: 0, v, tramposo: 0, rivales: [mica, crear('cuervo', 0x0c0c0e, { fileteado: '#b9b9b9' }), crear('cuervo', 0x2a1a10, { fileteado: '#c9a85a' })], fin: null };
        carrera.rivales.forEach((n, i) => { n.s = SALIDA - (i === 0 ? 0 : 3.5); n.lat = n.latObj = n.carril = [-1.4, 0.2, 2.6][i]; n.estado = 'corre'; n.base = [26.6, 24.6, 23.6][i] * (K0.ganadas ? 1 : Math.max(0.68, 1 - 0.09 * K0.veces)); /* si perdés, la próxima aflojan */ n.llego = 0; const q = lugar(n.s, n.lat); plantar(n, q.x, q.z, q.h); n.ladeo = 0; });
        ponerRampas(true); misiones.mensaje('Preparados…'); if (HP.camaraTP) HP.camaraTP.mirarHacia(p.h + Math.PI, 0.8);
      } });
    }
    function cerrarCarrera(gano) {
      const c = carrera, K0 = E.carrera, t = c.t; K0.veces++; let rec = false;
      if (gano) { K0.ganadas++; rec = !K0.mejor || t < K0.mejor; if (rec) K0.mejor = t; }
      guardar(); c.fin = { gano, t: 0 }; son(gano ? 'exito' : 'fallo');
      if (gano) { misiones.mensaje('🏁 ¡Ganaste la carrera! ' + t.toFixed(1) + ' s' + (rec ? ' · récord' : '')); if (K0.ganadas === 1) { misiones.dar('guantes'); telefono.recibir('Mica', 'Me ganaste bien. Tomá mis guantes. Los Cuervos se esconden cerca de la mina vieja: yo era de ellos… después te cuento.', 'mica-gano'); } else telefono.recibir('Mica', '¡' + t.toFixed(1) + ' segundos! Cuando quieras, la revancha.', 'mica-' + K0.veces); }
      else misiones.mensaje(c.motivo || '🏁 Ganó ' + (c.primero || 'Mica') + '. Volvés a la largada para la revancha.');
    }
    function limpiarCarrera(volver) {
      const c = carrera; carrera = null; c.rivales.slice(1).forEach(quitar);
      mica.estado = 'quieto'; plantar(mica, sEspera.x, sEspera.z, sEspera.h + 0.35); mica.ladeo = 0.15; colocar(mica, 0);
      if (volver) { const p = lugar(SALIDA - 6, 1.6); V.poner(c.v, p.x, p.z, p.h); if (!V.conduciendo) jugador.teletransportar(p.x - 1.4 * p.tz, p.z + 1.4 * p.tx, p.h); }
    }
    HP.puntos.push({ extra: true, manejando: true, x: sEspera.x, z: sEspera.z, r: 6, aviso: () => (E.carrera.ganadas ? 'Correrle otra a Mica 🏁' : 'Hablar con Mica 🏁'), activo: () => !!mica && !carrera && libre(), al: empezarCarrera });
    let aviso3 = 9;
    function actualizarCarrera(dt) {
      const dS = Math.hypot(jugador.pos.x - sEspera.x, jugador.pos.z - sEspera.z);
      if (!mica && dS < 150 && libre()) { mica = crear('mica', 0x1c6f7a, { fileteado: '#f3e7c4' }); plantar(mica, sEspera.x, sEspera.z, sEspera.h + 0.35); }
      if (!carrera) { if (mica) { mica.moto.g.visible = libre(); if (libre()) animar(mica, dt); if (dS > 260) { quitar(mica); mica = null; } } return; }
      const c = carrera, v = c.v; if (cine.activa) return; const antes = c.t; c.t += dt;
      if (c.t < 0) { // cuenta regresiva: nadie se mueve (se puede acelerar en el lugar)
        v.v = 0; v.vl = 0; v.giro *= 0.5; const p = lugar(SALIDA, 1.6); v.x = p.x; v.z = p.z; v.h = p.h; const n = Math.ceil(-c.t); if (n !== aviso3 && n <= 3) { aviso3 = n; misiones.mensaje(n + '…'); son('objeto'); }
        c.rivales.forEach((r) => { r.ladeo = 0; caerAlPiso(r, dt); colocar(r, 0); animar(r, dt); }); hud('🏁 ' + n); return;
      }
      if (antes < 0) { aviso3 = 9; misiones.mensaje('¡YA! 🏁'); son('exito'); }
      // por dónde vas (se busca cerca del último lugar: no se pueden saltear partes)
      let mejor = c.s, dm = 1e9; for (let s = Math.max(0, c.s - 25); s < Math.min(PISTA.L, c.s + 45); s += 1) { const p = PISTA.P[Math.floor(s)], d = Math.hypot(p.x - v.x, p.z - v.z); if (d < dm) { dm = d; mejor = s; } }
      if (dm < 45) c.s = mejor; c.fuera = dm > 45 ? c.fuera + dt : 0;
      c.rivales.forEach((n, i) => {
        const q = PISTA.en(n.s + 5 + n.v * 0.75), gap = n.s - c.s; // si te sacan mucho aflojan un poco, si se quedan atrás aprietan
        let vo = Math.min(n.base * (gap > 45 ? 0.84 : gap > 18 ? 0.93 : gap < -30 ? 1.1 : gap < -10 ? 1.04 : 1), Math.sqrt(12.5 / Math.max(0.004, Math.abs(q.k))));
        if (n.s > META + 4) { vo = 0; }
        n.latObj = n.carril + lim(q.k * 60, -1.2, 1.2); for (const o of c.rivales) if (o !== n && Math.abs(o.s - n.s) < 3 && Math.abs(o.lat - n.lat) < 1.1) n.latObj += n.lat >= o.lat ? 1 : -1;
        const dx = n.x - v.x, dz = n.z - v.z, d = Math.hypot(dx, dz); if (V.conduciendo === v && d < 1.35 && Math.abs(n.y - v.y) < 1.2) { n.lat += (-dx * n.tz + dz * n.tx) / (d || 1) * 0.12; v.x -= dx / (d || 1) * 0.1; v.z -= dz / (d || 1) * 0.1; if ((n.tGolpe -= dt) <= 0) { n.tGolpe = 0.8; son('golpe', 0.25); } }
        n.latObj = lim(n.latObj, -3.4, 3.6); rodar(n, dt, PISTA, vo); animar(n, dt);
        if (!n.llego && n.s >= META) { n.llego = c.t; if (!c.primero) c.primero = i === 0 ? 'Mica' : 'un Cuervo'; }
      });
      if (c.fin) { if ((c.fin.t += dt) > (c.fin.gano ? 9 : 4)) limpiarCarrera(!c.fin.gano); return; }
      c.sinMoto = V.conduciendo === v ? 0 : c.sinMoto + dt;
      if (c.sinMoto > 25 || c.fuera > 9) { c.motivo = c.fuera > 9 ? 'Te fuiste de la pista. Volvés a la largada.' : 'Abandonaste la carrera. Volvés a la largada.'; cerrarCarrera(false); return; }
      if (c.s >= META - 1) { cerrarCarrera(!c.primero); return; }
      if (c.primero && c.rivales.every((n) => n.llego)) { cerrarCarrera(false); return; }
      const puesto = 1 + c.rivales.filter((n) => n.s > c.s).length;
      hud('🏁 <em>' + puesto + '.º</em> de 4 · ⏱ ' + c.t.toFixed(1) + ' s · ' + Math.round(lim((c.s - SALIDA) / (META - SALIDA), 0, 1) * 100) + '%');
    }

    // ---------- teléfono, mapa y señales ----------
    function hud(html) { telefono.hud.innerHTML = html; telefono.hud.hidden = false; }
    telefono.registrar(() => [
      { id: 'cuervos', icono: '🏍️', nombre: 'Los Cuervos en San Huellas', hecha: E.cuervos === 2, activa: E.cuervos === 1, objetivo: caza ? 'Alcanzalos y dales un toque hasta que se caigan' : 'Hay motoqueros raros en la avenida del pueblo', ...(caza && banda ? (({ x, z }) => ({ x, z }))(banda.find((n) => n.estado !== 'caido') || banda[1]) : { x: PUNTO.x, z: PUNTO.z }) },
      { id: 'carrera', icono: '🏁', nombre: 'La carrera de Mica', hecha: false, activa: !!carrera, objetivo: carrera ? 'Llegá primero al fondo del cañón' : E.carrera.mejor ? 'Récord: ' + E.carrera.mejor.toFixed(1) + ' s · hablá con Mica para repetir' : 'Hablá con Mica en la salida de la granja', x: carrera ? PISTA.en(META).x : sEspera.x, z: carrera ? PISTA.en(META).z : sEspera.z },
    ]);
    const marcasAntes = HP.marcasMapa || (() => []);
    HP.marcasMapa = () => { const l = marcasAntes(); if (E.cuervos === 0 && HP.historia.desde('cuervos')) l.push({ x: PUNTO.x, z: PUNTO.z, icono: '🏍️' }); if (caza && banda) for (const n of banda) if (n.estado !== 'caido') l.push({ x: n.x, z: n.z, icono: '🏍️' }); l.push({ x: sEspera.x, z: sEspera.z, icono: '🏁' }); return l; };
    const lz = document.createElement('canvas'); lz.width = lz.height = 64; { const x = lz.getContext('2d'); x.fillStyle = '#ffd34d'; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fill(); x.fillStyle = '#3a2a00'; x.font = '900 44px system-ui'; x.textAlign = 'center'; x.fillText('!', 32, 48); }
    const senal = (x, z) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(lz), transparent: true })); s.scale.set(0.8, 0.8, 1); s.position.set(x, M.alturaEn(x, z) + 2.9, z); s.renderOrder = 6; s.visible = false; escena.add(s); return s; };
    const sC = senal(PUNTO.x + 2.2, PUNTO.z), sM = senal(sEspera.x, sEspera.z);

    let tMsj = 20;
    function actualizar(dt, t) {
      if (cine.activa) { for (const n of motos) if (n.estado === 'quieto') animar(n, dt); if (caza && caza.fin) for (const n of banda) animar(n, dt); }
      else { actualizarCaza(dt); actualizarCarrera(dt); }
      sC.visible = !!banda && !caza && E.cuervos === 0 && !cine.activa; sM.visible = !!mica && !carrera && libre() && !E.carrera.ganadas && !cine.activa; sC.position.y += Math.sin(t * 2.5) * 0.002; sM.position.y += Math.sin(t * 2.5) * 0.002;
      if ((tMsj -= dt) <= 0) { tMsj = 5; if (HP.historia.desde('portal') && !carrera && RAMPAS[0] && !RAMPAS[0].g.visible) ponerRampas(true); }
    }
    const api = { actualizar, empezarCaza, empezarCarrera, estado: E, VUELTA, PISTA, RAMPAS, SALIDA, META, PUNTO, sEspera, traerBanda, lugar, crear, quitar, plantar, rodar, animar, voltear, deslizar, esquivar, soltarCarrera() { if (carrera) limpiarCarrera(false); }, terminarBanda() { if (banda) { banda.forEach(quitar); banda = null; } caza = null; }, get caza() { return caza; }, get carrera() { return carrera; }, get banda() { return banda; }, get mica() { return mica; } };
    HP.cuervos = api; return api;
  };
})();
