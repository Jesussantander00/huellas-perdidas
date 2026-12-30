// ============================================================
// Mundo abierto · las piezas de la Hondonada: obstáculos, trampas y torres de saltos
// ============================================================
// Cada zona se arma con piezas: 15 casillas sobre los senderos (M.ZONAS[i].casillas) y, en cada una, una
// pieza sorteada con la semilla de la zona (grietas.js). Nunca hay dos iguales seguidas.
// · Trampas: pinchos, roca que rueda, gas, vagoneta, columna que gira, chorro, lava, rocas que caen,
//   péndulos y prensas. Siempre avisan antes de lastimar. También lastiman a los monstruos.
// · Obstáculos: charco ardiente con piedras para saltar y puente colgante con tablas que se caen.
// Siempre se puede terminar: el sendero es llano y ancho, y toda pieza se pasa esperando, saltando o
// dando la vuelta (herramientas/pruebas/piezas.json lo comprueba con 240 sorteos).
// · Torre de saltos: un caracol de plataformas hasta un cofre con gemas y la vida llena. Unas se caen,
//   otras se mueven, otras se hunden. El cofre se vuelve a llenar cada vez que sellás la grieta.
// · Dos cofres chicos, en las puntas donde no hay foco.
// HP.trampas.armar(Z, semilla, receta) también sirve para los niveles: la receta es { tipos: lista de piezas, vel } (Z.receta).
// Las plataformas son de un solo lado: se atraviesan saltando desde abajo (HP.plataformas, lo usa el jugador).
(function () {
  const HP = (window.HP = window.HP || {});
  // las piezas propias de cada zona; con el rango se suman las de otras
  const PROPIAS = {
    trampas: ['pinchos', 'roca', 'pendulos', 'puente', 'prensa', 'charco'], mina: ['gas', 'vagoneta', 'prensa', 'puente', 'pinchos', 'charco'],
    ruinas: ['giro', 'chorro', 'charco', 'pendulos', 'puente', 'pinchos'], crater: ['lava', 'caen', 'charco', 'puente', 'prensa', 'roca'],
  };
  const TODAS = ['pinchos', 'roca', 'gas', 'vagoneta', 'giro', 'chorro', 'lava', 'caen', 'pendulos', 'prensa', 'charco', 'puente'];
  const ESPECIALES = ['cae', 'lado', 'hunde', 'sube'];

  HP.crearTrampas = function (escena, jugador, { combate, grietas, misiones }) {
    const M = HP.mundo, GR = HP.guardado.datos.grietas, C = HP.guardado.datos.combate, J = combate.J, p = jugador.pos;
    GR.chicos = GR.chicos || [0, 1, 2, 3].map(() => ({ r: -1, b: 0 })); // cofres chicos: con qué rango y cuáles se abrieron
    GR.cofres = GR.cofres || [-1, -1, -1, -1]; // con qué rango se abrió cada cofre por última vez
    const zonas = [];
    const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(color).convertSRGBToLinear(), roughness: 0.9, flatShading: true, envMapIntensity: 0.6 }, o));
    // la misma piedra para toda la zona: con grano, vetas y óxido
    const piedras = {}, piedraDe = (Z) => { if (!piedras[Z.id]) { piedras[Z.id] = HP.vestirPiedra(new THREE.MeshStandardMaterial({ flatShading: true }), { tono: Z.roca, musgo: Z.id === 'ruinas' ? 0.7 : 0, grano: 0.5, relieve: 1.2, movil: 1 }); piedras[Z.id].userData.comun = true; } return piedras[Z.id]; };
    const malla = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    const marca = (g, Z, r) => { const m = new THREE.Mesh(gCirculo, new THREE.MeshBasicMaterial({ map: combate.texBrillo, color: Z.brillo, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.y = 0.1; m.scale.setScalar(r); g.add(m); return m; };
    const gCirculo = new THREE.CircleGeometry(1, 24); gCirculo.rotateX(-Math.PI / 2);
    const gPincho = new THREE.ConeGeometry(0.17, 1.1, 6), gRoca = new THREE.DodecahedronGeometry(1.25, 1), gCubo = new THREE.BoxGeometry(1, 1, 1), gCil = new THREE.CylinderGeometry(1, 1, 1, 12);
    const gColumna = new THREE.CylinderGeometry(0.75, 1, 1, 14, 1, true); gColumna.translate(0, 0.5, 0);

    // golpe de una trampa al jugador (si está cerca del piso) y a los monstruos
    function pega(q, x, z, r, alto, dano = 2) {
      if (Math.hypot(p.x - x, p.z - z) < r + 0.3 && p.y - q.y < alto) { if (combate.recibir(dano, x + 0.01, z, null) === 'dano') api.golpes[q.tipo] = (api.golpes[q.tipo] || 0) + 1; }
      for (const e of combate.enemigos) if (Math.hypot(e.x - x, e.z - z) < r + e.T.radio * 0.6) pegaMonstruo(e, x, z);
    }
    function pegaMonstruo(e, x, z) {
      if (e.tTrampa > api.t || e.estado === 'muere' || e.estado === 'aparece' || e.T.jefe) return; // a los jefes no
      const d = Math.hypot(e.x - x, e.z - z) || 1; e.tTrampa = api.t + 1.2; api.golpes.monstruos = (api.golpes.monstruos || 0) + 1; combate.danar(e, 2, (e.x - x) / d, (e.z - z) / d, 4);
    }
    // coordenadas propias de la trampa: a = a lo largo del sendero, b = cruzando
    const mundoDe = (q, a, b) => [q.x + a * q.dx - b * q.dz, q.z + a * q.dz + b * q.dx];
    const localDe = (q, x, z) => [(x - q.x) * q.dx + (z - q.z) * q.dz, -(x - q.x) * q.dz + (z - q.z) * q.dx];

    const HACER = {
      pinchos(q, g, Z) {
        malla(g, gCubo, piedraDe(Z), 0, 0.02, 0).scale.set(9.4, 0.14, 2.6);
        const im = new THREE.InstancedMesh(gPincho, std(0xd8d2c8, { roughness: 0.35, metalness: 0.5 }), 33), m = new THREE.Matrix4(); let n = 0;
        for (let i = 0; i < 11; i++) for (let k = 0; k < 3; k++) im.setMatrixAt(n++, m.makeTranslation(-4.2 + i * 0.84, 0, -0.8 + k * 0.8));
        im.castShadow = true; g.add(im); q.tapa = 5;
        return (dt, t) => {
          const f = (t + q.fase) % 3.6; // 1,8 s escondidos · 0,6 asoman · 1,2 arriba
          const y = f < 1.8 ? -0.62 : f < 2.4 ? -0.32 : f < 2.5 ? -0.32 + (f - 2.4) * 8 : f < 3.4 ? 0.48 : 0.48 - (f - 3.4) * 5.5;
          im.position.y = y;
          if (f > 2.4 && f < 3.4) { const [a, b] = localDe(q, p.x, p.z); if (Math.abs(a) < 1.4 && Math.abs(b) < 4.7) pega(q, p.x, p.z, 0.1, 0.8); for (const e of combate.enemigos) { const [c, d] = localDe(q, e.x, e.z); if (Math.abs(c) < 1.4 && Math.abs(d) < 4.7) pegaMonstruo(e, q.x, q.z); } }
        };
      },
      roca(q, g, Z) {
        const r = malla(g, gRoca, piedraDe(Z), 0, 1.15, 0); const surco = marca(g, Z, 1); surco.scale.set(9, 1, 1.5);
        return (dt, t) => {
          const f = (t + q.fase) * 0.85, b = Math.sin(f) * 7.5; r.position.x = b; r.rotation.z = -b / 1.25;
          const [x, z] = mundoDe(q, 0, b); r.position.y = M.alturaEn(x, z) - q.y + 1.15; if (Math.abs(Math.cos(f)) > 0.25) pega(q, x, z, 1.15, 2.2);
        };
      },
      vagoneta(q, g, Z) {
        const via = std(0x6b5a48), hierro = std(0x8c8f98, { metalness: 0.6, roughness: 0.45 });
        for (const s of [-0.55, 0.55]) malla(g, gCubo, hierro, 0, 0.14, s).scale.set(17, 0.1, 0.1);
        const dur = new THREE.InstancedMesh(gCubo, via, 14), m = new THREE.Matrix4(); for (let i = 0; i < 14; i++) dur.setMatrixAt(i, m.makeScale(0.3, 0.1, 1.7).setPosition(-8.1 + i * 1.25, 0.06, 0)); g.add(dur);
        const c = new THREE.Group(); g.add(c); malla(c, gCubo, std(0x7a4b2c), 0, 0.85, 0).scale.set(1.9, 0.9, 1.25);
        malla(c, gRoca, new THREE.MeshStandardMaterial({ color: Z.brillo, emissive: Z.brillo, emissiveIntensity: 0.6, flatShading: true }), 0, 1.25, 0).scale.set(0.6, 0.35, 0.4);
        for (const [x, z] of [[-0.6, -0.55], [0.6, -0.55], [-0.6, 0.55], [0.6, 0.55]]) { const w = malla(c, gCil, hierro, x, 0.36, z); w.rotation.x = Math.PI / 2; w.scale.set(0.26, 0.12, 0.26); }
        return (dt, t) => { // espera en la punta y cruza rápido
          const f = (t + q.fase) % 5, k = f < 1.5 ? 0 : f < 2.5 ? f - 1.5 : f < 4 ? 1 : 5 - f, s = k * k * (3 - 2 * k), b = -7 + s * 14; c.position.x = b + (k === 0 && f > 1 ? Math.sin(t * 50) * 0.04 : 0);
          if (k > 0.03 && k < 0.97) { const [x, z] = mundoDe(q, 0, b); pega(q, x, z, 1.05, 1.5); }
        };
      },
      giro(q, g, Z) {
        malla(g, gCil, piedraDe(Z), 0, 0.7, 0).scale.set(0.7, 1.5, 0.7); const brazo = new THREE.Group(); brazo.position.y = 0.55; g.add(brazo);
        const tr = malla(brazo, gCil, std(0xb9c4bb), 0, 0, 0); tr.rotation.z = Math.PI / 2; tr.scale.set(0.24, 10, 0.24); q.cols.push(M.colisiones.circulo(q.x, q.z, 0.75));
        for (const s of [-5, 5]) malla(brazo, gRoca, new THREE.MeshStandardMaterial({ color: Z.brillo, emissive: Z.brillo, emissiveIntensity: 0.4, flatShading: true }), s, 0, 0).scale.setScalar(0.32);
        return (dt, t) => {
          const a = (t + q.fase) * 0.95; brazo.rotation.y = a; const w = a + g.rotation.y, ux = Math.cos(w), uz = -Math.sin(w);
          const toca = (x, z) => { const X = x - q.x, Y = z - q.z; return Math.abs(X * ux + Y * uz) < 5.3 && Math.abs(-X * uz + Y * ux) < 0.42; };
          if (toca(p.x, p.z)) pega(q, p.x, p.z, 0.1, 0.72, 1); // se salta por encima
          for (const e of combate.enemigos) if (toca(e.x, e.z)) pegaMonstruo(e, q.x, q.z);
        };
      },
      chorro(q, g, Z) { // no lastima: te lanza para arriba
        malla(g, gCil, piedraDe(Z), 0, 0.05, 0).scale.set(1.5, 0.2, 1.5); const m = marca(g, Z, 2.2);
        const agua = new THREE.Mesh(gColumna, new THREE.MeshBasicMaterial({ color: 0xbff4ff, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide })); g.add(agua);
        return (dt, t) => {
          const f = (t + q.fase) % 4, k = f < 2.2 ? 0.02 : Math.min(1, (f - 2.2) * 6) * Math.min(1, (4 - f) * 3); m.material.opacity = f > 1.4 && f < 2.2 ? 0.9 : 0.35;
          agua.scale.set(1 + Math.sin(t * 22) * 0.06, 5.5 * k, 1); agua.visible = k > 0.05;
          if (k > 0.5 && Math.hypot(p.x - q.x, p.z - q.z) < 1.4 && p.y - q.y < 1.5 && !jugador.montado) { jugador.impulsar(14); api.golpes.chorro = (api.golpes.chorro || 0) + 1; combate.particulas(8, 'humo', p.x, p.y + 0.3, p.z, 3); }
        };
      },
      gas(q, g, Z) { return reventon(q, g, Z, 0x9be04a, (x, z) => { combate.zona('veneno', x, z, 2.3, 2.2); for (const e of combate.enemigos) if (Math.hypot(e.x - x, e.z - z) < 2.5) pegaMonstruo(e, x, z); combate.particulas(6, 'humo', x, q.y + 0.4, z, 2); }, 5.2); },
      lava(q, g, Z) {
        const col = new THREE.Mesh(gColumna, new THREE.MeshBasicMaterial({ color: 0xff5a14, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); g.add(col); let k = 0;
        const paso = reventon(q, g, Z, 0xff5a1a, (x, z, b) => { combate.zona('fuego', x, z, 1.7, 1.4); pega(q, x, z, 1.5, 3); col.position.set(b, 0, 0); k = 1; }, 4.2);
        return (dt, t) => { paso(dt, t); k = Math.max(0, k - dt * 1.1); col.visible = k > 0; col.scale.set(1, 6 * Math.sin(Math.min(1, (1 - k) * 5) * 1.57) * Math.min(1, k * 3), 1); };
      },
      caen(q, g, Z) { // rocas encendidas: la marca en el piso avisa dónde
        const r = malla(g, gRoca, new THREE.MeshStandardMaterial({ color: 0x3a2a28, emissive: Z.brillo, emissiveIntensity: 0.55, flatShading: true })); r.scale.setScalar(0.75); const m = marca(g, Z, 1); let n = -1, a = 0, b = 0;
        return (dt, t) => {
          const s = (t + q.fase) / 2.6, i = Math.floor(s), f = s - i;
          if (i !== n) { n = i; const [pa, pb] = localDe(q, p.x, p.z), cerca = Math.abs(pa) < 6 && Math.abs(pb) < 6; a = cerca ? pa : Math.sin(i * 7.3) * 4; b = cerca ? pb : Math.cos(i * 4.1) * 4; q.cayo = false; }
          const [x, z] = mundoDe(q, a, b), y = M.alturaEn(x, z) - q.y; m.position.set(b, y + 0.1, -a); m.material.opacity = f < 0.62 ? 0.3 + f : 0; m.scale.setScalar(1.9 - f * 0.6);
          r.visible = f > 0.3 && f < 0.92; r.position.set(b, y + Math.max(0.5, (0.6 - f) * 70), -a); r.rotation.set(t * 3, t * 2, 0);
          if (f >= 0.6 && !q.cayo) { q.cayo = true; pega(q, x, z, 1.5, 2.5); combate.particulas(10, 'humo', x, q.y + y + 0.4, z, 3.5); }
        };
      },
      // péndulos: tres hachas que cruzan el sendero a destiempo, colgadas de un marco
      pendulos(q, g, Z) {
        const mad = std(0x5a4330), hierro = std(0xaeb3bb, { metalness: 0.65, roughness: 0.35 }), L = 4.4;
        for (const a of [-4.2, 4.2]) { for (const b of [-4.6, 4.6]) { malla(g, gCubo, mad, b, 2.6, -a).scale.set(0.42, 5.8, 0.42); const [x, z] = mundoDe(q, a, b); q.cols.push(M.colisiones.circulo(x, z, 0.35)); } malla(g, gCubo, mad, 0, 5.45, -a).scale.set(9.9, 0.36, 0.42); }
        malla(g, gCubo, mad, 0, 5.5, 0).scale.set(0.34, 0.3, 8.8);
        const ps = [-2.6, 0, 2.6].map((a, k) => { const c = new THREE.Group(); c.position.set(0, 5.4, -a); g.add(c); malla(c, gCubo, mad, 0, -L / 2, 0).scale.set(0.12, L, 0.12); const h = malla(c, gCil, hierro, 0, -L, 0); h.rotation.x = Math.PI / 2; h.scale.set(0.85, 0.12, 0.85); return { c, a, k }; });
        return (dt, t) => { for (const o of ps) { const w = Math.sin((t + q.fase) * 1.7 + o.k * 1.25); o.c.rotation.z = w; const [x, z] = mundoDe(q, o.a, Math.sin(w) * L); if (Math.cos(w) > 0.72) pega(q, x, z, 0.7, 2.4); } };
      },
      // prensas: tres bloques que tiemblan y caen por turno; abajo tapan el paso un momento
      prensa(q, g, Z) {
        const mad = std(0x5a4330), giro = g.rotation.y;
        for (const b of [-4.6, 4.6]) { malla(g, gCubo, mad, b, 2.7, 0).scale.set(0.45, 6, 0.6); const [x, z] = mundoDe(q, 0, b); q.cols.push(M.colisiones.circulo(x, z, 0.4)); } malla(g, gCubo, mad, 0, 5.75, 0).scale.set(9.8, 0.4, 0.6);
        const bs = [-2.9, 0, 2.9].map((b, k) => { const c = new THREE.Group(); c.position.x = b; g.add(c); malla(c, gCubo, piedraDe(Z), 0, 0.85, 0).scale.set(2.6, 1.7, 2.4); malla(c, gCubo, std(0x8c8f98, { metalness: 0.6, roughness: 0.4 }), 0, 0.1, 0).scale.set(2.7, 0.22, 2.5); malla(c, gCubo, mad, 0, 3.4, 0).scale.set(0.3, 3.6, 0.3); const m = marca(g, Z, 1.7); m.position.x = b; const [x, z] = mundoDe(q, 0, b), col = M.colisiones.caja(x, z, 2.6, 2.4, giro, 1.7); col.off = true; q.cols.push(col); return { b, k, c, m, x, z, col }; });
        return (dt, t) => { for (const o of bs) {
          const f = (t + q.fase + o.k * 1.2) % 3.6; // sube 0,6 · espera · tiembla 0,7 · cae · queda abajo
          const y = f < 0.6 ? 3.3 * f / 0.6 : f < 2.9 ? 3.3 : f < 3.05 ? 3.3 * (1 - Math.pow((f - 2.9) / 0.15, 2)) : 0;
          o.c.position.y = y; o.c.position.x = o.b + (f > 2.2 && f < 2.9 ? Math.sin(t * 60) * 0.04 : 0); o.m.material.opacity = f > 2.2 && f < 3.05 ? 0.9 : 0.15;
          const [pa, pb] = localDe(q, p.x, p.z), cerca = Math.abs(pa) < 1.35 && Math.abs(pb - o.b) < 1.45;
          if (f > 2.95 && f < 3.15) { if (cerca) pega(q, p.x, p.z, 0.1, 2.2); for (const e of combate.enemigos) { const [a, b] = localDe(q, e.x, e.z); if (Math.abs(a) < 1.6 && Math.abs(b - o.b) < 1.7) pegaMonstruo(e, o.x, o.z); } }
          o.col.off = !(f > 3.12);
        } };
      },
      charco(q, g, Z) {
        const paso = pileta(q, g, Z, 12), [, lado] = [0, q.azar() < 0.5 ? -1 : 1];
        [-4.9, -2.45, 0, 2.45, 4.9].forEach((a, k) => plataforma(q, Z, a, 0.8 * lado * (k % 2 ? -1 : 1), 0.6, 0.88, 0.88, k % 2 ? ['cae', 'hunde', 'sube'][Math.floor(q.azar() * 3)] : 'fija'));
        return paso;
      },
      puente(q, g, Z) {
        const paso = pileta(q, g, Z, 11), mad = std(0x7a5634), soga = std(0xb79a68), flojas = q.azar.mezclar([1, 2, 3, 5, 6, 7]).filter((k, i, l) => i < 2 || (i === 2 && Math.abs(l[0] - k) > 1 && Math.abs(l[1] - k) > 1)), y = (a) => 1.15 - 0.3 * (1 - a * a / 27);
        for (const a of [-6.7, 6.7]) plataforma(q, Z, a, 0, 0.62, 1.1, 0.75, 'fija');
        for (let k = 0; k < 9; k++) { const a = -5.2 + k * 1.3; plataforma(q, Z, a, 0, y(a), 0.95, 0.6, flojas.includes(k) ? 'cae' : 'fija', mad); }
        for (const b of [-1.05, 1.05]) { for (const a of [-5.9, 5.9]) malla(g, gCil, mad, b, 1, -a).scale.set(0.11, 2.5, 0.11); for (let k = 0; k < 8; k++) { const a = -5.9 + k * 1.6857, c = a + 1.6857, y0 = y(a) + 0.95, y1 = y(c) + 0.95, s = malla(g, gCubo, soga, b, (y0 + y1) / 2, -(a + c) / 2); s.scale.set(0.05, 0.05, Math.hypot(1.6857, y1 - y0) + 0.03); s.rotation.x = Math.atan2(y1 - y0, 1.6857); } }
        return paso;
      },
    };
    // líquido ardiente pegado al piso, con piedras en el borde: quema de a poco si lo pisás
    const texLiquido = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = HP.dados(5); x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, 128, 128); for (let k = 0; k < 46; k++) { const X = r() * 128, Y = r() * 128, R = 6 + r() * 15; for (const i of [-128, 0, 128]) for (const j of [-128, 0, 128]) { const gr = x.createRadialGradient(X + i, Y + j, R * 0.45, X + i, Y + j, R); gr.addColorStop(0, 'rgba(25,25,25,.75)'); gr.addColorStop(0.75, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(X + i - R, Y + j - R, R * 2, R * 2); } } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return t; })();
    function pileta(q, g, Z, largo) {
      const A = 8.4, geo = new THREE.PlaneGeometry(A, largo, 8, 12); geo.rotateX(-Math.PI / 2); const P = geo.attributes.position, U = geo.attributes.uv;
      for (let i = 0; i < P.count; i++) { const [x, z] = mundoDe(q, -P.getZ(i), P.getX(i)); P.setY(i, M.alturaEn(x, z) - q.y + 0.08); U.setXY(i, P.getX(i) * 0.22, P.getZ(i) * 0.22); }
      geo.computeVertexNormals(); q.geos.push(geo);
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x050404, emissive: new THREE.Color(Z.brillo).convertSRGBToLinear(), emissiveMap: texLiquido, emissiveIntensity: 1.5, roughness: 0.45, envMapIntensity: 0.12 })); m.receiveShadow = true; g.add(m);
      const n = 34, im = new THREE.InstancedMesh(gRoca, piedraDe(Z), n), m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
      for (let i = 0; i < n; i++) { let u = i / n * 2 * (A + largo), b, a; if (u < A) { b = u - A / 2; a = -largo / 2; } else if ((u -= A) < largo) { b = A / 2; a = u - largo / 2; } else if ((u -= largo) < A) { b = A / 2 - u; a = largo / 2; } else { b = -A / 2; a = largo / 2 - (u - A); } const [x, z] = mundoDe(q, a, b), t = 0.26 + q.azar() * 0.3; e.set(q.azar() * 6, q.azar() * 6, 0); im.setMatrixAt(i, m4.compose(v.set(b, M.alturaEn(x, z) - q.y + t * 0.3, -a), qq.setFromEuler(e), s.set(t, t * 0.75, t))); }
      im.castShadow = im.receiveShadow = true; g.add(im);
      return () => { const [a, b] = localDe(q, p.x, p.z); if (Math.abs(a) < largo / 2 - 0.5 && Math.abs(b) < A / 2 - 0.5 && !sobre && p.y - M.alturaEn(p.x, p.z) < 0.25) pega(q, p.x, p.z, 0.1, 9, 1); };
    }
    // una plataforma de la pieza: a y b en el sendero, alto sobre el piso, mitades de ancho y largo
    function plataforma(q, Z, a, b, alto, hx, hz, tipo, mat) {
      const [x, z] = mundoDe(q, a, b), m = new THREE.Group(), top = (mat ? q.y : M.alturaEn(x, z)) + alto, giro = Math.atan2(-q.dx, -q.dz), gr = mat ? 0.12 : 0.9;
      malla(m, gCubo, mat || piedraDe(Z), 0, -gr / 2, 0).scale.set(hx * 2, gr, hz * 2 - (mat ? 0.12 : 0)); if (tipo !== 'fija' && !mat) malla(m, gCubo, new THREE.MeshStandardMaterial({ color: Z.brillo, emissive: Z.brillo, emissiveIntensity: 0.45 }), 0, -0.14, 0).scale.set(hx * 2 + 0.1, 0.12, hz * 2 + 0.1);
      m.rotation.y = giro; m.position.set(x, top, z); q.raiz.add(m); q.pl.push({ m, x0: x, z0: z, top0: top, x, z, top, h: hx, hz, cs: Math.cos(giro), sn: Math.sin(giro), tipo, t: 0, n: q.pl.length, activa: true, cx: q.x, cz: q.z });
    }
    // tres bocas en el sendero que revientan por turno; la que sigue brilla antes
    function reventon(q, g, Z, color, al, ciclo) {
      const bocas = [-3.4, 0, 3.4].map((b) => { malla(g, gCil, piedraDe(Z), b, 0.04, 0).scale.set(1.1, 0.18, 1.1); const m = marca(g, Z, 2); m.position.x = b; m.material.color.set(color); return { b, m }; }); let antes = -1;
      return (dt, t) => {
        const s = ((t + q.fase) % ciclo) / ciclo * 3, i = Math.floor(s), f = s - i;
        bocas.forEach((o, k) => { o.m.material.opacity = k === i && f < 0.75 ? 0.25 + f : 0.18; });
        const id = Math.floor((t + q.fase) / ciclo) * 3 + i; if (f > 0.75 && antes !== id) { antes = id; const [x, z] = mundoDe(q, 0, bocas[i].b); al(x, z, bocas[i].b); }
      };
    }

    function crearCofre(g, x, y, z) {
      const cofre = new THREE.Group(); cofre.position.set(x, y, z); g.add(cofre); const madera = std(0x8a5a2c), oro = std(0xffc94a, { metalness: 0.7, roughness: 0.3 });
      malla(cofre, gCubo, madera, 0, 0.35, 0).scale.set(1.2, 0.7, 0.8); malla(cofre, gCubo, oro, 0, 0.45, 0.41).scale.set(0.22, 0.28, 0.06); const tapa = new THREE.Group(); tapa.position.set(0, 0.7, -0.4); cofre.add(tapa); malla(tapa, gCubo, madera, 0, 0.12, 0.4).scale.set(1.24, 0.26, 0.84); malla(tapa, gCubo, oro, 0, 0.13, 0.4).scale.set(0.16, 0.29, 0.88);
      return { cofre, tapa };
    }
    // ---------- torre de saltos ----------
    function armarTorre(Z, g, azar) {
      const { x: X, z: Y } = Z.saltos, base = M.alturaEn(X, Y), pl = [], N = 13, paso = 4.35 / 11 * (azar() < 0.5 ? 1 : -1);
      const mat = piedraDe(Z), borde = new THREE.MeshStandardMaterial({ color: Z.brillo, emissive: Z.brillo, emissiveIntensity: 0.45, flatShading: true });
      const poner = (x, z, top, lado, tipo) => {
        const m = new THREE.Group(); malla(m, gCubo, mat, 0, -0.25, 0).scale.set(lado, 0.5, lado); if (tipo !== 'fija') malla(m, gCubo, borde, 0, -0.3, 0).scale.set(lado + 0.12, 0.16, lado + 0.12);
        g.add(m); pl.push({ m, x0: x, z0: z, top0: top, x, z, top, h: lado / 2, hz: lado / 2, cs: 1, sn: 0, cx: X, cz: Y, tipo, t: 0, n: pl.length, activa: true });
      };
      const a0 = Math.atan2(Z.x - X, Z.z - Y); + (azar() - 0.5) * 1.6; // empieza más o menos del lado del centro de la zona
      for (let i = 0; i < N; i++) { const a = a0 + i * paso; poner(X + Math.sin(a) * 11, Y + Math.cos(a) * 11, base + 0.65 + i * 0.68, 2.9, i % 3 === 2 ? ESPECIALES[Math.floor(azar() * 4)] : 'fija'); }
      const aF = a0 + (N - 1) * paso, alto = base + 0.65 + N * 0.68; poner(X + Math.sin(aF) * 6.2, Y + Math.cos(aF) * 6.2, alto, 2.9, 'fija'); poner(X, Y, alto + 0.6, 5, 'fija');
      malla(g, gCil, mat, X, base + (alto + 0.1 - base) / 2, Y).scale.set(1.5, alto + 0.1 - base, 1.5); if (!Z.palo) Z.palo = M.colisiones.circulo(X, Y, 1.5, alto - base - 0.5);
      const haz = new THREE.Mesh(gColumna, new THREE.MeshBasicMaterial({ color: 0xffc83a, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); haz.position.set(X, alto + 0.6, Y); haz.scale.set(0.9, 45, 0.9); g.add(haz);
      const { cofre, tapa } = crearCofre(g, X, alto + 0.6, Y);
      return { pl, cofre, tapa, haz, x: X, z: Y, top: alto + 0.6 };
    }
    // en una grieta sin fin los cofres son de esa grieta (se anotan en ella)
    const sf = () => (HP.sinFin ? HP.sinFin.activa : null);
    const lleno = (i) => (sf() ? !sf().torre : GR.cofres[i] < (GR.rango[i] || 0));
    function abrirCofre(i, T) {
      const S = sf(), n = 12 + (S ? Math.min(12, S.rango) * 2 : (GR.rango[i] || 0) * 4); if (S) S.torre = true; else GR.cofres[i] = GR.rango[i] || 0; C.gemas += n; J.vida = J.vidaMax; J.aguante = 100;
      combate.particulas(24, 'estrella', T.x, T.top + 1, T.z, 6); combate.sonidoGema(); combate.mensaje('¡Cofre! +' + n + ' 💎 y vida llena', 2.4, '#ffd36b'); HP.guardado.guardar();
    }

    // ---------- armar la zona ----------
    // qué pieza va en cada casilla: una bolsa mezclada que se vuelve a llenar, sin repetir la anterior
    function sortearPiezas(Z, azar, rango) {
      const otras = azar.mezclar(TODAS.filter((t) => !PROPIAS[Z.id].includes(t))).slice(0, rango * 2); let bolsa = [], antes = null;
      return Z.casillas.map(() => { if (!bolsa.length) bolsa = azar.mezclar(PROPIAS[Z.id].concat(otras)); let k = bolsa.findIndex((t) => t !== antes); if (k < 0) k = 0; return (antes = bolsa.splice(k, 1)[0]); });
    }
    function desarmar(z) { for (const q of z.lista) { q.cols.forEach((c) => M.colisiones.quitar(c)); q.geos.forEach((o) => o.dispose()); } z.raiz.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.material && !o.material.userData.comun) o.material.dispose(); }); z.raiz.parent.remove(z.raiz); }
    function armar(Z, semilla, receta) {
      if (zonas[Z.i]) desarmar(zonas[Z.i]);
      const azar = HP.dados(semilla + 17), rango = GR.rango[Z.i] || 0, raiz = new THREE.Group(), tipos = (receta && receta.tipos) || sortearPiezas(Z, azar, rango), vel = Math.min(1.35, (receta ? receta.vel : 1) + (Z.deSinFin ? 0 : rango * 0.06)); grietas.grupos[Z.i].g.add(raiz);
      const lista = Z.casillas.map((l, n) => {
        if (!tipos[n]) return null;
        const q = { tipo: tipos[n], x: l.x, z: l.z, dx: l.dx, dz: l.dz, y: M.alturaEn(l.x, l.z), fase: azar() * 9, vel, azar, raiz: new THREE.Group(), pl: [], cols: [], geos: [] }, gr = new THREE.Group(); raiz.add(q.raiz); q.raiz.add(gr);
        gr.position.set(q.x, q.y, q.z); gr.rotation.y = Math.atan2(-q.dx, -q.dz); // X propio = cruzando el sendero
        q.paso = HACER[q.tipo](q, gr, Z); return q;
      }).filter(Boolean);
      const torre = armarTorre(Z, raiz, azar); for (const o of torre.pl) o.m.position.set(o.x, o.top, o.z);
      const chicos = Z.cofres.map((c) => { const y = M.alturaEn(c.x, c.z), k = crearCofre(raiz, c.x, y, c.z); k.cofre.rotation.y = Math.atan2(Z.x - c.x, Z.z - c.z); const luz = marca(raiz, Z, 2.4); luz.position.set(c.x, y + 0.12, c.z); luz.material.color.set(0xffc83a); return Object.assign(k, { x: c.x, z: c.z, y, luz }); });
      zonas[Z.i] = { semilla, receta: receta || null, raiz, lista, torre, chicos, pl: torre.pl.concat(...lista.map((q) => q.pl)) };
    }
    const chicoLleno = (i, k) => { if (sf()) return !(sf().chicos & (1 << k)); const c = GR.chicos[i]; return c.r !== (GR.rango[i] || 0) || !(c.b & (1 << k)); };
    function abrirChico(i, k, c) {
      const S = sf(), r = S ? Math.min(8, S.rango - 1) : GR.rango[i] || 0, o = GR.chicos[i], n = 5 + r * 2; if (S) S.chicos |= 1 << k; else { if (o.r !== r) { o.r = r; o.b = 0; } o.b |= 1 << k; } C.gemas += n; J.vida = Math.min(J.vidaMax, J.vida + 4);
      combate.particulas(14, 'estrella', c.x, c.y + 1, c.z, 5); combate.sonidoGema(); combate.mensaje('¡Cofre! +' + n + ' 💎', 1.8, '#ffd36b'); HP.guardado.guardar();
    }

    // el piso bajo los pies: la plataforma más alta que no esté por encima de los pies
    let act = null, sobre = null, avisada = null, tAviso = 0;
    HP.plataformas = { suelo(x, z, pies) {
      sobre = null; if (!act) return -Infinity; let y = -Infinity;
      for (const o of act.pl) if (o.activa && o.top <= pies + 0.36 && o.top > y) { const X = x - o.x, Y = z - o.z; if (Math.abs(X * o.cs - Y * o.sn) < o.h + 0.15 && Math.abs(X * o.sn + Y * o.cs) < o.hz + 0.15) { y = o.top; sobre = o; } }
      return y;
    } };
    function moverPlataformas(pl, dt, t) {
      const encima = sobre && jugador.enSuelo && Math.abs(p.y - sobre.top) < 0.4 ? sobre : null;
      for (const o of pl) {
        if (o.tipo === 'fija') continue; const x = o.x, z = o.z;
        if (o.tipo === 'lado') { const s = Math.sin(t * 0.9 + o.n) * 1.5, r = Math.atan2(o.x0 - o.cx, o.z0 - o.cz); o.x = o.x0 + Math.sin(r) * s; o.z = o.z0 + Math.cos(r) * s; }
        else if (o.tipo === 'sube') o.top = o.top0 + Math.sin(t * 1.1 + o.n) * 0.4;
        else if (o.tipo === 'hunde') o.top = Math.max(o.top0 - 2.2, Math.min(o.top0, o.top + (o === encima ? -0.8 : 0.9) * dt));
        else { // cae: tiembla, se cae y a los 3 s vuelve
          if (o.t > 0 || o === encima) o.t += dt;
          if (o.t > 1.1) { o.activa = false; o.top = o.top0 - Math.pow(o.t - 1.1, 2) * 11; } if (o.t > 4) { o.t = 0; o.activa = true; o.top = o.top0; }
          o.m.visible = o.t < 2.6; o.m.rotation.z = o.t > 0 && o.t < 1.1 ? Math.sin(t * 45) * 0.025 : 0;
        }
        if (o === encima) { p.x += o.x - x; p.z += o.z - z; if (o.activa) p.y = o.top; }
        o.m.position.set(o.x, o.top, o.z);
      }
    }
    function actualizar(dt, t) {
      const Z = HP.zonaActual; if (Z && (!zonas[Z.i] || zonas[Z.i].semilla !== Z.semilla || zonas[Z.i].receta !== (Z.receta || null))) armar(Z, Z.semilla, Z.receta); act = Z ? zonas[Z.i] : null; api.t = t; if (!act) { avisada = null; return; }
      if (avisada !== Z) { avisada = Z; tAviso = 5; } // al llegar, después del cartel de la zona
      if (tAviso > 0 && (tAviso -= dt) <= 0 && lleno(Z.i)) misiones.mensaje('Cuidado con las trampas: esperá el momento, saltalas o rodealas. 🎁 Hay tres cofres y 🔥 un refugio: miralos en el mapa.');
      texLiquido.offset.set(Math.sin(t * 0.13) * 0.3, t * 0.02);
      for (const q of act.lista) { const d = Math.hypot(q.x - p.x, q.z - p.z); q.raiz.visible = d < 100; if (d < 70) q.paso(dt, t * q.vel); }
      act.chicos.forEach((c, k) => { const si = chicoLleno(Z.i, k); c.luz.visible = si; c.tapa.rotation.x += ((si ? 0 : -1.9) - c.tapa.rotation.x) * Math.min(1, dt * 5); if (si && Math.hypot(p.x - c.x, p.z - c.z) < 1.6 && !J.muerto) abrirChico(Z.i, k, c); });
      const T = act.torre, hay = lleno(Z.i); moverPlataformas(act.pl, dt, t);
      T.haz.visible = hay; T.tapa.rotation.x += ((hay ? 0 : -1.9) - T.tapa.rotation.x) * Math.min(1, dt * 5);
      if (hay && Math.hypot(p.x - T.x, p.z - T.z) < 1.5 && Math.abs(p.y - T.top) < 0.6) abrirCofre(Z.i, T);
    }
    const prev = HP.marcasMapa;
    HP.marcasMapa = () => (HP.zonaActual ? prev().concat(lleno(HP.zonaActual.i) ? [{ x: HP.zonaActual.saltos.x, z: HP.zonaActual.saltos.z, icono: '🎁' }] : [], act ? act.chicos.filter((c, k) => chicoLleno(HP.zonaActual.i, k)).map((c) => ({ x: c.x, z: c.z, icono: '🎁' })) : []) : prev());
    const api = { armar, sortearPiezas, TODAS, PROPIAS, actualizar, zonas, golpes: {}, t: 0, lleno };
    HP.trampas = api; return api;
  };
})();
