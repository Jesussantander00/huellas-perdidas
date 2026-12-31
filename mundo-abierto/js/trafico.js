// ============================================================
// Mundo abierto · tráfico y gente en San Huellas (plan de realismo, fase 2)
// ============================================================
// Autos que entran y salen del pueblo por las tres rutas, por la mano derecha:
// frenan en el semáforo, guardan distancia, no se meten en un cruce ocupado y te
// tocan bocina si te cruzás. Autos estacionados. Peatones que caminan por las
// veredas, cruzan cuando no viene nadie (y con el semáforo en rojo para los autos),
// miran vidrieras y reaccionan si pasás corriendo o con el auto. Palomas en la plaza.
// Hay menos gente y menos autos de noche, y la mitad en el celular.
(function () {
  const HP = (window.HP = window.HP || {});

  // ---------- modelos de autos (perfil extruido, como los del juego) ----------
  function extruir(forma, ancho, bisel) {
    const g = new THREE.ExtrudeGeometry(forma, { depth: ancho - 2 * bisel, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel * 0.8, bevelSegments: 2, curveSegments: 4 });
    g.rotateY(-Math.PI / 2); g.translate((ancho - 2 * bisel) / 2, 0, 0); g.computeVertexNormals();
    return g;
  }
  const TIPOS = {
    // frente en -Z; [z, y] del perfil de la carrocería y de la cabina (vidrios)
    sedan: { largo: 4.4, ancho: 1.8, ejes: [-1.35, 1.35], cuerpo: [[-2.2, 0.35], [-2.25, 0.62], [-2.1, 0.86], [-1.0, 0.92], [1.3, 0.94], [2.15, 0.9], [2.22, 0.62], [2.18, 0.35]], cabina: [[-0.95, 0.9], [-0.35, 1.38], [0.8, 1.4], [1.45, 0.92]] },
    hatch: { largo: 3.9, ancho: 1.72, ejes: [-1.2, 1.2], cuerpo: [[-1.95, 0.35], [-2.0, 0.62], [-1.85, 0.86], [-0.8, 0.95], [1.8, 0.98], [1.95, 0.9], [1.97, 0.4]], cabina: [[-0.75, 0.93], [-0.15, 1.42], [1.55, 1.44], [1.85, 0.96]] },
    furgon: { largo: 4.8, ancho: 1.9, ejes: [-1.55, 1.6], cuerpo: [[-2.4, 0.4], [-2.45, 0.7], [-2.25, 1.0], [-1.6, 1.15], [2.38, 1.2], [2.42, 0.45]], cabina: [[-1.55, 1.12], [-0.95, 1.95], [2.35, 1.98], [2.38, 1.18]] },
  };
  TIPOS.familiar = Object.assign({}, TIPOS.sedan);
  // modelo realista de cada tipo (autos-reales.js) con su largo y ancho verdaderos; las formas de arriba quedan de repuesto
  const REAL = { sedan: ['sedan', 4.33, 1.68, 0.286], hatch: ['chico', 3.76, 1.43, 0.256], furgon: ['furgon', 4.92, 1.95, 0.351], familiar: ['familiar', 5.02, 1.77, 0.303] };
  const geoCache = {};
  function geosDe(tipo) {
    if (geoCache[tipo]) return geoCache[tipo];
    const T = TIPOS[tipo];
    const cuerpo = extruir(new THREE.Shape(T.cuerpo.map(([z, y]) => new THREE.Vector2(z, y))), T.ancho, 0.08);
    const cabina = extruir(new THREE.Shape(T.cabina.map(([z, y]) => new THREE.Vector2(z, y))), T.ancho - 0.12, 0.06);
    const rueda = new THREE.LatheGeometry([[0.2, -0.11], [0.3, -0.115], [0.34, -0.09], [0.35, -0.05], [0.35, 0.05], [0.34, 0.09], [0.3, 0.115], [0.2, 0.11]].map(([r, y]) => new THREE.Vector2(r, y)), 16); rueda.rotateZ(Math.PI / 2);
    const llanta = new THREE.CylinderGeometry(0.2, 0.2, 0.24, 12); llanta.rotateZ(Math.PI / 2);
    return (geoCache[tipo] = { cuerpo, cabina, rueda, llanta, faro: new THREE.BoxGeometry(0.34, 0.13, 0.05), piloto: new THREE.BoxGeometry(0.32, 0.12, 0.05), paragolpe: new THREE.BoxGeometry(T.ancho + 0.04, 0.2, 0.2), sombra: new THREE.PlaneGeometry(T.ancho + 0.5, T.largo + 0.5) });
  }
  const COLORES_AUTO = [0xb71c1c, 0x1e4f8f, 0xe8e8e8, 0x222428, 0x2e6b3a, 0xc9b07a, 0x9aa0a8, 0xd06a1a, 0x4a2a6a, 0xf2d24a];
  let matsComunes = null;
  function comunes() {
    if (matsComunes) return matsComunes;
    const lzSombra = document.createElement('canvas'); lzSombra.width = lzSombra.height = 64; const x = lzSombra.getContext('2d');
    const g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (matsComunes = {
      cristal: new THREE.MeshStandardMaterial({ color: 0x18242e, roughness: 0.05, metalness: 0.3, envMapIntensity: 1.5 }),
      goma: new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.9 }),
      llanta: new THREE.MeshStandardMaterial({ color: 0xb8bcc2, roughness: 0.3, metalness: 0.9, envMapIntensity: 1 }),
      negro: new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.6 }),
      sombra: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lzSombra), transparent: true, depthWrite: false }),
    });
  }
  function crearAuto(tipo, color) {
    if (!HP.vestirAuto) return crearViejo(tipo, color);
    const [modelo, largo, ancho, radio] = REAL[tipo], g = new THREE.Group(), cuerpo = new THREE.Group(), pintura = HP.pinturaAuto(color), { faro, piloto } = HP.lucesAuto(), sombra = HP.sombraAuto(), ruedas = [], lista = [];
    g.add(cuerpo, sombra);
    for (const sz of [-1, 1]) for (const sx of [-1, 1]) { const r = new THREE.Group(); cuerpo.add(r); ruedas.push(r); lista.push({ sitio: r, gira: r, sx, sz }); }
    const a = { g, cuerpo, ruedas, faro, piloto, tipo, radio, T: { largo, ancho } };
    HP.vestirAuto(modelo, { cuerpo, pintura, faro, piloto, sombra, ruedas: lista }).catch(() => { // no cargó: el auto de antes
      const v = crearViejo(tipo, color); g.remove(cuerpo, sombra); while (v.g.children.length) g.add(v.g.children[0]);
      Object.assign(a, { cuerpo: v.cuerpo, ruedas: v.ruedas, faro: v.faro, piloto: v.piloto, radio: 0.35 });
    });
    return a;
  }
  function crearViejo(tipo, color) {
    const T = TIPOS[tipo], G = geosDe(tipo), C = comunes();
    const g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo);
    const pintura = (HP.calidad && HP.calidad.nombre === 'baja') ? new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.35, envMapIntensity: 1.1 }) : new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, metalness: 0.35, envMapIntensity: 1.1, clearcoat: 1, clearcoatRoughness: 0.06 }); // laca
    const faro = new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xffe6b0, emissiveIntensity: 0.15, roughness: 0.2 });
    const piloto = new THREE.MeshStandardMaterial({ color: 0x6a0c08, emissive: 0xff2010, emissiveIntensity: 0.25, roughness: 0.3 });
    const m = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; cuerpo.add(o); return o; };
    m(G.cuerpo, pintura, 0, 0, 0); m(G.cabina, C.cristal, 0, 0, 0);
    const z0 = T.cuerpo[0][0], z1 = T.cuerpo[T.cuerpo.length - 1][0];
    for (const sx of [-0.6, 0.6]) { m(G.faro, faro, sx * T.ancho / 1.8, 0.7, z0 - 0.04); m(G.piloto, piloto, sx * T.ancho / 1.8, 0.72, z1 + 0.04); }
    m(G.paragolpe, C.negro, 0, 0.42, z0 - 0.03); m(G.paragolpe, C.negro, 0, 0.42, z1 + 0.03);
    const ruedas = [];
    for (const ez of T.ejes) for (const sx of [-1, 1]) { const r = new THREE.Group(); r.position.set(sx * (T.ancho / 2 - 0.12), 0.35, ez); r.add(new THREE.Mesh(G.rueda, C.goma), new THREE.Mesh(G.llanta, C.llanta)); r.children.forEach((o) => { o.castShadow = true; }); cuerpo.add(r); ruedas.push(r); }
    const sombra = new THREE.Mesh(G.sombra, C.sombra); sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.04; sombra.renderOrder = 1; g.add(sombra);
    if (HP.fusionar) HP.fusionar(cuerpo, { directos: true });
    return { g, cuerpo, ruedas, faro, piloto, tipo, T };
  }

  HP.crearTrafico = function (escena, jugador, pueblo, vehiculos) {
    const M = HP.mundo, P = M.PUEBLO, C = M.colisiones;
    const tactil = 'ontouchstart' in window;
    const sem = pueblo.semaforos;
    const CENTROS = P.calles.filter((c) => c.eje === 'z').map((c) => ({ x: (c.r[0] + c.r[2]) / 2, z: (P.calles[0].r[1] + P.calles[0].r[3]) / 2 }));

    // =====================================================================
    // los recorridos de los autos: por la mano derecha, con curvas redondeadas
    // =====================================================================
    const [RE, RW, RN] = P.rutas, rev = (a) => a.slice().reverse();
    const [CA, CB] = CENTROS.sort((a, b) => a.x - b.x); // cruce oeste (calle Las Huellas) y este (calle del Molino)
    const fin = (ruta) => { const a = ruta[ruta.length - 2], b = ruta[ruta.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [b[0] + (b[0] - a[0]) / l * 45, b[1] + (b[1] - a[1]) / l * 45]; };
    // al este y al norte se sale por el camino de tierra hacia el bosque (no por el pasto); al oeste, 45 m más allá de la ruta
    const seguir = (ruta, largo) => {
      const K = M.CAMINO, b = ruta[ruta.length - 1], bosque = [124, -88], cerca = ([x, z]) => K.reduce((m, p, i) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(K[m][0] - x, K[m][1] - z) ? i : m), 0);
      let i = cerca(b), u = b, l = 0; const paso = Math.sign(cerca(bosque) - i) || 1, r = [];
      for (; K[i] && l < largo; i += paso) { const d = Math.hypot(K[i][0] - u[0], K[i][1] - u[1]); if (d < 8) continue; l += d; u = [K[i][0], K[i][1]]; r.push(u); }
      return r;
    };
    const salE = seguir(RE, 75), salN = seguir(RN, 120);
    const BASE = {
      EO: [...rev(salE), ...rev(RE), [CB.x, CB.z], [CA.x, CA.z], ...RW, fin(RW)],
      EN: [...rev(salE), ...rev(RE), [CB.x, CB.z], ...RN, ...salN],
      ON: [fin(RW), ...rev(RW), [CA.x, CA.z], [CB.x, CB.z], ...RN, ...salN],
    };
    BASE.OE = rev(BASE.EO); BASE.NE = rev(BASE.EN); BASE.NO = rev(BASE.ON);
    const CARRIL = 2;
    function armarRecorrido(cent) {
      // redondear las esquinas: dos puntos a 6 m antes y después de cada giro fuerte
      const r = [cent[0]];
      for (let i = 1; i < cent.length - 1; i++) {
        const [ax, az] = cent[i - 1], [bx, bz] = cent[i], [cx, cz] = cent[i + 1];
        const d1x = bx - ax, d1z = bz - az, l1 = Math.hypot(d1x, d1z), d2x = cx - bx, d2z = cz - bz, l2 = Math.hypot(d2x, d2z);
        if (l1 < 0.1 || l2 < 0.1) continue;
        const giro = Math.acos(Math.max(-1, Math.min(1, (d1x * d2x + d1z * d2z) / l1 / l2)));
        if (giro > 0.5) { const k = Math.min(7, l1 / 2, l2 / 2); r.push([bx - d1x / l1 * k, bz - d1z / l1 * k], [bx + d2x / l2 * k, bz + d2z / l2 * k]); }
        else r.push([bx, bz]);
      }
      r.push(cent[cent.length - 1]);
      const curva = new THREE.CatmullRomCurve3(r.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
      const L = curva.getLength(), n = Math.ceil(L), pts = [];
      for (let i = 0; i <= n; i++) {
        const p = curva.getPointAt(i / n), t = curva.getTangentAt(i / n);
        // a la derecha del sentido de marcha (mirando hacia +x, la derecha es +z)
        pts.push({ x: p.x - t.z * CARRIL, z: p.z + t.x * CARRIL, tx: t.x, tz: t.z, s: i / n * L });
      }
      // los cruces con semáforo que tiene el recorrido: dónde frenar y por qué eje viene
      const cruces = [];
      for (const c of CENTROS) {
        let mejor = null; pts.forEach((p, i) => { const d = Math.hypot(p.x - c.x, p.z - c.z); if (d < 6 && (!mejor || d < mejor.d)) mejor = { d, i }; });
        if (!mejor) continue;
        const a = pts[Math.max(0, mejor.i - 14)];
        cruces.push({ s: pts[mejor.i].s, eje: Math.abs(a.tx) > Math.abs(a.tz) ? 'x' : 'z', c });
      }
      return { pts, L, cruces };
    }
    const RECORRIDOS = Object.fromEntries(Object.entries(BASE).map(([k, v]) => [k, armarRecorrido(v)]));
    const NOMBRES = Object.keys(RECORRIDOS);
    const en = (R, s) => { const i = Math.max(0, Math.min(R.pts.length - 2, Math.floor(s))), f = Math.max(0, Math.min(1, s - i)), a = R.pts[i], b = R.pts[i + 1]; return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, tx: a.tx + (b.tx - a.tx) * f, tz: a.tz + (b.tz - a.tz) * f }; };

    // =====================================================================
    // autos que circulan
    // =====================================================================
    const autos = [];
    const MAX_AUTOS = tactil ? 4 : 8;
    let colorI = 0;
    function nuevoAuto(nombre, s) {
      const tipos = ['sedan', 'sedan', 'hatch', 'familiar', 'furgon'], tipo = tipos[Math.floor(Math.random() * tipos.length)];
      const a = crearAuto(tipo, COLORES_AUTO[colorI++ % COLORES_AUTO.length]);
      Object.assign(a, { R: RECORRIDOS[nombre], nombre, s, v: 6, frena: false, tBocina: 0, tQuieto: 0, giro: 0 });
      escena.add(a.g); autos.push(a); colocarAuto(a, 0); return a;
    }
    function colocarAuto(a, dt) {
      const p = en(a.R, a.s), L = a.T.largo * 0.32;
      const yF = M.alturaEn(p.x + p.tx * L, p.z + p.tz * L), yA = M.alturaEn(p.x - p.tx * L, p.z - p.tz * L);
      a.g.position.set(p.x, (yF + yA) / 2, p.z);
      const h = Math.atan2(-p.tx, -p.tz);
      a.g.rotation.set(0, h, 0); a.cuerpo.rotation.x = Math.atan2(yF - yA, 2 * L); // frente en -Z
      a.giro += a.v * dt / (a.radio || 0.35); for (const r of a.ruedas) r.rotation.x = -a.giro;
      a.x = p.x; a.z = p.z; a.tx = p.tx; a.tz = p.tz;
    }
    function darVuelta(a, dt) {
      const q = a.vuelta; a.v = 3.2; q.t = Math.min(Math.PI, q.t + a.v / CARRIL * dt); const c = Math.cos(q.t), s = Math.sin(q.t);
      a.x = q.cx + (q.rx * c + q.tx * s) * CARRIL; a.z = q.cz + (q.rz * c + q.tz * s) * CARRIL; a.tx = q.tx * c - q.rx * s; a.tz = q.tz * c - q.rz * s;
      a.g.position.set(a.x, M.alturaEn(a.x, a.z), a.z); a.g.rotation.y = Math.atan2(-a.tx, -a.tz); a.giro += a.v * dt / (a.radio || 0.35); for (const r of a.ruedas) r.rotation.x = -a.giro;
      if (q.t >= Math.PI) { a.vuelta = null; a.nombre = a.nombre[1] + a.nombre[0]; a.R = RECORRIDOS[a.nombre]; a.s = 0; }
    }
    // ---------- chocado: deja el recorrido, patina con su peso, para con las balizas y después vuelve al camino ----------
    const CQ = HP.choques, cajaA = (a) => ({ x: a.x, z: a.z, h: Math.atan2(a.tx, a.tz), hl: a.T.largo / 2, ha: a.T.ancho / 2 });
    function cuerpoAuto(a) { const m = CQ.masa(a.tipo), s = a.suelto; return { x: a.x, z: a.z, vx: s ? s.vx : a.tx * a.v, vz: s ? s.vz : a.tz * a.v, w: s ? s.w : 0, m, I: CQ.inercia(m, a.T.largo, a.T.ancho) }; }
    function soltarAuto(a, B) {
      if (!a.suelto) a.suelto = { h: Math.atan2(a.tx, a.tz), quieto: 0, sp: 0, spv: 0, sr: 0, srv: 0 }; const s = a.suelto, fx = Math.sin(s.h), fz = Math.cos(s.h), dx = B.vx - (s.vx == null ? a.tx * a.v : s.vx), dz = B.vz - (s.vz == null ? a.tz * a.v : s.vz);
      s.vx = B.vx; s.vz = B.vz; s.w = B.w; s.quieto = 0; s.vuelve = null; a.vuelta = null; s.spv += (dx * fx + dz * fz) * 0.2; s.srv += (-dx * fz + dz * fx) * 0.2; a.v = 0;
    }
    function abollarAuto(a, x, z, dx, dz, f) {
      if (!a.mats) { const de = (n) => a.cuerpo.children.find((o) => o.name === n), pi = de('auto_pintura'), vi = de('auto_vidrio'); if (!pi) return; if (vi) vi.material = vi.material.clone(); a.mats = { pintura: pi.material, cristal: vi && vi.material }; a.caja = { x: a.T.ancho / 2, z0: a.T.largo / 2, z1: a.T.largo / 2 }; }
      CQ.abollar(a, x, a.g.position.y + 0.7, z, dx, dz, f);
    }
    function moverSuelto(a, dt) {
      const s = a.suelto; let fx = Math.sin(s.h), fz = Math.cos(s.h);
      if (s.vuelve) { // una curva suave desde donde quedó hasta su carril
        const q = s.vuelve; q.t = Math.min(1, q.t + dt / q.dur); const t = q.t * q.t * (3 - 2 * q.t), u = 1 - t, l = q.l, P = (k) => u * u * u * q.a[k] + 3 * u * u * t * (q.a[k] + q.da[k] * l) + 3 * u * t * t * (q.b[k] - q.db[k] * l) + t * t * t * q.b[k];
        const nx = P(0), nz = P(1), v = Math.hypot(nx - a.x, nz - a.z); if (v > 1e-4) { const h = Math.atan2(nx - a.x, nz - a.z); let d = h - s.h; d = Math.atan2(Math.sin(d), Math.cos(d)); s.h += d * Math.min(1, dt * 7); }
        a.x = nx; a.z = nz; a.giro += v / (a.radio || 0.35); if (q.t >= 1) { a.suelto = null; a.R = q.R; a.nombre = q.nombre; a.s = q.s; a.v = 1.5; a.cuerpo.rotation.z = 0; colocarAuto(a, 0); return; }
      } else {
        let vf = s.vx * fx + s.vz * fz, vl = -s.vx * fz + s.vz * fx; vf -= Math.sign(vf) * Math.min(Math.abs(vf), 4.6 * dt); vl -= Math.sign(vl) * Math.min(Math.abs(vl), 10 * dt); // frenado a fondo: patina de costado con más roce
        s.vx = fx * vf - fz * vl; s.vz = fz * vf + fx * vl; s.h += s.w * dt; s.w *= Math.exp(-2.2 * dt); s.w -= Math.sign(s.w) * Math.min(Math.abs(s.w), 1.4 * dt); a.x += s.vx * dt; a.z += s.vz * dt; a.giro += vf * dt * 0.4 / (a.radio || 0.35);
        const p = new THREE.Vector3(); fx = Math.sin(s.h); fz = Math.cos(s.h); a.tx = fx; a.tz = fz;
        for (const l of [1.25, -1.25]) { const cx = a.x + fx * l, cz = a.z + fz * l; p.set(cx, 0, cz); if (C.resolver(p, 0.92, a.g.position.y + 0.3)) { const ex = p.x - cx, ez = p.z - cz, d = Math.hypot(ex, ez); if (d < 1e-5) continue; const B = cuerpoAuto(a), f = CQ.impulso(B, null, cx - ex / d * 0.92, cz - ez / d * 0.92, ex / d, ez / d); a.x += ex; a.z += ez; if (f > 0.5) soltarAuto(a, B); if (f > 3.5) { CQ.efectos(cx - ex / d * 0.92, a.g.position.y + 0.65, cz - ez / d * 0.92, ex / d, ez / d, f, false); abollarAuto(a, cx - ex / d * 0.92, cz - ez / d * 0.92, ex / d, ez / d, f); } } }
        for (const b of autos) if (b !== a && Math.hypot(a.x - b.x, a.z - b.z) < 6) for (const l of [1.25, -1.25]) { const q = CQ.circuloCaja(a.x + fx * l, a.z + fz * l, 0.85, cajaA(b)); if (!q) continue; const A = cuerpoAuto(a), B = cuerpoAuto(b), f = CQ.impulso(A, B, q.x, q.z, q.nx, q.nz); a.x += q.nx * q.hondo; a.z += q.nz * q.hondo; if (f > 0.5) { soltarAuto(a, A); if (f > 2.5 || b.suelto) soltarAuto(b, B); } if (f > 3.5) { CQ.efectos(q.x, a.g.position.y + 0.65, q.z, q.nx, q.nz, f, false); abollarAuto(a, q.x, q.z, q.nx, q.nz, f); abollarAuto(b, q.x, q.z, -q.nx, -q.nz, f); } } // choque en cadena
        if (Math.hypot(s.vx, s.vz) < 0.25 && Math.abs(s.w) < 0.1) s.quieto += dt;
        const lejos = Math.hypot(jugador.pos.x - a.x, jugador.pos.z - a.z);
        if (s.quieto > 5 && (lejos > 5 || s.quieto > 12)) { // vuelve por la mano que le queda más derecha
          const k = en(a.R, a.s), atras = k.tx * fx + k.tz * fz < 0, nombre = atras ? a.nombre[1] + a.nombre[0] : a.nombre, R = RECORRIDOS[nombre]; let m = 0, dm = 1e9; R.pts.forEach((o, i) => { const d = Math.hypot(o.x - a.x, o.z - a.z); if (d < dm) { dm = d; m = i; } });
          const ss = Math.min(R.L - 1, R.pts[m].s + 9 + dm), b = en(R, ss), d = Math.hypot(b.x - a.x, b.z - a.z); s.vuelve = { t: 0, dur: Math.max(2.2, d / 2.6), l: d * 0.38, a: [a.x, a.z], da: [fx, fz], b: [b.x, b.z], db: [b.tx, b.tz], R, nombre, s: ss };
        }
      }
      fx = Math.sin(s.h); fz = Math.cos(s.h); a.tx = fx; a.tz = fz; const L = a.T.largo * 0.32, yF = M.alturaEn(a.x + fx * L, a.z + fz * L), yA = M.alturaEn(a.x - fx * L, a.z - fz * L);
      const h = Math.min(dt, 0.034); s.spv += (-90 * s.sp - 9 * s.spv) * h; s.sp = Math.max(-0.17, Math.min(0.17, s.sp + s.spv * h)); s.srv += (-80 * s.sr - 8 * s.srv) * h; s.sr = Math.max(-0.17, Math.min(0.17, s.sr + s.srv * h));
      a.g.position.set(a.x, (yF + yA) / 2, a.z); a.g.rotation.set(0, s.h + Math.PI, 0); a.cuerpo.rotation.x = Math.atan2(yF - yA, 2 * L) + s.sp; a.cuerpo.rotation.z = s.sr; for (const r of a.ruedas) r.rotation.x = -a.giro;
      a.frena = !s.vuelve; a.baliza = (a.baliza || 0) + dt;
    }
    const enCruce = (x, z, m = 6) => CENTROS.some((c) => Math.abs(x - c.x) < m && Math.abs(z - c.z) < m);
    function actualizarAuto(a, dt, lejos) {
      const R = a.R;
      // velocidad que permite la curva de adelante y el lugar
      const p = en(R, a.s), q = en(R, a.s + 10), ang = Math.acos(Math.max(-1, Math.min(1, p.tx * q.tx + p.tz * q.tz)));
      const enPueblo = M.pesoPueblo(p.x, p.z) > 0.9;
      let vObj = Math.min(enPueblo ? 9 : 13, Math.max(3.5, 13 * (1 - ang / 1.4)));
      let frenarEn = Infinity;
      // semáforos
      for (const c of R.cruces) {
        const d = c.s - 7.5 - a.s;
        if (d > -0.5 && d < 30) { const luz = sem.estado[c.eje]; if (luz === 'rojo' || (luz === 'amarillo' && d > 5)) frenarEn = Math.min(frenarEn, Math.max(0, d)); }
      }
      // el auto de adelante (y no entrar a un cruce ocupado por otro que cruza)
      for (const b of autos) {
        if (b === a) continue;
        const rx = b.x - a.x, rz = b.z - a.z, adel = rx * a.tx + rz * a.tz, lat = Math.abs(rx * a.tz - rz * a.tx);
        if (adel > 0 && adel < 24 && lat < 2.4 && (b.suelto || b.tx * a.tx + b.tz * a.tz > -0.2)) frenarEn = Math.min(frenarEn, adel - (a.T.largo + b.T.largo) / 2 - 2.2);
        if (enCruce(b.x, b.z) && !enCruce(a.x, a.z) && adel > 0 && adel < 16 && b.tx * a.tx + b.tz * a.tz < 0.5) frenarEn = Math.min(frenarEn, adel - 9);
      }
      // la gente que cruza o camina por la calle
      for (const o of gente) {
        const rx = o.x - a.x, rz = o.z - a.z, adel = rx * a.tx + rz * a.tz, lat = Math.abs(rx * a.tz - rz * a.tx);
        if (adel > 0 && adel < 18 && lat < 2.3) frenarEn = Math.min(frenarEn, adel - a.T.largo / 2 - 2);
      }
      // lo que ponen las misiones (el auto negro)
      for (const o of (HP.obstaculosTrafico || [])) {
        if (o.tx != null && o.tx * a.tx + o.tz * a.tz < -0.3) continue; // viene de frente
        const rx = o.x - a.x, rz = o.z - a.z, adel = rx * a.tx + rz * a.tz, lat = Math.abs(rx * a.tz - rz * a.tx);
        if (adel > 0 && adel < 18 && lat < 2.4) frenarEn = Math.min(frenarEn, adel - a.T.largo / 2 - 3);
      }
      // lo que dejaste estacionado en la calle (frena; si no se mueve en un rato, pasa igual)
      if ((a.tTapado || 0) < 9) for (const o of vehiculos ? vehiculos.lista : []) {
        if (o.oculto || o === vehiculos.conduciendo) continue;
        const rx = o.x - a.x, rz = o.z - a.z, adel = rx * a.tx + rz * a.tz, lat = Math.abs(rx * a.tz - rz * a.tx);
        if (adel > 0 && adel < 14 && lat < 1.7) { frenarEn = Math.min(frenarEn, adel - a.T.largo / 2 - 2.6); a.tTapado = (a.tTapado || 0) + dt; }
      }
      // la persona (a pie o manejando)
      const pv = vehiculos && vehiculos.conduciendo, jx = pv ? pv.x : jugador.pos.x, jz = pv ? pv.z : jugador.pos.z;
      { const rx = jx - a.x, rz = jz - a.z, adel = rx * a.tx + rz * a.tz, lat = Math.abs(rx * a.tz - rz * a.tx);
        if (adel > 0 && adel < 16 && lat < (pv ? 2.6 : 1.9)) { frenarEn = Math.min(frenarEn, adel - (pv ? 6 : 4)); if (a.v < 0.5) a.tQuieto += dt; } else a.tQuieto = 0; }
      if (a.tQuieto > 1.6 && (a.tBocina -= dt) <= 0) { a.tBocina = 3.5; if (!lejos && HP.sonido && HP.sonido.bocina) HP.sonido.bocina(Math.max(0, 1 - Math.hypot(jx - a.x, jz - a.z) / 40)); }
      if (frenarEn < Infinity) vObj = Math.min(vObj, Math.sqrt(2 * 5 * Math.max(0, frenarEn)));
      if (a.tTapado > 0 && a.v > 3) a.tTapado = Math.max(0, a.tTapado - dt * 2);
      const antes = a.v;
      a.v += Math.max(-8 * dt, Math.min(2.6 * dt, vObj - a.v)); if (a.v < 0.05 && vObj < 0.05) a.v = 0;
      a.frena = a.v < antes - 0.01 || (a.v < 0.2 && vObj < 0.3);
      a.s += a.v * dt;
      colocarAuto(a, dt);
    }
    // estacionados: en la calle Las Huellas y en la estación de servicio
    const ESTACIONADOS = [[CA.x - 2.9, -66, 0], [CA.x - 2.9, -75, 0], [CA.x + 2.9, -26, Math.PI], [CA.x + 2.9, -17, Math.PI], [CA.x - 2.9, -20, 0], [21, -32.5, Math.PI / 2], [CB.x + 2.9, -70, Math.PI]];
    for (const [x, z, r] of ESTACIONADOS) {
      const tipo = ['sedan', 'hatch', 'familiar', 'furgon'][Math.floor(Math.random() * 4)];
      const color = COLORES_AUTO[colorI++ % COLORES_AUTO.length];
      // son autos de verdad: te podés subir a cualquiera (vehiculos.js)
      if (HP.vestirAuto && vehiculos && vehiculos.agregar) { vehiculos.agregar({ id: 'pueblo' + ESTACIONADOS.findIndex((e) => e[0] === x && e[1] === z), tipo, color, x, z, h: r - Math.PI }); continue; }
      const a = crearAuto(tipo, color);
      a.g.position.set(x, M.alturaEn(x, z), z); a.g.rotation.y = r; escena.add(a.g);
      C.caja(x, z, Math.abs(Math.sin(r)) > 0.5 ? a.T.largo : a.T.ancho, Math.abs(Math.sin(r)) > 0.5 ? a.T.ancho : a.T.largo, 0, 1.6);
    }

    // =====================================================================
    // peatones
    // =====================================================================
    const PIEL = [[0.49, 0.33, 0.19], [0.62, 0.45, 0.32], [0.35, 0.22, 0.12], [0.72, 0.55, 0.42]];
    const ROPA = [[0.55, 0.08, 0.06], [0.1, 0.25, 0.55], [0.12, 0.4, 0.2], [0.75, 0.6, 0.15], [0.3, 0.3, 0.32], [0.55, 0.25, 0.5], [0.85, 0.85, 0.82], [0.1, 0.1, 0.12]];
    const PANT = [[0.05, 0.05, 0.08], [0.15, 0.2, 0.35], [0.3, 0.22, 0.14], [0.35, 0.35, 0.36]];
    const azar = (l) => l[Math.floor(Math.random() * l.length)];
    // la red de veredas: las esquinas de cada manzana (en el medio de la vereda)
    const nodos = [], VER = 0.95; // cerca del cordón: así no atraviesan los árboles ni los tachos
    for (const [x0, z0, x1, z1] of P.manzanas) {
      const base = nodos.length;
      for (const [x, z] of [[x0 + VER, z0 + VER], [x1 - VER, z0 + VER], [x1 - VER, z1 - VER], [x0 + VER, z1 - VER]]) nodos.push({ x, z, vec: [] });
      for (let k = 0; k < 4; k++) { const a = base + k, b = base + (k + 1) % 4; nodos[a].vec.push({ n: b, cruza: false }); nodos[b].vec.push({ n: a, cruza: false }); }
    }
    for (let i = 0; i < nodos.length; i++) for (let j = 0; j < nodos.length; j++) {
      if (i === j) continue; const a = nodos[i], b = nodos[j], dx = Math.abs(a.x - b.x), dz = Math.abs(a.z - b.z);
      if ((dx < 0.6 && dz > 3 && dz < 13) || (dz < 0.6 && dx > 3 && dx < 13)) if (!a.vec.some((v) => v.n === j)) a.vec.push({ n: j, cruza: true });
    }
    const gente = [], MAX_GENTE = tactil ? 6 : 12;
    let cargandoGente = 0;
    let animMichelle = null;
    const cargarAnimMichelle = () => animMichelle || (animMichelle = HP.cargarJSON('ANIM_MICHELLE', '../modelos/michelle_animaciones.json'));
    // Michelle (Mixamo): sus clips vienen convertidos a su esqueleto; la cadera, relativa a su altura
    async function armarMichelle(o) {
      const [gltf, AN] = await Promise.all([HP.cargarGLB('MICHELLE_GLB', '../modelos/michelle.glb'), cargarAnimMichelle()]);
      const m = gltf.scene, huesos = {};
      m.traverse((n) => {
        if (n.isBone) huesos[n.name.replace(/^mixamorig[_:]?/, '')] = n;
        if (!n.isMesh) return; n.castShadow = true; n.frustumCulled = false;
        for (const mt of [].concat(n.material)) { mt.metalness = 0; mt.roughness = Math.max(0.6, mt.roughness || 0.6); mt.envMapIntensity = 0.6; }
      });
      // la altura se mide por el esqueleto (la caja de la malla viene en otra escala que los huesos)
      m.updateMatrixWorld(true);
      const yDe = (b) => { const v = new THREE.Vector3(); b.getWorldPosition(v); return v.y; };
      const pie = Math.min(yDe(huesos.LeftFoot), yDe(huesos.RightFoot)), cab = yDe(huesos.Head);
      const alto = (cab - pie) * 1.13, esc = (1.6 + Math.random() * 0.12) / alto;
      m.scale.multiplyScalar(esc); m.updateMatrixWorld(true);
      m.position.y += -Math.min(yDe(huesos.LeftFoot), yDe(huesos.RightFoot)) + 0.09; // el tobillo, apenas sobre el piso
      o.g.add(m); o.huesos = huesos;
      o.mixer = new THREE.AnimationMixer(m);
      for (const [nombre, d] of Object.entries(AN)) {
        const pistas = [];
        for (const pt of d.p) {
          const hb = huesos[pt.n.split('.')[0].replace(/^mixamorig_/, '')]; if (!hb) continue;
          if (/\.posRel$/.test(pt.n)) { const r0 = hb.position, v = []; for (let i = 0; i < pt.v.length; i += 3) v.push(r0.x, r0.y * (1 + pt.v[i + 1]), r0.z); pistas.push(new THREE.VectorKeyframeTrack(hb.name + '.position', pt.t, Float32Array.from(v))); }
          else pistas.push(new THREE.QuaternionKeyframeTrack(hb.name + '.quaternion', pt.t, Float32Array.from(pt.v)));
        }
        o.acc[nombre] = o.mixer.clipAction(new THREE.AnimationClip(nombre, d.d, pistas));
      }
      o.velPaso = 1.85 * esc * alto / 1.66; o.tipo = 'michelle'; // a esta velocidad sus pies no patinan (medido)
    }
    // ---- cada uno camina a su manera ----
    // v: velocidad · torso: cuánto se agacha · brazos: cuánto los deja quietos (0 = los mueve normal) · y lo que lleva
    const ANDARES = {
      normal: { n: 5, v: [1.25, 1.55] }, apurado: { n: 2, v: [1.75, 2.1], torso: 0.1, codo: 0.75 }, paseo: { n: 3, v: [0.95, 1.15], brazos: 0.35 },
      mayor: { n: 2, v: [0.7, 0.88], torso: 0.46, atras: true, brazos: 0.9 }, celular: { n: 3, v: [0.9, 1.15], celular: true, cabeza: 0.42 },
      bolsa: { n: 2, v: [1.1, 1.35], bolsa: true, lado: 0.05 }, bolsillos: { n: 3, v: [1.05, 1.4], bolsillos: true, brazos: 0.92, torso: 0.05 },
    };
    const mazo = []; let iMazo = 0; for (const [k, a] of Object.entries(ANDARES)) for (let i = 0; i < a.n; i++) mazo.push(k);
    for (let i = mazo.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [mazo[i], mazo[j]] = [mazo[j], mazo[i]]; }
    const geoCel = new THREE.BoxGeometry(0.075, 0.15, 0.012), matCel = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.25, emissive: 0x9fc4ff, emissiveIntensity: 0.12 });
    const geoBolsa = new THREE.CylinderGeometry(0.1, 0.13, 0.3, 10, 1), BOLSAS = [0xd9d2c0, 0xc9643c, 0x4f7a5b, 0x9a7b4f].map((c) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c).convertSRGBToLinear(), roughness: 0.9 }));
    geoBolsa.scale(1, 1, 0.6);
    function vestirAndar(o) { o.andar = mazo[iMazo++ % mazo.length]; const A = ANDARES[o.andar]; o.v = A.v[0] + Math.random() * (A.v[1] - A.v[0]); o.semilla = Math.random() * 100; o.va = 0; }
    function huesosDe(o) {
      const h = o.huesos || {}, uno = (...l) => { for (const n of l) if (h[n]) return h[n]; return null; };
      o.H = { torso: uno('Spine1', 'Torso', 'Abdomen'), cuello: uno('Neck'), bD: uno('RightArm', 'UpperArmR'), bI: uno('LeftArm', 'UpperArmL'), cD: uno('RightForeArm', 'LowerArmR'), cI: uno('LeftForeArm', 'LowerArmL'), mD: uno('RightHand', 'WristR') };
      o.tocados = Object.values(o.H).filter(Boolean).map((b) => ({ b, q: b.quaternion.clone() })); o.quietos = [o.H.bD, o.H.bI, o.H.cD, o.H.cI].map((b) => b && b.quaternion.clone());
      const A = ANDARES[o.andar] || {};
      if (A.celular || A.bolsa) { o.cosa = new THREE.Mesh(A.celular ? geoCel : geoBolsa, A.celular ? matCel : azar(BOLSAS)); o.cosa.castShadow = !!A.bolsa; o.g.add(o.cosa); }
    }
    const qMu = new THREE.Quaternion(), qPa = new THREE.Quaternion(), qGi = new THREE.Quaternion(), EJE_Y = new THREE.Vector3(0, 1, 0), derP = new THREE.Vector3(), adeP = new THREE.Vector3(), vMano = new THREE.Vector3(), vCodo = new THREE.Vector3();
    const girarH = (b, eje, a) => { if (!b || !a) return; b.getWorldQuaternion(qMu); b.parent.getWorldQuaternion(qPa); qGi.setFromAxisAngle(eje, a); qMu.premultiply(qGi); b.quaternion.copy(qPa.invert().multiply(qMu)); b.updateMatrixWorld(true); };
    // encima de la animación: la postura, los brazos y lo que lleva cada uno
    function postura(o, dt) {
      const A = ANDARES[o.andar], H = o.H; if (!A || !H || !H.torso) return;
      for (const q of o.tocados) q.q.copy(q.b.quaternion);
      const an = Math.min(1, (o.va || 0) / 0.8), t = (o.reloj = (o.reloj || o.semilla) + dt), Q = o.quietos;
      const aquietar = (k) => [H.bD, H.bI, H.cD, H.cI].forEach((b, i) => { if (b) b.quaternion.slerp(Q[i], k * an); });
      if (A.brazos) aquietar(A.brazos);
      if (A.bolsa) { if (H.bD) H.bD.quaternion.slerp(Q[0], 0.85 * an); if (H.cD) H.cD.quaternion.slerp(Q[2], 0.95 * an); }
      o.g.rotation.y = o.rumbo; o.g.updateMatrixWorld(true); derP.set(-Math.cos(o.rumbo), 0, Math.sin(o.rumbo)); adeP.set(Math.sin(o.rumbo), 0, Math.cos(o.rumbo));
      if (A.torso) { girarH(H.torso, derP, -A.torso * (0.5 + 0.5 * an)); girarH(H.cuello, derP, A.torso * 0.6); }
      if (A.lado) girarH(H.torso, adeP, A.lado);
      if (A.codo && an > 0.05) { girarH(H.cD, derP, A.codo * an); girarH(H.cI, derP, A.codo * an); }
      if (A.atras) { for (const [b, c, s] of [[H.bD, H.cD, 1], [H.bI, H.cI, -1]]) { girarH(b, derP, -0.62); girarH(b, adeP, s * 0.2); girarH(c, adeP, s * 1.15); } } // las manos juntas en la espalda
      if (A.bolsillos) { for (const [b, c, s] of [[H.bD, H.cD, 1], [H.bI, H.cI, -1]]) { girarH(b, derP, -0.3); girarH(b, adeP, s * 0.1); girarH(c, derP, 0.6); girarH(c, adeP, s * 0.38); } }
      if (A.celular) {
        const mira = o.guarda > 0 ? 0 : 1; o.guarda = (o.guarda || 0) - dt; if (o.guarda < -9) o.guarda = 3 + Math.random() * 5; // cada tanto lo baja
        o.sube = (o.sube == null ? 1 : o.sube) + (mira - (o.sube == null ? 1 : o.sube)) * Math.min(1, dt * 4); const k = o.sube;
        if (H.bD) H.bD.quaternion.slerp(Q[0], 0.9 * k * an); if (H.cD) H.cD.quaternion.slerp(Q[2], 0.9 * k * an); H.torso.updateMatrixWorld(true);
        girarH(H.bD, derP, 0.62 * k); girarH(H.cD, derP, 1.08 * k); girarH(H.cD, EJE_Y, 0.5 * k); girarH(H.cuello, derP, -A.cabeza * k);
      }
      // parado, no se queda duro: mira para los costados
      if (an < 0.3 && !A.celular) girarH(H.cuello, EJE_Y, (Math.sin(t * 0.7) * 0.6 + Math.sin(t * 0.31 + 2) * 0.5) * 0.45 * (1 - an));
      if (o.cosa && H.mD) {
        H.mD.getWorldPosition(vMano); if (H.cD) { H.cD.getWorldPosition(vCodo); vCodo.subVectors(vMano, vCodo).normalize(); }
        o.g.worldToLocal(vMano);
        if (A.celular) { o.cosa.position.copy(vMano).add(vCodo.applyAxisAngle(EJE_Y, -o.rumbo).multiplyScalar(0.09)); o.cosa.rotation.set(-0.75 * (o.sube || 0), 0, 0); o.cosa.position.y += 0.03; } else { o.cosa.position.set(vMano.x, vMano.y - 0.29, vMano.z); o.cosa.rotation.x = Math.sin(t * 5.2) * 0.12 * an; }
      }
    }
    function nuevaPersona(nodo) {
      cargandoGente++;
      const o = { g: new THREE.Group(), mixer: null, acc: {}, actual: null, desde: nodo, hacia: null, x: nodos[nodo].x, z: nodos[nodo].z, rumbo: 0, v: 1.2 + Math.random() * 0.45, estado: 'pensar', t: 0, cruza: false, listo: false };
      o.g.position.set(o.x, M.alturaEn(o.x, o.z), o.z); escena.add(o.g); gente.push(o);
      const ropa = { Red: azar(ROPA), LightBlue: azar(PANT), Beige: azar(ROPA), Skin: azar(PIEL), Brown: azar([[0.08, 0.05, 0.03], [0.25, 0.15, 0.06], [0.45, 0.4, 0.35], [0.1, 0.1, 0.1]]) };
      vestirAndar(o);
      const listo = () => { poner(o, 'Idle'); o.mixer.update(0.001); huesosDe(o); o.listo = true; cargandoGente--; };
      if (Math.random() < 0.45) { armarMichelle(o).then(listo).catch(() => { cargandoGente--; }); return o; }
      HP.cargarGLB('GRANJERO_GLB', '../modelos/granjero.glb').then((gltf) => {
        const m = gltf.scene; o.huesos = {};
        m.traverse((n) => { if (n.isBone) o.huesos[n.name] = n; if (!n.isMesh) return; n.castShadow = true; if (n.isSkinnedMesh) n.frustumCulled = false; n.material = (Array.isArray(n.material) ? n.material : [n.material]).map((mt) => { const c = mt.clone(); c.metalness = 0; c.roughness = Math.max(c.roughness, 0.75); if (ropa[mt.name]) c.color.setRGB(...ropa[mt.name]); return c; }); if (n.material.length === 1) n.material = n.material[0]; });
        HP.juntarPersona(m); const talle = 0.9 + Math.random() * 0.15; m.scale.setScalar(talle); o.g.add(m);
        o.mixer = new THREE.AnimationMixer(m);
        for (const nombre of ['Idle', 'Walk', 'Run']) { const c = gltf.animations.find((a) => a.name === nombre); if (c) o.acc[nombre] = o.mixer.clipAction(c); }
        o.velPaso = 1.35 * talle;
        listo();
      }).catch(() => { cargandoGente--; });
      return o;
    }
    function poner(o, nombre) { const a = o.acc[nombre] || o.acc.Idle; if (!a || a === o.actual) return; a.reset().play(); if (o.semilla != null) a.time = Math.random() * a.getClip().duration; if (o.actual) o.actual.crossFadeTo(a, 0.35, false); o.actual = a; } // (cada uno arranca en otro momento del paso)
    // ¿se puede cruzar de a hasta b? sin autos cerca y, en los cruces con semáforo, con rojo para los autos
    function sePuedeCruzar(a, b) {
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      for (const c of autos) if (Math.hypot(c.x - mx, c.z - mz) < 16 && c.v > 0.5) return false;
      const cerca = CENTROS.find((c) => Math.hypot(c.x - mx, c.z - mz) < 12);
      if (cerca) { const ejeCalle = Math.abs(a.x - b.x) < 1 ? 'x' : 'z'; if (sem.estado[ejeCalle] !== 'rojo') return false; }
      return true;
    }
    function actualizarPersona(o, dt, cerca) {
      o.t -= dt;
      const pv = vehiculos && vehiculos.conduciendo, jx = pv ? pv.x : jugador.pos.x, jz = pv ? pv.z : jugador.pos.z;
      const dj = Math.hypot(jx - o.x, jz - o.z), vj = pv ? Math.abs(pv.v || 0) : Math.hypot(jugador.vel.x, jugador.vel.z);
      // reacciones: si venís con el auto rápido se corre; si pasás corriendo al lado, te mira
      if (o.estado !== 'esquiva' && pv && dj < 7 && vj > 3) { o.estado = 'esquiva'; o.t = 1.1; const ux = (o.x - jx) / (dj || 1), uz = (o.z - jz) / (dj || 1); o.ex = ux; o.ez = uz; }
      else if (o.estado !== 'esquiva' && o.estado !== 'mira' && !pv && dj < 2.2 && vj > 4.5) { o.estado = 'mira'; o.t = 1.6; o.mirar = Math.atan2(jx - o.x, jz - o.z); }
      let mover = 0, dirX = 0, dirZ = 0;
      if (o.estado === 'esquiva') { mover = 3.2; dirX = o.ex; dirZ = o.ez; if (o.t <= 0) { o.estado = 'pensar'; o.desde = masCercano(o.x, o.z); } }
      else if (o.estado === 'mira' || o.estado === 'vidriera') { if (o.mirar != null) o.rumbo += angulo(o.mirar - o.rumbo) * Math.min(1, dt * 4); if (o.t <= 0) o.estado = o.hacia != null ? 'camina' : 'pensar'; }
      else if (o.estado === 'pensar') {
        const n = nodos[o.desde], ops = n.vec.filter((v) => v.n !== o.vino);
        const elegido = azar(ops.length ? ops : n.vec);
        o.hacia = elegido.n; o.cruza = elegido.cruza; o.vino = o.desde; o.estado = o.cruza ? 'espera' : 'camina';
      } else if (o.estado === 'espera') {
        if (sePuedeCruzar(nodos[o.desde], nodos[o.hacia])) o.estado = 'camina';
        else { const b = nodos[o.hacia]; o.mirar = Math.atan2(b.x - o.x, b.z - o.z); o.rumbo += angulo(o.mirar - o.rumbo) * Math.min(1, dt * 3); }
      }
      if (o.estado === 'camina') {
        const b = nodos[o.hacia], dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz);
        if (d < 0.3) { o.desde = o.hacia; o.hacia = null; o.estado = 'pensar'; }
        else {
          mover = o.cruza ? o.v * 1.25 : o.v; dirX = dx / d; dirZ = dz / d;
          // a veces se para a mirar una vidriera (de cara a la manzana)
          if (!o.cruza && Math.random() < dt * 0.04) { o.estado = 'vidriera'; o.t = 2.5 + Math.random() * 4; o.mirar = o.rumbo + (Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2); mover = 0; }
        }
      }
      if (mover > 0) { // arranca de a poco
        mover = o.va = Math.min(mover, (o.va || 0) + dt * (o.estado === 'esquiva' ? 9 : 2.6));
        o.x += dirX * mover * dt; o.z += dirZ * mover * dt;
        // no pisar a la persona
        const ex = o.x - jugador.pos.x, ez = o.z - jugador.pos.z, de = Math.hypot(ex, ez);
        if (!pv && de < 0.7 && de > 1e-3) { o.x = jugador.pos.x + ex / de * 0.7; o.z = jugador.pos.z + ez / de * 0.7; }
        o.rumbo += angulo(Math.atan2(dirX, dirZ) - o.rumbo) * Math.min(1, dt * 8);
      }
      if (mover <= 0) o.va = Math.max(0, (o.va || 0) - dt * 4);
      if (cerca && o.listo) {
        if (mover > 2.5) poner(o, 'Run'); else if (mover > 0.1) poner(o, 'Walk'); else poner(o, 'Idle');
        if (o.acc.Walk) o.acc.Walk.timeScale = Math.max(0.3, mover / (o.velPaso || 1.35)); if (o.acc.Run) o.acc.Run.timeScale = Math.max(0.6, mover / 3.2);
        if (o.tocados) for (const q of o.tocados) q.b.quaternion.copy(q.q);
        o.mixer.update(dt); if (o.H && dj < 45) postura(o, dt);
        // la cabeza gira hacia vos si estás cerca y adelante
        const cabeza = o.huesos && (o.huesos.Head || o.huesos.mixamorigHead);
        if (cabeza) {
          let quiere = 0;
          if (dj < 5 && !pv) { const a = Math.atan2(jx - o.x, jz - o.z) - o.rumbo, rel = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(rel) < 1.6) quiere = Math.max(-1, Math.min(1, rel)); }
          o.mira = (o.mira || 0) + (quiere - (o.mira || 0)) * Math.min(1, dt * 4);
          if (Math.abs(o.mira) > 0.003) cabeza.rotateY(o.mira * 0.85);
        }
      }
      o.g.position.set(o.x, M.alturaEn(o.x, o.z), o.z); o.g.rotation.y = o.rumbo;
    }
    const angulo = (d) => Math.atan2(Math.sin(d), Math.cos(d));
    function masCercano(x, z) { let m = 0, dm = Infinity; nodos.forEach((n, i) => { const d = Math.hypot(n.x - x, n.z - z); if (d < dm) { dm = d; m = i; } }); return m; }

    // =====================================================================
    // palomas en la plaza: picotean y salen volando si te acercás
    // =====================================================================
    const PZ = { x0: P.plaza[0] + 1, z0: P.plaza[1] + 1, x1: P.plaza[2] - 1, z1: P.plaza[3] - 1 };
    const geoPal = new THREE.SphereGeometry(0.13, 8, 6); geoPal.scale(1, 0.85, 1.5);
    const cab = new THREE.SphereGeometry(0.07, 6, 5); cab.translate(0, 0.09, -0.16);
    const geoPaloma = (() => { const a = geoPal.toNonIndexed(), b = cab.toNonIndexed(); const pos = new Float32Array(a.attributes.position.count * 3 + b.attributes.position.count * 3); pos.set(a.attributes.position.array); pos.set(b.attributes.position.array, a.attributes.position.array.length); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; })();
    const N_PAL = 14;
    const palomas = new THREE.InstancedMesh(geoPaloma, new THREE.MeshStandardMaterial({ color: 0x8d9099, roughness: 0.8 }), N_PAL); palomas.castShadow = true; escena.add(palomas);
    const pal = [];
    const lugarPal = () => { let x, z; do { x = PZ.x0 + Math.random() * (PZ.x1 - PZ.x0); z = PZ.z0 + Math.random() * (PZ.z1 - PZ.z0); } while (Math.hypot(x - (P.plaza[0] + P.plaza[2]) / 2, z - (P.plaza[1] + P.plaza[3]) / 2) < 4.2); return [x, z]; };
    for (let i = 0; i < N_PAL; i++) { const [x, z] = lugarPal(); pal.push({ x, z, y: 0, h: Math.random() * 6, vuela: 0, vx: 0, vz: 0, fase: Math.random() * 6 }); }
    const mP = new THREE.Matrix4(), qP = new THREE.Quaternion(), eP = new THREE.Euler(), vP = new THREE.Vector3(), sP = new THREE.Vector3(1, 1, 1);
    function actualizarPalomas(dt) {
      for (let i = 0; i < N_PAL; i++) {
        const p = pal[i], dj = Math.hypot(jugador.pos.x - p.x, jugador.pos.z - p.z);
        if (!p.vuela && dj < 3.5) { p.vuela = 6 + Math.random() * 4; const a = Math.atan2(p.x - jugador.pos.x, p.z - jugador.pos.z) + (Math.random() - 0.5); p.vx = Math.sin(a) * 4; p.vz = Math.cos(a) * 4; p.h = a; if (i === 0 && HP.sonido && HP.sonido.aleteo) HP.sonido.aleteo(); }
        let suelo = M.alturaEn(p.x, p.z), y;
        if (p.vuela) {
          p.vuela -= dt;
          if (p.vuela > 2) { p.y += dt * 3.2; p.x += p.vx * dt; p.z += p.vz * dt; }
          else { // vuelve a bajar en otro lugar de la plaza
            if (!p.destino) p.destino = lugarPal();
            const dx = p.destino[0] - p.x, dz = p.destino[1] - p.z, d = Math.hypot(dx, dz) || 1;
            p.x += dx / d * Math.min(d, 5 * dt); p.z += dz / d * Math.min(d, 5 * dt); p.h = Math.atan2(dx, dz);
            p.y = Math.max(0, p.y - dt * (p.y / Math.max(0.3, p.vuela)));
            if (p.vuela <= 0) { p.vuela = 0; p.y = 0; p.destino = null; }
          }
          y = suelo + 0.13 + p.y;
        } else {
          // camina un poquito y picotea
          p.fase += dt; if (Math.random() < dt * 0.5) p.h += (Math.random() - 0.5) * 2;
          p.x = Math.max(PZ.x0, Math.min(PZ.x1, p.x + Math.sin(p.h) * 0.15 * dt)); p.z = Math.max(PZ.z0, Math.min(PZ.z1, p.z + Math.cos(p.h) * 0.15 * dt));
          y = suelo + 0.13;
        }
        const pico = p.vuela ? 0 : Math.max(0, Math.sin(p.fase * 5)) * 0.5;
        eP.set(pico, p.h + Math.PI, 0); qP.setFromEuler(eP); mP.compose(vP.set(p.x, y, p.z), qP, sP); palomas.setMatrixAt(i, mP);
      }
      palomas.instanceMatrix.needsUpdate = true;
    }

    // =====================================================================
    // cada cuadro
    // =====================================================================
    let tSpawn = 0, tGente = 0, primera = true;
    function actualizar(dt) {
      const dP = Math.hypot(jugador.pos.x - P.x, jugador.pos.z - P.z), activo = dP < 320;
      for (const a of autos) a.g.visible = activo;
      for (const o of gente) o.g.visible = activo && Math.hypot(jugador.pos.x - o.x, jugador.pos.z - o.z) < 150;
      palomas.visible = dP < 160;
      if (!activo) return;
      const dn = HP.diaNoche, dia = dn ? dn.dia : 1, noche = 1 - dia;
      // cuántos: menos de noche
      const quiereAutos = Math.round(MAX_AUTOS * (0.3 + 0.7 * dia)), quiereGente = Math.round(MAX_GENTE * (0.25 + 0.75 * dia));
      // al llegar por primera vez cerca del pueblo, repartirlos a lo largo de los recorridos
      if (primera) {
        primera = false;
        for (let i = 0; i < quiereAutos; i++) { const nom = NOMBRES[i % NOMBRES.length], R = RECORRIDOS[nom]; nuevoAuto(nom, 20 + ((i * 37) % Math.max(30, R.L - 60))); }
        for (let i = 0; i < Math.min(3, quiereGente); i++) nuevaPersona(Math.floor(Math.random() * nodos.length)); // el resto aparece de a una (cargar a todos juntos traba)
        // que no arranquen encimados
        for (let pasada = 0; pasada < 6; pasada++) for (const a of autos) for (const b of autos) if (a !== b && Math.hypot(a.x - b.x, a.z - b.z) < 12) { b.s = Math.min(b.R.L - 2, b.s + 14); colocarAuto(b, 0); }
      }
      // autos: aparecen en las puntas de los recorridos (lejos de vos) y se van por la otra punta
      if ((tGente -= dt) <= 0) {
        tGente = 1.2;
        if (gente.length < quiereGente && cargandoGente === 0) {
          const lejos = nodos.map((n, i) => [i, Math.hypot(n.x - jugador.pos.x, n.z - jugador.pos.z)]).filter(([, d]) => d > 35);
          if (lejos.length) nuevaPersona(azar(lejos)[0]);
        }
      }
      if ((tSpawn -= dt) <= 0) {
        tSpawn = 3 + Math.random() * 4;
        if (autos.length < quiereAutos) {
          const nom = azar(NOMBRES), R = RECORRIDOS[nom], p0 = R.pts[0];
          if (Math.hypot(jugador.pos.x - p0.x, jugador.pos.z - p0.z) > 50 && !autos.some((a) => Math.hypot(a.x - p0.x, a.z - p0.z) < 18)) nuevoAuto(nom, 0);
        }
      }
      for (let i = autos.length - 1; i >= 0; i--) {
        const a = autos[i], dj = Math.hypot(jugador.pos.x - a.x, jugador.pos.z - a.z);
        if (a.suelto) moverSuelto(a, dt); else if (a.vuelta) darVuelta(a, dt); else actualizarAuto(a, dt, dj > 120);
        // luces: faros de noche, pilotos al frenar
        a.faro.emissiveIntensity = 0.15 + noche * 3; a.piloto.emissiveIntensity = (a.frena ? 2.4 : 0.25) + noche * 0.8; if (a.suelto && !a.suelto.vuelve) a.piloto.emissiveIntensity = a.faro.emissiveIntensity = a.baliza % 0.8 < 0.4 ? 2.6 : 0.1; // balizas
        // se va: al final del recorrido y lejos tuyo (o sobran autos)
        if (!a.suelto && a.s >= a.R.L - 1 && (dj > 45 || autos.length > quiereAutos)) { escena.remove(a.g); autos.splice(i, 1); }
        else if (!a.suelto && a.s >= a.R.L - 1 && !a.vuelta) { const rx = -a.tz, rz = a.tx; a.vuelta = { t: 0, cx: a.x - rx * CARRIL, cz: a.z - rz * CARRIL, tx: a.tx, tz: a.tz, rx, rz }; } // estás cerca: pega la vuelta y se va por donde vino (antes quedaba tapando el camino)
        // no te atraviesa: si estás a pie adentro del auto, te empuja
        const pv = vehiculos && vehiculos.conduciendo;
        if (!pv && dj < 3) {
          const rx = jugador.pos.x - a.x, rz = jugador.pos.z - a.z, lon = rx * a.tx + rz * a.tz, lat = rx * a.tz - rz * a.tx;
          const hl = a.T.largo / 2 + 0.3, ha = a.T.ancho / 2 + 0.3;
          if (Math.abs(lon) < hl && Math.abs(lat) < ha) { const salir = ha - Math.abs(lat), salirL = hl - Math.abs(lon); if (salir < salirL) { const sg = Math.sign(lat) || 1; jugador.pos.x += a.tz * salir * sg; jugador.pos.z -= a.tx * salir * sg; } else { const sg = Math.sign(lon) || 1; jugador.pos.x += a.tx * salirL * sg; jugador.pos.z += a.tz * salirL * sg; } }
        }
        if (pv && dj < 7 && Math.abs(pv.y - a.g.position.y) < 1.5) for (const l of pv.moto ? [0.55, -0.55] : [1.25, -1.25]) { // choque con lo que manejás: los dos pesan y los dos se mueven (la moto pasa entre los autos)
          const q = CQ.circuloCaja(pv.x + Math.sin(pv.h) * l, pv.z + Math.cos(pv.h) * l, pv.moto ? 0.4 : 0.9, cajaA(a)); if (!q) continue;
          const A = vehiculos.cuerpoDe(pv), B = cuerpoAuto(a), rel = -((A.vx - B.vx) * q.nx + (A.vz - B.vz) * q.nz), dePunta = Math.abs(Math.sin(pv.h) * q.nx + Math.cos(pv.h) * q.nz), f = CQ.impulso(A, rel > 2.2 || a.suelto ? B : Object.assign(B, { m: 1e9, I: 1e9 }), q.x, q.z, q.nx, q.nz, pv.moto ? 0.12 : 0.35);
          pv.x += q.nx * q.hondo; pv.z += q.nz * q.hondo; if (!f) continue;
          if (pv.moto && dePunta > 0.55 && rel > 11) { vehiculos.caer(pv, rel); CQ.efectos(q.x, pv.y + 0.5, q.z, q.nx, q.nz, f, true); } else { vehiculos.deCuerpo(pv, A); if (pv.moto) pv.vl *= 0.3; vehiculos.sentir(pv, q.x, q.z, q.nx, q.nz, f); }
          if (rel > 2.2 || a.suelto) soltarAuto(a, B); if (f > 3.5) abollarAuto(a, q.x, q.z, -q.nx, -q.nz, f * (pv.moto ? 0.45 : 1));
        }
      }
      // gente: se van cuando sobran (de noche), lejos tuyo
      for (let i = gente.length - 1; i >= 0; i--) {
        const o = gente[i], dj = Math.hypot(jugador.pos.x - o.x, jugador.pos.z - o.z);
        if (gente.length > quiereGente && dj > 45 && o.listo) { escena.remove(o.g); gente.splice(i, 1); continue; }
        actualizarPersona(o, dt, dj < 70);
        // no te atraviesan
        if (dj < 0.65 && dj > 1e-3 && !(vehiculos && vehiculos.conduciendo)) { jugador.pos.x = o.x + (jugador.pos.x - o.x) / dj * 0.65; jugador.pos.z = o.z + (jugador.pos.z - o.z) / dj * 0.65; }
      }
      if (dP < 160) actualizarPalomas(dt);
    }
    const api = { actualizar, autos, gente, RECORRIDOS, nodos, palomas: pal, crearAuto, armarMichelle };
    HP.trafico = api;
    return api;
  };
})();
