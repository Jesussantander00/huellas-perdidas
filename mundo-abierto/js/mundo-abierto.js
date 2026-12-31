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
    { id: 'rural',    nombre: 'Zona rural',        x: 88,   z: -155, r: 55, aviso: 'La granja de Don Ramón.' },
    { id: 'colina',   nombre: 'La colina',         x: -45,  z: -200, r: 55, aviso: 'Desde arriba se ve todo el valle.' },
    { id: 'busqueda', nombre: 'El campamento',  x: -140, z: -90,  r: 55, aviso: 'Alguien acampó acá… y se fue apurado.' },
    { id: 'pueblo',   nombre: 'San Huellas',       x: -20,  z: -42,  r: 48, aviso: 'El pueblo del valle.' },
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
    { x: -100, z: 8, r: 12 },   // ruinas del cerro
  ];
  // ---------- el pueblo de San Huellas, en el centro del valle ----------
  // Terreno plano a 5 m. Calles de asfalto (8 m) con manzanas a la altura de la vereda (+0,15 m).
  // Rutas de asfalto salen hacia el bosque, la zona de búsqueda y la pradera.
  const PUEBLO = {
    x: -20, z: -45, rx: 62, rz: 50, y: 5, nombre: 'San Huellas',
    // calles: rectángulos de asfalto [x0, z0, x1, z1] y por dónde corren (para las líneas pintadas)
    calles: [
      { r: [-78, -49, 38, -41], eje: 'x', nombre: 'Av. del Perro Fiel' },
      { r: [-54, -84, -46, -4], eje: 'z', nombre: 'Calle Las Huellas' },
      { r: [6, -84, 14, -4], eje: 'z', nombre: 'Calle del Molino' },
    ],
    // manzanas: entre las calles, a la altura de la vereda
    manzanas: [
      [-74, -41, -54, -8], [-46, -41, 6, -8], [14, -41, 34, -8],
      [-74, -80, -54, -49], [-46, -80, 6, -49], [14, -80, 34, -49],
    ],
    plaza: [-32, -37, -8, -12],
    // rutas que salen del pueblo (polilíneas), de asfalto, siguiendo el terreno
    rutas: [
      [[38, -45], [56, -40], [76, -30], [94, -20]],          // al bosque (se une al camino de tierra)
      [[-78, -45], [-100, -52], [-122, -66], [-142, -82]],    // a la zona de búsqueda
      [[10, -4], [14, 4], [19, 12]],                          // a la pradera
    ],
    anchoRuta: 7,
  };
  // cuánto pesa el pueblo en (x, z): 1 adentro (plano), 0 afuera, con un borde suave
  function pesoPueblo(x, z) {
    const ex = (x - PUEBLO.x) / PUEBLO.rx, ez = (z - PUEBLO.z) / PUEBLO.rz, e = Math.sqrt(ex * ex + ez * ez);
    return 1 - suave(0.92, 1.75, e); // borde largo: el pueblo no queda arriba de un terraplén
  }
  function enManzana(x, z) { for (const m of PUEBLO.manzanas) if (x >= m[0] && x <= m[2] && z >= m[1] && z <= m[3]) return true; return false; }
  function enCalle(x, z) { for (const c of PUEBLO.calles) if (x >= c.r[0] && x <= c.r[2] && z >= c.r[1] && z <= c.r[3]) return true; return false; }

  const CULTIVOS = [ // rectángulos de campo arado en la zona rural
    { x: 120, z: -150, w: 34, h: 40 }, { x: 70, z: -125, w: 30, h: 18 }, { x: 100, z: -190, w: 40, h: 16 },
  ];

  // ---------- el resto del mundo: el Paso de la Montaña y el Cañón del desierto ----------
  // El desierto queda al este, del otro lado de las montañas. Una carretera de
  // tierra sale de la granja, cruza el paso por un corte en la montaña y baja al
  // desierto, donde corre por un cañón entre paredes de roca.
  const DESIERTO = { x: 720, z: -260, r: 300 };
  // [x, z, altura del camino] (null = la altura natural del terreno); el cañón empieza en x ≈ 560
  const PUNTOS_CARRETERA = [
    [121, -100, null], [152, -112, null], [190, -140, 6], [232, -170, 14], [285, -180, 21], [330, -176, 24],
    [372, -184, 20], [415, -196, 13], [460, -212, 7], [515, -226, 4], [575, -220, 3.5], [635, -244, 3],
    [695, -278, 3], [755, -262, 3], [815, -292, 3], [875, -322, 3], [935, -302, 3], [985, -262, 3.5],
  ];
  const INICIO_CANON = 560;

  // ---------- la Hondonada: las cuatro zonas del otro lado de los portales (HISTORIA.md) ----------
  // Están muy al sur, tapadas por las montañas: solo se llega por los portales. Cada una es un valle
  // redondo cerrado por paredes de roca, con la entrada al sur, seis senderos y el claro del jefe en el
  // centro. En qué puntas están los tres focos se sortea cada vez (grietas.js). Los colores de acá los usa el suelo; el cielo y los monstruos están en grietas.js.
  const zona = (id, nombre, x, focos, colores) => Object.assign({ id, nombre, x, z: 1000, r: 132, entrada: { x, z: 1096 }, puntas: focos.map(([a, b]) => ({ x: x + a, z: 1000 + b })) }, colores);
  const ZONAS = [
    zona('trampas', 'Cañón de las Trampas', -700, [[-74, 18], [6, -84], [76, 10], [-54, -58], [58, -56], [58, 64]], { suelo: 0xc58a55, roca: 0x9c5232, brillo: 0xff7a2a }),
    zona('mina', 'La mina abandonada', -80, [[-70, -22], [18, -86], [78, 22], [-38, -74], [66, -46], [56, 70]], { suelo: 0x77708a, roca: 0x57506e, brillo: 0xb06cff }),
    zona('ruinas', 'Ruinas de la isla', 540, [[-78, 6], [-10, -84], [72, -20], [-60, -54], [44, -70], [64, 52]], { suelo: 0x6f9a62, roca: 0x7d8f88, brillo: 0x3fe0d0 }),
    zona('crater', 'Cráter de la grieta', 1160, [[-72, 26], [-14, -82], [78, -8], [-62, -44], [48, -66], [62, 56]], { suelo: 0x6a5650, roca: 0x4c3f3f, brillo: 0xff4a1c }),
  ];
  // casillas para las piezas (sobre los senderos, con su dirección) y lugar de la torre de saltos (trampas.js)
  for (const Z of ZONAS) {
    Z.saltos = { x: Z.x - 58, z: Z.z + 66 }; Z.casillas = []; Z.focos = Z.puntas.slice(0, 3);
    for (const [p, ms] of [[Z.entrada, [28, 48, 68]], ...Z.puntas.map((f) => [f, [31, 52]])]) {
      const ex = p.x - Z.x, ez = p.z - Z.z, l = Math.hypot(ex, ez); for (const m of ms) Z.casillas.push({ punta: Z.puntas.indexOf(p), x: Z.x + ex / l * m, z: Z.z + ez / l * m, dx: ex / l, dz: ez / l });
    }
  }
  function zonaEn(x, z, margen = 0) { if (z < 600) return null; for (const Z of ZONAS) if (Math.hypot(x - Z.x, z - Z.z) < Z.r + margen) return Z; return null; }
  // distancia a los senderos de la zona (del centro a la entrada y a cada punta): ahí el piso es llano
  function sendero(Z, x, z) {
    let m = Infinity;
    for (const p of [Z.entrada, ...Z.puntas]) {
      const ex = p.x - Z.x, ez = p.z - Z.z, t = Math.max(0, Math.min(1, ((x - Z.x) * ex + (z - Z.z) * ez) / (ex * ex + ez * ez)));
      m = Math.min(m, Math.hypot(x - Z.x - ex * t, z - Z.z - ez * t));
    }
    return m;
  }
  function alturaZona(Z, x, z) {
    const d = Math.hypot(x - Z.x, z - Z.z), lejos = suave(8, 26, sendero(Z, x, z)) * suave(16, 34, d) * suave(17, 32, Math.hypot(x - Z.saltos.x, z - Z.saltos.z));
    let h = 6 + fbm(x * 0.012, z * 0.012, 2) * 3 + fbm(x * 0.05, z * 0.05, 2) * 0.5;
    const m = fbm(x * 0.017 + 9, z * 0.017 - 4, 2);
    if (Z.id === 'trampas') h += (suave(0.08, 0.15, m) * 8 + suave(0.24, 0.3, m) * 7) * lejos;      // mesetas con escalones
    else if (Z.id === 'crater') h += suave(0.1, 0.3, m) * 9 * lejos - (1 - suave(10, 40, d)) * 1.5; // lomas de roca quemada
    else h += Math.max(0, m) * 13 * lejos;                                                         // lomas suaves
    h += suave(Z.r - 4, Z.r + 42, d + ruido(x * 0.03, z * 0.03) * 7) * (34 + crestas(x * 0.014, z * 0.014) * 26); // las paredes
    return h;
  }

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

  // carretera: polilínea densa con altura y "cuánto cañón" en cada punto
  const CARRETERA = (() => {
    const p = PUNTOS_CARRETERA, out = [];
    const y0 = (i) => p[i][2] == null ? null : p[i][2];
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
      for (let k = 0; k < 10; k++) {
        const t = k / 10, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push({ x: f(p0[0], p1[0], p2[0], p3[0]), z: f(p0[1], p1[1], p2[1], p3[1]), i, t });
      }
    }
    const u = p[p.length - 1]; out.push({ x: u[0], z: u[1], i: p.length - 2, t: 1 });
    // altura: interpolación suave entre los puntos (la primera se toma del terreno natural más abajo)
    for (const q of out) {
      const a = y0(q.i), b = y0(q.i + 1), tt = q.t * q.t * (3 - 2 * q.t);
      q.yA = a; q.yB = b; q.tt = tt;
      q.canon = suave(INICIO_CANON - 30, INICIO_CANON + 30, q.x) * (1 - suave(960, 990, q.x));
    }
    let s0 = 0; out.forEach((q, i) => { if (i) s0 += Math.hypot(q.x - out[i - 1].x, q.z - out[i - 1].z); q.s = s0; });
    return out;
  })();
  // grilla de 32 m con los tramos que pueden influir en cada celda (hasta 130 m de la carretera)
  const CR_CELDA = 32, CR_INF = 130, crGrilla = new Map();
  for (let i = 0; i < CARRETERA.length - 1; i++) {
    const a = CARRETERA[i], b = CARRETERA[i + 1];
    for (let gx = Math.floor((Math.min(a.x, b.x) - CR_INF) / CR_CELDA); gx <= Math.floor((Math.max(a.x, b.x) + CR_INF) / CR_CELDA); gx++)
      for (let gz = Math.floor((Math.min(a.z, b.z) - CR_INF) / CR_CELDA); gz <= Math.floor((Math.max(a.z, b.z) + CR_INF) / CR_CELDA); gz++) {
        const k = gx * 100003 + gz; if (!crGrilla.has(k)) crGrilla.set(k, []); crGrilla.get(k).push(i);
      }
  }
  // punto de la carretera más cercano: { d (distancia), y (altura del camino), canon, s (metros desde la granja), dir }
  function carretera(x, z) {
    const lista = crGrilla.get(Math.floor(x / CR_CELDA) * 100003 + Math.floor(z / CR_CELDA));
    if (!lista) return null;
    let mejor = null, dMin = Infinity;
    for (const i of lista) {
      const a = CARRETERA[i], b = CARRETERA[i + 1], ex = b.x - a.x, ez = b.z - a.z, l2 = ex * ex + ez * ez;
      const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / l2));
      const d = Math.hypot(x - a.x - ex * t, z - a.z - ez * t);
      if (d < dMin) { dMin = d; mejor = { i, t }; }
    }
    const a = CARRETERA[mejor.i], b = CARRETERA[mejor.i + 1], t = mejor.t;
    const alt = (q) => (q.yA == null ? alturaRoad0 : q.yA) * (1 - q.tt) + (q.yB == null ? alturaRoad0 : q.yB) * q.tt;
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    return { d: dMin, y: alt(a) + (alt(b) - alt(a)) * t, canon: a.canon + (b.canon - a.canon) * t, s: a.s + l * t, dir: { x: (b.x - a.x) / l, z: (b.z - a.z) / l } };
  }
  let alturaRoad0 = 0; // altura natural en la salida de la granja (se calcula más abajo)

  // ---------- lagos ----------
  // Un lago en la pradera, entre la casa y el bosque. El agua es plana a una
  // altura (nivel) que se calcula sola: un poco por debajo del punto más bajo
  // de la orilla, así nunca se derrama. El fondo es un cuenco de prof metros.
  const LAGOS = [{ id: 'pradera', nombre: 'Laguna de la pradera', x: 54, z: 38, r: 17, prof: 0.75, nivel: null }];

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
  { const [u, v] = aPx(PUEBLO.x, PUEBLO.z); cx.fillStyle = '#0000ff'; cx.beginPath(); cx.ellipse(u, v, PUEBLO.rx * 1.05 * mPx, PUEBLO.rz * 1.05 * mPx, 0, 0, Math.PI * 2); cx.fill(); }
  cx.filter = 'blur(2px)';
  for (const ruta of PUEBLO.rutas) { cx.strokeStyle = 'rgba(255,0,0,0.9)'; cx.lineWidth = (PUEBLO.anchoRuta + 3) * mPx; cx.beginPath(); ruta.forEach(([x, z], i) => { const [u, v] = aPx(x, z); i ? cx.lineTo(u, v) : cx.moveTo(u, v); }); cx.stroke(); }
  // lagos: el fondo y una orilla de tierra de un par de metros (así no crecen árboles adentro)
  cx.filter = 'blur(4px)';
  // (la tierra llega apenas hasta el borde del agua: la orilla de afuera es pasto, juncos y piedras)
  for (const L of LAGOS) { const [u, v] = aPx(L.x, L.z); cx.fillStyle = 'rgba(255,0,0,0.8)'; cx.beginPath(); cx.arc(u, v, L.r * 0.97 * mPx, 0, Math.PI * 2); cx.fill(); }
  cx.filter = 'none'; cx.globalCompositeOperation = 'source-over';
  const pix = cx.getImageData(0, 0, MAPA.res, MAPA.res).data;

  // lienzo del este (paso y desierto): la carretera, de unos 8 m de ancho
  const MAPA2 = { x: 580, z: -240, mitad: 480, res: 2048 };
  const lienzo2 = document.createElement('canvas');
  lienzo2.width = lienzo2.height = MAPA2.res;
  const cx2 = lienzo2.getContext('2d'), mPx2 = MAPA2.res / (2 * MAPA2.mitad);
  const aPx2 = (x, z) => [(x - MAPA2.x + MAPA2.mitad) * mPx2, (z - MAPA2.z + MAPA2.mitad) * mPx2];
  cx2.fillStyle = '#000'; cx2.fillRect(0, 0, MAPA2.res, MAPA2.res);
  cx2.globalCompositeOperation = 'lighter'; cx2.lineCap = cx2.lineJoin = 'round'; cx2.filter = 'blur(2px)';
  for (const [ancho, alfa] of [[10, 0.5], [7, 0.5]]) {
    cx2.strokeStyle = 'rgba(255,0,0,' + alfa + ')'; cx2.lineWidth = ancho * mPx2;
    cx2.beginPath(); CARRETERA.forEach((q, i) => { const [u, v] = aPx2(q.x, q.z); i ? cx2.lineTo(u, v) : cx2.moveTo(u, v); }); cx2.stroke();
  }
  cx2.filter = 'none'; cx2.globalCompositeOperation = 'source-over';
  const pix2 = cx2.getImageData(0, 0, MAPA2.res, MAPA2.res).data;

  function leerUno(px, res, u, v, o) {
    if (u < 0 || v < 0 || u >= res - 1 || v >= res - 1) return;
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    for (let c = 0; c < 3; c++) {
      const a = px[(j * res + i) * 4 + c], b = px[(j * res + i + 1) * 4 + c];
      const d = px[((j + 1) * res + i) * 4 + c], e = px[((j + 1) * res + i + 1) * 4 + c];
      o[c] = Math.max(o[c], ((a + (b - a) * fu) * (1 - fv) + (d + (e - d) * fu) * fv) / 255);
    }
  }
  function leerMapa(x, z) { // bilineal, 0..1 por canal (el valle y el este juntos)
    const o = [0, 0, 0];
    leerUno(pix, MAPA.res, (x - CENTRO.x + MAPA.mitad) / (2 * MAPA.mitad) * MAPA.res - 0.5, (z - CENTRO.z + MAPA.mitad) / (2 * MAPA.mitad) * MAPA.res - 0.5, o);
    if (x > MAPA2.x - MAPA2.mitad) leerUno(pix2, MAPA2.res, (x - MAPA2.x + MAPA2.mitad) * mPx2 - 0.5, (z - MAPA2.z + MAPA2.mitad) * mPx2 - 0.5, o);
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
  // desierto: llanura con médanos suaves, mesetas de roca y, a lo largo de la
  // carretera, las paredes del cañón
  function alturaDesierto(x, z, q) {
    let h = 5 + fbm(x * 0.004 + 7, z * 0.004 - 3, 3) * 7 + Math.max(0, ruido(x * 0.015, z * 0.04)) * 1.5;
    const m = fbm(x * 0.005 + 40, z * 0.005 - 11, 3);
    h += suave(0.16, 0.22, m) * 30 + suave(0.3, 0.34, m) * 14;   // mesetas con escalón
    if (q && q.canon > 0) {
      const pared = suave(12, 21, q.d + ruido(x * 0.05, z * 0.05) * 3) * (1 - suave(120, 190, q.d));
      h = Math.max(h, 5 + pared * q.canon * (34 + ruido(x * 0.02, z * 0.02) * 8));
    }
    return h;
  }
  // cuánto desierto hay en (x, z): 1 adentro, 0 en el valle
  const mascaraDesierto = (x, z) => 1 - suave(DESIERTO.r * 0.95, DESIERTO.r * 1.3, Math.hypot(x - DESIERTO.x, z - DESIERTO.z) + ruido(x * 0.006 + 5, z * 0.006) * 70 + ruido(x * 0.02, z * 0.02) * 15);
  function alturaNatural(x, z) {
    const Z = zonaEn(x, z, 170);
    if (Z) {
      const d = Math.hypot(x - Z.x, z - Z.z), hz = alturaZona(Z, x, z), t = suave(Z.r + 60, Z.r + 170, d);
      return t > 0 ? hz + (alturaBase(x, z) + alturaDetalle(x, z) - hz) * t : hz;
    }
    const [cam, , plano] = leerMapa(x, z);
    const q = carretera(x, z);
    let base = alturaBase(x, z);
    const md = mascaraDesierto(x, z);
    if (md > 0) base += (alturaDesierto(x, z, q) - base) * md;
    // en el camino y en lo aplanado se quita el detalle; el camino además se hunde un poco
    let h = base + alturaDetalle(x, z) * (1 - Math.max(cam, plano)) * (1 - md * 0.6) - cam * 0.22;
    // el pueblo: plano a su altura, con las manzanas (veredas y terrenos) 15 cm más arriba que la calle
    const wp = pesoPueblo(x, z);
    if (wp > 0) { h += (PUEBLO.y - h) * wp; if (wp >= 0.999 && enManzana(x, z)) h += 0.15; }
    // la carretera corta la montaña o rellena los pozos: plana hasta 7 m del centro y
    // después un talud que se ensancha cuanto más alto es el corte
    if (q) {
      const w = 1 - suave(7, 7 + Math.max(6, Math.abs(h - q.y) * 1.15), q.d);
      h += (q.y - h) * w;
    }
    return h;
  }
  // el terreno con los lagos: cuenco de fondo y orilla que sube hasta el terreno natural
  function nivelLago(L) {
    if (L.nivel == null) {
      let m = Infinity;
      for (let k = 0; k < 48; k++) for (const f of [0.95, 1.15, 1.35, 1.5]) { const a = k / 48 * Math.PI * 2; m = Math.min(m, alturaNatural(L.x + Math.cos(a) * L.r * f, L.z + Math.sin(a) * L.r * f)); }
      L.nivel = m - 0.25;
    }
    return L.nivel;
  }
  function alturaAnalitica(x, z) {
    let h = alturaNatural(x, z);
    for (const L of LAGOS) {
      const d = Math.hypot(x - L.x, z - L.z);
      if (d > L.r * 1.5) continue;
      const nv = nivelLago(L), fondo = nv + 0.3 - (L.prof + 0.3) * Math.max(0, 1 - (d / L.r) * (d / L.r));
      const k = suave(L.r * 0.95, L.r * 1.5, d);
      h = fondo * (1 - k) + Math.max(h, nv + 0.3) * k;
    }
    return h;
  }
  // profundidad del agua en (x, z): 0 si no hay agua
  function agua(x, z) {
    for (const L of LAGOS) {
      const dx = x - L.x, dz = z - L.z;
      if (dx * dx + dz * dz < L.r * L.r) return Math.max(0, nivelLago(L) - alturaEn(x, z));
    }
    return 0;
  }
  alturaRoad0 = alturaBase(121, -100);

  // ---------- malla del terreno ----------
  // Dos partes: (1) baldosas finas alrededor del jugador (terreno-3d.js), en una
  // grilla fija de ESP metros; (2) una malla de fondo para lo lejano, más densa
  // en el centro del mundo, que no se dibuja donde ya hay baldosas.
  const ESP = (HP.calidad && HP.calidad.pasoTerreno) || 2;
  const FONDO = { x: 380, z: -160, mitad: 1700, a: 0.35 };
  function crearTerreno(celdas) {
    const n = celdas + 1;
    const coord = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / celdas * 2 - 1; coord[i] = FONDO.mitad * (FONDO.a * t + (1 - FONDO.a) * Math.pow(t, 5)); }
    const pos = new Float32Array(n * n * 3);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = FONDO.x + coord[i], z = FONDO.z + coord[j], k = j * n + i;
      pos[k * 3] = x; pos[k * 3 + 1] = alturaAnalitica(x, z) - 0.6; pos[k * 3 + 2] = z;  // un poco más abajo que las baldosas
    }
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
    return g;
  }
  // altura exacta de las baldosas (lo que se ve cerca) en (x, z): misma grilla y
  // misma diagonal que las baldosas, de (i, j+1) a (i+1, j)
  function alturaEn(x, z) {
    const gx = x / ESP, gz = z / ESP, i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j;
    const x0 = i * ESP, z0 = j * ESP;
    const h10 = alturaAnalitica(x0 + ESP, z0), h01 = alturaAnalitica(x0, z0 + ESP);
    if (u + v <= 1) { const h00 = alturaAnalitica(x0, z0); return h00 + u * (h10 - h00) + v * (h01 - h00); }
    const h11 = alturaAnalitica(x0 + ESP, z0 + ESP);
    return h11 + (1 - u) * (h01 - h11) + (1 - v) * (h10 - h11);
  }
  function normalEn(x, z) {
    const e = 0.6, hx = alturaEn(x + e, z) - alturaEn(x - e, z), hz = alturaEn(x, z + e) - alturaEn(x, z - e);
    const nx = -hx, ny = 2 * e, nz = -hz, l = Math.hypot(nx, ny, nz);
    return { x: nx / l, y: ny / l, z: nz / l };
  }

  // ---------- ruido para los materiales: una lectura de textura en vez de cuatro senos por punto (mucho más liviano) ----------
  let texR = null;
  HP.texRuido = function () {
    if (texR) return texR;
    const N = 256, d = new Uint8Array(N * N * 4); let a = 90210; const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let i = 0; i < d.length; i++) d[i] = Math.floor(r() * 256);
    texR = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); texR.wrapS = texR.wrapT = THREE.RepeatWrapping; texR.magFilter = texR.minFilter = THREE.LinearFilter; texR.generateMipmaps = false; texR.needsUpdate = true;
    return texR;
  };
  HP.GLSL_RUIDO = `
          #if __VERSION__ < 300
            #define texture2DLodEXT(t, u, l) texture2D(t, u)
            #define texture2DGradEXT(t, u, a, b) texture2D(t, u)
          #endif
          uniform sampler2D tRuido;
          float ruidoS(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return texture2DLodEXT(tRuido, (i + f + 0.5) / 256.0, 0.0).r; }
          // el mismo, pero a lo lejos (más de un grano por punto de la pantalla) se vuelve parejo: si no, las montañas salen rayadas
          float ruidoF(vec2 p){ vec2 w = fwidth(p); return mix(ruidoS(p), 0.5, smoothstep(0.35, 1.1, max(w.x, w.y))); }`;

  // materiales mates (tierra, pasto, hojas, piedra): la luz del cielo sin el reflejo, que en ellos no se ve y cuesta caro
  // tampoco el sol: a contraluz el brillo de lo mate se pone blanco y lavaba el pasto, los árboles y la tierra
  HP.sinReflejo = (frag, reflejo = 'iblIrradiance * RECIPROCAL_PI', brillo = '0.12') => frag.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    reflectedLight.directSpecular *= ${brillo};`).replace('#include <lights_fragment_maps>', `
          #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV ) && defined( RE_IndirectDiffuse )
            iblIrradiance += getLightProbeIndirectIrradiance( geometry, maxMipLevel );
            radiance += ${reflejo};
          #endif`);

  // ---------- material del suelo (texturas reales de Poly Haven + pintura del mapa) ----------
  // lejano = true: la malla de fondo (no se dibuja dentro del cuadrado de las baldosas)
  let comun = null;
  const zonaU = { uEnZona: { value: 0 }, uZSuelo: { value: new THREE.Color() }, uZRoca: { value: new THREE.Color() }, uZBrillo: { value: new THREE.Color() } };
  function pintarZona(Z) {
    zonaU.uEnZona.value = Z ? 1 : 0;
    if (Z) for (const [u, c] of [[zonaU.uZSuelo, Z.suelo], [zonaU.uZRoca, Z.roca], [zonaU.uZBrillo, Z.brillo]]) u.value.set(c).convertSRGBToLinear();
  }
  function crearMaterialSuelo(renderizador, lejano) {
    const carga = new THREE.TextureLoader();
    const tex = (nombre) => {
      const t = HP.nitida ? carga.load('../texturas-polyhaven/web/' + nombre.replace('.jpg', '.webp')) : carga.load('../texturas-polyhaven/juego/' + nombre);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = Math.min(HP.finura || 4, renderizador.capabilities.getMaxAnisotropy());
      return t;
    };
    const mapaTex = new THREE.CanvasTexture(lienzo);
    mapaTex.minFilter = THREE.LinearFilter; mapaTex.generateMipmaps = false; mapaTex.flipY = false; // filas del lienzo = +Z, igual que leerMapa
    // texturas y valores compartidos por el material cercano y el lejano (se crean una sola vez)
    if (!comun) comun = {
      tPasto: { value: tex('leafy_grass_diff.jpg') },
      tBosque: { value: tex('forest_ground_04_diff.jpg') },
      tSeco: { value: tex('dry_ground_01_diff.jpg') },
      tNieve: { value: tex('snow_02_diff.jpg') },
      tPastoN: { value: tex('leafy_grass_nor_gl.jpg') }, tSecoN: { value: tex('dry_ground_01_nor_gl.jpg') }, // relieve
      tBosqueN: { value: HP.nitida ? tex('forest_ground_04_nor_gl.jpg') : null },
      tMapa: { value: mapaTex }, tRuido: { value: HP.texRuido() },
      uMapaCentro: { value: new THREE.Vector2(CENTRO.x, CENTRO.z) },
      uMapaMitad: { value: MAPA.mitad },
      uBosque: { value: new THREE.Vector3(SECTORES[1].x, SECTORES[1].z, SECTORES[1].r) },
      uMojado: HP.climaU ? HP.climaU.uMojado : { value: 0 },
      tMapa2: { value: (() => { const t = new THREE.CanvasTexture(lienzo2); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.flipY = false; return t; })() },
      uMapa2: { value: new THREE.Vector3(MAPA2.x, MAPA2.z, MAPA2.mitad) },
      // la Hondonada: 1 cuando se está en una zona, con sus colores (los pone grietas.js)
      uEnZona: zonaU.uEnZona, uZSuelo: zonaU.uZSuelo, uZRoca: zonaU.uZRoca, uZBrillo: zonaU.uZBrillo,
    };
    const U = Object.assign({}, comun, { uRecorte: { value: new THREE.Vector4(0, 0, 0, lejano ? 1 : 0) } });
    const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, envMapIntensity: 0.55 });
    if (HP.nitida && !lejano) m.defines = Object.assign({ SUELO_NITIDO: '' }, m.defines);
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPosMundo; varying vec3 vNorMundo;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvPosMundo = (modelMatrix * vec4(transformed, 1.0)).xyz; vNorMundo = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = HP.sinReflejo(sh.fragmentShader, 'mix(iblIrradiance * RECIPROCAL_PI, fogColor * 0.8 * envMapIntensity, mojadoS)', 'mix(0.12, 1.0, mojadoS)') // (mojado refleja el color del cielo)
        .replace('#include <common>', `#include <common>
          varying vec3 vPosMundo; varying vec3 vNorMundo;
          uniform sampler2D tPasto, tBosque, tSeco, tNieve, tMapa, tPastoN, tSecoN; float pesoSeco;
          #ifdef SUELO_NITIDO
            uniform sampler2D tBosqueN; float enBosque = 0.0;
          #endif
          uniform vec2 uMapaCentro; uniform float uMapaMitad; uniform vec3 uBosque; uniform float uMojado;
          uniform sampler2D tMapa2; uniform vec3 uMapa2; uniform vec4 uRecorte;
          uniform float uEnZona; uniform vec3 uZSuelo, uZRoca, uZBrillo;
          float mojadoS;
          ${HP.GLSL_RUIDO}
          vec3 lin(vec3 c){ return c * c * (c * 0.2 + 0.8); }          // sRGB → lineal, casi igual y sin potencias
          vec2 gPx, gPy, gRx, gRy; float mezclaS;                      // derivadas a mano: así lo que no hace falta no se calcula
          // dos escalas mezcladas para que no se note la repetición de la textura
          vec3 muestra(sampler2D t, vec2 p, float esc){
            vec3 a = texture2DGradEXT(t, p * esc, gPx * esc, gPy * esc).rgb, b = texture2DGradEXT(t, p * esc * 0.27 + 0.37, gPx * esc * 0.27, gPy * esc * 0.27).rgb;
            return lin(mix(a, b, mezclaS));
          }
          vec3 muestraR(sampler2D t, vec2 u, float esc){ return lin(texture2DGradEXT(t, u * esc, gRx * esc, gRy * esc).rgb); }  // de costado, una sola escala`)
        .replace('#include <map_fragment>', `
          vec2 p = vPosMundo.xz;
          // la malla de fondo no se dibuja donde ya están las baldosas cercanas
          if (uRecorte.w > 0.5 && abs(p.x - uRecorte.x) < uRecorte.z && abs(p.y - uRecorte.y) < uRecorte.z) discard;
          float pend = 1.0 - clamp(vNorMundo.y, 0.0, 1.0);
          gPx = dFdx(p); gPy = dFdy(p); mezclaS = 0.35 + 0.3 * ruidoS(p * 0.05);
          float macro = ruidoS(p * 0.012) * 0.65 + ruidoS(p * 0.045) * 0.35;
          vec3 seco = muestra(tSeco, p, 0.22);
          vec2 pr = abs(vNorMundo.x) > abs(vNorMundo.z) ? vPosMundo.zy : vPosMundo.xy;
          gRx = dFdx(pr); gRy = dFdy(pr); if (dot(gRx, gRx) + dot(gRy, gRy) > 400.0) { gRx = gPx; gRy = gPy; }
          vec3 col, brilloZ = vec3(0.0), pinta = vec3(0.0); float nieve = 0.0, charco = 0.0; mojadoS = 0.0;
          if (uEnZona > 0.5) {
            // la Hondonada: suelo, roca con vetas y grietas que brillan (nada del valle se calcula: es la mitad de trabajo)
            // tierra rajada solo a manchones; en el resto, tierra suelta con hojarasca y arena
            float suelta = smoothstep(0.38, 0.62, ruidoS(p * 0.055 + 11.0) * 0.6 + ruidoS(p * 0.21) * 0.4); pesoSeco = 1.0 - suelta * 0.85;
            float lumZ = mix(clamp(dot(seco, vec3(0.33)) / 0.34, 0.3, 1.25), clamp(dot(muestra(tBosque, p, 0.26), vec3(0.33)) / 0.17, 0.35, 1.35), suelta);
            vec3 colZ = mix(uZSuelo, vec3(dot(uZSuelo, vec3(0.33))) * vec3(1.15, 1.0, 0.82), 0.22 + 0.2 * suelta) * lumZ * (0.36 + 0.5 * macro + 0.16 * (ruidoS(p * 0.6) - 0.5));
            float empin = smoothstep(0.16, 0.36, pend);
            if (empin > 0.0) {
              float vetaZ = sin(vPosMundo.y * 1.3 + ruidoS(p * 0.05) * 4.0) * 0.5 + 0.5;
              vec3 rocaT = muestraR(tSeco, pr, 0.12) * 0.64 * (0.75 + 0.5 * ruidoS(pr * vec2(0.15, 0.6)));
              colZ = mix(colZ, uZRoca * (0.72 + 0.26 * vetaZ) * clamp(dot(rocaT, vec3(0.33)) / 0.15, 0.45, 1.2), empin);
            }
            float donde = smoothstep(0.52, 0.72, ruidoS(p * 0.032 + 3.0)) * (1.0 - smoothstep(0.1, 0.25, pend));
            if (donde > 0.0) {
              float gr = abs(ruidoS(p * 0.085 + vec2(ruidoS(p * 0.31), ruidoS(p * 0.27 + 7.0)) * 0.7) * 2.0 - 1.0);
              brilloZ = uZBrillo * smoothstep(0.075, 0.0, gr) * donde * 1.6;
              colZ = mix(colZ, colZ * 0.45, smoothstep(0.2, 0.05, gr) * donde);
            }
            col = colZ;
          } else {
          vec2 uvM = (p - uMapaCentro) / (2.0 * uMapaMitad) + 0.5;
          pinta = (uvM.x > 0.0 && uvM.x < 1.0 && uvM.y > 0.0 && uvM.y < 1.0) ? texture2D(tMapa, uvM).rgb : vec3(0.0);
          vec2 uvM2 = (p - uMapa2.xy) / (2.0 * uMapa2.z) + 0.5;
          if (uvM2.x > 0.0 && uvM2.x < 1.0 && uvM2.y > 0.0 && uvM2.y < 1.0) pinta = max(pinta, texture2D(tMapa2, uvM2).rgb);
          // pasto con manchas más secas y más verdes
          // la textura de Poly Haven da el detalle; el color verde lo pone el valle
          vec3 detPasto = muestra(tPasto, p, 0.28) / vec3(0.30, 0.23, 0.10);
          float lumP = dot(detPasto, vec3(0.3, 0.5, 0.2));
          float chico = ruidoS(p * 0.16 + 5.0) * 0.6 + ruidoS(p * 0.6) * 0.4;
          vec3 verde = mix(vec3(0.036, 0.062, 0.014), vec3(0.082, 0.092, 0.026), clamp(macro * 0.75 + chico * 0.45 - 0.1, 0.0, 1.0));
          vec3 pasto = verde * mix(vec3(lumP), detPasto, 0.5) * (0.78 + 0.4 * chico);
          pasto = mix(pasto, vec3(0.155, 0.128, 0.058) * lumP, smoothstep(0.52, 0.85, macro + (chico - 0.5) * 0.35) * 0.55);  // manchones pajizos
          pasto = mix(pasto, seco * vec3(0.55, 0.43, 0.3), smoothstep(0.7, 0.86, ruidoS(p * 0.09 + 21.0) * 0.6 + ruidoS(p * 0.37) * 0.4) * 0.75); // peladas de tierra
          pesoSeco = 0.0;
          // suelo de bosque (hojas y tierra) dentro del bosque, con borde irregular
          float dB = length(p - uBosque.xy) + (ruidoS(p * 0.04) - 0.5) * 30.0;
          float enB = (1.0 - smoothstep(uBosque.z * 0.55, uBosque.z * 0.95, dB)) * 0.85; col = pasto;
          if (enB > 0.0) col = mix(pasto, muestra(tBosque, p, 0.3), enB);
          #ifdef SUELO_NITIDO
            enBosque = enB;
          #endif
          // campo arado: surcos de tierra y filas de brotes
          if (pinta.g > 0.0) {
          float surco = smoothstep(0.35, 0.65, abs(fract(p.x * 0.85) - 0.5) * 2.0);
          vec3 tierra = seco * vec3(0.62, 0.48, 0.36);
          vec3 cultivo = mix(tierra, lin(vec3(0.33, 0.45, 0.16)) * (0.8 + 0.4 * ruidoS(p * 2.0)), surco * 0.8);
          col = mix(col, cultivo, pinta.g); }
          // camino de tierra (con huellas de ruedas más oscuras)
          float barro = smoothstep(0.55, 0.75, ruidoS(p * 0.07 + 31.0) * 0.7 + ruidoS(p * 0.31) * 0.3);
          vec3 sueltaC = pinta.r > 0.02 ? vec3(clamp(dot(muestra(tBosque, p, 0.34), vec3(0.33)) / 0.17, 0.45, 1.45)) * vec3(0.29, 0.235, 0.17) : vec3(0.0);
          vec3 camino = mix(sueltaC, seco * vec3(0.8, 0.7, 0.56), 0.12 + 0.38 * barro) * (0.84 + 0.3 * ruidoS(p * 1.7));
          col = mix(col, camino, smoothstep(0.15, 0.75, pinta.r)); pesoSeco = max(smoothstep(0.15, 0.75, pinta.r) * (0.25 + 0.5 * barro), smoothstep(0.3, 0.5, pend));
          // roca en lo empinado (proyección lateral para que no se estire)
          float enR = smoothstep(0.3, 0.5, pend + (macro - 0.5) * 0.12);
          if (enR > 0.0) { vec3 roca = mix(muestraR(tSeco, pr, 0.12), muestraR(tSeco, pr, 0.031), 0.5) * vec3(0.66, 0.64, 0.62) * (0.62 + 0.45 * ruidoF(pr * vec2(0.15, 0.6)) + 0.3 * ruidoF(pr * vec2(0.04, 0.22))); col = mix(col, roca, enR); }
          // nieve en las cumbres lejanas
          nieve = smoothstep(105.0, 135.0, vPosMundo.y + macro * 30.0) * (1.0 - smoothstep(0.35, 0.6, pend));
          if (nieve > 0.0) col = mix(col, muestra(tNieve, p, 0.1) * vec3(0.8, 0.84, 0.9), nieve);
          // del paso hacia el este: arena, roca rojiza con vetas y la carretera de tierra
          float des = smoothstep(370.0, 470.0, p.x + (ruidoS(p * 0.01) - 0.5) * 80.0);
          if (des > 0.0) {
            vec3 arena = seco * vec3(1.18, 0.9, 0.6) * (0.82 + 0.3 * ruidoS(p * 0.07)) * (0.92 + 0.16 * ruidoS(p * 0.9));
            float veta = mix(sin(vPosMundo.y * 1.7 + ruidoS(p * 0.04) * 4.0) * 0.5 + 0.5, 0.5, smoothstep(0.4, 1.4, fwidth(vPosMundo.y)));
            vec3 rocaD = muestraR(tSeco, pr, 0.12) * mix(vec3(0.72, 0.38, 0.24), vec3(0.98, 0.68, 0.46), veta) * (0.8 + 0.4 * ruidoF(pr * vec2(0.08, 0.5)));
            vec3 colD = mix(arena, rocaD, smoothstep(0.22, 0.42, pend));
            colD = mix(colD, camino * vec3(0.86, 0.78, 0.68), smoothstep(0.15, 0.75, pinta.r));
            col = mix(col, colD, des); pesoSeco = max(pesoSeco, des * 0.7);
          }
          // mojado: más oscuro y con brillo; en el camino se juntan charcos
          charco = smoothstep(0.55, 0.75, ruidoS(p * 0.35) * 0.7 + ruidoS(p * 1.3) * 0.3) * smoothstep(0.3, 0.8, pinta.r) * max(0.0, 1.0 - pend * 3.0);
          mojadoS = uMojado * (1.0 - nieve);
          }
          col *= mix(1.0, 0.6 - charco * 0.15, mojadoS);
          diffuseColor.rgb *= col;`)
        // relieve: en lo llano, sobre el plano del piso; en lo empinado, de costado (solo cerca: a lo lejos no se nota)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          float dVista = length(vViewPosition);
          if (dVista < 70.0) {
            float fz = 1.0 - smoothstep(35.0, 70.0, dVista); vec3 nW = vNorMundo;
            vec3 rel = mix(texture2DGradEXT(tPastoN, p * 0.28, gPx * 0.28, gPy * 0.28).xyz, texture2DGradEXT(tSecoN, p * 0.22, gPx * 0.22, gPy * 0.22).xyz, pesoSeco) * 2.0 - 1.0;
            #ifdef SUELO_NITIDO
              if (enBosque > 0.0) rel = mix(rel, texture2DGradEXT(tBosqueN, p * 0.3, gPx * 0.3, gPy * 0.3).xyz * 2.0 - 1.0, enBosque * (1.0 - pesoSeco));
            #endif
            float emp = smoothstep(0.2, 0.4, pend);
            nW += vec3(rel.x, 0.0, rel.y) * (1.0 - emp) * 0.9 * fz;
            if (emp > 0.0) { vec3 rl = texture2DGradEXT(tSecoN, pr * 0.12, gRx * 0.12, gRy * 0.12).xyz * 2.0 - 1.0; nW += (abs(vNorMundo.x) > abs(vNorMundo.z) ? vec3(0.0, rl.y, rl.x) : vec3(rl.x, rl.y, 0.0)) * emp * 1.1 * fz; }
            normal = normalize((viewMatrix * vec4(normalize(nW), 0.0)).xyz);
          }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += brilloZ;')
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(0.97, 0.85, pinta.r);
          roughnessFactor = mix(roughnessFactor, mix(0.5, 0.08, charco), mojadoS);`);
    };
    m.customProgramCacheKey = () => 'suelo-mundo-10' + (HP.nitida ? 'n' : '') + (lejano ? '-lejano' : '');
    m.userData.recorte = U.uRecorte.value;
    return m;
  }

  // ---------- colisiones (árboles, rocas, casas, cercas) ----------
  // Grilla de 16 m: cada obstáculo se anota en las celdas que toca y el
  // jugador solo revisa las 9 celdas que tiene alrededor.
  const CELDA = 16, celdas = new Map();
  const clave = (i, j) => i * 100003 + j;
  function anotar(o, x0, z0, x1, z1) {
    o.celdas = [];
    for (let i = Math.floor(x0 / CELDA); i <= Math.floor(x1 / CELDA); i++)
      for (let j = Math.floor(z0 / CELDA); j <= Math.floor(z1 / CELDA); j++) {
        const k = clave(i, j); if (!celdas.has(k)) celdas.set(k, []); celdas.get(k).push(o); o.celdas.push(k);
      }
    return o;
  }
  const colisiones = {
    circulo(x, z, r, alto = 99) { return anotar({ c: true, x, z, r, alto }, x - r, z - r, x + r, z + r); },
    // caja girada: ancho en X local, fondo en Z local, giro en Y; alto = hasta dónde tapa
    caja(x, z, ancho, fondo, giro = 0, alto = 99) {
      const hw = ancho / 2, hd = fondo / 2, ext = Math.hypot(hw, hd);
      return anotar({ c: false, x, z, hw, hd, cs: Math.cos(giro), sn: Math.sin(giro), alto }, x - ext, z - ext, x + ext, z + ext);
    },
    quitar(o) { for (const k of o.celdas) { const l = celdas.get(k), i = l.indexOf(o); if (i >= 0) l.splice(i, 1); } },
    // los obstáculos anotados cerca de (x, z), sin repetir
    cerca(x, z, R) {
      const s = new Set(); if (!(R > 0 && Math.abs(x) + Math.abs(z) < 1e5)) return s; R = Math.min(R, 48);
      for (let i = Math.floor((x - R) / CELDA); i <= Math.floor((x + R) / CELDA); i++) for (let j = Math.floor((z - R) / CELDA); j <= Math.floor((z + R) / CELDA); j++) for (const o of celdas.get(clave(i, j)) || []) s.add(o);
      return s;
    },
    // ¿a qué distancia toca el obstáculo un rayo que sale de (x, y, z)? (L si no lo toca, si pasa por arriba o si sale de adentro)
    rayo(o, x, y, z, dx, dy, dz, L, rad = 0) {
      if (o.off) return L;
      const ex = x - o.x, ez = z - o.z; let t;
      if (o.c) {
        const r = o.r + rad, c = ex * ex + ez * ez - r * r; if (c <= 0) return L;
        const a = dx * dx + dz * dz, b = ex * dx + ez * dz, q = b * b - a * c; if (b >= 0 || q < 0 || a < 1e-6) return L;
        t = (-b - Math.sqrt(q)) / a;
      } else {
        const lx = ex * o.cs - ez * o.sn, lz = ex * o.sn + ez * o.cs, vx = dx * o.cs - dz * o.sn, vz = dx * o.sn + dz * o.cs, hw = o.hw + rad, hd = o.hd + rad;
        if (Math.abs(lx) < hw && Math.abs(lz) < hd) return L;
        let t0 = 0, t1 = L;
        for (const [p, v, h] of [[lx, vx, hw], [lz, vz, hd]]) { if (Math.abs(v) < 1e-6) { if (Math.abs(p) > h) return L; continue; } const a = (-h - p) / v, b = (h - p) / v; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }
        if (t0 >= t1) return L; t = t0;
      }
      if (t >= L) return L;
      if (o.techo === undefined) o.techo = alturaEn(o.x, o.z) + Math.min(o.alto, o.c ? 9 : 7);
      return y + dy * t > o.techo ? L : t;
    },
    // empuja p (Vector3) fuera de los obstáculos; devuelve true si chocó
    resolver(p, radio, pies) {
      const i0 = Math.floor(p.x / CELDA), j0 = Math.floor(p.z / CELDA); let choco = false;
      for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
        const lista = celdas.get(clave(i, j)); if (!lista) continue;
        for (const o of lista) {
          if (o.off) continue; // (las prensas solo tapan cuando están abajo)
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
  // ¿se puede andar por (x, z)? el valle, la carretera (y sus banquinas) y el desierto
  function dentro(x, z) {
    if (z > 600) return !!zonaEn(x, z);
    if (Math.hypot(x - CENTRO.x, z - CENTRO.z) < LIMITE) return true;
    if (Math.hypot(x - DESIERTO.x, z - DESIERTO.z) < DESIERTO.r * 0.97) return true;
    const q = carretera(x, z); return !!(q && q.d < 16);
  }
  // ¿se puede poner algo en (x, z)? (fuera del camino, cultivos, lugares aplanados y lo muy empinado)
  function libre(x, z, margen = 2) {
    for (const [ox, oz] of [[0, 0], [margen, 0], [-margen, 0], [0, margen], [0, -margen]]) {
      const m = leerMapa(x + ox, z + oz);
      if (m[0] > 0.03 || m[1] > 0.03 || m[2] > 0.03) return false;
    }
    return true;
  }

  HP.mundo = { ZONAS, zonaEn, pintarZona, sendero, PUEBLO, pesoPueblo, enManzana, enCalle, LAGOS, agua, nivelLago, colisiones, libre, dentro, CENTRO, COLINA, LIMITE, SECTORES, CAMINO, PLANOS, CULTIVOS, DESIERTO, CARRETERA, INICIO_CANON, carretera, mascaraDesierto, alturaEn, normalEn, alturaAnalitica, leerMapa, crearTerreno, crearMaterialSuelo, MAPA2, lienzo2, ESP };
})();
