// ============================================================
// Mundo abierto · construcciones (paso 5)
// ============================================================
// Casa de la pradera con la casita del perro, granja con granero, galpón,
// fardos y cercas, mirador en la cima de la colina, campamento abandonado en
// la zona de búsqueda y carteles en el camino. Todo hecho con geometría simple
// y las texturas de madera y cemento de Poly Haven; cada cosa tiene colisión.
(function () {
  const HP = window.HP = window.HP || {};

  HP.crearConstrucciones = function (escena, renderizador) {
    const M = HP.mundo, C = M.colisiones;
    const carga = new THREE.TextureLoader();
    const ruta = (n) => (window.TEX_VALLE && window.TEX_VALLE[n]) || (HP.nitida ? '../texturas-polyhaven/web/' + n.replace('.jpg', '.webp') : '../texturas-polyhaven/juego/' + n);
    // las copias (cada una con su repetición) reciben la imagen cuando termina de cargar
    const copias = { tablas: [], cemento: [] };
    const listo = (k) => (t) => { for (const c of copias[k]) { c.image = t.image; c.needsUpdate = true; } };
    const base = {
      tablas: carga.load(ruta('weathered_brown_planks_diff.jpg'), listo('tablas')),
      cemento: carga.load(ruta('concrete_floor_02_diff.jpg'), listo('cemento')),
    };
    for (const t of Object.values(base)) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = HP.finura || 4; }
    // material con la textura repetida según el tamaño (rx, ry repeticiones)
    const cache = new Map();
    function mat(tex, color, rx = 1, ry = 1, rough = 0.9) {
      const k = [tex, color, rx, ry].join('|');
      if (cache.has(k)) return cache.get(k);
      let map = null;
      if (tex) {
        map = base[tex].clone(); map.repeat.set(rx, ry);
        if (base[tex].image) map.needsUpdate = true; else copias[tex].push(map);
      }
      const m = new THREE.MeshStandardMaterial({ map, color, roughness: rough, metalness: 0, envMapIntensity: 0.5 });
      cache.set(k, m); return m;
    }
    // tejas, ladrillo, puerta… los mismos materiales de foto que las casas del pueblo (casas-datos.js)
    const fotos = new Map(), baja = HP.calidad && HP.calidad.nombre === 'baja';
    function matFoto(k, color = 0xffffff, rx = 1, ry = 1, relieve = 1) {
      const id = [k, color, rx, ry].join('|'); if (fotos.has(id)) return fotos.get(id);
      const tex = (n) => { const t = carga.load(HP.TEX_CASAS[n]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = HP.finura || 4; t.repeat.set(rx, ry); return t; };
      const map = tex(k); map.encoding = THREE.sRGBEncoding;
      const m = new THREE.MeshStandardMaterial({ map, color, roughness: 0.88, metalness: 0, envMapIntensity: 0.4 });
      if (!baja) { m.normalMap = tex(k + '_n'); m.normalScale.set(relieve, relieve); }
      fotos.set(id, m); return m;
    }
    const grupoTodo = new THREE.Group(); escena.add(grupoTodo);
    function caja(g, w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o;
    }
    // coloca un grupo en el mundo, apoyado en el terreno (el piso más bajo de las 4 esquinas)
    function colocar(g, x, z, giro, medio = 3) {
      let y = Infinity;
      for (const [a, b] of [[-medio, -medio], [medio, -medio], [-medio, medio], [medio, medio], [0, 0]]) y = Math.min(y, M.alturaEn(x + a, z + b));
      g.position.set(x, y, z); g.rotation.y = giro; grupoTodo.add(g); return g;
    }
    const mCaneta = new THREE.MeshStandardMaterial({ color: 0x8f959b, roughness: 0.45, metalness: 0.6, envMapIntensity: 0.6 });
    // techo a dos aguas: dos faldones de tablas + dos hastiales triangulares
    function techo(g, ancho, fondo, altoPared, altoTecho, color, tejas = false) {
      const mT = mat('tablas', color, ancho / 2, 2);
      const faldon = Math.hypot(ancho / 2 + 0.4, altoTecho), ang = Math.atan2(altoTecho, ancho / 2 + 0.4);
      const mMad = mat('tablas', 0x5a4030, 2, 0.2);
      for (const s of [-1, 1]) { // cenefas de madera en los bordes, canaleta y (si lleva) tejas
        const f = new THREE.Group(); f.rotation.y = s * Math.PI / 2; g.add(f); const corre = ancho / 2 + 0.4, ym = altoPared + altoTecho / 2;
        if (tejas) caja(f, fondo + 0.9, 0.1, faldon + 0.05, matFoto('tejas', 0xffffff, (fondo + 0.9) / 3.4, faldon / 3.4, 1.3), 0, ym + 0.1, corre / 2, ang);
        for (const e of [-1, 1]) caja(f, 0.07, 0.24, faldon + 0.06, mMad, e * (fondo / 2 + 0.44), ym + 0.02, corre / 2, ang);
        const cn = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, fondo + 0.9, 8), mCaneta); cn.rotation.z = Math.PI / 2; cn.position.set(0, altoPared - 0.02, corre + 0.06); cn.castShadow = true; f.add(cn);
      }
      if (tejas) { const cu = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, fondo + 0.95, 10), matFoto('tejas', 0xffffff, 0.2, 2)); cu.rotation.x = Math.PI / 2; cu.position.set(0, altoPared + altoTecho + 0.1, 0); cu.castShadow = true; g.add(cu); }
      for (const s of [-1, 1]) caja(g, faldon, 0.14, fondo + 0.8, mT, s * (ancho / 4 + 0.2), altoPared + altoTecho / 2, 0, 0, 0, -s * ang);
      const forma = new THREE.Shape([new THREE.Vector2(-ancho / 2, 0), new THREE.Vector2(ancho / 2, 0), new THREE.Vector2(0, altoTecho)]);
      const geo = new THREE.ShapeGeometry(forma);
      for (const s of [-1, 1]) {
        const h = new THREE.Mesh(geo, mat('tablas', 0xd8cbb8, ancho / 2, 1)); h.material.side = THREE.DoubleSide;
        h.position.set(0, altoPared, s * fondo / 2); h.castShadow = true; g.add(h);
      }
    }
    // ventana: vidrio con cortinas metido entre las jambas, alféizar y (si lleva) postigos de tablitas
    const mMarco = mat(null, 0xcfc9bb, 1, 1, 0.6), mHerraje = new THREE.MeshStandardMaterial({ color: 0xb08d4a, roughness: 0.35, metalness: 0.8 });
    const mVidrio = (() => {
      const l = document.createElement('canvas'); l.width = l.height = 128; const x = l.getContext('2d'), gr = x.createLinearGradient(0, 0, 128, 128);
      gr.addColorStop(0, '#9fb6c8'); gr.addColorStop(0.45, '#4d6070'); gr.addColorStop(1, '#2c3640'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
      x.fillStyle = 'rgba(240,225,190,.6)'; x.fillRect(0, 0, 26, 128); x.fillRect(102, 0, 26, 128);
      const t = new THREE.CanvasTexture(l); t.encoding = THREE.sRGBEncoding; return HP.vidrioCasas = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffa64d, emissiveIntensity: 0, roughness: 0.12, metalness: 0.1, envMapIntensity: 1.2 }); // de noche se prende (luz.js)
    })();
    function ventana(g, x, y, z, giro, postigo = 0) { // (igual de los dos lados de la pared)
      const v = new THREE.Group(); v.position.set(x, y, z); v.rotation.y = giro; g.add(v);
      caja(v, 1.0, 1.1, 0.1, mVidrio, 0, 0, 0);
      for (const s of [-1, 1]) { caja(v, 0.1, 1.3, 0.26, mMarco, s * 0.55, 0, 0); caja(v, 1.2, 0.1, 0.26, mMarco, 0, s * 0.6, 0); }
      caja(v, 0.05, 1.1, 0.16, mMarco, 0, 0, 0); caja(v, 1, 0.05, 0.16, mMarco, 0, 0, 0); caja(v, 1.5, 0.08, 0.46, mMarco, 0, -0.69, 0);
      if (postigo) for (const s of [-1, 1]) { const mp = mat(null, postigo, 1, 1, 0.6); caja(v, 0.5, 1.25, 0.16, mp, s * 0.87, 0, 0); for (let i = 0; i < 8; i++) caja(v, 0.4, 0.05, 0.24, mp, s * 0.87, -0.5 + i * 0.143, 0); }
    }

    // ---------- 1) casa de la pradera ----------
    {
      const g = new THREE.Group(), W = 7, D = 5.6, H = 2.7;
      caja(g, W + 0.4, 0.5, D + 0.4, mat('cemento', 0xb9b3a8, 3, 1), 0, 0.25, 0);
      caja(g, W, H, D, mat('tablas', 0xffffff, 3, 1.5), 0, 0.5 + H / 2, 0);
      techo(g, W, D, 0.5 + H, 2.1, 0x6a4a38, true);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) caja(g, 0.18, H, 0.18, mMarco, sx * W / 2, 0.5 + H / 2, sz * D / 2); // esquineros
      caja(g, 0.75, 2.1, 0.75, matFoto('ladrillo', 0xffffff, 0.47, 1.3), 2.0, 0.5 + H + 1.5, 1.2); caja(g, 0.95, 0.12, 0.95, mat('cemento', 0x9c958a), 2.0, 0.5 + H + 2.6, 1.2);   // chimenea
      caja(g, 1.05, 2.1, 0.1, matFoto('puerta'), 0.9, 0.5 + 1.1, -D / 2 - 0.04); // puerta (al norte)
      for (const s of [-1, 1]) caja(g, 0.12, 2.25, 0.2, mMarco, 0.9 + s * 0.58, 0.5 + 1.12, -D / 2 - 0.05);
      caja(g, 1.28, 0.12, 0.2, mMarco, 0.9, 0.5 + 2.25, -D / 2 - 0.05);
      { const pi = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mHerraje); pi.position.set(0.5, 1.55, -D / 2 - 0.13); g.add(pi); }
      for (const s of [-1, 1]) caja(g, 0.14, 2.3, 0.14, mMarco, 0.9 + s * 1.2, 0.6 + 1.15, -D / 2 - 1.45); // porche: postes y techito de tejas
      caja(g, 3, 0.1, 1.95, matFoto('tejas', 0xffffff, 0.9, 0.57, 1.3), 0.9, 3.12, -D / 2 - 0.85, -0.24); caja(g, 2.9, 0.16, 0.1, mMarco, 0.9, 2.86, -D / 2 - 1.5);
      caja(g, 2.6, 0.2, 1.6, mat('tablas', 0x9a7b5a, 2, 1), 0.9, 0.55, -D / 2 - 0.8);   // escalón / porche
      for (const [vx, vz, vg] of [[-1.8, -D / 2, 0], [-1.8, D / 2, 0], [1.5, D / 2, 0], [W / 2, 0, Math.PI / 2], [-W / 2, 0, Math.PI / 2]]) ventana(g, vx, 1.95, vz, vg, 0x2f5a45);
      colocar(g, -24, 60, 0.15, 4);
      C.caja(-24, 60, W + 0.4, D + 0.4, 0.15);
      // casita del perro, al lado de la puerta
      const p = new THREE.Group();
      caja(p, 1.3, 1.0, 1.5, mat('tablas', 0xb2462f, 1, 1), 0, 0.5, 0);
      techo(p, 1.3, 1.5, 1.0, 0.6, 0x47342a);
      caja(p, 0.5, 0.6, 0.06, mat(null, 0x150f0b), 0, 0.35, -0.76);
      colocar(p, -17.5, 55.5, 0.4, 1);
      C.caja(-17.5, 55.5, 1.4, 1.6, 0.4, 1.6);
      HP.lugares = HP.lugares || {};
      HP.lugares.casitaPerro = { x: -17.5, z: 55.5 };
      HP.lugares.puertaCasa = { x: -23, z: 56 };
    }

    // ---------- 2) granja: granero, galpón, fardos, bebedero ----------
    {
      const g = new THREE.Group(), W = 9, D = 13, H = 4.2;
      caja(g, W + 0.3, 0.4, D + 0.3, mat('cemento', 0xa8a197, 3, 4), 0, 0.2, 0);
      caja(g, W, H, D, mat('tablas', 0xff6650, 3, 2), 0, 0.4 + H / 2, 0);
      techo(g, W, D, 0.4 + H, 3.2, 0x3e3a38);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) caja(g, 0.24, H, 0.24, mMarco, sx * W / 2, 0.4 + H / 2, sz * D / 2);
      for (const s of [-1, 1]) { caja(g, W, 0.22, 0.12, mMarco, 0, 0.4 + H, s * (D / 2 + 0.04)); for (const z of [-3.6, 0, 3.6]) ventana(g, s * W / 2, 2.6, z, Math.PI / 2); }
      for (const s of [-1, 1]) caja(g, 1.6, 3.2, 0.12, mat('tablas', 0xe9e2d6, 1, 1), s * 0.85, 0.4 + 1.6, -D / 2 - 0.05); // portón
      caja(g, 3.4, 0.16, 0.14, mat(null, 0xe9e2d6), 0, 2.0, -D / 2 - 0.12, 0, 0, 0.75);
      caja(g, 3.4, 0.16, 0.14, mat(null, 0xe9e2d6), 0, 2.0, -D / 2 - 0.12, 0, 0, -0.75);
      ventana(g, 0, 0.4 + H + 1.0, -D / 2 - 0.06, 0);
      colocar(g, 92, -165, -0.25, 6);
      C.caja(92, -165, W + 0.3, D + 0.3, -0.25);
      const s = new THREE.Group();
      caja(s, 4, 2.4, 3, mat('tablas', 0x8d7357, 2, 1), 0, 1.2, 0);
      techo(s, 4, 3, 2.4, 1.0, 0x4d4540);
      caja(s, 1.0, 1.9, 0.08, mat('tablas', 0x4b3322), 0.8, 0.95, -1.53);
      colocar(s, 75, -150, 0.3, 2.5);
      C.caja(75, -150, 4, 3, 0.3);
      // fardos de pasto
      const fardo = new THREE.CylinderGeometry(0.75, 0.75, 1.2, 16); fardo.rotateZ(Math.PI / 2);
      const mFardo = new THREE.MeshStandardMaterial({ color: 0xc9a85a, roughness: 1, envMapIntensity: 0.4 });
      for (const [x, z, gi] of [[102, -150, 0.3], [103.5, -148.6, 0.2], [100.2, -151.3, 1.4], [80, -172, 2.0], [81.6, -173, 2.1]]) {
        const f = new THREE.Mesh(fardo, mFardo); f.position.set(x, M.alturaEn(x, z) + 0.72, z); f.rotation.y = gi; f.castShadow = f.receiveShadow = true; grupoTodo.add(f);
        C.circulo(x, z, 0.8, 1.4);
      }
      const b = new THREE.Group();
      caja(b, 2.4, 0.6, 0.8, mat('tablas', 0x6b5340, 1, 1), 0, 0.3, 0);
      caja(b, 2.2, 0.05, 0.6, new THREE.MeshStandardMaterial({ color: 0x3d5560, roughness: 0.05, metalness: 0.2, envMapIntensity: 1.5 }), 0, 0.5, 0);
      colocar(b, 84, -158, 0.5, 1.2); C.caja(84, -158, 2.4, 0.8, 0.5, 0.6);
      HP.lugares.granero = { x: 92, z: -165, giro: -0.25, puerta: { x: 92 + Math.sin(-0.25) * -7.5, z: -165 + Math.cos(-0.25) * -7.5 } };
    }

    // ---------- 3) cercas (alrededor de los cultivos y del corral) ----------
    {
      const tramos = [];
      for (const c of M.CULTIVOS) {
        const x0 = c.x - c.w / 2 - 1.2, x1 = c.x + c.w / 2 + 1.2, z0 = c.z - c.h / 2 - 1.2, z1 = c.z + c.h / 2 + 1.2;
        tramos.push([[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]);
      }
      // corral del granero (con abertura hacia el camino)
      tramos.push([[104, -176], [112, -176]], [[112, -176], [112, -160]], [[112, -160], [106, -160]]);
      const postes = [], tablas = [];
      for (const [[ax, az], [bx, bz]] of tramos) {
        const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2.6)), giro = Math.atan2(bx - ax, bz - az);
        for (let i = 0; i <= n; i++) {
          const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
          if (M.leerMapa(x, z)[0] > 0.25) continue; // deja pasar el camino
          postes.push([x, z]);
          if (i < n) {
            const x2 = ax + (bx - ax) * (i + 1) / n, z2 = az + (bz - az) * (i + 1) / n;
            if (M.leerMapa(x2, z2)[0] > 0.25 || M.leerMapa((x + x2) / 2, (z + z2) / 2)[0] > 0.25) continue;
            tablas.push([(x + x2) / 2, (z + z2) / 2, giro, L / n]);
            C.caja((x + x2) / 2, (z + z2) / 2, 0.2, L / n, giro, 0.85);
          }
        }
      }
      const mPoste = mat('tablas', 0x8a6d50, 0.2, 1), mTabla = mat('tablas', 0x9c8064, 2, 0.2);
      const ip = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 1.2, 0.16), mPoste, postes.length);
      const it = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.14, 1), mTabla, tablas.length * 2);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
      postes.forEach(([x, z], i) => { ip.setMatrixAt(i, m4.makeTranslation(x, M.alturaEn(x, z) + 0.5, z)); });
      tablas.forEach(([x, z, giro, L], i) => {
        const y = M.alturaEn(x, z);
        for (const k of [0, 1]) { e.set(0, giro, 0); q.setFromEuler(e); v.set(x, y + 0.45 + k * 0.4, z); s.set(1, 1, L); it.setMatrixAt(i * 2 + k, m4.compose(v, q, s)); }
      });
      for (const o of [ip, it]) { o.castShadow = o.receiveShadow = true; grupoTodo.add(o); }
    }

    // ---------- 4) mirador en la cima ----------
    {
      const g = new THREE.Group();
      caja(g, 5, 0.18, 4, mat('tablas', 0x8c6f52, 3, 2), 0, 0.09, 0);
      for (const [x, z] of [[-2.4, -1.9], [2.4, -1.9], [-2.4, 1.9], [2.4, 1.9], [0, -1.9], [0, 1.9]]) caja(g, 0.14, 1.1, 0.14, mat('tablas', 0x6e553f), x, 0.6, z);
      caja(g, 4.9, 0.1, 0.1, mat('tablas', 0x6e553f, 2, 0.1), 0, 1.1, -1.9); caja(g, 0.1, 0.1, 3.9, mat('tablas', 0x6e553f, 0.1, 2), -2.4, 1.1, 0); caja(g, 0.1, 0.1, 3.9, mat('tablas', 0x6e553f, 0.1, 2), 2.4, 1.1, 0);
      caja(g, 1.8, 0.1, 0.45, mat('tablas', 0x9a7b5a), 0, 0.5, 1.2); caja(g, 0.1, 0.4, 0.4, mat('tablas', 0x6e553f), -0.8, 0.3, 1.2); caja(g, 0.1, 0.4, 0.4, mat('tablas', 0x6e553f), 0.8, 0.3, 1.2);
      // catalejo en un trípode, mirando al oeste (hacia la zona de búsqueda)
      const tel = new THREE.Group(); tel.position.set(0, 0, -1.2); g.add(tel);
      for (let i = 0; i < 3; i++) { const a = i * 2.1; caja(tel, 0.04, 1.3, 0.04, mat(null, 0x2b2b2b), Math.sin(a) * 0.25, 0.62, Math.cos(a) * 0.25, Math.cos(a) * 0.2, 0, -Math.sin(a) * 0.2); }
      const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.9, 12), new THREE.MeshStandardMaterial({ color: 0xb08d4a, metalness: 0.9, roughness: 0.3 }));
      tubo.rotation.z = Math.PI / 2 - 0.15; tubo.position.y = 1.32; tubo.castShadow = true; tel.add(tubo);
      colocar(g, -44, -207, 0, 2.5);
      HP.lugares.catalejo = { x: -44, z: -208.2 };
    }

    // ---------- 5) campamento abandonado (zona de búsqueda) ----------
    {
      const g = new THREE.Group();
      const carpa = new THREE.CylinderGeometry(0, 1.9, 1.9, 4, 1); carpa.rotateY(Math.PI / 4); carpa.scale(1.25, 1, 0.8);
      const mc = new THREE.Mesh(carpa, new THREE.MeshStandardMaterial({ color: 0x3a4d2c, roughness: 1, envMapIntensity: 0.25, side: THREE.DoubleSide }));
      mc.position.set(0, 0.95, 0); mc.rotation.z = 0.08; mc.castShadow = mc.receiveShadow = true; g.add(mc);
      // fogata apagada: piedras en ronda y leña
      const piedra = new THREE.DodecahedronGeometry(0.22, 0), mp = new THREE.MeshStandardMaterial({ color: 0x6d6a66, roughness: 1 });
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, o = new THREE.Mesh(piedra, mp); o.position.set(4 + Math.cos(a) * 0.7, 0.1, 1 + Math.sin(a) * 0.7); o.castShadow = true; g.add(o); }
      for (let i = 0; i < 3; i++) caja(g, 0.9, 0.12, 0.12, mat(null, 0x2a1d14), 4, 0.12, 1, 0, i * 1.05, 0.1);
      caja(g, 1.4, 0.4, 0.4, mat('tablas', 0x6b5340), 3.5, 0.2, 2.6, 0, 0.3, 0); // tronco para sentarse
      // lo que dejaron al irse apurados: bolsa de dormir, mochila, linterna y latas
      const tela = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, envMapIntensity: 0.3 });
      const bolsa = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.9, 10), tela(0x2f4a6b));
      bolsa.rotation.z = Math.PI / 2; bolsa.rotation.y = 0.3; bolsa.scale.set(1, 1, 0.55); bolsa.position.set(-0.3, 0.16, 1.9); bolsa.castShadow = bolsa.receiveShadow = true; g.add(bolsa);
      const mochila = caja(g, 0.45, 0.55, 0.28, tela(0x7a3b2a), 1.8, 0.27, -1.4, 0, 0.4, 0.12);
      caja(g, 0.38, 0.22, 0.06, tela(0x5e2c20), 1.8 + Math.sin(0.4) * 0.16, 0.2, -1.4 + Math.cos(0.4) * 0.16, 0, 0.4, 0.12); // bolsillo
      const lint = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0xb8bcc2, roughness: 0.4, metalness: 0.6 }));
      lint.rotation.z = Math.PI / 2; lint.rotation.y = 1.1; lint.position.set(2.6, 0.06, 2.2); lint.castShadow = true; g.add(lint);
      const mLata = new THREE.MeshStandardMaterial({ color: 0xa8443a, roughness: 0.5, metalness: 0.5 }), gLata = new THREE.CylinderGeometry(0.045, 0.045, 0.12, 8);
      [[4.9, 0.5, 0], [5.1, 1.6, 1.4], [3.3, 0.3, 1.2]].forEach(([x, z, tumbada]) => { const l = new THREE.Mesh(gLata, mLata); l.position.set(x, tumbada ? 0.045 : 0.06, z); if (tumbada) l.rotation.z = Math.PI / 2; l.rotation.y = x; g.add(l); });
      colocar(g, -146, -90, 0.6, 3);
      C.caja(-146, -90, 2.6, 2.0, 0.6, 1.8);
      HP.lugares.campamento = { x: -146, z: -90 };
    }

    // ---------- las ruinas del cerro: donde cayó el rayo (historia.js) ----------
    {
      const X = -100, Z = 8, g = new THREE.Group(), piedra = HP.vestirPiedra(new THREE.MeshStandardMaterial({ flatShading: true }), { tono: 0x958c7c, musgo: 0.8, grano: 0.6, relieve: 1.2 });
      const pieza = (geo, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, piedra); m.position.set(x, M.alturaEn(x, z) + y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
      const ALTOS = [4.4, 4.4, 1.3, 3.1, 0.8, 4.4, 4.4, 2.0, 3.6];
      const pie = ALTOS.map((h, i) => {
        const a = -2.75 + i * 0.62, x = X + Math.cos(a) * 8.5, z = Z + Math.sin(a) * 8.5; // abiertas hacia el lado de tu casa
        pieza(new THREE.CylinderGeometry(0.5, 0.58, h, 10), x, h / 2 - 0.2, z, 0, i, h < 4 ? 0.04 : 0); pieza(new THREE.BoxGeometry(1.6, 0.4, 1.6), x, 0.05, z, 0, i * 0.4); if (h > 4) pieza(new THREE.BoxGeometry(1.45, 0.35, 1.45), x, h - 0.1, z, 0, i * 0.4);
        C.circulo(x, z, 0.75, h); return [x, z];
      });
      for (const [a, b] of [[0, 1], [5, 6]]) { const [ax, az] = pie[a], [bx, bz] = pie[b], l = Math.hypot(bx - ax, bz - az); pieza(new THREE.BoxGeometry(l + 1.4, 0.55, 0.95), (ax + bx) / 2, 4.6, (az + bz) / 2, 0, -Math.atan2(bz - az, bx - ax)); }
      for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 1.2 + i * 0.32, x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r; pieza(new THREE.BoxGeometry(1.3 + (i % 3) * 0.4, 0.14, 1.2), x, 0.0, z, 0, i * 0.9); } // piso roto
      pieza(new THREE.CylinderGeometry(0.5, 0.5, 2.8, 10), X + 7.5, 0.35, Z - 4.5, Math.PI / 2, 0, 0.7); C.circulo(X + 7.5, Z - 4.5, 0.9, 1);
      grupoTodo.add(g); HP.lugares.ruinas = { x: X, z: Z };
    }

    // ---------- 6) carteles en el camino ----------
    function cartel(x, z, giro, lineas) {
      const lz = document.createElement('canvas'); lz.width = 256; lz.height = 128;
      const cx = lz.getContext('2d');
      cx.fillStyle = '#7a5a3c'; cx.fillRect(0, 0, 256, 128);
      cx.fillStyle = '#f3ead8'; cx.font = 'bold 30px Georgia, serif'; cx.textAlign = 'center';
      lineas.forEach((t, i) => cx.fillText(t, 128, 52 + i * 40));
      const tex = new THREE.CanvasTexture(lz); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = HP.finura || 4;
      const g = new THREE.Group();
      caja(g, 0.14, 2.2, 0.14, mat('tablas', 0x6e553f), 0, 1.1, 0);
      const tabla = caja(g, 1.4, 0.7, 0.08, [mat('tablas', 0x7a5a3c), mat('tablas', 0x7a5a3c), mat('tablas', 0x7a5a3c), mat('tablas', 0x7a5a3c), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })], 0, 1.85, 0);
      g.position.set(x, M.alturaEn(x, z), z); g.rotation.y = giro; grupoTodo.add(g);
      C.circulo(x, z, 0.2);
      return tabla;
    }
    cartel(6, 40, 0.6, ['← Casa', 'Bosque →']);
    cartel(128, -62, -1.4, ['↑ Granja', '↓ Pradera']);
    cartel(20, -181, 2.9, ['← Colina', 'Granja →']);
    cartel(-64, -190, 1.6, ['↑ Mirador', '← Búsqueda']);

    return grupoTodo;
  };
})();
