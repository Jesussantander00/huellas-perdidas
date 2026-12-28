// ============================================================
// Mundo abierto · el mapa del Valle del Despertar
// ============================================================
// Todo el valle sale de una sola función de altura (colinas, la colina del
// mirador y el anillo de montañas que hace de límite) más un "mapa de pintura"
// de 1024x1024 donde se dibujan el camino de tierra, los cultivos y las zonas
// aplanadas. El mismo mapa lo usa el shader del suelo para pintar el camino.
//
// Unidades: 1 = 1 metro. Norte = -Z. El jugador empieza en la pradera (sur).
(function () {
  const HP = window.HP = window.HP || {};

  // ---------- ruido (value noise suave, sin dependencias) ----------
  function hash(x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function ruido(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1; // -1..1
  }
  function fbm(x, y, oct) {
    let s = 0, a = 0.5, f = 1;
    for (let i = 0; i < oct; i++) { s += a * ruido(x * f, y * f); f *= 2.03; a *= 0.5; }
    return s;
  }
  function crestas(x, y) { // montañas con filo
    let s = 0, a = 0.55, f = 1;
    for (let i = 0; i < 5; i++) { const n = 1 - Math.abs(ruido(x * f + 17.3, y * f - 9.1)); s += a * n * n; f *= 2.1; a *= 0.48; }
    return s;
  }
  const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  HP.ruido = ruido; HP.fbm = fbm; HP.suave = suave;

  // ---------- el diseño del valle ----------
  const CENTRO = { x: -10, z: -75 };        // centro del valle (las montañas lo rodean)
  const COLINA = { x: -45, z: -205, alto: 40, ancho: 58 };
  const LIMITE = 255;                        // más allá, montañas: el jugador no pasa
  const SECTORES = [
    { id: 'pradera',  nombre: 'Pradera inicial',   x: 0,    z: 45,   r: 60, aviso: 'Aprendé a moverte: caminá, corré y saltá.' },
    { id: 'bosque',   nombre: 'El bosque',         x: 118,  z: -40,  r: 62, aviso: 'Algo pasó por acá…' },
    { id: 'rural',    nombre: 'Zona rural',        x: 88,   z: -155, r: 55, aviso: 'Una granja. Quizás alguien vio al perro.' },
    { id: 'colina',   nombre: 'La colina',         x: -45,  z: -200, r: 55, aviso: 'Desde arriba se ve todo el valle.' },
    { id: 'busqueda', nombre: 'Zona de búsqueda',  x: -140, z: -90,  r: 55, aviso: 'Las huellas siguen hacia el oeste.' },
  ];
  // el camino de tierra que une los sectores (curva suave por estos puntos)
  const PUNTOS_CAMINO = [
    [-12, 62], [0, 40], [22, 14], [55, -4], [92, -18], [122, -44], [124, -88], [108, -128], [86, -158],
    [55, -178], [18, -186], [-12, -192], [-32, -200], [-42, -206],                // sube a la colina
    [-62, -196], [-88, -172], [-112, -140], [-134, -108], [-150, -80],             // baja a la búsqueda
  ];
  // lugares aplanados para construir (casa de la pradera, granja, mirador)
  const PLANOS = [
    { x: -22, z: 58, r: 14 },   // casa de la pradera
    { x: 88, z: -158, r: 30 },  // patio de la granja
    { x: -44, z: -207, r: 9 },  // mirador en la cima
    { x: -145, z: -88, r: 16 }, // claro de la búsqueda
  ];
  const CULTIVOS = [ // rectángulos de campo arado en la zona rural
    { x: 120, z: -150, w: 34, h: 40 }, { x: 70, z: -125, w: 30, h: 18 }, { x: 100, z: -190, w: 40, h: 16 },
  ];

  // curva Catmull-Rom del camino → polilínea densa
  function curvaCamino() {
    const p = PUNTOS_CAMINO, out = [];
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
      for (let k = 0; k < 12; k++) {
        const t = k / 12, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    out.push(p[p.length - 1]);
    return out;
  }
  const CAMINO = curvaCamino();

  // ---------- mapa de pintura (R = camino, G = cultivo, B = aplanado) ----------
  const MAPA = { mitad: 230, res: 1024 };
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = MAPA.res;
  const cx = lienzo.getContext('2d');
  const aPx = (x, z) => [(x - CENTRO.x + MAPA.mitad) / (2 * MAPA.mitad) * MAPA.res, (z - CENTRO.z + MAPA.mitad) / (2 * MAPA.mitad) * MAPA.res];
  const mPx = MAPA.res / (2 * MAPA.mitad);
  cx.fillStyle = '#000'; cx.fillRect(0, 0, MAPA.res, MAPA.res);
  cx.globalCompositeOperation = 'lighter';
  cx.lineCap = cx.lineJoin = 'round';
  // camino: borde suave (dos pasadas) de unos 4,5 m de ancho
  cx.filter = 'blur(1.5px)';
  for (const [ancho, alfa] of [[5.6, 0.5], [3.6, 0.5]]) {
    cx.strokeStyle = 'rgba(255,0,0,' + alfa + ')'; cx.lineWidth = ancho * mPx;
    cx.beginPath(); CAMINO.forEach(([x, z], i) => { const [u, v] = aPx(x, z); i ? cx.lineTo(u, v) : cx.moveTo(u, v); }); cx.stroke();
  }
  // senderito hasta la puerta de la casa
  cx.strokeStyle = 'rgba(255,0,0,1)'; cx.lineWidth = 2.2 * mPx;
  cx.beginPath(); cx.moveTo(...aPx(-8, 48)); cx.quadraticCurveTo(...aPx(-14, 54), ...aPx(-20, 54)); cx.stroke();
  cx.filter = 'blur(3px)';
  for (const c of CULTIVOS) { const [u, v] = aPx(c.x - c.w / 2, c.z - c.h / 2); cx.fillStyle = '#00ff00'; cx.fillRect(u, v, c.w * mPx, c.h * mPx); }
  cx.filter = 'blur(6px)';
  for (const p of PLANOS) { const [u, v] = aPx(p.x, p.z); cx.fillStyle = '#0000ff'; cx.beginPath(); cx.arc(u, v, p.r * mPx, 0, Math.PI * 2); cx.fill(); }
  cx.filter = 'none'; cx.globalCompositeOperation = 'source-over';
  const pix = cx.getImageData(0, 0, MAPA.res, MAPA.res).data;
  function leerMapa(x, z) { // bilineal, 0..1 por canal
    let u = (x - CENTRO.x + MAPA.mitad) / (2 * MAPA.mitad) * MAPA.res - 0.5;
    let v = (z - CENTRO.z + MAPA.mitad) / (2 * MAPA.mitad) * MAPA.res - 0.5;
    if (u < 0 || v < 0 || u >= MAPA.res - 1 || v >= MAPA.res - 1) return [0, 0, 0];
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, o = [0, 0, 0];
    for (let c = 0; c < 3; c++) {
      const a = pix[(j * MAPA.res + i) * 4 + c], b = pix[(j * MAPA.res + i + 1) * 4 + c];
      const d = pix[((j + 1) * MAPA.res + i) * 4 + c], e = pix[((j + 1) * MAPA.res + i + 1) * 4 + c];
      o[c] = ((a + (b - a) * fu) * (1 - fv) + (d + (e - d) * fu) * fv) / 255;
    }
    return o;
  }

  // ---------- altura ----------
  // base: formas grandes (lo que se ve de lejos); detalle: lomitas chicas
  function alturaBase(x, z) {
    let h = fbm(x * 0.0055 + 3.1, z * 0.0055 - 1.7, 3) * 9;
    const dx = x - COLINA.x, dz = z - COLINA.z;
    h += COLINA.alto * Math.exp(-(dx * dx + dz * dz) / (2 * COLINA.ancho * COLINA.ancho)) * (1 + 0.15 * ruido(x * 0.03, z * 0.03));
    // el bosque queda un poco más ondulado, la pradera más llana
    const dp = Math.hypot(x - 0, z - 45);
    h *= 0.55 + 0.45 * suave(30, 90, dp);
    // anillo de montañas: empieza suave en el borde del valle y sube fuerte
    const r = Math.hypot(x - CENTRO.x, z - CENTRO.z) + ruido(x * 0.01, z * 0.01) * 25;
    const m = suave(210, 380, r);
    h += m * (28 + crestas(x * 0.005, z * 0.005) * 105) + suave(380, 800, r) * 90;
    return h;
  }
  function alturaDetalle(x, z) { return fbm(x * 0.045, z * 0.045, 3) * 1.4 + ruido(x * 0.18, z * 0.18) * 0.18; }
  function alturaAnalitica(x, z) {
    const [cam, , plano] = leerMapa(x, z);
    const base = alturaBase(x, z);
    // en el camino y en lo aplanado se quita el detalle; el camino además se hunde un poco
    return base + alturaDetalle(x, z) * (1 - Math.max(cam, plano)) - cam * 0.22;
  }

  // ---------- malla del terreno ----------
  // Grilla más densa cerca del valle y más gruesa en las montañas lejanas:
  // coordenada = centro + MITAD * (a·t + (1-a)·t^5), con t de -1 a 1.
  const MITAD = 950, A = 0.3;
  function crearTerreno(celdas) {
    const n = celdas + 1;
    const coord = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / celdas * 2 - 1; coord[i] = MITAD * (A * t + (1 - A) * Math.pow(t, 5)); }
    const alturas = new Float32Array(n * n);
    const pos = new Float32Array(n * n * 3);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = CENTRO.x + coord[i], z = CENTRO.z + coord[j], h = alturaAnalitica(x, z), k = j * n + i;
      alturas[k] = h; pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
    }
    // dos triángulos por celda; la diagonal va de (i, j+1) a (i+1, j) — alturaEn usa la misma
    const idx = new Uint32Array(celdas * celdas * 6);
    let p = 0;
    for (let j = 0; j < celdas; j++) for (let i = 0; i < celdas; i++) {
      const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
      idx[p++] = a; idx[p++] = c; idx[p++] = b;
      idx[p++] = c; idx[p++] = d; idx[p++] = b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    HP.terreno = { coord, alturas, n, celdas };
    return g;
  }
  function buscar(coord, v) { // índice de celda por búsqueda binaria
    let lo = 0, hi = coord.length - 2;
    if (v <= coord[0]) return 0; if (v >= coord[hi + 1]) return hi;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (coord[m] <= v) lo = m; else hi = m - 1; }
    return lo;
  }
  // altura exacta de la malla (lo que se ve) en (x, z)
  function alturaEn(x, z) {
    const T = HP.terreno; if (!T) return alturaAnalitica(x, z);
    const lx = x - CENTRO.x, lz = z - CENTRO.z, c = T.coord, n = T.n;
    const i = buscar(c, lx), j = buscar(c, lz);
    const u = Math.min(1, Math.max(0, (lx - c[i]) / (c[i + 1] - c[i]))), v = Math.min(1, Math.max(0, (lz - c[j]) / (c[j + 1] - c[j])));
    const h00 = T.alturas[j * n + i], h10 = T.alturas[j * n + i + 1], h01 = T.alturas[(j + 1) * n + i], h11 = T.alturas[(j + 1) * n + i + 1];
    if (u + v <= 1) return h00 + u * (h10 - h00) + v * (h01 - h00);
    return h11 + (1 - u) * (h01 - h11) + (1 - v) * (h10 - h11);
  }
  function normalEn(x, z) {
    const e = 0.6, hx = alturaEn(x + e, z) - alturaEn(x - e, z), hz = alturaEn(x, z + e) - alturaEn(x, z - e);
    const nx = -hx, ny = 2 * e, nz = -hz, l = Math.hypot(nx, ny, nz);
    return { x: nx / l, y: ny / l, z: nz / l };
  }

  // ---------- material del suelo (texturas reales de Poly Haven + pintura del mapa) ----------
  function crearMaterialSuelo(renderizador) {
    const carga = new THREE.TextureLoader();
    const tex = (nombre) => {
      const t = carga.load('../texturas-polyhaven/juego/' + nombre);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = Math.min(8, renderizador.capabilities.getMaxAnisotropy());
      return t;
    };
    const mapaTex = new THREE.CanvasTexture(lienzo);
    mapaTex.minFilter = THREE.LinearFilter; mapaTex.generateMipmaps = false; mapaTex.flipY = false; // filas del lienzo = +Z, igual que leerMapa
    const U = {
      tPasto: { value: tex('leafy_grass_diff.jpg') },
      tBosque: { value: tex('forest_ground_04_diff.jpg') },
      tSeco: { value: tex('dry_ground_01_diff.jpg') },
      tNieve: { value: tex('snow_02_diff.jpg') },
      tMapa: { value: mapaTex },
      uMapaCentro: { value: new THREE.Vector2(CENTRO.x, CENTRO.z) },
      uMapaMitad: { value: MAPA.mitad },
      uBosque: { value: new THREE.Vector3(SECTORES[1].x, SECTORES[1].z, SECTORES[1].r) },
      uMojado: HP.climaU ? HP.climaU.uMojado : { value: 0 },
    };
    const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, envMapIntensity: 0.55 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPosMundo; varying vec3 vNorMundo;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvPosMundo = (modelMatrix * vec4(transformed, 1.0)).xyz; vNorMundo = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vPosMundo; varying vec3 vNorMundo;
          uniform sampler2D tPasto, tBosque, tSeco, tNieve, tMapa;
          uniform vec2 uMapaCentro; uniform float uMapaMitad; uniform vec3 uBosque; uniform float uMojado;
          float mojadoS;
          float hashS(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float ruidoS(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
            return mix(mix(hashS(i), hashS(i+vec2(1,0)), f.x), mix(hashS(i+vec2(0,1)), hashS(i+vec2(1,1)), f.x), f.y); }
          vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
          // dos escalas mezcladas para que no se note la repetición de la textura
          vec3 muestra(sampler2D t, vec2 p, float esc){
            vec3 a = texture2D(t, p * esc).rgb, b = texture2D(t, p * esc * 0.27 + 0.37).rgb;
            return lin(mix(a, b, 0.35 + 0.3 * ruidoS(p * 0.05)));
          }`)
        .replace('#include <map_fragment>', `
          vec2 p = vPosMundo.xz;
          vec2 uvM = (p - uMapaCentro) / (2.0 * uMapaMitad) + 0.5;
          vec3 pinta = (uvM.x > 0.0 && uvM.x < 1.0 && uvM.y > 0.0 && uvM.y < 1.0) ? texture2D(tMapa, uvM).rgb : vec3(0.0);
          float pend = 1.0 - clamp(vNorMundo.y, 0.0, 1.0);
          float macro = ruidoS(p * 0.012) * 0.65 + ruidoS(p * 0.045) * 0.35;
          // pasto con manchas más secas y más verdes
          // la textura de Poly Haven da el detalle; el color verde lo pone el valle
          vec3 detPasto = muestra(tPasto, p, 0.28) / vec3(0.30, 0.23, 0.10);
          float lumP = dot(detPasto, vec3(0.3, 0.5, 0.2));
          vec3 verde = mix(vec3(0.05, 0.10, 0.018), vec3(0.085, 0.115, 0.025), macro);
          vec3 pasto = verde * mix(vec3(lumP), detPasto, 0.35);
          vec3 seco = muestra(tSeco, p, 0.22);
          pasto = mix(pasto, seco * vec3(0.9, 0.78, 0.5), smoothstep(0.66, 0.9, macro) * 0.4);
          // suelo de bosque (hojas y tierra) dentro del bosque, con borde irregular
          float dB = length(p - uBosque.xy) + (ruidoS(p * 0.04) - 0.5) * 30.0;
          vec3 col = mix(pasto, muestra(tBosque, p, 0.3), (1.0 - smoothstep(uBosque.z * 0.55, uBosque.z * 0.95, dB)) * 0.85);
          // campo arado: surcos de tierra y filas de brotes
          float surco = smoothstep(0.35, 0.65, abs(fract(p.x * 0.85) - 0.5) * 2.0);
          vec3 tierra = seco * vec3(0.62, 0.48, 0.36);
          vec3 cultivo = mix(tierra, lin(vec3(0.33, 0.45, 0.16)) * (0.8 + 0.4 * ruidoS(p * 2.0)), surco * 0.8);
          col = mix(col, cultivo, pinta.g);
          // camino de tierra (con huellas de ruedas más oscuras)
          vec3 camino = seco * vec3(0.95, 0.83, 0.66) * (0.88 + 0.24 * ruidoS(p * 1.7));
          col = mix(col, camino, smoothstep(0.15, 0.75, pinta.r));
          // roca en lo empinado (proyección lateral para que no se estire)
          vec2 pr = abs(vNorMundo.x) > abs(vNorMundo.z) ? vPosMundo.zy : vPosMundo.xy;
          vec3 roca = muestra(tSeco, pr, 0.12) * vec3(0.66, 0.64, 0.62) * (0.75 + 0.5 * ruidoS(pr * vec2(0.15, 0.6)));
          col = mix(col, roca, smoothstep(0.3, 0.5, pend + (macro - 0.5) * 0.12));
          // nieve en las cumbres lejanas
          float nieve = smoothstep(105.0, 135.0, vPosMundo.y + macro * 30.0) * (1.0 - smoothstep(0.35, 0.6, pend));
          col = mix(col, muestra(tNieve, p, 0.1), nieve);
          // mojado: más oscuro y con brillo; en el camino se juntan charcos
          float charco = smoothstep(0.55, 0.75, ruidoS(p * 0.35) * 0.7 + ruidoS(p * 1.3) * 0.3) * smoothstep(0.3, 0.8, pinta.r) * max(0.0, 1.0 - pend * 3.0);
          mojadoS = uMojado * (1.0 - nieve);
          col *= mix(1.0, 0.6 - charco * 0.15, mojadoS);
          diffuseColor.rgb *= col;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(0.97, 0.85, pinta.r);
          roughnessFactor = mix(roughnessFactor, mix(0.5, 0.08, charco), mojadoS);`);
    };
    m.customProgramCacheKey = () => 'suelo-valle-2';
    return m;
  }

  // ---------- colisiones (árboles, rocas, casas, cercas) ----------
  // Grilla de 16 m: cada obstáculo se anota en las celdas que toca y el
  // jugador solo revisa las 9 celdas que tiene alrededor.
  const CELDA = 16, celdas = new Map();
  const clave = (i, j) => i * 100003 + j;
  function anotar(o, x0, z0, x1, z1) {
    for (let i = Math.floor(x0 / CELDA); i <= Math.floor(x1 / CELDA); i++)
      for (let j = Math.floor(z0 / CELDA); j <= Math.floor(z1 / CELDA); j++) {
        const k = clave(i, j); if (!celdas.has(k)) celdas.set(k, []); celdas.get(k).push(o);
      }
  }
  const colisiones = {
    circulo(x, z, r, alto = 99) { anotar({ c: true, x, z, r, alto }, x - r, z - r, x + r, z + r); },
    // caja girada: ancho en X local, fondo en Z local, giro en Y; alto = hasta dónde tapa
    caja(x, z, ancho, fondo, giro = 0, alto = 99) {
      const hw = ancho / 2, hd = fondo / 2, ext = Math.hypot(hw, hd);
      anotar({ c: false, x, z, hw, hd, cs: Math.cos(giro), sn: Math.sin(giro), alto }, x - ext, z - ext, x + ext, z + ext);
    },
    // empuja p (Vector3) fuera de los obstáculos; devuelve true si chocó
    resolver(p, radio, pies) {
      const i0 = Math.floor(p.x / CELDA), j0 = Math.floor(p.z / CELDA); let choco = false;
      for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
        const lista = celdas.get(clave(i, j)); if (!lista) continue;
        for (const o of lista) {
          if (pies != null && pies > alturaEn(o.x, o.z) + o.alto) continue; // por encima (saltando una cerca)
          if (o.c) {
            const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), m = o.r + radio;
            if (d < m && d > 1e-4) { p.x = o.x + dx / d * m; p.z = o.z + dz / d * m; choco = true; }
          } else {
            const dx = p.x - o.x, dz = p.z - o.z;
            const lx = dx * o.cs - dz * o.sn, lz = dx * o.sn + dz * o.cs; // a coordenadas de la caja
            const cx = Math.max(-o.hw, Math.min(o.hw, lx)), cz = Math.max(-o.hd, Math.min(o.hd, lz));
            let ex = lx - cx, ez = lz - cz, d = Math.hypot(ex, ez);
            if (d >= radio) continue;
            let nx, nz;
            if (d > 1e-4) { nx = lx + ex / d * (radio - d); nz = lz + ez / d * (radio - d); }
            else { // adentro: sale por el lado más cercano
              const px = o.hw - Math.abs(lx), pz = o.hd - Math.abs(lz);
              if (px < pz) { nx = Math.sign(lx || 1) * (o.hw + radio); nz = lz; } else { nx = lx; nz = Math.sign(lz || 1) * (o.hd + radio); }
            }
            p.x = o.x + nx * o.cs + nz * o.sn; p.z = o.z - nx * o.sn + nz * o.cs; choco = true;
          }
        }
      }
      return choco;
    },
  };
  // ¿se puede poner algo en (x, z)? (fuera del camino, cultivos, lugares aplanados y lo muy empinado)
  function libre(x, z, margen = 2) {
    for (const [ox, oz] of [[0, 0], [margen, 0], [-margen, 0], [0, margen], [0, -margen]]) {
      const m = leerMapa(x + ox, z + oz);
      if (m[0] > 0.03 || m[1] > 0.03 || m[2] > 0.03) return false;
    }
    return true;
  }

  HP.mundo = { colisiones, libre, CENTRO, COLINA, LIMITE, SECTORES, CAMINO, PLANOS, CULTIVOS, alturaEn, normalEn, alturaAnalitica, leerMapa, crearTerreno, crearMaterialSuelo };
})();
