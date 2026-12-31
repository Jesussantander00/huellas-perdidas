// ============================================================
// Mundo abierto · el pueblo de San Huellas (plan de realismo, fase 1)
// ============================================================
// En el centro del valle: calles de asfalto con líneas pintadas, cordones y veredas,
// una plaza con fuente, almacén y veterinaria con interior, panadería, comisaría,
// municipalidad, estación de servicio, taller y casas; faroles que se prenden de
// noche, semáforos, postes con cables, carteles, bancos y árboles. Rutas de asfalto
// salen hacia el bosque, la zona de búsqueda y la pradera.
//
// Rendimiento: todo lo que comparte material se junta en una sola malla (pocas
// llamadas de dibujo); lo chico se deja de dibujar lejos; de noche las ventanas y
// los faroles brillan con material, sin luces de verdad.
(function () {
  const HP = (window.HP = window.HP || {});

  HP.crearPueblo = function (escena, jugador, vivo, misiones) {
    const M = HP.mundo, C = M.colisiones, P = M.PUEBLO, Y = P.y, YV = Y + 0.15; // calle y vereda
    let semilla = 11; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);

    // =====================================================================
    // texturas hechas con código (las superficies que no hay en Poly Haven del proyecto)
    // =====================================================================
    function lienzo(n, dibujar, rep = true) {
      const c = document.createElement('canvas'); c.width = c.height = n; dibujar(c.getContext('2d'), n);
      const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = HP.finura || 4; return t;
    }
    const puntos = (x, n, k, colores, tam = 2) => { for (let i = 0; i < k; i++) { x.fillStyle = colores[Math.floor(azar() * colores.length)]; x.fillRect(azar() * n, azar() * n, tam * (0.5 + azar()), tam * (0.5 + azar())); } };
    const cargaFoto = new THREE.TextureLoader();
    function foto(k, color = true) { const t = cargaFoto.load(HP.TEX_CASAS[k]); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (color) t.encoding = THREE.sRGBEncoding; t.anisotropy = HP.finura || 4; return t; }
    const TEX = {
      // asfalto, vereda, revoque, ladrillo, tejas y puerta: fotos reales (Poly Haven, CC0; casas-datos.js)
      asfalto: foto('asfalto'), vereda: foto('vereda'), revoque: foto('revoque'), ladrillo: foto('ladrillo'), tejas: foto('tejas'), puerta: foto('puerta'),
      // baldosa de la plaza: dibujo en damero terracota y beige (tesela de 2 m)
      plaza: lienzo(256, (x, n) => {
        const q = n / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#b0673f' : '#d8c7a2'; x.fillRect(i * q, j * q, q, q); }
        puntos(x, n, 1800, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.1)'], 2);
        x.strokeStyle = 'rgba(60,50,40,.5)'; x.lineWidth = 1.5; for (let a = 0; a <= n; a += q) { x.beginPath(); x.moveTo(a, 0); x.lineTo(a, n); x.stroke(); x.beginPath(); x.moveTo(0, a); x.lineTo(n, a); x.stroke(); }
      }),
      // pintura de la calle: descascarada y con los bordes comidos
      gastada: lienzo(256, (x, n) => { x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); puntos(x, n, 900, ['rgba(90,90,90,.35)', 'rgba(140,140,140,.35)'], 5); x.globalCompositeOperation = 'destination-out'; puntos(x, n, 620, ['#000'], 4); puntos(x, n, 14, ['#000'], 14); for (let i = 0; i < 260; i++) { const a = azar() * n, b = azar() * azar() * 14; x.fillRect(a, azar() < 0.5 ? 0 : n - b, 7, b); } }),
      // chapa acanalada (tesela de 2 m)
      chapa: lienzo(128, (x, n) => { for (let a = 0; a < n; a += 8) { const g = x.createLinearGradient(a, 0, a + 8, 0); g.addColorStop(0, '#7b8088'); g.addColorStop(0.5, '#c3c7cc'); g.addColorStop(1, '#6d7178'); x.fillStyle = g; x.fillRect(a, 0, 8, n); } puntos(x, n, 300, ['rgba(120,70,40,.25)'], 3); }),
      // piso de madera de los interiores (tesela de 2 m)
      madera: lienzo(256, (x, n) => { for (let f = 0; f < 8; f++) { const b = 0.85 + azar() * 0.25; x.fillStyle = `rgb(${150 * b | 0},${102 * b | 0},${64 * b | 0})`; x.fillRect(0, f * n / 8, n, n / 8 - 2); for (let k = 0; k < 30; k++) { x.fillStyle = 'rgba(70,40,20,.25)'; x.fillRect(azar() * n, f * n / 8 + azar() * n / 8, 20 + azar() * 40, 1); } x.fillStyle = '#4a2e1a'; x.fillRect(azar() * n, f * n / 8, 2, n / 8); } }),
      // ventana: marco, vidrio con reflejo y cortina (una por hueco, sin repetir)
      ventana: lienzo(128, (x, n) => {
        x.fillStyle = '#efe9dd'; x.fillRect(0, 0, n, n);
        const g = x.createLinearGradient(0, 0, n, n); g.addColorStop(0, '#9fb6c8'); g.addColorStop(0.45, '#4d6070'); g.addColorStop(1, '#2c3640'); x.fillStyle = g; x.fillRect(8, 8, n - 16, n - 16);
        x.fillStyle = 'rgba(240,220,170,.55)'; x.fillRect(10, 10, 22, n - 20); x.fillRect(n - 32, 10, 22, n - 20); // cortinas
        x.fillStyle = '#efe9dd'; x.fillRect(n / 2 - 3, 8, 6, n - 16); x.fillRect(8, n / 2 - 3, n - 16, 6);
        x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.moveTo(14, n - 14); x.lineTo(40, 14); x.lineTo(56, 14); x.lineTo(30, n - 14); x.fill();
      }, false),
      // la misma ventana encendida de noche (luz cálida detrás de las cortinas)
      ventanaLuz: lienzo(128, (x, n) => {
        x.fillStyle = '#000'; x.fillRect(0, 0, n, n);
        const g = x.createRadialGradient(n / 2, n / 2, 4, n / 2, n / 2, n * 0.6); g.addColorStop(0, '#ffe2a0'); g.addColorStop(1, '#d08a3a'); x.fillStyle = g; x.fillRect(8, 8, n - 16, n - 16);
        x.fillStyle = '#000'; x.fillRect(n / 2 - 3, 8, 6, n - 16); x.fillRect(8, n / 2 - 3, n - 16, 6);
      }, false),
      // persiana metálica del taller
      persiana: lienzo(128, (x, n) => { for (let a = 0; a < n; a += 6) { x.fillStyle = a % 12 ? '#8b9096' : '#a7abb1'; x.fillRect(0, a, n, 6); } }),
    };
    // escala de cada textura en metros (cuánto mide una tesela)
    const TESELA = { asfalto: 3, vereda: 2.4, plaza: 2, revoque: 1.8, hormigon: 1.8, ladrillo: 1.6, tejas: 3.4, chapa: 2, madera: 2 };

    // =====================================================================
    // materiales y el juntador de mallas (una malla por material)
    // =====================================================================
    const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.9, metalness: 0, envMapIntensity: 0.35 }, o));
    const MAT = {
      asfalto: std({ map: TEX.asfalto, roughness: 0.95, color: 0xffffff }),
      vereda: std({ map: TEX.vereda, color: 0xc8c8c8 }),
      cordon: std({ map: TEX.revoque, color: 0x6f6d68 }),
      plaza: std({ map: TEX.plaza, color: 0x8c8c8c }), // (más apagada: al mediodía se quemaba)
      ladrillo: std({ map: TEX.ladrillo }),
      tejas: std({ map: TEX.tejas, roughness: 0.85 }),
      chapa: std({ map: TEX.chapa, color: 0xcfcfcf, roughness: 0.45, metalness: 0.6, envMapIntensity: 0.7 }),
      madera: std({ map: TEX.madera, color: 0xffffff, emissive: 0x2a1a0e, emissiveIntensity: 0.6 }),
      maderaOscura: std({ color: 0x4a3020 }),
      pinturaBlanca: std({ color: 0xb5b4ae, roughness: 0.7 }), lineaBlanca: std({ map: TEX.gastada, alphaTest: 0.5, color: 0x9b9b95, roughness: 0.85 }),
      pinturaAmarilla: std({ map: TEX.gastada, alphaTest: 0.5, color: 0xb08a2a, roughness: 0.85 }),
      metal: std({ color: 0x3b4047, roughness: 0.45, metalness: 0.7, envMapIntensity: 0.6 }),
      metalClaro: std({ color: 0xa9aeb5, roughness: 0.4, metalness: 0.75, envMapIntensity: 0.7 }),
      hormigon: std({ map: TEX.revoque, color: 0xa9a59c }),
      piedra: std({ color: 0x4a4742, roughness: 0.95, flatShading: true }),
      tronco: std({ color: 0x5a4030 }),
      copa: std({ color: 0x3f6b2b, flatShading: true, envMapIntensity: 0.15 }),
      vidrio: std({ map: TEX.ventana, emissiveMap: TEX.ventanaLuz, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.25, metalness: 0.1, envMapIntensity: 0.9 }),
      vidrioOscuro: std({ map: TEX.ventana, roughness: 0.25, metalness: 0.1, envMapIntensity: 0.9 }),
      puerta: std({ map: TEX.puerta, roughness: 0.6 }),
      marco: std({ color: 0xcfc9bb, roughness: 0.55 }), marcoOscuro: std({ color: 0x3c2616, roughness: 0.6 }),
      postigoVerde: std({ color: 0x2f5a45, roughness: 0.6 }), postigoAzul: std({ color: 0x3d5f85, roughness: 0.6 }), postigoMadera: std({ color: 0x55341d, roughness: 0.65 }),
      reja: std({ color: 0x1d1f22, roughness: 0.5, metalness: 0.6 }), barro: std({ color: 0xa85a38 }), hojas: std({ color: 0x4f7a35, flatShading: true, envMapIntensity: 0.15 }), flor: std({ color: 0xd23f5a, flatShading: true }),
      persiana: std({ map: TEX.persiana, metalness: 0.4, roughness: 0.5 }),
      foco: new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffc878, emissiveIntensity: 0.1, roughness: 0.3 }),
      agua: std({ color: 0x17404f, roughness: 0.16, metalness: 0.1, envMapIntensity: 0.45, transparent: true, opacity: 0.85 }),
      paredInterior: std({ map: TEX.revoque, color: 0xf0e6d2, emissive: 0x3a3226, emissiveIntensity: 1 }),
      cable: new THREE.MeshBasicMaterial({ color: 0x1b1b1b }),
    };
    // las paredes pintadas: un material por color (revoque teñido)
    const COLORES = { crema: 0xf1e2c0, celeste: 0xa9cbe0, rosa: 0xe8b7a8, verdeAgua: 0xa8d5c2, amarillo: 0xf0d27a, blanco: 0xf4f1ea, salmon: 0xeaa27a, azul: 0x5f86b5, gris: 0xbab7b0 };
    for (const [k, c] of Object.entries(COLORES)) MAT['pared_' + k] = std({ map: TEX.revoque, color: new THREE.Color(c).multiplyScalar(0.74) }); // (más apagado: al sol no se queman)
    for (const m of [MAT.asfalto, MAT.vereda, MAT.plaza, MAT.ladrillo, MAT.tejas, MAT.chapa, MAT.madera, MAT.paredInterior, ...Object.keys(COLORES).map((k) => MAT['pared_' + k])]) if (m.map) m.map.repeat.set(1, 1);
    // relieve real (normal maps CC0): el asfalto granulado, el cemento, el revoque y la madera
    if (!(HP.calidad && HP.calidad.nombre === 'baja')) {
      const poner = (m, t, f) => { m.normalMap = t; m.normalScale.set(f, f); m.needsUpdate = true; };
      for (const [k, f] of [['asfalto', 0.8], ['vereda', 1], ['ladrillo', 1.1], ['tejas', 1.3], ['puerta', 1]]) poner(MAT[k], foto(k + '_n', false), f);
      const r = foto('revoque_n', false); for (const k of Object.keys(COLORES)) poner(MAT['pared_' + k], r, 0.5); poner(MAT.hormigon, r, 1); poner(MAT.paredInterior, r, 0.4); poner(MAT.plaza, r, 0.5);
      if (HP.NORMALES) { const t = cargaFoto.load(HP.NORMALES.madera); t.wrapS = t.wrapT = THREE.RepeatWrapping; poner(MAT.madera, t, 0.6); }
    }

    const baldes = new Map(); // material → { pos, nor, uv }
    const balde = (k) => { if (!baldes.has(k)) baldes.set(k, { pos: [], nor: [], uv: [] }); return baldes.get(k); };
    const mtx = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), e3 = new THREE.Euler(0, 0, 0, 'YXZ'), s3 = new THREE.Vector3();
    function agregar(geo, k, x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      e3.set(rx, ry, rz); q4.setFromEuler(e3); mtx.compose(v3.set(x, y, z), q4, s3.set(sx, sy, sz)); g.applyMatrix4(mtx);
      const b = balde(k), p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv ? g.attributes.uv.array : null;
      for (let i = 0; i < p.length; i++) b.pos.push(p[i]);
      for (let i = 0; i < n.length; i++) b.nor.push(n[i]);
      if (u) for (let i = 0; i < u.length; i++) b.uv.push(u[i]); else for (let i = 0; i < p.length / 3 * 2; i++) b.uv.push(0);
      g.dispose();
    }
    // caja con la textura a escala real (cada cara repite según sus metros)
    function caja(w, h, d, k) {
      const g = new THREE.BoxGeometry(w, h, d), t = TESELA[(k.split('_')[0] === 'pared' ? 'revoque' : k)] || 0;
      if (t) {
        const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
        for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, uv.getX(j) * dims[f][0] / t, uv.getY(j) * dims[f][1] / t); }
      }
      return g;
    }
    const pon = (w, h, d, k, x, y, z, ry = 0) => agregar(caja(w, h, d, k), k, x, y + h / 2, z, ry);
    // plano horizontal con textura a escala real
    function piso(x0, z0, x1, z1, y, k) {
      const w = x1 - x0, d = z1 - z0, g = new THREE.PlaneGeometry(w, d), t = TESELA[k] || 1, uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / t + x0 / t, uv.getY(i) * d / t + z0 / t);
      agregar(g, k, (x0 + x1) / 2, y, (z0 + z1) / 2, 0, -Math.PI / 2);
    }

    // =====================================================================
    // calles, líneas, cordones y veredas
    // =====================================================================
    for (const c of P.calles) piso(c.r[0], c.r[1], c.r[2], c.r[3], Y + 0.03, 'asfalto');
    // las esquinas: asfalto sin líneas; las líneas cortadas en los cruces
    const cruces = [];
    for (const a of P.calles) for (const b of P.calles) if (a !== b && a.eje === 'x' && b.eje === 'z') cruces.push([b.r[0], a.r[1], b.r[2], a.r[3]]);
    const enCruce = (x, z, m = 0) => cruces.some((c) => x >= c[0] - m && x <= c[2] + m && z >= c[1] - m && z <= c[3] + m);
    for (const c of P.calles) {
      const [x0, z0, x1, z1] = c.r, largo = c.eje === 'x' ? x1 - x0 : z1 - z0;
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      for (let s = 1; s < largo - 1; s += 4.5) { // línea del medio, cortada (3 m pintados, 1,5 sin pintar)
        const x = c.eje === 'x' ? x0 + s + 1.5 : cx, z = c.eje === 'x' ? cz : z0 + s + 1.5;
        if (enCruce(x, z, 6)) continue;
        agregar(new THREE.PlaneGeometry(c.eje === 'x' ? 3 : 0.15, c.eje === 'x' ? 0.15 : 3), 'pinturaAmarilla', x, Y + 0.045, z, 0, -Math.PI / 2);
      }
      // sendas peatonales (cebras) a los dos lados de cada cruce
      for (const k of cruces) {
        const ccx = (k[0] + k[2]) / 2, ccz = (k[1] + k[3]) / 2;
        for (const lado of [-1, 1]) for (let f = -3; f <= 3; f++) {
          if (c.eje === 'x' && ccz >= z0 && ccz <= z1) agregar(new THREE.PlaneGeometry(2.2, 0.45), 'lineaBlanca', ccx + lado * 6.5, Y + 0.045, ccz + f * 1.05, 0, -Math.PI / 2);
          if (c.eje === 'z' && ccx >= x0 && ccx <= x1) agregar(new THREE.PlaneGeometry(0.45, 2.2), 'lineaBlanca', ccx + f * 1.05, Y + 0.045, ccz + lado * 6.5, 0, -Math.PI / 2);
        }
      }
    }
    // manzanas: cordón alrededor, vereda de 2,5 m y el terreno (pasto) adentro
    const VEREDA = 2.5;
    for (const [x0, z0, x1, z1] of P.manzanas) {
      piso(x0, z0, x1, z0 + VEREDA, YV + 0.012, 'vereda'); piso(x0, z1 - VEREDA, x1, z1, YV + 0.012, 'vereda');
      piso(x0, z0 + VEREDA, x0 + VEREDA, z1 - VEREDA, YV + 0.012, 'vereda'); piso(x1 - VEREDA, z0 + VEREDA, x1, z1 - VEREDA, YV + 0.012, 'vereda');
      // cordón: un borde de hormigón 20 cm, apenas más alto que la vereda
      pon(x1 - x0, 0.2, 0.22, 'cordon', (x0 + x1) / 2, Y - 0.02, z0 + 0.11); pon(x1 - x0, 0.2, 0.22, 'cordon', (x0 + x1) / 2, Y - 0.02, z1 - 0.11);
      pon(0.22, 0.2, z1 - z0, 'cordon', x0 + 0.11, Y - 0.02, (z0 + z1) / 2); pon(0.22, 0.2, z1 - z0, 'cordon', x1 - 0.11, Y - 0.02, (z0 + z1) / 2);
    }
    // muro de contención: donde el terreno baja, la manzana y la punta de la calle no quedan en el aire
    for (const [x0, z0, x1, z1] of [...P.manzanas, ...P.calles.map((c) => c.r)]) {
      const e = P.calles.some((c) => c.r[0] === x0 && c.r[1] === z0) ? Y : YV, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, H = 4;
      for (const [w, d, x, z] of [[x1 - x0, 0.2, cx, z0 + 0.12], [x1 - x0, 0.2, cx, z1 - 0.12], [0.2, z1 - z0, x0 + 0.12, cz], [0.2, z1 - z0, x1 - 0.12, cz]]) {
        let baja = false; for (let k = 0; k <= 8; k++) { const q = k / 8 - 0.5, a = w > d ? x + q * w : x + Math.sign(x - cx) * 0.8, b = w > d ? z + Math.sign(z - cz) * 0.8 : z + q * d; if (M.alturaEn(a, b) < Y - 0.12) baja = true; }
        if (baja) pon(w, H, d, 'hormigon', x, e - H, z);
      }
    }
    // la plaza: baldosas
    { const [x0, z0, x1, z1] = P.plaza; piso(x0, z0, x1, z1, YV + 0.014, 'plaza'); }

    // rutas de asfalto que salen del pueblo: siguen el terreno, con banquina y línea del medio
    function rutaGeo(pts, ancho) {
      const curva = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
      const n = Math.ceil(curva.getLength() / 2), pos = [], uv = [], idx = [];
      let s = 0, ant = null;
      for (let i = 0; i <= n; i++) {
        const p = curva.getPointAt(i / n), t = curva.getTangentAt(i / n), nx = -t.z, nz = t.x;
        if (ant) s += p.distanceTo(ant); ant = p.clone();
        for (const lado of [-1, 1]) { const x = p.x + nx * lado * ancho / 2, z = p.z + nz * lado * ancho / 2; pos.push(x, M.alturaEn(x, z) + 0.09, z); uv.push((lado + 1) / 2 * ancho / TESELA.asfalto, s / TESELA.asfalto); }
        if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } // (de este lado miran hacia arriba)
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      return { g, curva };
    }
    const matRuta = MAT.ruta = MAT.asfalto.clone(); matRuta.alphaTest = 0.5; matRuta.polygonOffset = true; matRuta.polygonOffsetFactor = -1;
    matRuta.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aBorde; varying vec2 vBorde; varying vec2 vPisoR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBorde = aBorde; vPisoR = position.xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vBorde, vPisoR;
        float hR(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float nR(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hR(i), hR(i+vec2(1,0)), f.x), mix(hR(i+vec2(0,1)), hR(i+vec2(1,1)), f.x), f.y); }`)
        .replace('#include <alphatest_fragment>', `
          float rR = nR(vPisoR * 1.1) * 0.55 + nR(vPisoR * 4.3) * 0.3 + nR(vPisoR * 11.0) * 0.15, bR = (1.0 - abs(vBorde.x)) * ${(P.anchoRuta / 2).toFixed(2)};
          float queda = min(bR - rR * 0.75, (vBorde.y - rR * 9.0) * 0.35);
          diffuseColor.rgb *= mix(vec3(1.5, 1.3, 1.02), vec3(1.0), smoothstep(0.0, 0.9, queda));   // tierra que se mete en la orilla
          diffuseColor.a = queda > 0.0 ? 1.0 : 0.0;
          #include <alphatest_fragment>`);
    };
    matRuta.customProgramCacheKey = () => 'ruta-rota';
    for (const r of P.rutas) {
      const { g, curva } = rutaGeo(r, P.anchoRuta);
      { // banquina: el asfalto se rompe en los bordes y se pierde en la tierra al final de la ruta
        const m = new THREE.Mesh(g, matRuta), q = g.attributes.position, a = new Float32Array(q.count * 2), cxP = P.x, czP = P.z, f0 = false, L0 = curva.getLength(), u = g.attributes.uv, fin = u.getY(u.count - 1);
        const libre = (i) => !M.enCalle(q.getX(i) + (q.getX(i) - cxP) * 0.02, q.getZ(i) + (q.getZ(i) - czP) * 0.02), f1 = libre(q.count - 1) || libre(q.count - 2); for (let i = 0; i < q.count; i++) { const s = u.getY(i) / fin * L0; a[i * 2] = i % 2 ? 1 : -1; a[i * 2 + 1] = Math.min(f0 ? s : 99, f1 ? L0 - s : 99); }
        g.setAttribute('aBorde', new THREE.BufferAttribute(a, 2)); m.receiveShadow = true; m.renderOrder = 1; escena.add(m);
      }
      const L = curva.getLength();
      for (let s = 2; s < L - 2; s += 4.5) { // línea del medio cortada
        const p = curva.getPointAt(s / L), t = curva.getTangentAt(s / L);
        if (M.pesoPueblo(p.x, p.z) > 0.999 && M.enCalle(p.x, p.z)) continue;
        agregar(new THREE.PlaneGeometry(3, 0.15), 'pinturaAmarilla', p.x, M.alturaEn(p.x, p.z) + 0.11, p.z, -Math.atan2(t.z, t.x), -Math.PI / 2, 0);
      }
    }

    // =====================================================================
    // edificios
    // =====================================================================
    const edificios = [], interiores = [], carteles = [];
    // cartel con texto (material propio, sin juntar)
    function cartel(texto, fondo, color, w, h, x, y, z, ry, fuente = 'bold 54px Georgia, serif') {
      const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
      const g = c.getContext('2d'); g.fillStyle = fondo; g.fillRect(0, 0, c.width, c.height);
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 6; g.strokeRect(8, 8, c.width - 16, c.height - 16);
      g.fillStyle = color; g.font = fuente; g.textAlign = 'center'; g.textBaseline = 'middle';
      let tam = parseInt(fuente.match(/(\d+)px/)[1], 10); while (g.measureText(texto).width > c.width - 40 && tam > 16) { tam -= 2; g.font = fuente.replace(/\d+px/, tam + 'px'); }
      g.fillText(texto, c.width / 2, c.height / 2 + 2);
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = HP.finura || 4;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.05 }));
      m.position.set(x, y, z); m.rotation.y = ry; escena.add(m); carteles.push(m); return m;
    }
    // un edificio: x, z (centro), w (ancho, a lo largo de la calle), d (fondo), h (alto),
    // frente: hacia dónde mira la puerta ('n' -z, 's' +z, 'e' +x, 'o' -x)
    function edificio(o) {
      const { x, z, w, d, h, frente = 'n', pared = 'pared_crema', techo = 'dos', nombre = null, colorCartel = '#7a2e1c', interior = false, puerta = 'puerta', toldo = null } = o;
      const ry = { n: Math.PI, s: 0, e: Math.PI / 2, o: -Math.PI / 2 }[frente];
      // a coordenadas del mundo: (a = a lo ancho del frente, b = hacia atrás desde el frente)
      const fx = Math.sin(ry), fz = Math.cos(ry), ax = Math.cos(ry), az = -Math.sin(ry); // f: hacia la calle; a: a lo ancho
      const W = (frente === 'n' || frente === 's') ? w : d, D = (frente === 'n' || frente === 's') ? d : w; // tamaño en X y Z del mundo
      const at = (a, b, y) => [x + ax * a - fx * b, y, z + az * a - fz * b]; // b>0 = hacia adentro
      const y0 = YV;
      if (!interior) {
        pon(W, h, D, pared, x, y0, z);
        C.caja(x, z, W + 0.1, D + 0.1, 0);
      } else {
        // paredes de 25 cm con un hueco de puerta de 1,6 m en el frente
        const e = 0.25, hp = 2.4, hueco = 1.6;
        const lado = (a0, a1, b0, b1, alto, yb = 0) => { const [cx0, , cz0] = at((a0 + a1) / 2, (b0 + b1) / 2, 0); const lw = Math.abs(a1 - a0), lb = Math.abs(b1 - b0); const gw = Math.abs(ax) > 0.5 ? lw : lb, gd = Math.abs(ax) > 0.5 ? lb : lw; pon(gw, alto, gd, pared, cx0, y0 + yb, cz0); if (!yb) C.caja(cx0, cz0, gw, gd, 0); };
        lado(-w / 2, -hueco / 2, -d / 2, -d / 2 + e, h); lado(hueco / 2, w / 2, -d / 2, -d / 2 + e, h); lado(-hueco / 2, hueco / 2, -d / 2, -d / 2 + e, h - hp, hp);
        lado(-w / 2, w / 2, d / 2 - e, d / 2, h); lado(-w / 2, -w / 2 + e, -d / 2, d / 2, h); lado(w / 2 - e, w / 2, -d / 2, d / 2, h);
        // adentro: paredes claras con luz propia y piso de madera
        const [ix, , iz] = at(0, 0, 0), IW = W - 2 * e - 0.02, ID = D - 2 * e - 0.02;
        pon(IW, h - 0.05, 0.02, 'paredInterior', ix, y0, iz - ID / 2 + 0.01); pon(IW, h - 0.05, 0.02, 'paredInterior', ix, y0, iz + ID / 2 - 0.01);
        pon(0.02, h - 0.05, ID, 'paredInterior', ix - IW / 2 + 0.01, y0, iz); pon(0.02, h - 0.05, ID, 'paredInterior', ix + IW / 2 - 0.01, y0, iz);
        piso(ix - IW / 2, iz - ID / 2, ix + IW / 2, iz + ID / 2, y0 + 0.02, 'madera');
        pon(IW, 0.05, ID, 'paredInterior', ix, y0 + h - 0.06, iz); // cielorraso
        interiores.push({ x0: ix - IW / 2, z0: iz - ID / 2, x1: ix + IW / 2, z1: iz + ID / 2, y0, y1: y0 + h - 0.1, nombre });
      }
      // zócalo oscuro (en los locales con interior, solo por fuera de las paredes)
      if (!interior) pon(W + 0.06, 0.5, D + 0.06, 'hormigon', x, y0, z);
      // techo
      // pieza(…): una caja pegada a una cara de la casa: u a lo largo de la cara, n hacia afuera
      const cara = (a, b, giro) => { const [px, , pz] = at(a, b, 0), r = ry + giro, s = Math.sin(r), c = Math.cos(r); return (geo, k, u, y, n, rx = 0, rz = 0) => agregar(geo, k, px + c * u + s * n, y0 + y, pz - s * u + c * n, r, rx, rz); };
      const tubo = (r, l, lados = 8) => new THREE.CylinderGeometry(r, r, l, lados);
      const medio = cara(0, 0, 0);
      if (techo === 'dos') { // dos aguas de tejas con alero, cumbrera, cenefas y canaletas
        const al = 0.6, hr = Math.min(3, d * 0.33), corre = d / 2 + al, L = Math.hypot(corre, hr), inc = Math.atan2(hr, corre), an = w + al * 2;
        for (const giro of [0, Math.PI]) {
          const f = cara(0, 0, giro);
          f(caja(an, 0.1, L, 'tejas'), 'tejas', 0, h + hr / 2 + 0.06, corre / 2, inc);
          f(caja(an - 0.04, 0.05, L - 0.04, 'x'), 'marcoOscuro', 0, h + hr / 2 - 0.02, corre / 2, inc);
          for (const s of [-1, 1]) f(caja(0.07, 0.2, L + 0.04, 'x'), 'marcoOscuro', s * an / 2, h + hr / 2 + 0.03, corre / 2, inc); // cenefas
          f(tubo(0.075, an), 'metalClaro', 0, h - 0.02, corre + 0.06, 0, Math.PI / 2);                                              // canaleta
          f(tubo(0.045, h - 0.1), 'metalClaro', (w / 2 - 0.12), h / 2, d / 2 + 0.07);                                               // bajada
          const cd = tubo(0.045, al + 0.1); f(cd, 'metalClaro', w / 2 - 0.12, h - 0.06, d / 2 + al / 2 + 0.03, Math.PI / 2);
        }
        medio(tubo(0.13, an + 0.04), 'tejas', 0, h + hr + 0.08, 0, 0, Math.PI / 2);
        const hk = hr * al / corre, tri = new THREE.Shape(); tri.moveTo(-d / 2, 0); tri.lineTo(d / 2, 0); tri.lineTo(d / 2, hk); tri.lineTo(0, hr); tri.lineTo(-d / 2, hk); tri.lineTo(-d / 2, 0);
        for (const s of [-1, 1]) {
          const f = cara(s * w / 2, 0, s * Math.PI / 2), g = new THREE.ExtrudeGeometry(tri, { depth: 0.2, bevelEnabled: false }), uv = g.attributes.uv;
          for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / TESELA.revoque, uv.getY(i) / TESELA.revoque);
          f(g, pared, 0, h, -0.2);
          f(caja(0.62, 0.62, 0.08, 'x'), 'marco', 0, h + hr * 0.42, 0.02); for (let i = 0; i < 5; i++) f(caja(0.5, 0.05, 0.06, 'x'), 'marcoOscuro', 0, h + hr * 0.42 - 0.2 + i * 0.1, 0.06, 0.5); // respiradero
        }
        const ca = (azar() < 0.5 ? -1 : 1) * w * 0.27, cb = d * 0.16, yc = h + hr * (1 - cb / corre); // chimenea de ladrillo
        const ch = cara(ca, cb, 0); ch(caja(0.75, 1.7, 0.75, 'ladrillo'), 'ladrillo', 0, yc + 0.35, 0); ch(caja(0.95, 0.1, 0.95, 'x'), 'hormigon', 0, yc + 1.24, 0); ch(tubo(0.15, 0.4, 10), 'barro', 0, yc + 1.48, 0);
      } else if (techo === 'chapa') {
        pon(W + 0.8, 0.12, D + 0.8, 'chapa', x, y0 + h, z);
      } else { // terraza: cornisa, parapeto y tanque de agua
        pon(W + 0.44, 0.14, D + 0.44, 'hormigon', x, y0 + h - 0.05, z); pon(W, 0.06, D, 'hormigon', x, y0 + h + 0.06, z);
        for (const [a, b, l, giro] of [[0, -d / 2, w, 0], [0, d / 2, w, Math.PI], [w / 2, 0, d, Math.PI / 2], [-w / 2, 0, d, -Math.PI / 2]]) { const f = cara(a, b, giro); f(caja(l, 0.7, 0.2, pared), pared, 0, h + 0.4, -0.1); f(caja(l + 0.1, 0.08, 0.32, 'hormigon'), 'hormigon', 0, h + 0.78, -0.1); }
        const t = cara(w * 0.24, d * 0.2, 0); for (const [u, n] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) t(caja(0.1, 1, 0.1, 'x'), 'hormigon', u, h + 0.55, n);
        t(caja(1.3, 0.1, 1.3, 'x'), 'hormigon', 0, h + 1.08, 0); t(tubo(0.62, 1.15, 16), 'hormigon', 0, h + 1.7, 0); t(new THREE.ConeGeometry(0.68, 0.25, 16), 'hormigon', 0, h + 2.4, 0);
      }
      if (!interior) { // antena de televisión
        const f = cara(-w * 0.3, d * 0.22, 0), ya = h + (techo === 'dos' ? 1.2 : 0.4); f(tubo(0.02, 2.6, 5), 'metalClaro', 0, ya + 1.3, 0); f(caja(0.02, 0.02, 1.2, 'x'), 'metalClaro', 0, ya + 2.5, 0);
        for (let i = 0; i < 6; i++) f(caja(0.75 - i * 0.07, 0.015, 0.015, 'x'), 'metalClaro', 0, ya + 2.5, -0.5 + i * 0.2);
      }
      // puerta y ventanas en el frente (y ventanas en el fondo)
      const casa = !nombre, madera = azar() < 0.4, marcoK = madera ? 'marcoOscuro' : 'marco', postigo = casa && techo === 'dos' ? ['postigoVerde', 'postigoAzul', 'postigoMadera'][Math.floor(azar() * 3)] : null, conReja = azar() < 0.45;
      const ventana = (a, b, giro, yb, vw, vh, luz) => { // vidrio metido entre las jambas, con alféizar, dintel, postigos o rejas
        const f = cara(a, b, giro), yc = yb + vh / 2;
        f(new THREE.PlaneGeometry(vw, vh), luz ? 'vidrio' : 'vidrioOscuro', 0, yc, 0.015);
        for (const s of [-1, 1]) { f(caja(0.09, vh + 0.18, 0.13, 'x'), marcoK, s * (vw / 2 + 0.045), yc, 0.055); f(caja(vw, 0.09, 0.13, 'x'), marcoK, 0, yc + s * (vh / 2 + 0.045), 0.055); }
        f(caja(vw + 0.42, 0.07, 0.26, 'x'), 'hormigon', 0, yb - 0.12, 0.11);
        if (postigo) for (const s of [-1, 1]) { const u = s * (vw / 2 + 0.36); f(caja(0.5, vh + 0.12, 0.045, 'x'), postigo, u, yc, 0.03); for (let i = 0; i < 9; i++) f(caja(0.4, 0.05, 0.03, 'x'), postigo, u, yb + 0.1 + i * (vh - 0.2) / 8, 0.06, 0.6); }
        else if (conReja && yb < 2) { for (let i = 0; i < 8; i++) f(caja(0.022, vh + 0.1, 0.022, 'x'), 'reja', -vw / 2 + i * vw / 7, yc, 0.19); for (const s of [-1, 0, 1]) f(caja(vw + 0.12, 0.03, 0.025, 'x'), 'reja', 0, yc + s * vh * 0.42, 0.19); }
        if (casa && yb < 2 && azar() < 0.45) { f(caja(vw * 0.85, 0.18, 0.2, 'x'), 'barro', 0, yb + 0.0, 0.13); for (let i = 0; i < 6; i++) f(new THREE.IcosahedronGeometry(0.1 + azar() * 0.05, 0), i % 3 === 1 ? 'flor' : 'hojas', (i / 5 - 0.5) * vw * 0.75, yb + 0.13 + azar() * 0.06, 0.13); } // malvones
      };
      if (!interior) { // la puerta: marco, picaporte, escalón y, en las casas, un alero de tejas con ménsulas
        const f = cara(0, -d / 2, 0);
        f(new THREE.PlaneGeometry(1.1, 2.25), puerta, 0, 1.28, 0.03); f(caja(1.7, 0.16, 0.7, 'x'), 'hormigon', 0, 0.08, 0.35);
        for (const s of [-1, 1]) f(caja(0.12, 2.4, 0.16, 'x'), marcoK, s * 0.61, 1.36, 0.07); f(caja(1.34, 0.12, 0.16, 'x'), marcoK, 0, 2.46, 0.07);
        f(new THREE.SphereGeometry(0.045, 8, 6), 'metalClaro', 0.42, 1.25, 0.08);
        if (casa) { f(caja(2.1, 0.09, 1.0, 'tejas'), 'tejas', 0, 2.92, 0.42, 0.42); for (const s of [-0.85, 0.85]) f(caja(0.08, 0.08, 0.95, 'x'), 'marcoOscuro', s, 2.7, 0.36, -0.55); f(new THREE.SphereGeometry(0.09, 8, 6), 'foco', 0.85, 2.15, 0.12); }
      }
      const fondo = d, ancho = w, pisos = Math.max(1, Math.floor(h / 3.2));
      for (let p = 0; p < pisos; p++) {
        for (let a = -ancho / 2 + 1.8; a <= ancho / 2 - 1.8 + 0.01; a += 2.6) {
          if (p === 0 && Math.abs(a) < (postigo ? 1.95 : 1.4)) continue; // la puerta
          ventana(a, -fondo / 2, 0, 1.0 + p * 3.2, 1.2, 1.4, azar() < 0.6);
          if (!interior) ventana(a, fondo / 2, Math.PI, 1.0 + p * 3.2, 1.2, 1.4, azar() < 0.4);
        }
        if (!interior) for (const s of [-1, 1]) for (let b = -fondo / 2 + 2.6; b <= fondo / 2 - 2.2; b += 3.6) ventana(s * ancho / 2, b, s * Math.PI / 2, 1.0 + p * 3.2, 1.2, 1.4, azar() < 0.4);
      }
      if (!interior && azar() < 0.6) { const f = cara(ancho / 2, fondo / 2 - 0.9, Math.PI / 2); f(caja(0.85, 0.6, 0.32, 'x'), 'pinturaBlanca', 0, 2.7, 0.2); f(new THREE.CircleGeometry(0.22, 16), 'metal', -0.12, 2.7, 0.365); } // aire acondicionado
      if (nombre) { const [px, , pz] = at(0, -fondo / 2 - 0.06, 0); cartel(nombre, colorCartel, '#fff6e0', Math.min(w - 1, 6), 0.9, px, y0 + Math.min(h - 0.6, 3.2), pz, ry); }
      if (toldo) { // toldo a rayas sobre la vereda
        const c = document.createElement('canvas'); c.width = 128; c.height = 16; const g = c.getContext('2d');
        for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4efe6' : toldo; g.fillRect(i * 16, 0, 16, 16); }
        const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping; t.repeat.set(w / 2, 1);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.6, 1.6), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 }));
        const [px, , pz] = at(0, -fondo / 2 - 0.75, 0); m.position.set(px, y0 + 2.75, pz); m.rotation.set(0, ry, 0); m.rotateX(-1.05); m.castShadow = true; escena.add(m); carteles.push(m);
      }
      edificios.push({ x0: x - W / 2, z0: z - D / 2, x1: x + W / 2, z1: z + D / 2, y1: y0 + h + 3, nombre, interior });
      return { at, ry, y0 };
    }

    // ---- manzana norte del centro: almacén y veterinaria (con interior), casas atrás ----
    const almacen = edificio({ x: -38.5, z: -32, w: 10, d: 12, h: 4.2, frente: 'n', pared: 'pared_amarillo', techo: 'plano', nombre: 'Almacén Don Pepe', colorCartel: '#8a2a1a', interior: true, toldo: '#b3352a' });
    const veterinaria = edificio({ x: -2, z: -32, w: 10, d: 12, h: 4.2, frente: 'n', pared: 'pared_verdeAgua', techo: 'plano', nombre: 'Veterinaria Patitas', colorCartel: '#1f6a5a', interior: true, toldo: '#2a8a74' });
    edificio({ x: -38.5, z: -17.5, w: 10, d: 9, h: 3.4, frente: 'o', pared: 'pared_rosa', techo: 'dos' });
    edificio({ x: -2, z: -17.5, w: 10, d: 9, h: 3.4, frente: 'e', pared: 'pared_celeste', techo: 'dos' });
    // ---- noreste: estación de servicio ----
    {
      edificio({ x: 24, z: -19, w: 12, d: 9, h: 3.6, frente: 'n', pared: 'pared_blanco', techo: 'plano', nombre: 'Servicentro El Valle', colorCartel: '#1d4e8f' });
      // techo sobre los surtidores, con cuatro columnas
      pon(16, 0.5, 9, 'pinturaBlanca', 24, YV + 4.6, -32.5); pon(16.2, 0.18, 9.2, 'metal', 24, YV + 5.1, -32.5);
      for (const [cx, cz] of [[17.5, -36], [30.5, -36], [17.5, -29], [30.5, -29]]) { pon(0.4, 4.6, 0.4, 'metalClaro', cx, YV, cz); C.circulo(cx, cz, 0.35, 5); }
      // isla con dos surtidores
      for (const cx of [21, 27]) {
        pon(1.2, 0.2, 3.4, 'hormigon', cx, YV, -32.5);
        pon(0.8, 1.7, 0.6, 'pinturaBlanca', cx, YV + 0.2, -33.4); pon(0.82, 0.5, 0.62, 'metal', cx, YV + 1.2, -33.4);
        pon(0.8, 1.7, 0.6, 'pinturaBlanca', cx, YV + 0.2, -31.6); pon(0.82, 0.5, 0.62, 'metal', cx, YV + 1.2, -31.6);
        C.caja(cx, -32.5, 1.3, 3.5, 0, 2);
      }
      // cartel alto de precios en la esquina
      pon(0.35, 6, 0.35, 'metalClaro', 33, YV, -39.5); C.circulo(33, -39.5, 0.3, 6);
      cartel('NAFTA · GASOIL', '#1d4e8f', '#ffd36b', 2.6, 1.6, 33, YV + 6.9, -39.5, Math.PI, 'bold 70px system-ui, sans-serif');
      cartel('NAFTA · GASOIL', '#1d4e8f', '#ffd36b', 2.6, 1.6, 33, YV + 6.9, -39.5, 0, 'bold 70px system-ui, sans-serif');
    }
    // ---- noroeste: dos casas ----
    edificio({ x: -64, z: -32, w: 13, d: 10, h: 3.4, frente: 'n', pared: 'pared_salmon', techo: 'dos' });
    edificio({ x: -63, z: -17, w: 9, d: 12, h: 3.4, frente: 'e', pared: 'pared_crema', techo: 'dos' });
    // ---- sur del centro: panadería, municipalidad y comisaría, enfrente de la plaza ----
    edificio({ x: -38, z: -58, w: 11, d: 11, h: 3.8, frente: 'n', pared: 'pared_crema', techo: 'dos', nombre: 'Panadería La Espiga', colorCartel: '#7a4a1a', toldo: '#c98a2a' });
    edificio({ x: -19, z: -60, w: 20, d: 15, h: 7, frente: 'n', pared: 'pared_blanco', techo: 'plano', nombre: 'Municipalidad de San Huellas', colorCartel: '#3a4a6a' });
    // columnas y escalinata de la municipalidad
    for (const cx of [-26, -22, -16, -12]) { pon(0.6, 5.6, 0.6, 'pinturaBlanca', cx, YV + 0.4, -52.2); C.circulo(cx, -52.2, 0.4, 6); }
    pon(18, 0.2, 2.2, 'hormigon', -19, YV, -52.3); pon(18, 0.2, 1.4, 'hormigon', -19, YV + 0.2, -51.9);
    pon(20.6, 0.5, 2.8, 'pinturaBlanca', -19, YV + 6, -52.4);
    edificio({ x: -2.5, z: -58, w: 11, d: 11, h: 3.8, frente: 'n', pared: 'pared_azul', techo: 'plano', nombre: 'Comisaría', colorCartel: '#173a6a' });
    edificio({ x: -38, z: -72.5, w: 10, d: 9, h: 3.2, frente: 's', pared: 'pared_verdeAgua', techo: 'dos' });
    edificio({ x: -2.5, z: -72.5, w: 10, d: 9, h: 3.2, frente: 's', pared: 'pared_amarillo', techo: 'dos' });
    // ---- suroeste: casas ----
    edificio({ x: -64, z: -58, w: 13, d: 11, h: 3.4, frente: 'n', pared: 'pared_celeste', techo: 'dos' });
    edificio({ x: -64, z: -72.5, w: 12, d: 9, h: 3.2, frente: 's', pared: 'pared_rosa', techo: 'dos' });
    // ---- sureste: taller mecánico y una casa ----
    {
      const t = edificio({ x: 24, z: -59, w: 14.5, d: 13, h: 5, frente: 'n', pared: 'ladrillo', techo: 'chapa', nombre: 'Taller Mecánico Ruedas', colorCartel: '#333' });
      // persiana grande del taller
      const [px, , pz] = t.at(-2.2, -6.5 - 0.03, 0); agregar(new THREE.PlaneGeometry(6, 3.6), 'persiana', px, YV + 1.8, pz, t.ry);
    }
    edificio({ x: 24, z: -73, w: 13, d: 9, h: 3.2, frente: 's', pared: 'pared_gris', techo: 'dos' });

    // =====================================================================
    // la plaza: fuente con un perro de piedra, árboles, bancos y canteros
    // =====================================================================
    const PZ = { x: (P.plaza[0] + P.plaza[2]) / 2, z: (P.plaza[1] + P.plaza[3]) / 2 };
    {
      const g = new THREE.CylinderGeometry(3.2, 3.4, 0.6, 32), borde = new THREE.TorusGeometry(3.2, 0.18, 8, 40);
      agregar(g, 'piedra', PZ.x, YV + 0.3, PZ.z); agregar(borde, 'piedra', PZ.x, YV + 0.62, PZ.z, 0, Math.PI / 2);
      agregar(new THREE.CircleGeometry(3.05, 32), 'agua', PZ.x, YV + 0.63, PZ.z, 0, -Math.PI / 2);
      agregar(new THREE.CylinderGeometry(0.6, 0.8, 1.6, 12), 'piedra', PZ.x, YV + 1.1, PZ.z);
      // el perro de piedra, sentado mirando hacia la calle principal
      const s = (geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => agregar(geo, 'piedra', PZ.x + x, YV + 1.9 + y, PZ.z + z, ry, rx, rz, sx, sy, sz);
      // sentado: cadera ancha atrás, pecho inclinado hacia adelante, patas delanteras derechas (el frente es -z)
      const y0 = 0.12;
      for (const sx of [-1, 1]) {
        s(new THREE.SphereGeometry(0.3, 12, 10), sx * 0.2, y0 + 0.26, 0.2, 0, 0, 0, 0.85, 1, 1.25);            // muslo trasero
        s(new THREE.SphereGeometry(0.11, 10, 8), sx * 0.27, y0 + 0.02, -0.04, 0, 0, 0, 1, 0.55, 1.7);          // pata trasera apoyada
        s(new THREE.CylinderGeometry(0.07, 0.085, 0.62, 8), sx * 0.13, y0 + 0.3, -0.3);                        // pata delantera
        s(new THREE.SphereGeometry(0.095, 10, 8), sx * 0.13, y0 + 0.02, -0.36, 0, 0, 0, 1, 0.6, 1.45);         // mano
        s(new THREE.SphereGeometry(0.13, 10, 8), sx * 0.22, y0 + 1.16, -0.2, 0.15, 0, sx * 0.32, 0.36, 1.5, 0.85);  // oreja larga, caída al costado
      }
      s(new THREE.SphereGeometry(0.3, 16, 12), 0, y0 + 0.5, 0.1, -0.5, 0, 0, 0.88, 1.5, 0.95);                // lomo, en bajada de los hombros a la cola
      s(new THREE.SphereGeometry(0.24, 14, 10), 0, y0 + 0.68, -0.17, -0.2, 0, 0, 0.95, 1.35, 0.95);           // pecho
      s(new THREE.CylinderGeometry(0.125, 0.19, 0.4, 12), 0, y0 + 1.02, -0.16, -0.35);                        // cuello
      s(new THREE.TorusGeometry(0.145, 0.03, 6, 18), 0, y0 + 1.02, -0.17, Math.PI / 2 - 0.35);                // collar
      s(new THREE.SphereGeometry(0.19, 14, 10), 0, y0 + 1.28, -0.25, 0, 0, 0, 0.95, 0.92, 1.15);              // cabeza
      s(new THREE.CylinderGeometry(0.07, 0.12, 0.32, 10), 0, y0 + 1.22, -0.5, Math.PI / 2 + 0.1);             // hocico
      s(new THREE.SphereGeometry(0.045, 8, 6), 0, y0 + 1.25, -0.67);                                          // nariz
      // la cola: sale del lomo y sube en curva (de atrás es lo que más dice «perro»)
      for (let k = 0; k < 7; k++) { const t = k / 6; s(new THREE.SphereGeometry(0.085 - t * 0.04, 8, 6), Math.sin(t * 1.4) * 0.1, y0 + 0.16 + t * t * 0.52, 0.5 + Math.sin(t * 2.4) * 0.2, 0, 0, 0, 1, 1.35, 1); }
      C.circulo(PZ.x, PZ.z, 3.5, 2);
      cartel('«Al perro que siempre vuelve a casa»', '#5a5048', '#f2e6c8', 2.2, 0.35, PZ.x, YV + 1.2, PZ.z - 0.82, Math.PI, 'italic 38px Georgia, serif');
    }
    // árboles (plátanos) de la plaza y de las veredas
    const arboles = [];
    const arbol = (x, z, esc = 1) => {
      azar(); (HP.arbolesPueblo = HP.arbolesPueblo || []).push({ x, z, esc: 0.78 * esc, k: arboles.length }); // los planta entorno-3d.js con los mismos árboles del valle
      C.circulo(x, z, 0.3 * esc, 4).velable = true; arboles.push([x, z]);
    };
    for (const [ax, az] of [[-30, -34.5], [-10, -34.5], [-30, -14.5], [-10, -14.5], [-20, -14], [-30.5, -24.5], [-9.5, -24.5]]) arbol(ax, az, 1.1);
    for (let xx = -70; xx <= 30; xx += 14) { if (!M.enCalle(xx, -39.2)) arbol(xx, -39.4, 0.85); if (!M.enCalle(xx + 7, -50.6)) arbol(xx + 7, -50.6, 0.85); }
    // bancos (de cara a la fuente) y tachos de basura
    const banco = (x, z, ry) => { agregar(caja(1.8, 0.08, 0.5, 'maderaOscura'), 'maderaOscura', x, YV + 0.45, z, ry); agregar(caja(1.8, 0.45, 0.06, 'maderaOscura'), 'maderaOscura', x - Math.sin(ry) * 0.25, YV + 0.75, z - Math.cos(ry) * 0.25, ry, -0.15); for (const l of [-0.75, 0.75]) agregar(caja(0.08, 0.45, 0.45, 'metal'), 'metal', x + Math.cos(ry) * l, YV + 0.22, z - Math.sin(ry) * l, ry); C.caja(x, z, 1.8, 0.6, -ry, 0.8); };
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8; banco(PZ.x + Math.cos(a) * 6.5, PZ.z + Math.sin(a) * 6.5, Math.atan2(Math.cos(a), Math.sin(a)) + Math.PI); }
    const tacho = (x, z) => { agregar(new THREE.CylinderGeometry(0.28, 0.25, 0.85, 10), 'metal', x, YV + 0.43, z); C.circulo(x, z, 0.3, 1); };
    for (const [tx, tz] of [[-35, -39.3], [-5, -39.3], [-48, -51], [8, -51], [20, -39.3], [-60, -39.3]]) tacho(tx, tz);

    // =====================================================================
    // faroles, semáforos, postes con cables y carteles de calles
    // =====================================================================
    const faroles = [];
    const farol = (x, z, ry) => {
      agregar(new THREE.CylinderGeometry(0.07, 0.11, 5.2, 8), 'metal', x, YV + 2.6, z);
      const bx = x + Math.sin(ry) * 1.1, bz = z + Math.cos(ry) * 1.1;
      agregar(caja(0.08, 0.08, 1.2, 'metal'), 'metal', (x + bx) / 2, YV + 5.15, (z + bz) / 2, ry);
      agregar(new THREE.CylinderGeometry(0.28, 0.12, 0.22, 10), 'metal', bx, YV + 5.05, bz);
      agregar(new THREE.SphereGeometry(0.15, 10, 8), 'foco', bx, YV + 4.92, bz);
      C.circulo(x, z, 0.15, 5); faroles.push([bx, bz]);
    };
    for (let xx = -72; xx <= 34; xx += 16) { if (!M.enCalle(xx, -40.6)) farol(xx, -40.6, Math.PI); if (!M.enCalle(xx + 8, -49.4)) farol(xx + 8, -49.4, 0); }
    for (let zz = -78; zz <= -8; zz += 16) { if (!M.enCalle(-54.6, zz)) farol(-54.6, zz, Math.PI / 2); if (!M.enCalle(14.6, zz + 8)) farol(14.6, zz + 8, -Math.PI / 2); }
    for (const [fx, fz] of [[P.plaza[0] + 0.5, P.plaza[1] + 0.5], [P.plaza[2] - 0.5, P.plaza[1] + 0.5], [P.plaza[0] + 0.5, P.plaza[3] - 0.5], [P.plaza[2] - 0.5, P.plaza[3] - 0.5]]) farol(fx, fz, Math.atan2(PZ.x - fx, PZ.z - fz));
    // charcos de luz de los faroles en el piso (se ven de noche)
    const geoCharco = new THREE.CircleGeometry(4.6, 24);
    const matCharco = new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const charcos = new THREE.InstancedMesh(geoCharco, matCharco, faroles.length);
    faroles.forEach(([fx, fz], i) => { e3.set(-Math.PI / 2, 0, 0); q4.setFromEuler(e3); mtx.compose(v3.set(fx, M.alturaEn(fx, fz) + 0.06, fz), q4, s3.set(1, 1, 1)); charcos.setMatrixAt(i, mtx); });
    charcos.renderOrder = 2; escena.add(charcos);
    // halo alrededor de cada foco (de noche)
    const lzHalo = lienzo(64, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(255,225,160,1)'); g.addColorStop(0.3, 'rgba(255,200,120,.45)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); }, false);
    matCharco.map = lzHalo; // la luz en el piso se pierde de a poco, sin borde
    const halos = new THREE.Group(); escena.add(halos);
    const matHalo = new THREE.SpriteMaterial({ map: lzHalo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    for (const [fx, fz] of faroles) { const sp = new THREE.Sprite(matHalo); sp.position.set(fx, YV + 4.85, fz); sp.scale.set(2.2, 2.2, 1); halos.add(sp); }

    // semáforos en los dos cruces de la avenida: luces que se prenden y se apagan con un ciclo
    const LUZ = ['rojo', 'amarillo', 'verde'].flatMap((c) => ['x', 'z'].map((eje) => [c + '_' + eje, c]));
    const colorLuz = { rojo: 0xff2a1a, amarillo: 0xffb21a, verde: 0x2aff6a };
    for (const [k, c] of LUZ) MAT['luz_' + k] = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: colorLuz[c], emissiveIntensity: 0, roughness: 0.3 });
    const semaforo = (x, z, ry, eje) => {
      agregar(new THREE.CylinderGeometry(0.08, 0.1, 3.4, 8), 'metal', x, YV + 1.7, z);
      const bx = x, bz = z; agregar(caja(0.4, 1.1, 0.3, 'metal'), 'metal', bx, YV + 3.4 + 0.55, bz, ry);
      ['rojo', 'amarillo', 'verde'].forEach((c, i) => agregar(new THREE.SphereGeometry(0.12, 10, 8), 'luz_' + c + '_' + eje, bx + Math.sin(ry) * 0.16, YV + 4.3 - i * 0.33, bz + Math.cos(ry) * 0.16));
      C.circulo(x, z, 0.15, 4);
    };
    for (const c of P.calles.filter((k) => k.eje === 'z')) {
      const cx = (c.r[0] + c.r[2]) / 2;
      semaforo(cx - 5.2, -50.4, 0, 'z'); semaforo(cx + 5.2, -39.6, Math.PI, 'z');     // para los que van por la calle (norte-sur)
      semaforo(cx - 5.2, -39.6, -Math.PI / 2, 'x'); semaforo(cx + 5.2, -50.4, Math.PI / 2, 'x'); // para los de la avenida (este-oeste)
    }
    const semaforos = { fase: 0, t: 0, estado: { x: 'verde', z: 'rojo' } }; // (la fase 2 —tráfico— lee este estado)
    function actualizarSemaforos(dt) {
      semaforos.t += dt;
      const ciclo = [[14, 'verde', 'rojo'], [3, 'amarillo', 'rojo'], [1.5, 'rojo', 'rojo'], [14, 'rojo', 'verde'], [3, 'rojo', 'amarillo'], [1.5, 'rojo', 'rojo']];
      if (semaforos.t > ciclo[semaforos.fase][0]) { semaforos.t = 0; semaforos.fase = (semaforos.fase + 1) % ciclo.length; }
      const [, ex, ez] = ciclo[semaforos.fase]; semaforos.estado.x = ex; semaforos.estado.z = ez;
      for (const c of ['rojo', 'amarillo', 'verde']) { MAT['luz_' + c + '_x'].emissiveIntensity = ex === c ? 3 : 0.04; MAT['luz_' + c + '_z'].emissiveIntensity = ez === c ? 3 : 0.04; }
    }
    // postes de luz de madera con cables, por el lado sur de la avenida
    const postes = [];
    for (let x0 = -76; x0 <= 36; x0 += 28) { const z = -51.2; let xx = x0; while (M.enCalle(xx, z) || M.enCalle(xx + 0.5, z) || M.enCalle(xx - 0.5, z)) xx += 2; agregar(new THREE.CylinderGeometry(0.12, 0.16, 8, 7), 'maderaOscura', xx, YV + 4, z); agregar(caja(1.6, 0.12, 0.12, 'maderaOscura'), 'maderaOscura', xx, YV + 7.4, z); C.circulo(xx, z, 0.18, 6); postes.push(xx); }
    for (let i = 0; i < postes.length - 1; i++) for (const dz of [-0.7, 0.7]) {
      const a = new THREE.Vector3(postes[i] + dz, YV + 7.5, -51.2), b = new THREE.Vector3(postes[i + 1] + dz, YV + 7.5, -51.2);
      const curva = new THREE.QuadraticBezierCurve3(a, new THREE.Vector3((a.x + b.x) / 2, a.y - 0.9, a.z), b);
      agregar(new THREE.TubeGeometry(curva, 16, 0.018, 4, false), 'cable', 0, 0, 0);
    }
    // carteles con los nombres de las calles, en las esquinas
    for (const c of P.calles.filter((k) => k.eje === 'z')) {
      const cx = (c.r[0] + c.r[2]) / 2, px = cx + 5.4, pz = -51.2;
      pon(0.08, 2.9, 0.08, 'metal', px, YV, pz); C.circulo(px, pz, 0.1, 3);
      cartel(c.nombre, '#1c4f8a', '#ffffff', 1.9, 0.32, px, YV + 2.75, pz, Math.PI / 2, 'bold 60px system-ui, sans-serif');
      cartel(c.nombre, '#1c4f8a', '#ffffff', 1.9, 0.32, px, YV + 2.75, pz, -Math.PI / 2, 'bold 60px system-ui, sans-serif');
      cartel(P.calles[0].nombre, '#1c4f8a', '#ffffff', 1.9, 0.32, px, YV + 2.42, pz, 0, 'bold 60px system-ui, sans-serif');
      cartel(P.calles[0].nombre, '#1c4f8a', '#ffffff', 1.9, 0.32, px, YV + 2.42, pz, Math.PI, 'bold 60px system-ui, sans-serif');
    }
    // cartel de bienvenida en cada ruta que entra al pueblo
    for (const r of P.rutas) {
      const [x, z] = r[1], [x0, z0] = r[0], ang = Math.atan2(x - x0, z - z0);
      const px = x + Math.cos(ang) * 5.2, pz = z - Math.sin(ang) * 5.2, y = M.alturaEn(px, pz);
      agregar(caja(0.1, 2.2, 0.1, 'metal'), 'metal', px - Math.cos(ang) * 0.9, y + 1.1, pz + Math.sin(ang) * 0.9); agregar(caja(0.1, 2.2, 0.1, 'metal'), 'metal', px + Math.cos(ang) * 0.9, y + 1.1, pz - Math.sin(ang) * 0.9);
      cartel('Bienvenidos a San Huellas', '#2e6a3a', '#ffffff', 2.4, 0.9, px, y + 2.4, pz, ang, 'bold 50px Georgia, serif');
      cartel('Bienvenidos a San Huellas', '#2e6a3a', '#ffffff', 2.4, 0.9, px, y + 2.4, pz, ang + Math.PI, 'bold 50px Georgia, serif');
    }

    // =====================================================================
    // adentro del almacén y de la veterinaria
    // =====================================================================
    const COL_PRODUCTOS = [0xd23a2a, 0x2a7ad2, 0xf2c230, 0x3aa65a, 0xf07a2a, 0x8a4ad2, 0xffffff];
    COL_PRODUCTOS.forEach((c, i) => { MAT['producto' + i] = std({ color: c, roughness: 0.6, emissive: c, emissiveIntensity: 0.12 }); });
    function amueblar(ed, tipo) {
      const { at, ry, y0 } = ed;
      const put = (w, h, d, k, a, b, yy = 0) => { const [x, , z] = at(a, b, 0); agregar(caja(w, h, d, k), k, x, y0 + yy + h / 2, z, ry); };
      const col = (a, b, w, d) => { const [x, , z] = at(a, b, 0); const gw = Math.abs(Math.cos(ry)) > 0.5 ? w : d, gd = Math.abs(Math.cos(ry)) > 0.5 ? d : w; C.caja(x, z, gw, gd, 0, 1.4); };
      // mostrador
      put(4.2, 1.0, 0.7, 'maderaOscura', 0.6, 1.4); put(4.3, 0.06, 0.8, 'madera', 0.6, 1.4, 1.0); col(0.6, 1.4, 4.2, 0.7);
      if (tipo === 'almacen') {
        // estanterías llenas de productos contra las paredes
        for (const [a, b, largo, giro] of [[-4.2, 0.5, 7, true], [4.2, 0.5, 7, true], [0, 5.3, 7.5, false]]) {
          const w = giro ? 0.5 : largo, d = giro ? largo : 0.5;
          put(w, 2.2, d, 'maderaOscura', a, b); col(a, b, w, d);
          for (let f = 0; f < 4; f++) for (let k = 0; k < 14; k++) {
            const t = (k + 0.5) / 14 - 0.5, aa = giro ? a + (a < 0 ? 0.3 : -0.3) : a + t * largo, bb = giro ? b + t * largo : b - 0.3;
            const k2 = 'producto' + Math.floor(azar() * COL_PRODUCTOS.length), alto = 0.18 + azar() * 0.18;
            put(0.32, alto, 0.24, k2, aa, bb, 0.35 + f * 0.5);
          }
        }
        // heladera con puerta de vidrio
        put(1.0, 2.0, 0.8, 'pinturaBlanca', -3.6, 4.9); col(-3.6, 4.9, 1, 0.8);
      } else {
        // veterinaria: camilla, cuchas, bolsas de alimento y un cartel de vacunas
        put(1.8, 0.85, 0.8, 'metalClaro', -2.6, 3.6); col(-2.6, 3.6, 1.8, 0.8);
        for (const a of [2.2, 3.4]) { put(0.9, 0.35, 0.7, 'producto1', a, 4.9); put(0.7, 0.08, 0.5, 'producto6', a, 4.9, 0.35); }
        for (let k = 0; k < 6; k++) put(0.45, 0.6, 0.25, k % 2 ? 'producto2' : 'producto4', -4 + k * 0.5, 5.4);
      }
    }
    amueblar(almacen, 'almacen'); amueblar(veterinaria, 'vet');
    { const [x, , z] = veterinaria.at(1.6, 5.7, 0); cartel('Vacunas al día = perro feliz 🐶', '#fff6e8', '#1f6a5a', 2.4, 0.9, x, YV + 2.1, z, veterinaria.ry + Math.PI, 'bold 40px system-ui, sans-serif'); }

    // =====================================================================
    // armar las mallas: una por material
    // =====================================================================
    const grupo = new THREE.Group(); grupo.name = 'pueblo'; escena.add(grupo);
    for (const [k, b] of baldes) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, MAT[k]);
      const plano = ['asfalto', 'vereda', 'plaza', 'pinturaAmarilla', 'lineaBlanca', 'madera'].includes(k);
      m.castShadow = !plano && k !== 'cable' && k !== 'foco'; m.receiveShadow = true;
      if (plano) { m.material.polygonOffset = true; m.material.polygonOffsetFactor = -2; m.material.polygonOffsetUnits = -2; }
      grupo.add(m);
    }
    for (const c of carteles) c.castShadow = false;

    // =====================================================================
    // la gente del pueblo: Don Pepe en el almacén y el doctor Martín en la veterinaria
    // =====================================================================
    const vecinos = [];
    function vecino(ed, a, b, ropa, nombre, hablar) {
      const [x, , z] = ed.at(a, b, 0);
      const o = { g: new THREE.Group(), mixer: null, x, z, h: ed.ry + Math.PI, nombre };
      o.g.position.set(x, YV, z); o.g.rotation.y = o.h; escena.add(o.g);
      HP.cargarGLB('GRANJERO_GLB', '../modelos/granjero.glb').then((gltf) => {
        const m = gltf.scene;
        m.traverse((n) => { if (!n.isMesh) return; n.castShadow = true; if (n.isSkinnedMesh) n.frustumCulled = false; n.material = (Array.isArray(n.material) ? n.material : [n.material]).map((mt) => { const c = mt.clone(); c.metalness = 0; c.roughness = Math.max(c.roughness, 0.75); if (ropa[mt.name]) c.color.setRGB(...ropa[mt.name]); return c; }); if (n.material.length === 1) n.material = n.material[0]; });
        HP.juntarPersona(m); m.scale.setScalar(0.98); o.g.add(m);
        o.mixer = new THREE.AnimationMixer(m); const clip = gltf.animations.find((a) => a.name === 'Idle') || gltf.animations[0]; if (clip) o.mixer.clipAction(clip).play();
      }).catch(() => {});
      C.circulo(x, z, 0.4, 2);
      HP.puntos.push({ extra: true, x, z, r: 2.6, aviso: 'Hablar con ' + nombre, al: () => hablar() });
      vecinos.push(o); return o;
    }
    const decir = (q, t) => vivo && vivo.decir ? vivo.decir(q, t, 6) : misiones.mensaje(q + ': ' + t);
    const paso = () => misiones.estado.paso, FIN = () => misiones.LIBRE;
    let charlaPepe = 0, charlaVet = 0;
    vecino(almacen, 0.6, 2.2, { Red: [0.55, 0.08, 0.06], LightBlue: [0.05, 0.05, 0.08], Beige: [0.9, 0.9, 0.88] }, 'Don Pepe', () => {
      if (HP.misionesPueblo && HP.misionesPueblo.hablar('pepe')) return;
      if (paso() < FIN()) decir('Don Pepe, el almacenero', 'Desde la tormenta andan unos motoqueros por la avenida. Compraron tres bolsas de carne y preguntaron por un tigre. ¡Un tigre, acá!');
      else decir('Don Pepe, el almacenero', ['¡Miren quién vino! Tomá, un pedacito de carne para Brasa.', 'Las facturas de la panadería de enfrente son las mejores del valle.', 'De noche la plaza se pone linda con los faroles prendidos.'][charlaPepe++ % 3]);
    });
    vecino(veterinaria, 0.6, 2.2, { Red: [0.85, 0.88, 0.9], LightBlue: [0.12, 0.32, 0.3], Beige: [0.85, 0.88, 0.9] }, 'el doctor Martín', () => {
      if (HP.misionesPueblo && HP.misionesPueblo.hablar('martin')) return;
      if (paso() < FIN()) decir('Dr. Martín, el veterinario', '¡Un cachorro de tigre! Está sano y fuerte. Va a crecer rápido si pelea y juega a tu lado.');
      else decir('Dr. Martín, el veterinario', ['¡Qué bueno verlo sano! Traelo cuando quieras para un control.', 'Agua fresca, paseos y mucho cariño: la receta para un tigre feliz.', 'Ponele una chapita con tu teléfono al collar, por las dudas.'][charlaVet++ % 3]);
    });


    // =====================================================================
    // cada cuadro: luces de noche, semáforos, vecinos y lo que se ve de lejos
    // =====================================================================
    let tLejos = 0, luzAntes = -1;
    function actualizar(dt) {
      const dn = HP.diaNoche, noche = dn ? 1 - dn.dia : 0;
      const luz = Math.min(1, Math.max(0, (noche - 0.25) / 0.45)); // se prenden al atardecer
      if (Math.abs(luz - luzAntes) > 0.01) {
        luzAntes = luz;
        MAT.vidrio.emissiveIntensity = luz * 1.4;
        MAT.foco.emissiveIntensity = 0.1 + luz * 4;
        matCharco.opacity = luz * 0.5; matHalo.opacity = luz * 0.85; charcos.visible = halos.visible = luz > 0.02;
        for (const c of carteles) if (c.material.emissiveMap) c.material.emissiveIntensity = 0.05 + luz * 0.5;
      }
      const dx = jugador.pos.x - P.x, dz = jugador.pos.z - P.z, d = Math.hypot(dx, dz);
      if (d < 260) actualizarSemaforos(dt);
      // lo chico no se dibuja lejos (cada medio segundo)
      if ((tLejos -= dt) <= 0) {
        tLejos = 0.5;
        const cerca = d < 230; for (const c of carteles) c.visible = cerca; halos.visible = cerca && luz > 0.02;
        for (const o of vecinos) o.g.visible = d < 120;
      }
      for (const o of vecinos) if (o.mixer && o.g.visible) {
        o.mixer.update(dt);
        const ex = jugador.pos.x - o.x, ez = jugador.pos.z - o.z, meta = Math.hypot(ex, ez) < 6 ? Math.atan2(ex, ez) : o.h;
        let dd = meta - o.g.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); o.g.rotation.y += dd * Math.min(1, dt * 3);
      }
    }
    // ¿un punto queda adentro de una pared? Los locales con interior solo dejan pasar
    // la cámara por su espacio de adentro (las paredes tapan igual desde afuera)
    function tapa(x, y, z, focoAdentro = false) {
      for (const ed of edificios) {
        if (!(x > ed.x0 && x < ed.x1 && z > ed.z0 && z < ed.z1 && y < ed.y1)) continue;
        if (!ed.interior || !focoAdentro || !interiorEn(x, z, y)) return true;
      }
      return false;
    }
    // ¿el punto está adentro de un local? (la cámara no sale por las paredes)
    function interiorEn(x, z, y) { for (const i of interiores) if (x > i.x0 && x < i.x1 && z > i.z0 && z < i.z1 && y < i.y1 + 0.5) return i; return null; }

    const api = { MAT, actualizar, interiorEn, tapa, interiores, edificios, semaforos, vecinos, faroles, grupo };
    HP.pueblo = api;
    return api;
  };
})();
