// ============================================================
// Mundo abierto · entorno: cielo, sol, luz de ambiente y niebla
// ============================================================
// y la vegetación: árboles, arbustos, pasto, flores y rocas (paso 4).
(function () {
  const HP = window.HP = window.HP || {};

  const SOL_DIR = new THREE.Vector3(-0.55, 0.62, -0.56).normalize(); // sol de media tarde, hacia el noroeste
  const HORIZONTE = new THREE.Color(0xc9dbe6);
  const LUZ_DIR = SOL_DIR.clone(); // de dónde viene la luz direccional (el sol, o la luna de noche)

  function crearCielo() {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uSol: { value: SOL_DIR }, uTiempo: { value: 0 }, uHorizonte: { value: HORIZONTE }, uNubes: { value: 0 }, uFlash: { value: 0 },
        uDia: { value: 1 }, uAtardecer: { value: 0 }, uLuna: { value: new THREE.Vector3(0, 1, 0) },
        uZonaF: { value: 0 }, uZonaCielo: { value: new THREE.Color(1, 1, 1) }, uZonaBrillo: { value: new THREE.Color(1, 1, 1) }, uGrietaV: { value: 0 } },
      vertexShader: `varying vec3 vDir;
        void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
      fragmentShader: `varying vec3 vDir; uniform vec3 uSol, uHorizonte, uLuna; uniform float uTiempo, uNubes, uFlash, uDia, uAtardecer;
        uniform float uZonaF, uGrietaV; uniform vec3 uZonaCielo, uZonaBrillo;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * n(p); p *= 2.07; a *= 0.5; } return s; }
        void main(){
          vec3 d = normalize(vDir);
          float alt = max(d.y, 0.0);
          vec3 cenit = mix(vec3(0.17, 0.36, 0.68), vec3(0.42, 0.46, 0.50), uNubes);
          cenit = mix(mix(vec3(0.03, 0.05, 0.11), vec3(0.06, 0.065, 0.08), uNubes), cenit, uDia);   // de noche, azul muy oscuro
          vec3 col = mix(uHorizonte, cenit, pow(alt, 0.55));
          // atardecer: resplandor naranja del lado del sol, pegado al horizonte
          vec2 hs = normalize(uSol.xz + 1e-4), hd = normalize(d.xz + 1e-4);
          col += vec3(1.0, 0.42, 0.12) * uAtardecer * pow(1.0 - alt, 5.0) * pow(max(dot(hs, hd), 0.0), 3.0) * 0.7 * (1.0 - uNubes * 0.7);
          // noche: estrellas y luna
          if (uDia < 0.6 && d.y > 0.0) {
            vec3 q = floor(d * 380.0);
            float st = step(0.9982, h(q.xy + q.z * 1.731)) * (0.5 + 0.5 * h(q.yz));
            col += vec3(0.9, 0.93, 1.0) * st * (1.0 - uDia / 0.6) * (1.0 - uNubes) * smoothstep(0.0, 0.15, d.y);
          }
          float lu = max(dot(d, uLuna), 0.0);
          col += vec3(0.85, 0.9, 1.0) * (smoothstep(0.99935, 0.9996, lu) * 1.6 + pow(lu, 40.0) * 0.12) * (1.0 - uDia) * (1.0 - uNubes * 0.8);
          float s = max(dot(d, uSol), 0.0);
          float tapa = 1.0 - uNubes * 0.9;
          col += vec3(1.0, 0.85, 0.6) * (pow(s, 6.0) * 0.16 + pow(s, 90.0) * 0.4) * tapa;   // halo del sol
          col += vec3(1.0, 0.95, 0.85) * smoothstep(0.9993, 0.9997, s) * 3.0 * tapa * tapa;  // disco
          // nubes: capa plana a lo lejos, más finas cerca del horizonte
          if (d.y > 0.0) {
            vec2 uv = d.xz / (d.y + 0.08) * 1.6 + vec2(uTiempo * 0.004, uTiempo * 0.0015);
            float c = smoothstep(0.48 - uNubes * 0.42, 0.78 - uNubes * 0.3, fbm(uv));
            float gros = fbm(uv * 1.9 + 4.0), sombraN = clamp((fbm(uv + uSol.xz * 0.16) - fbm(uv)) * 3.0 + 0.5, 0.0, 1.0);
            c = clamp(c * (0.72 + gros * 0.75), 0.0, 1.0);
            vec3 colNube = mix(vec3(0.60, 0.65, 0.73), vec3(1.0, 0.985, 0.95), clamp(1.15 - sombraN * 0.9 + (gros - 0.5) * 0.5, 0.0, 1.0));
            colNube += vec3(1.0, 0.8, 0.55) * pow(s, 6.0) * 0.5 * tapa;
            colNube = mix(colNube, vec3(0.38, 0.40, 0.44) * (0.8 + 0.4 * fbm(uv * 1.7)), uNubes * 0.85);  // nubes de lluvia
            colNube = mix(colNube * vec3(0.06, 0.07, 0.1), colNube, uDia) + vec3(1.0, 0.5, 0.25) * uAtardecer * 0.35 * (1.0 - uNubes);
            col = mix(col, colNube, c * smoothstep(0.0, 0.18, d.y) * (0.9 + uNubes * 0.1));
          }
          // en la Hondonada: cielo del color de la zona, con la gran grieta abierta hacia el norte
          float hayG = max(uZonaF, uGrietaV);
          if (hayG > 0.0) {
            float lz = dot(col, vec3(0.3, 0.5, 0.2));
            col = mix(col, mix(uHorizonte, uZonaCielo * (0.55 + 0.7 * lz), smoothstep(0.0, 0.35, alt)), uZonaF);
            float a = atan(d.x, -d.z) + (n(vec2(d.y * 16.0, 3.0)) - 0.5) * 0.16 + (n(vec2(d.y * 52.0, 9.0)) - 0.5) * 0.05;
            float largo = smoothstep(0.1, 0.24, d.y) * smoothstep(0.82, 0.5, d.y);
            float ancho = 0.012 + 0.045 * largo * (0.75 + 0.25 * sin(uTiempo * 0.9));
            col += uZonaBrillo * exp(-abs(a) * 7.0) * largo * 0.5 * hayG;
            col = mix(col, uZonaBrillo * 0.6 + 0.65, smoothstep(ancho, ancho * 0.35, abs(a)) * largo * hayG);
          }
          col = mix(col, uHorizonte * 0.92, smoothstep(0.02, -0.12, d.y)); // bajo el horizonte = bruma
          col += vec3(0.75, 0.8, 1.0) * uFlash * 0.9;                       // relámpago
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), mat);
    m.frustumCulled = false; m.renderOrder = 3; // al final: solo se calcula el cielo que se ve
    return m;
  }


  // ============================================================
  // Vegetación y rocas (Stylized Nature MegaKit de Quaternius, CC0)
  // ============================================================
  // Se reparten con reglas por zona (bosque espeso, arboledas, pinos al pie de
  // las montañas, pradera abierta, árboles secos en la zona de búsqueda) y nunca
  // sobre el camino, los cultivos ni los lugares para construir. Todo se dibuja
  // con instancias (una llamada por tipo y trozo) y con LOD: lejos, siluetas.
  function azar(semilla) { let a = semilla >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // reglas: qué tipos, cuántos por celda de 4x4 m, tamaño
  const ARBOLES_HOJA = ['CommonTree_2', 'CommonTree_3', 'CommonTree_4', 'CommonTree_5'];
  const PINOS = ['Pine_1', 'Pine_4', 'Pine_5'];
  const PASTOS = ['Grass_Wispy_Short', 'Grass_Wispy_Short', 'Grass_Common_Tall', 'Clover_1', 'Plant_7_Big'];
  const FLORES = ['Flower_3_Group', 'Flower_4_Group'];

  function repartir(M) {
    const r = azar(20261228), lista = [];
    const B = M.SECTORES[1], BUS = M.SECTORES[4], C = M.COLINA;
    const elegir = (arr) => arr[Math.floor(r() * arr.length)];
    const poner = (tipo, x, z, esc, capa, col) => lista.push({ tipo, x, z, y: M.alturaEn(x, z), giro: r() * Math.PI * 2, esc, capa, col });
    const PASO = 4;
    for (let x = M.CENTRO.x - 340; x < M.CENTRO.x + 340; x += PASO) for (let z = M.CENTRO.z - 340; z < M.CENTRO.z + 340; z += PASO) {
      const px = x + r() * PASO, pz = z + r() * PASO;
      const rr = Math.hypot(px - M.CENTRO.x, pz - M.CENTRO.z);
      if (rr > 345) continue;
      const h = M.alturaEn(px, pz), n = M.normalEn(px, pz);
      if (n.y < 0.8 || h > 95) continue;          // ni en lo empinado ni en las cumbres
      if (!M.libre(px, pz, 2.5)) continue;
      const ruido = HP.fbm(px * 0.02, pz * 0.02, 2);
      const dB = Math.hypot(px - B.x, pz - B.z) + ruido * 18;
      const bosque = 1 - HP.suave(B.r * 0.55, B.r * 1.05, dB);
      const arboleda = HP.suave(0.18, 0.34, ruido) * HP.suave(40, 70, Math.hypot(px - 0, pz - 50)) * HP.suave(40, 60, Math.hypot(px - 88, pz - 158));
      const pie = HP.suave(195, 225, rr);          // pie de las montañas
      const dBus = Math.hypot(px - BUS.x, pz - BUS.z);
      const busqueda = 1 - HP.suave(BUS.r * 0.6, BUS.r * 1.1, dBus);
      const dC = Math.hypot(px - C.x, pz - C.z);
      const u = r();
      // árboles
      const pArbol = 0.3 * bosque + 0.13 * arboleda + 0.16 * pie + 0.006;
      if (u < pArbol) {
        if (busqueda > 0.4 && r() < 0.5) poner(r() < 0.5 ? 'DeadTree_3' : 'DeadTree_4', px, pz, 0.55 + r() * 0.3, 'arbol', 0.6);
        else if (pie > 0.5 || (bosque > 0.3 && r() < 0.35)) poner(elegir(PINOS), px, pz, 1.0 + r() * 0.6, 'arbol', 0.45);
        else if (r() < 0.03) poner('TwistedTree_1', px, pz, 0.8 + r() * 0.3, 'arbol', 0.7);
        else poner(elegir(ARBOLES_HOJA), px, pz, 0.9 + r() * 0.5, 'arbol', 0.45);
        continue;
      }
      // rocas: más en la colina, al pie de las montañas y en la búsqueda
      const pRoca = 0.004 + 0.02 * (1 - HP.suave(30, 75, dC)) + 0.02 * pie + 0.015 * busqueda;
      if (u < pArbol + pRoca) { const g = r() < 0.12; poner(elegir(['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3']), px, pz, g ? 2.2 + r() * 2 : 0.5 + r() * 0.9, 'roca', g ? 1.5 : 0.9); continue; }
      if (rr > 250) continue; // lo chico solo dentro del valle
      // arbustos y helechos (más en el bosque y su borde)
      const pArbusto = 0.03 + 0.1 * bosque * (1 - bosque * 0.5) + 0.04 * arboleda;
      if (u < pArbol + pRoca + pArbusto) { poner(bosque > 0.4 && r() < 0.5 ? 'Fern_1' : (r() < 0.15 ? 'Bush_Common_Flowers' : 'Bush_Common'), px, pz, bosque > 0.4 ? 0.3 + r() * 0.25 : 0.5 + r() * 0.4, 'arbusto', 0); continue; }
      // pasto, tréboles y flores (pradera llena de flores, bosque con hongos)
      for (let k = 0; k < 2; k++) {
        const qx = px + (r() - 0.5) * PASO, qz = pz + (r() - 0.5) * PASO, v = r();
        if (bosque > 0.5) { if (v < 0.25) poner(v < 0.05 ? 'Mushroom_Common' : 'Fern_1', qx, qz, 0.25 + r() * 0.25, 'pasto', 0); continue; }
        if (v < 0.75) poner(elegir(PASTOS), qx, qz, 0.35 + r() * 0.35, 'pasto', 0);
        else if (v < 0.72 + 0.08 * (1 - HP.suave(20, 80, Math.hypot(qx, qz - 45)))) poner(elegir(FLORES), qx, qz, 0.22 + r() * 0.15, 'pasto', 0);
      }
    }
    // la Hondonada: cada zona con lo suyo (los senderos, los focos y la entrada quedan libres)
    for (const Z of M.ZONAS) for (let x = Z.x - 160; x < Z.x + 160; x += 7) for (let z = Z.z - 160; z < Z.z + 160; z += 7) {
      const px = x + r() * 7, pz = z + r() * 7, d = Math.hypot(px - Z.x, pz - Z.z), u = r();
      if (d > Z.r + 22 || d < 17 || M.sendero(Z, px, pz) < 4.5) continue;
      if ([Z.entrada, ...Z.puntas].some((p) => Math.hypot(p.x - px, p.z - pz) < 13) || Z.casillas.some((p) => Math.hypot(p.x - px, p.z - pz) < 11) || Math.hypot(Z.saltos.x - px, Z.saltos.z - pz) < 25) continue;
      if (M.normalEn(px, pz).y < 0.82) continue;
      const roca = Z.id === 'trampas' ? 'RocaCanon_' : Z.id === 'crater' ? 'RocaCrater_' : Z.id === 'mina' ? 'RocaMina_' : 'Rock_Medium_';
      if (u < 0.09) { const g = r() < 0.22; poner(roca + (1 + Math.floor(r() * 3)), px, pz, g ? 2.4 + r() * 2 : 0.6 + r() * 0.9, 'roca', 0.9); continue; }
      if (Z.id === 'ruinas') {
        if (u < 0.135) poner(r() < 0.12 ? 'TwistedTree_1' : elegir(PINOS), px, pz, 0.9 + r() * 0.6, 'arbol', 0.45);
        else if (u < 0.24) poner(r() < 0.5 ? 'Fern_1' : 'Bush_Common', px, pz, 0.4 + r() * 0.4, 'arbusto', 0);
        else if (u < 0.55) poner(elegir(PASTOS), px, pz, 0.45 + r() * 0.4, 'pasto', 0);
      } else if (Z.id === 'mina') {
        if (u < 0.19) { poner('Mushroom_Common', px, pz, 2.5 + r() * 4.5, 'roca', 0); lista[lista.length - 1].radio = 0.5; } // hongos gigantes
        else if (u < 0.22) poner(r() < 0.5 ? 'DeadTree_3' : 'DeadTree_4', px, pz, 0.45 + r() * 0.3, 'arbol', 0.5);
      } else if (u < 0.15) poner(r() < 0.5 ? 'DeadTree_3' : 'DeadTree_4', px, pz, 0.4 + r() * 0.35, 'arbol', 0.45);
      else if (u < 0.21) poner(r() < 0.5 ? 'Dead_1' : 'Dead_2', px, pz, 0.6 + r() * 0.5, 'arbusto', 0);
    }
    // desierto: rocas grandes, árboles secos y cactus, cada vez más ralos hacia el valle
    const D = M.DESIERTO, PD = 9;
    for (let x = D.x - D.r; x < D.x + D.r; x += PD) for (let z = D.z - D.r; z < D.z + D.r; z += PD) {
      const px = x + r() * PD, pz = z + r() * PD, md = M.mascaraDesierto(px, pz);
      if (md < 0.6 || px < 430) continue;
      const q = M.carretera(px, pz);
      if (q && q.d < 9) continue;                    // la carretera queda libre
      const n = M.normalEn(px, pz), u = r();
      if (u < 0.022) { const g = r() < 0.25; poner('RocaDesierto_' + (1 + Math.floor(r() * 3)), px, pz, g ? 3 + r() * 3 : 0.7 + r() * 1.2, 'roca', g ? 1.5 : 0.9); continue; }
      if (n.y < 0.85) continue;                      // lo demás, solo en lo llano
      if (u < 0.07) poner('Cactus_' + Math.floor(r() * 3), px, pz, 0.8 + r() * 0.6, 'arbol', 0.35);
      else if (u < 0.074) poner(r() < 0.5 ? 'DeadTree_3' : 'DeadTree_4', px, pz, 0.3 + r() * 0.15, 'arbol', 0.3);
      else if (u < 0.11) poner(r() < 0.5 ? 'Dead_1' : 'Dead_2', px, pz, 0.5 + r() * 0.4, 'arbusto', 0);
    }
    return lista;
  }

  // cactus de tres formas, hechos con cilindros (tronco + brazos), un solo material
  function plantillasCactus() {
    const mat = new THREE.MeshStandardMaterial({ color: 0x5f7a3a, roughness: 0.85, envMapIntensity: 0.5 });
    const brazo = (h, r) => { const g = new THREE.CylinderGeometry(r * 0.85, r, h, 8, 1); const tapa = new THREE.SphereGeometry(r * 0.85, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2); tapa.translate(0, h / 2, 0); return [g, tapa]; };
    const formas = [
      [[0, 0, 0, 3.2, 0.32, 0], [0.55, 1.2, 0, 1.1, 0.2, 0], [-0.5, 1.7, 0, 0.9, 0.18, 0]],
      [[0, 0, 0, 2.2, 0.28, 0], [0.45, 0.9, 0, 0.8, 0.17, 0]],
      [[0, 0, 0, 1.4, 0.3, 0]],
    ];
    const out = {};
    formas.forEach((f, k) => {
      const partes = [];
      for (const [x, y, z, h, r] of f) {
        const [g, tapa] = brazo(h, r);
        const sube = new THREE.Matrix4().makeTranslation(x, y + h / 2, z);
        partes.push({ geo: g, mat, local: sube }, { geo: tapa, mat, local: sube });
        if (x) { // codo: un tramo horizontal desde el tronco
          const codo = new THREE.CylinderGeometry(r, r, Math.abs(x), 6); codo.rotateZ(Math.PI / 2);
          partes.push({ geo: codo, mat, local: new THREE.Matrix4().makeTranslation(x / 2, y, z) });
        }
      }
      out['Cactus_' + k] = { partes, base: 0, ancho: 1.2, alto: f[0][3] };
    });
    return out;
  }

  HP.crearVegetacion = async function (escena, streaming, calidad, renderizador) {
    const M = HP.mundo;
    const gltf = await HP.cargarGLB('NATURALEZA_GLB', '../modelos/naturaleza.glb');
    // plantillas: cada modelo → sus partes (geometría + material + matriz local) y su caja
    const plantillas = {};
    // colores de verdad (el paquete viene muy saturado), copas que toman la luz como un volumen, piedra con grano
    const tono = (m, r, g, b) => { if (!m.userData.tono) { m.userData.tono = true; m.color.setRGB(r, g, b); } };
    function naturalizar(o, m) {
      m.vertexColors = false; // el paquete guarda ahí datos del viento, no color: oscurecía las hojas
      if (/^Rocks/.test(m.name)) { if (!m.userData.piedra) { m.userData.piedra = true; HP.vestirPiedra(m, { tono: 0x8f8a80, musgo: 1 }); } return; }
      if (/^Bark/.test(m.name)) { m.roughness = 0.95; if (/Dead/.test(m.name)) tono(m, 0.62, 0.58, 0.54); else tono(m, 0.58, 0.8, 1.0); return; }
      if (/Leaves_Pine/.test(m.name)) { HP.redondearCopa(o.geometry, 0.62, 0.1); tono(m, 0.72, 0.8, 0.72); }
      else if (/Leaves_/.test(m.name)) { HP.redondearCopa(o.geometry, 0.85, 0.2); tono(m, 0.74, 0.72, 0.62); }
      else if (/Leaves|Grass/.test(m.name)) { HP.redondearCopa(o.geometry, 0.8, 0.6); tono(m, 0.68, 0.74, 0.6); }
      if (m.alphaTest > 0 && !m.userData.caras) { m.userData.caras = true; m.envMapIntensity = 0.75; HP.dosCaras(m, 0.45); }
    }
    gltf.scene.updateMatrixWorld(true);
    let hojaVerde = null;
    gltf.scene.traverse((o) => { if (o.isMesh && /^Leaves_NormalTree/.test(o.material.name)) hojaVerde = o.material.map; });
    for (const nodo of gltf.scene.children) {
      const partes = [], caja = new THREE.Box3().setFromObject(nodo);
      const inv = new THREE.Matrix4().copy(nodo.matrixWorld).invert();
      nodo.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        m.metalness = 0; m.envMapIntensity = 0.6;
        // el árbol retorcido y el arbusto traen hojas rojas: en el valle son verdes de verano
        if (/Leaves_TwistedTree/.test(m.name) && hojaVerde) m.map = hojaVerde;
        if (/Leaves|Grass|Flowers|Leaf/i.test(m.name) || m.transparent) {
          m.transparent = false; m.alphaTest = 0.35; m.side = THREE.DoubleSide; m.depthWrite = true;
          // viento: el pasto y las flores se mueven mucho, las copas poco (una vez por material)
          if (HP.agregarViento && !m.userData.viento) { m.userData.viento = true; HP.agregarViento(m, /Grass|Flowers/i.test(m.name) ? 'pasto' : 'hoja'); }
        }
        naturalizar(o, m);
        partes.push({ geo: o.geometry, mat: m, local: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) });
      });
      // los modelos no siempre tienen la base en y = 0: se apoya en el piso
      const pl = { partes, base: caja.min.y, ancho: Math.max(caja.max.x - caja.min.x, caja.max.z - caja.min.z), alto: caja.max.y - caja.min.y };
      // se registra con todos los nombres del modelo (el archivo trae nombres en varios niveles)
      nodo.traverse((o) => { if (o.name) plantillas[o.name] = pl; });
    }
    Object.assign(plantillas, plantillasCactus());
    // rocas del desierto: las mismas rocas con un material rojizo (sin el musgo del valle)
    for (const k of [1, 2, 3]) {
      const P = plantillas['Rock_Medium_' + k]; if (!P) continue;
      plantillas['RocaDesierto_' + k] = Object.assign({}, P, { partes: P.partes.map((pt) => {
        const m = HP.vestirPiedra(new THREE.MeshStandardMaterial(), { tono: 0xb98560 });
        return Object.assign({}, pt, { mat: m });
      }) });
      // rocas de la Hondonada: piedra pelada, del color de su zona (la textura del valle trae musgo)
      for (const [nombre, color] of [['RocaCanon_', 0xa8653f], ['RocaCrater_', 0x6b5049], ['RocaMina_', 0x7a7488]]) plantillas[nombre + k] = Object.assign({}, P, { partes: P.partes.map((pt) => {
        const m = HP.vestirPiedra(new THREE.MeshStandardMaterial(), { tono: color });
        return Object.assign({}, pt, { mat: m });
      }) });
    }
    let realistas = false;
    try { await HP.ponerRealistas(plantillas); realistas = true; } catch (err) { console.warn('[vegetacion] sin modelos realistas: ' + err.message); }
    const tupido = calidad.nombre !== 'baja', lista = (realistas ? HP.repartirRealistas(repartir(M), M) : repartir(M)).filter((p) => plantillas[p.tipo] && !(tupido && /^Grass_/.test(p.tipo) && (p.x < 400 || p.z > 600)));

    for (const a of HP.arbolesPueblo || []) lista.push({ tipo: ['CommonTree_2', 'CommonTree_5', 'CommonTree_4'][a.k % 3], x: a.x, z: a.z, y: M.alturaEn(a.x, a.z) + 0.1, giro: a.k * 2.4, esc: a.esc, capa: 'arbol', col: 0.3, pueblo: true });

    // colisiones: troncos y rocas
    for (const p of lista) {
      if (p.pueblo) continue; // (ya la puso el pueblo)
      if (p.capa === 'arbol') M.colisiones.circulo(p.x, p.z, p.col * Math.min(1.6, p.esc));
      else if (p.capa === 'roca' && p.esc > 0.7) M.colisiones.circulo(p.x, p.z, p.radio || 1.25 * p.esc);
    }

    const radios = { arbol: calidad.radioArboles, roca: Math.max(75, calidad.radioArboles), arbusto: calidad.radioPasto * 1.5, pasto: calidad.radioPasto };
    const tams = { arbol: 44, roca: 96, arbusto: 48, pasto: 32 };
    // sombras de la vegetación: en el celular (baja) solo los árboles muy cerca; cada sombra es un dibujo más
    const sombras = calidad.nombre === 'baja' ? { arbol: 18, roca: 0, arbusto: 0, pasto: 0 } : calidad.nombre === 'media' ? { arbol: 30, roca: 15, arbusto: 0, pasto: 0 } : { arbol: 30, roca: 25, arbusto: 12, pasto: 0 };
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    const matriz = (p) => { e.set(0, p.giro, 0); q.setFromEuler(e); s.setScalar(p.esc); v.set(p.x, p.y - plantillas[p.tipo].base * p.esc - 0.05, p.z); return m4.compose(v, q, s); };

    // los árboles lejanos: una foto de cada tipo en un cartel que mira a la cámara (una sola llamada)
    const arboles = lista.filter((p) => p.capa === 'arbol' && !/Cactus/.test(p.tipo)); // los cactus no tienen silueta lejana
    const lejanos = HP.crearArbolesLejanos(escena, renderizador, plantillas, [...new Set(arboles.map((p) => p.tipo))], arboles.length);
    function rehacerImpostores(trozos) {
      const tam = tams.arbol; lejanos.empezar();
      for (const p of arboles) { const t = trozos.get(Math.floor(p.x / tam) + ',' + Math.floor(p.z / tam)); if (!(t && t.cerca)) lejanos.sumar(p); }
      lejanos.terminar();
    }

    // capas con detalle por trozos
    for (const nombre of ['arbol', 'roca', 'arbusto', 'pasto']) {
      const capa = streaming.agregar(HP.crearCapa(escena, { tam: tams[nombre], radio: radios[nombre], sombra: Math.min(sombras[nombre], radios[nombre]), alCambiar: nombre === 'arbol' ? rehacerImpostores : null }));
      const porTrozo = new Map();
      for (const p of lista) if (p.capa === nombre) {
        const k = Math.floor(p.x / capa.tam) + ',' + Math.floor(p.z / capa.tam);
        if (!porTrozo.has(k)) porTrozo.set(k, new Map());
        const t = porTrozo.get(k); if (!t.has(p.tipo)) t.set(p.tipo, []); t.get(p.tipo).push(p);
      }
      for (const [k, tipos] of porTrozo) {
        const [i, j] = k.split(',').map(Number);
        for (const [tipo, items] of tipos) for (const parte of plantillas[tipo].partes) {
          const im = new THREE.InstancedMesh(parte.geo, parte.mat, items.length);
          items.forEach((p, n) => { im.setMatrixAt(n, new THREE.Matrix4().multiplyMatrices(matriz(p), parte.local)); });
          im.receiveShadow = nombre !== 'pasto'; if (parte.mat.userData.sombra) im.customDepthMaterial = parte.mat.userData.sombra;
          capa.agregar(i, j, im);
        }
      }
    }
    return { cantidad: lista.length, porCapa: lista.reduce((a, p) => (a[p.capa] = (a[p.capa] || 0) + 1, a), {}), plantillas };
  };

  HP.crearEntorno = function (escena, renderizador, calidad) {
    escena.fog = new THREE.FogExp2(HORIZONTE.getHex(), calidad.niebla);
    escena.background = HORIZONTE.clone();
    const cielo = crearCielo(); escena.add(cielo);

    const hemi = new THREE.HemisphereLight(0xbcd7ff, 0x5d6a3a, 0.35);
    escena.add(hemi);
    const sol = new THREE.DirectionalLight(0xfff1dc, 2.4);
    sol.castShadow = true;
    sol.shadow.mapSize.set(calidad.sombra, calidad.sombra);
    const S = 38; // la sombra cubre ±38 m alrededor del jugador
    Object.assign(sol.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 400 });
    sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.04;
    escena.add(sol, sol.target);

    // luz de cielo real (HDRI de Poly Haven) para el ambiente y los reflejos suaves
    if (THREE.RGBELoader) {
      new THREE.RGBELoader().setDataType(THREE.UnsignedByteType).load('../texturas-polyhaven/hdri/cielo_juego_256.hdr', (t) => {
        const pm = new THREE.PMREMGenerator(renderizador);
        escena.environment = pm.fromEquirectangular(t).texture;
        t.dispose(); pm.dispose();
        hemi.intensity = api.hemiBase = 0.3;
      }, undefined, () => console.warn('[entorno] sin HDRI: queda la luz de hemisferio'));
    }

    // el sol (y su caja de sombra) acompaña al jugador, alineado a la grilla de la sombra
    const tmp = new THREE.Vector3();
    function seguir(objetivo, tiempo) {
      cielo.position.copy(objetivo);
      cielo.material.uniforms.uTiempo.value = tiempo;
      const paso = (2 * S) / sol.shadow.mapSize.x;
      tmp.copy(objetivo);
      tmp.x = Math.round(tmp.x / paso) * paso; tmp.z = Math.round(tmp.z / paso) * paso;
      sol.target.position.copy(tmp);
      sol.position.copy(tmp).addScaledVector(LUZ_DIR, 150);
    }
    const api = { sol, hemi, cielo, seguir, SOL_DIR, LUZ_DIR, HORIZONTE, hemiBase: hemi.intensity };
    return api;
  };
})();
