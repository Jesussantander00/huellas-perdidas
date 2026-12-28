// JUEGO: escena, recorrido infinito, coches, controles, cámara y HUD.
// Los materiales, las luces y el posprocesado están en sus propios archivos.
import * as THREE from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearMateriales, uniformesGlobales } from './materiales.js';
import { crearLuces } from './luces.js';
import { crearPosprocesado } from './posprocesado.js';
import { crearAleatorio } from './ruido.js';
import { PISTA, centroX, pendienteX, CALIDAD } from './config.js';

const parametros = new URLSearchParams(location.search);
const AUTO = parametros.has('auto');          // piloto automático (para pruebas y capturas)

// ---------- Render básico ----------
const lienzo = document.getElementById('lienzo');
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, CALIDAD.pixelRatioMax));
renderer.setSize(innerWidth, innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 1500);

const mats = crearMateriales(renderer);
const luces = crearLuces(scene, renderer, mats);
const post = crearPosprocesado(renderer, scene, camera, { luces, mats });

const ruido = new SimplexNoise(crearAleatorio(7));

// ---------- Suelo ----------
const suelo = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), mats.arena);
suelo.rotation.x = -Math.PI / 2;
suelo.receiveShadow = true;
suelo.name = 'suelo';
scene.add(suelo);

// ---------- Recorrido infinito por tramos ----------
const W = PISTA.medioAncho, L = PISTA.largoTramo;

function marcoPista(z) {
  const p = pendienteX(z);
  const inv = 1 / Math.hypot(1, p);
  return {
    cx: centroX(z),
    dir: new THREE.Vector3(-p * inv, 0, -inv),   // hacia donde avanza la carrera
    der: new THREE.Vector3(inv, 0, -p * inv),    // derecha de la marcha
  };
}

function alturaAcantilado(z, lado) {
  const n = ruido.noise(z * 0.008, lado * 31.7) * 0.6 + ruido.noise(z * 0.023, lado * 11.3) * 0.4;
  return THREE.MathUtils.clamp(15 + n * 16, 5, 32);
}

function geometriaAcantilado(z0, lado) {
  const nu = 41, nv = 16;
  const pos = new Float32Array(nu * nv * 3);
  const v3 = new THREE.Vector3();
  for (let i = 0; i < nu; i++) {
    const z = z0 - (i / (nu - 1)) * L;
    const { cx, der } = marcoPista(z);
    const H = alturaAcantilado(z, lado);
    const talud = 3 + H * 0.22;
    for (let j = 0; j < nv; j++) {
      const t = j / (nv - 1);
      let o, y;
      if (t < 0.78) {
        const k = t / 0.78;
        o = W + 0.8 + k * talud + Math.sin(k * 9 + z * 0.05) * 0.4;
        y = -1.5 + (H + 1.5) * Math.pow(k, 0.85);
      } else {
        const k = (t - 0.78) / 0.22;
        o = W + 0.8 + talud + k * 60;
        y = H + k * 4;
      }
      v3.set(cx, 0, z).addScaledVector(der, o * lado);
      v3.y = y;
      // relieve con ruido 3D en coordenadas del mundo: los tramos encajan sin costura
      const d = ruido.noise3d(v3.x * 0.06, v3.y * 0.09, v3.z * 0.06) * 2.2 +
                ruido.noise3d(v3.x * 0.2, v3.y * 0.25, v3.z * 0.2) * 0.7;
      const peso = t < 0.78 ? 1 : 0.4;
      v3.addScaledVector(der, d * lado * peso);
      v3.y += (t > 0.6 ? d * 0.5 : 0);
      pos.set([v3.x, v3.y, v3.z], (i * nv + j) * 3);
    }
  }
  const idx = [];
  for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) {
    const a = i * nv + j, b = a + nv, c = a + 1, d = b + 1;
    if (lado > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // comprobación: la pared tiene que mirar hacia la pista
  const nrm = g.attributes.normal;
  const m = Math.floor(nu / 2) * nv + 4;
  const { der } = marcoPista(z0 - L / 2);
  if (nrm.getX(m) * der.x * lado + nrm.getZ(m) * der.z * lado > 0) {
    for (let q = 0; q < idx.length; q += 3) { const t = idx[q + 1]; idx[q + 1] = idx[q + 2]; idx[q + 2] = t; }
    g.setIndex(idx); g.computeVertexNormals();
  }
  return g;
}

const geoRocaBase = new THREE.IcosahedronGeometry(1, 2);
function geometriaRoca(semilla) {
  const g = geoRocaBase.clone();
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = ruido.noise3d(v.x * 1.2 + semilla, v.y * 1.2, v.z * 1.2) * 0.28 +
              ruido.noise3d(v.x * 3 + semilla, v.y * 3, v.z * 3) * 0.08;
    v.multiplyScalar(1 + n);
    v.y *= 0.72;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// Charco: un cuenco poco profundo con fondo de arena mojada, rocas hundidas y agua encima.
const NIVEL_AGUA = -0.06, PROFUNDIDAD = 0.45;
function geometriaCuenco(rx, rz) {
  const anillos = 10, lados = 48, pos = [], idx = [];
  for (let i = 0; i <= anillos; i++) {
    const r = i / anillos;
    for (let j = 0; j < lados; j++) {
      const a = (j / lados) * Math.PI * 2;
      const y = -PROFUNDIDAD * Math.pow(1 - r * r, 0.8) * (1 + 0.15 * ruido.noise(Math.cos(a) * 2, Math.sin(a) * 2 + r));
      pos.push(Math.cos(a) * r * rx, y, Math.sin(a) * r * rz);
    }
  }
  for (let i = 0; i < anillos; i++) for (let j = 0; j < lados; j++) {
    const a = i * lados + j, b = i * lados + (j + 1) % lados, c = a + lados, d = b + lados;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function crearCharco(centro, dir, rng) {
  const grupo = new THREE.Group();
  const rx = 7 + rng.random() * 3, rz = 4 + rng.random() * 2;
  const cuenco = new THREE.Mesh(geometriaCuenco(rx, rz), mats.fondoCharco);
  cuenco.receiveShadow = true;
  cuenco.name = 'fondoCharco';
  grupo.add(cuenco);
  // la lámina de agua llega hasta donde el cuenco tiene la profundidad del nivel del agua
  const rAgua = Math.sqrt(1 - Math.pow(-NIVEL_AGUA / PROFUNDIDAD, 1 / 0.8));
  const agua = new THREE.Mesh(new THREE.CircleGeometry(1, 64), mats.agua);
  agua.rotation.x = -Math.PI / 2;
  agua.scale.set(rx * rAgua, rz * rAgua, 1);
  agua.position.y = NIVEL_AGUA;
  agua.name = 'agua';
  agua.renderOrder = 1;
  grupo.add(agua);
  // rocas hundidas
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(geometriaRoca(rng.random() * 100), mats.rocaFondoCharco);
    const a = rng.random() * Math.PI * 2, d = 0.25 + rng.random() * 0.45;
    r.position.set(Math.cos(a) * rx * d, -0.42, Math.sin(a) * rz * d);
    r.scale.setScalar(0.35 + rng.random() * 0.4);
    r.rotation.y = rng.random() * 6;
    r.castShadow = r.receiveShadow = true;
    r.name = 'roca';
    grupo.add(r);
  }
  grupo.position.copy(centro);
  grupo.rotation.y = Math.atan2(-dir.x, -dir.z);
  grupo.userData = { rx, rz, agua };
  return grupo;
}

// pasa a los shaders de la arena los charcos más cercanos al jugador
function actualizarUniformesCharcos() {
  const u = mats.uniformesCharcos;
  const cerca = [...charcos].sort((a, b) => a.position.distanceToSquared(jugador.g.position) - b.position.distanceToSquared(jugador.g.position));
  for (let i = 0; i < u.uCharcos.value.length; i++) {
    const c = cerca[i];
    if (!c) { u.uCharcos.value[i].set(0, 0, 0, 0); continue; }
    u.uCharcos.value[i].set(c.position.x, c.position.z, c.userData.rx, c.userData.rz);
    // ¿le da el sol? (las cáusticas solo aparecen con sol directo). Se recalcula de vez en cuando.
    if (c.userData.luz === undefined || Math.random() < 0.05) {
      const paredes = [];
      for (const g of tramos.values()) for (const o of g.children) if (o.name === 'acantilado') paredes.push(o);
      rayoSol.set(new THREE.Vector3(c.position.x, 0.2, c.position.z), luces.dir);
      c.userData.luz = rayoSol.intersectObjects(paredes, false).length ? 0 : 1;
    }
    u.uLuzCharcos.value[i] = c.userData.luz;
    // giro del grupo en Y: para pasar del mundo al charco hay que girar en sentido contrario
    const g = c.rotation.y;
    u.uGiroCharcos.value[i].set(Math.cos(g), Math.sin(g));
  }
}

const tramos = new Map();
const charcos = [];

function crearTramo(k) {
  const z0 = -k * L;
  const grupo = new THREE.Group();
  const rng = crearAleatorio(1000 + k * 7919);
  for (const lado of [-1, 1]) {
    const m = new THREE.Mesh(geometriaAcantilado(z0, lado), mats.roca);
    m.castShadow = m.receiveShadow = true;
    m.name = 'acantilado';
    grupo.add(m);
  }
  // rocas sueltas al pie de las paredes
  for (let i = 0; i < 7; i++) {
    const z = z0 - rng.random() * L;
    const { cx, der } = marcoPista(z);
    const lado = rng.random() < 0.5 ? -1 : 1;
    const r = new THREE.Mesh(geometriaRoca(rng.random() * 100), mats.roca);
    const esc = 0.7 + rng.random() * 2.2;
    r.scale.set(esc * (0.8 + rng.random() * 0.5), esc, esc * (0.8 + rng.random() * 0.5));
    r.position.set(cx, esc * 0.25, z).addScaledVector(der, lado * (W - 1.2 + rng.random() * 2.5));
    r.rotation.y = rng.random() * 6;
    r.castShadow = r.receiveShadow = true;
    r.name = 'roca';
    grupo.add(r);
  }
  // un charco cada tres tramos
  if (k % 3 === 1) {
    const z = z0 - L * (0.3 + rng.random() * 0.4);
    const { cx, der, dir } = marcoPista(z);
    const c = crearCharco(new THREE.Vector3(cx, 0, z).addScaledVector(der, (rng.random() - 0.5) * 18), dir, rng);
    grupo.add(c);
    charcos.push(c);
  }
  scene.add(grupo);
  tramos.set(k, grupo);
}

function borrarTramo(k) {
  const g = tramos.get(k);
  g.traverse((o) => {
    if (o.isMesh && o.geometry !== geoRocaBase) o.geometry.dispose();
  });
  for (const c of g.children) { const i = charcos.indexOf(c); if (i >= 0) charcos.splice(i, 1); }
  scene.remove(g);
  tramos.delete(k);
}

function actualizarTramos(zJugador) {
  const kActual = Math.floor(-zJugador / L);
  for (let k = kActual - PISTA.tramosDetras; k <= kActual + PISTA.tramosDelante; k++) {
    if (k >= -2 && !tramos.has(k)) crearTramo(k);
  }
  for (const k of [...tramos.keys()]) {
    if (k < kActual - PISTA.tramosDetras || k > kActual + PISTA.tramosDelante) borrarTramo(k);
  }
  // solo proyectan sombra los tramos que caen dentro de la caja de sombras del sol
  // (de un tramo por detrás a dos por delante); el resto no se dibuja en el mapa de sombras
  for (const [k, g] of tramos) {
    const proyecta = k >= kActual - 1 && k <= kActual + 2;
    if (g.userData.proyecta !== proyecta) {
      g.userData.proyecta = proyecta;
      g.traverse((o) => { if (o.isMesh) o.castShadow = proyecta; });
    }
  }
}

// ---------- Coches ----------
// Cajas con las aristas redondeadas: la luz de borde (paso 9) y los reflejos dibujan
// una línea fina en cada arista en lugar de encender la cara entera.
const cacheCajas = new Map();
function caja(w, h, d, mat, x, y, z) {
  const clave = `${w}|${h}|${d}`;
  if (!cacheCajas.has(clave)) cacheCajas.set(clave, new RoundedBoxGeometry(w, h, d, 2, Math.min(0.04, Math.min(w, h, d) / 2.5)));
  const m = new THREE.Mesh(cacheCajas.get(clave), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// Perfil lateral de la carrocería (z hacia atrás, y hacia arriba), con los pasos de rueda recortados.
// Se extruye a lo ancho con bisel: aristas suaves para la luz de borde y los reflejos.
function perfilCarroceria(abierto) {
  const arriba = abierto
    ? [[-2.2, 0.6], [-2.24, 0.86], [-2.1, 1.04], [-1.2, 1.1], [-0.6, 1.14], [-0.48, 0.9], [1.08, 0.9], [1.2, 1.18], [1.95, 1.18], [2.2, 1.06], [2.24, 0.62]]
    : [[-2.2, 0.6], [-2.24, 0.86], [-2.1, 1.04], [-1.2, 1.1], [-0.6, 1.14], [0.95, 1.18], [1.95, 1.18], [2.2, 1.06], [2.24, 0.62]];
  const pts = [...arriba, [2.1, 0.42]];
  const arco = (cz) => { pts.push([cz + 0.56, 0.42], [cz + 0.56, 0.46]); for (let k = 1; k < 12; k++) { const a = k / 12 * Math.PI; pts.push([cz + 0.56 * Math.cos(a), 0.46 + 0.56 * Math.sin(a)]); } pts.push([cz - 0.56, 0.46], [cz - 0.56, 0.42]); };
  arco(1.3); arco(-1.3);
  pts.push([-2.1, 0.42]);
  return new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
}
const cacheGeo = new Map();
function geoExtruida(clave, forma, ancho, bisel) {
  if (cacheGeo.has(clave)) return cacheGeo.get(clave);
  const g = new THREE.ExtrudeGeometry(forma, { depth: ancho - 2 * bisel, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel * 0.8, bevelSegments: 3, curveSegments: 6 });
  g.rotateY(-Math.PI / 2);
  g.translate((ancho - 2 * bisel) / 2, 0, 0);
  // UV normalizadas al tamaño del coche, para que el óxido caiga en bordes y bajos
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 2.4) / 4.8, (uv.getY(i) + 1.2) / 2.6);
  g.computeVertexNormals();
  cacheGeo.set(clave, g);
  return g;
}
// neumático de tacos: perfil de revolución con los hombros redondeados y tacos alternos
function geoNeumatico() {
  if (cacheGeo.has('neumatico')) return cacheGeo.get('neumatico');
  const perfil = [[0.27, -0.22], [0.4, -0.225], [0.455, -0.2], [0.47, -0.12], [0.47, 0.12], [0.455, 0.2], [0.4, 0.225], [0.27, 0.22]].map(([r, y]) => new THREE.Vector2(r, y));
  const partes = [new THREE.LatheGeometry(perfil, 30)];
  for (let k = 0; k < 18; k++) {
    for (const lado of [-1, 1]) {
      // el eje del torno es Y: cada taco va a radio 0,475 y se reparte girando alrededor de Y
      const taco = new THREE.BoxGeometry(0.15, 0.12, 0.05);
      taco.translate(0, lado * 0.1 + (k % 2 ? 0.025 : -0.025), 0.472);
      taco.rotateY((k + (lado > 0 ? 0.5 : 0)) / 18 * Math.PI * 2);
      partes.push(taco);
    }
  }
  for (const p of partes) { p.deleteAttribute('uv'); }
  const g = mergeGeometries(partes.map((p) => p.index ? p.toNonIndexed() : p));
  g.rotateZ(Math.PI / 2);
  cacheGeo.set('neumatico', g);
  return g;
}

function construirCoche(colorPintura, esJugador) {
  const grupo = new THREE.Group();
  const cuerpo = new THREE.Group();      // se inclina al acelerar y girar
  grupo.add(cuerpo);
  const mc = mats.coche(colorPintura);
  const pintura = mc.pintura;
  const piezasRim = [];                  // piezas que reciben la luz de borde
  const add = (m, rim = true) => { cuerpo.add(m); if (rim) piezasRim.push(m); return m; };
  const malla = (geo, mat, x, y, z, rim = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return add(m, rim); };

  // carrocería de una pieza, con pasos de rueda
  malla(geoExtruida(esJugador ? 'abierto' : 'cerrado', perfilCarroceria(esJugador), 1.96, 0.07), [pintura[0], pintura[0]], 0, 0, 0);
  // bajos y estribos oxidados
  add(caja(1.7, 0.16, 3.7, mc.oxido, 0, 0.4, 0), false);
  for (const sx of [-1, 1]) add(caja(0.14, 0.1, 1.16, mc.oxido, sx * 0.99, 0.47, 0), false);
  // toma de aire sobre el capó
  add(caja(0.56, 0.16, 0.7, pintura, 0, 1.18, -1.25));
  add(caja(0.48, 0.12, 0.12, mc.oscuro, 0, 1.2, -1.62), false);
  // faros y pilotos (emisivos: el bloom solo recoge el núcleo)
  const matFaro = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffe3b0, emissiveIntensity: 1.6, roughness: 0.2 });
  const matPiloto = new THREE.MeshStandardMaterial({ color: 0x7a0d08, emissive: 0xff2a10, emissiveIntensity: 1.3, roughness: 0.3 });
  const geoFaro = new THREE.CylinderGeometry(0.13, 0.13, 0.08, 18); geoFaro.rotateX(Math.PI / 2);
  for (const sx of [-0.68, 0.68]) {
    malla(geoFaro, matFaro, sx, 0.84, -2.27, false);
    add(caja(0.3, 0.12, 0.06, matPiloto, sx, 0.92, 2.28), false);
  }
  // rejilla entre los faros
  for (let i = 0; i < 5; i++) add(caja(0.86, 0.04, 0.06, mc.oscuro, 0, 0.66 + i * 0.065, -2.25), false);
  // parachoques cromados
  add(caja(2.15, 0.2, 0.26, mc.cromo, 0, 0.5, -2.32));
  add(caja(2.15, 0.2, 0.26, mc.cromo, 0, 0.5, 2.32));
  const geoPincho = new THREE.ConeGeometry(0.07, 0.42, 8);
  const pincho = (x, y, z, rx = 0) => {
    const p = new THREE.Mesh(geoPincho, mc.pinchos);
    p.position.set(x, y, z); p.rotation.x = rx; p.castShadow = true;
    add(p);
  };
  for (const x of [-0.85, -0.4, 0.4, 0.85]) pincho(x, 0.5, -2.62, -Math.PI / 2);

  const matCristal = new THREE.MeshStandardMaterial({ color: 0x14202a, roughness: 0.06, metalness: 0.2, envMapIntensity: 1.4 });
  if (esJugador) {
    // bañera abierta: laterales, salpicadero, parabrisas con cristal, jaula antivuelco tubular
    for (const sx of [-1, 1]) add(caja(0.08, 0.3, 1.5, pintura, sx * 0.93, 1.03, 0.3));
    add(caja(1.7, 0.24, 0.3, mc.oscuro, 0, 1.08, -0.38), false);
    const marco = add(caja(1.6, 0.05, 0.05, mc.cromo, 0, 1.55, -0.62));
    void marco;
    const cristal = malla(new THREE.BoxGeometry(1.5, 0.36, 0.02), matCristal, 0, 1.36, -0.58, false);
    cristal.rotation.x = -0.25;
    cristal.material = matCristal.clone(); cristal.material.transparent = true; cristal.material.opacity = 0.35;
    cristal.userData.sinAO = true;
    const tubo = (largo, x, y, z, rx, rz) => { const m = malla(new THREE.CylinderGeometry(0.045, 0.045, largo, 10), mc.cromo, x, y, z); m.rotation.set(rx, 0, rz); return m; };
    for (const sx of [-0.78, 0.78]) { tubo(0.95, sx, 1.4, 1.22, 0, 0); tubo(1.0, sx, 1.42, 1.62, -0.75, 0); }
    tubo(1.56, 0, 1.87, 1.22, 0, Math.PI / 2);
    add(caja(0.56, 0.4, 0.12, mc.oscuro, -0.36, 1.1, 1.06), false);
    add(caja(0.56, 0.4, 0.12, mc.oscuro, 0.38, 1.1, 1.06), false);
    for (const x of [-0.55, -0.18, 0.18, 0.55]) pincho(x, 2.07, 1.22);
    const piloto = crearPiloto();
    piloto.position.set(-0.36, 0.9, 0.62);
    cuerpo.add(piloto);
    const volante = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.035, 8, 22), mc.goma);
    volante.position.set(-0.36, 1.3, -0.2); volante.rotation.x = -0.55;
    cuerpo.add(volante);
  } else {
    // habitáculo: cristales oscuros, techo pintado y retrovisores
    const casa = new THREE.Shape([[-0.6, 1.1], [-0.05, 1.62], [0.6, 1.62], [0.98, 1.12]].map(([z, y]) => new THREE.Vector2(z, y)));
    malla(geoExtruida('habitaculo', casa, 1.5, 0.05), matCristal, 0, 0, 0, false);
    add(caja(1.52, 0.07, 0.72, pintura, 0, 1.65, 0.27));
    for (const sx of [-1, 1]) {
      add(caja(0.07, 0.48, 0.1, pintura, sx * 0.73, 1.38, 0.87));   // pilar trasero
      add(caja(0.18, 0.1, 0.06, pintura, sx * 1.07, 1.26, -0.5));   // retrovisor
    }
    for (const x of [-0.55, -0.18, 0.18, 0.55]) pincho(x, 1.88, 0.3);
  }
  // escapes con fuego
  const fuegos = [];
  const geoEscape = new THREE.CylinderGeometry(0.09, 0.11, 0.7, 12, 1, true);
  const perfil = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; perfil.push(new THREE.Vector2(0.075 + 0.09 * Math.sin(Math.PI * Math.pow(t, 0.55)) * (1 - t) + 0.001, t * 1.0)); }
  const geoFuego = new THREE.LatheGeometry(perfil, 14);
  for (const sx of [-0.6, 0.6]) {
    const e = new THREE.Mesh(geoEscape, mc.cromo);
    e.rotation.x = Math.PI / 2; e.position.set(sx, 0.55, 2.4); e.castShadow = true;
    add(e);
    const f = new THREE.Mesh(geoFuego, mats.fuego);
    f.rotation.x = Math.PI / 2; f.position.set(sx, 0.55, 2.72);
    f.renderOrder = 2;
    f.name = 'fuego';
    f.userData.sinAO = true;
    cuerpo.add(f);
    fuegos.push(f);
  }
  // ruedas: neumático de tacos + llanta de cinco radios
  const ruedas = [];
  const geoLlanta = new THREE.CylinderGeometry(0.27, 0.27, 0.3, 24); geoLlanta.rotateZ(Math.PI / 2);
  const geoCubo = new THREE.CylinderGeometry(0.08, 0.08, 0.36, 12); geoCubo.rotateZ(Math.PI / 2);
  const geoRadio = new THREE.BoxGeometry(0.06, 0.2, 0.06);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const r = new THREE.Group();
    const goma = new THREE.Mesh(geoNeumatico(), mc.goma);
    goma.castShadow = goma.receiveShadow = true;
    const llanta = new THREE.Group();
    const disco = new THREE.Mesh(geoLlanta, mc.oscuro); disco.castShadow = true;
    llanta.add(disco, new THREE.Mesh(geoCubo, mc.cromo));
    for (let k = 0; k < 5; k++) {
      const rd = new THREE.Mesh(geoRadio, mc.cromo);
      const a = k / 5 * Math.PI * 2;
      rd.position.set(sx * 0.16, Math.cos(a) * 0.15, Math.sin(a) * 0.15);
      rd.rotation.x = -a;
      llanta.add(rd);
    }
    r.add(goma, llanta);
    r.position.set(sx * 1.0, 0.47, sz * 1.3);
    grupo.add(r);
    ruedas.push(r);
    piezasRim.push(goma);
  }
  // mástil y bandera
  const mastil = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.9, 8), mc.mastil);
  mastil.position.set(0.55, 2.12, 1.5);
  mastil.castShadow = true;
  add(mastil);
  const geoBandera = new THREE.PlaneGeometry(1.1, 0.7, 24, 14);
  geoBandera.translate(0.55, 0, 0);
  const matBandera = mats.bandera();
  mats.ajustarBanderas?.(matBandera);
  const bandera = new THREE.Mesh(geoBandera, matBandera);
  bandera.userData.sinAO = true;
  bandera.rotation.y = -Math.PI / 2 + 0.5;
  bandera.position.set(0.55, 2.72, 1.5);
  bandera.name = 'bandera';
  add(bandera);

  grupo.userData = { cuerpo, ruedas, fuegos, bandera, matBandera, piezasRim, esJugador, luzSol: 1, luzCuerpo: 1, borde: mc.borde };
  return grupo;
}

// ---------- El personaje de Huellas Perdidas, sentado al volante ----------
// Mismos colores que el personaje de bloques del juego: remera azul, jean oscuro, mochila naranja.
function crearPiloto() {
  const m = (c, r = 0.8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const piel = m(0xf0b088, 0.6), remera = m(0x3b6fd4), jean = m(0x2b2b3d), pelo = m(0x3a2a1a, 0.9), negro = m(0x111111, 0.3), mochila = m(0xd2691e);
  const g = new THREE.Group(), E = 1.25;   // un poco más grande que en el juego: aquí la escala es la del coche
  const pieza = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x * E, y * E, z * E); o.scale.setScalar(E); o.castShadow = true; g.add(o); return o; };
  pieza(new THREE.BoxGeometry(0.48, 0.42, 0.26), remera, 0, 0.36, 0);
  pieza(new THREE.BoxGeometry(0.3, 0.3, 0.12), mochila, 0, 0.36, 0.18);
  pieza(new THREE.BoxGeometry(0.44, 0.16, 0.5), jean, 0, 0.1, -0.2);         // piernas sentadas
  pieza(new THREE.SphereGeometry(0.2, 14, 12), piel, 0, 0.78, 0);
  // la bufanda que elegiste en Huellas Perdidas (mismo color, guardado en el navegador)
  let iBufanda = 0;
  try { iBufanda = parseInt(localStorage.getItem('hp_bufanda') || '0', 10) || 0; } catch (e) { /* sin almacenamiento */ }
  const colorBufanda = [0xd9382f, 0x2f7de0, 0x2fb85a, 0xf2c230, 0xb44fe0][iBufanda] ?? 0xd9382f;
  const bufanda = pieza(new THREE.TorusGeometry(0.17, 0.055, 8, 18), m(colorBufanda, 0.9), 0, 0.6, 0);
  bufanda.rotation.x = Math.PI / 2;
  const punta = pieza(new THREE.BoxGeometry(0.1, 0.26, 0.04), m(colorBufanda, 0.9), 0.08, 0.5, 0.17);
  punta.rotation.z = 0.25;
  const p = pieza(new THREE.SphereGeometry(0.21, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), pelo, 0, 0.83, 0.01);
  p.rotation.x = 0.15;
  pieza(new THREE.SphereGeometry(0.025, 6, 6), negro, -0.07, 0.79, -0.185);
  pieza(new THREE.SphereGeometry(0.025, 6, 6), negro, 0.07, 0.79, -0.185);
  // brazos estirados hacia el volante
  for (const sx of [-1, 1]) {
    const b = pieza(new THREE.BoxGeometry(0.11, 0.11, 0.46), piel, sx * 0.2, 0.42, -0.3);
    b.rotation.x = 0.35;
  }
  return g;
}

// ---------- El perro (el mismo de Huellas Perdidas) ----------
function crearPerro() {
  const g = new THREE.Group();
  const m = (c, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const claro = m(0xd2a05a), oscuro = m(0x8a5a2b), negro = m(0x1a1a1a, 0.3);
  const pieza = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  pieza(new THREE.BoxGeometry(0.7, 0.4, 0.35), claro, 0, 0, 0);
  const cabeza = new THREE.Group(); cabeza.position.set(0.45, 0.12, 0); g.add(cabeza);
  const enCabeza = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x - 0.45, y - 0.12, z); o.castShadow = true; cabeza.add(o); return o; };
  enCabeza(new THREE.BoxGeometry(0.32, 0.3, 0.3), claro, 0.45, 0.12, 0);
  enCabeza(new THREE.BoxGeometry(0.16, 0.14, 0.2), claro, 0.62, 0.05, 0);
  enCabeza(new THREE.SphereGeometry(0.04, 6, 6), negro, 0.7, 0.05, 0);
  for (const sz of [-1, 1]) {
    const o = enCabeza(new THREE.ConeGeometry(0.08, 0.18, 4), oscuro, 0.42, 0.3, sz * 0.13); o.rotation.z = -0.3;
    enCabeza(new THREE.SphereGeometry(0.03, 6, 6), negro, 0.59, 0.2, sz * 0.09);
  }
  enCabeza(new THREE.BoxGeometry(0.05, 0.02, 0.07), m(0xff7a8a), 0.68, -0.03, 0);
  const collar = pieza(new THREE.TorusGeometry(0.17, 0.03, 6, 14), m(0xd62828, 0.5), 0.3, 0.08, 0);
  collar.rotation.y = Math.PI / 2;
  for (const [x, z] of [[0.28, 0.13], [0.28, -0.13], [-0.22, 0.13], [-0.22, -0.13]]) pieza(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 8), oscuro, x, -0.28, z);
  const cola = pieza(new THREE.CylinderGeometry(0.035, 0.05, 0.35, 6), oscuro, -0.42, 0.15, 0);
  cola.rotation.z = 1.1;
  g.userData = { cola, cabeza };
  g.scale.setScalar(1.3);
  return g;
}
function animarPerro(perro, t, emocion) {
  const { cola, cabeza } = perro.userData;
  cola.rotation.x = Math.sin(t * (emocion ? 26 : 9)) * (emocion ? 0.7 : 0.35);
  cabeza.rotation.z = Math.sin(t * 7) * 0.08 + (emocion ? 0.15 : 0);
  cabeza.rotation.y = Math.sin(t * 2.3) * 0.25;
}

const COLORES_RIVALES = [0xe8c547, 0x8d5bd6, 0xe0e0e0, 0x4caf50, 0x2b2b30];   // el último es el del secuestrador
const coches = [];

function crearCorredor(color, esJugador, s, carril) {
  const g = construirCoche(color, esJugador);
  scene.add(g);
  const c = {
    g, esJugador, s, carril, v: 0, rumbo: 0, giro: 0, acel: 0,
    x: 0, z: -s, velObjetivo: 40 + Math.random() * 7, fase: Math.random() * 10,
  };
  const { cx } = marcoPista(-s);
  c.x = cx + carril;
  coches.push(c);
  return c;
}

const jugador = crearCorredor(0x1fc8c0, true, 0, 0);
jugador.g.userData.luzFuego = luces.crearLuzFuego(jugador.g.userData.cuerpo);
[[18, -8], [26, 8], [40, -3], [52, 10], [140, -4]].forEach(([s, carril], i) => crearCorredor(COLORES_RIVALES[i], false, s, carril));

// ---------- La misión: el auto negro se llevó a tu perro ----------
const secuestrador = coches[coches.length - 1];
secuestrador.velObjetivo = 47.5;
secuestrador.secuestrador = true;
const perro = crearPerro();
perro.position.set(0.1, 1.68, 1.5);
perro.rotation.y = -Math.PI / 2;          // mira hacia atrás, hacia ti
secuestrador.g.userData.cuerpo.add(perro);
const S_META = parametros.has('meta') ? Number(parametros.get('meta')) : 3500;
const mision = { rescatado: false, alLado: 0, salto: null, final: null };

// arco de meta a cuadros
(function crearMeta() {
  const { cx, dir } = marcoPista(-S_META);
  const g = new THREE.Group();
  g.position.set(cx, 0, -S_META);
  g.rotation.y = Math.atan2(-dir.x, -dir.z);
  const c = document.createElement('canvas'); c.width = 512; c.height = 64;
  const x = c.getContext('2d');
  for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#f4f0e8'; x.fillRect(i * 16, j * 16, 16, 16); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const matPoste = new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.8 });
  for (const sx of [-1, 1]) {
    const poste = new THREE.Mesh(new THREE.BoxGeometry(0.8, 9, 0.8), matPoste);
    poste.position.set(sx * (W - 1), 4.5, 0); poste.castShadow = true; g.add(poste);
  }
  const pancarta = new THREE.Mesh(new THREE.BoxGeometry(2 * W, 1.6, 0.3), [matPoste, matPoste, matPoste, matPoste, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 })]);
  pancarta.position.y = 8.4; pancarta.castShadow = true; g.add(pancarta);
  const linea = new THREE.Mesh(new THREE.PlaneGeometry(2 * W, 1.6), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  linea.rotation.x = -Math.PI / 2; linea.position.y = 0.03; g.add(linea);
  scene.add(g);
})();

// ---------- Polvo: esferas instanciadas ----------
const MAX_POLVO = 260;
const geoPolvo = new THREE.IcosahedronGeometry(1, 1);
const alfaPolvo = new Float32Array(MAX_POLVO);
geoPolvo.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(alfaPolvo, 1));
const polvo = new THREE.InstancedMesh(geoPolvo, mats.polvo, MAX_POLVO);
polvo.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
polvo.frustumCulled = false;
polvo.name = 'polvo';
polvo.renderOrder = 1;
scene.add(polvo);
const particulas = Array.from({ length: MAX_POLVO }, () => ({ vida: 0, edad: 1, p: new THREE.Vector3(), vel: new THREE.Vector3(), e0: 0, e1: 0 }));
let siguientePolvo = 0;

function emitirPolvo(pos, velCoche, fuerza) {
  const q = particulas[siguientePolvo];
  siguientePolvo = (siguientePolvo + 1) % MAX_POLVO;
  q.p.copy(pos);
  q.vel.set((Math.random() - 0.5) * 2, 0.6 + Math.random() * 1.2, (Math.random() - 0.5) * 2).addScaledVector(velCoche, 0.15);
  q.edad = 0;
  q.vida = 1.0 + Math.random() * 0.8;
  q.e0 = 0.25 + Math.random() * 0.2;
  q.e1 = (0.7 + Math.random() * 0.9) * fuerza;
}

const m4 = new THREE.Matrix4(), qId = new THREE.Quaternion(), vEsc = new THREE.Vector3();
function actualizarPolvo(dt) {
  for (let i = 0; i < MAX_POLVO; i++) {
    const q = particulas[i];
    if (q.edad < q.vida) {
      q.edad += dt;
      q.p.addScaledVector(q.vel, dt);
      q.vel.multiplyScalar(1 - dt * 1.5);
      const t = Math.min(q.edad / q.vida, 1);
      const e = q.e0 + (q.e1 - q.e0) * Math.sqrt(t);
      m4.compose(q.p, qId, vEsc.setScalar(e));
      alfaPolvo[i] = 0.4 * (1 - t) * Math.min(1, q.edad * 8);
    } else {
      m4.makeScale(0, 0, 0);
      alfaPolvo[i] = 0;
    }
    polvo.setMatrixAt(i, m4);
  }
  polvo.instanceMatrix.needsUpdate = true;
  geoPolvo.attributes.aAlpha.needsUpdate = true;
}

// ---------- Controles ----------
const teclas = {};
addEventListener('keydown', (e) => {
  if (e.key.startsWith('Arrow')) e.preventDefault();
  teclas[e.key] = true;
  if (e.key === 'f' || e.key === 'F') document.getElementById('fps').hidden ^= true;
});
addEventListener('keyup', (e) => { teclas[e.key] = false; });
// botones táctiles: encienden las mismas teclas virtuales
for (const [id, tecla] of [['t-izq', 'ArrowLeft'], ['t-der', 'ArrowRight'], ['t-gas', 'ArrowUp'], ['t-freno', 'ArrowDown']]) {
  const b = document.getElementById(id);
  if (!b) continue;
  const on = (e) => { e.preventDefault(); teclas[tecla] = true; b.classList.add('activo'); };
  const off = (e) => { e.preventDefault(); teclas[tecla] = false; b.classList.remove('activo'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
}
if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) document.body.classList.add('tactil');

// ---------- Física ----------
const VMAX = 52, VMAX_ATRAS = -9;
let estadoCarrera = AUTO ? 'cuenta' : 'intro';   // 'intro' | 'cuenta' | 'carrera' | 'fin'
let cuenta = AUTO ? 0 : 3.2;

function pilotoAutomatico(c) {
  const { cx, dir } = marcoPista(c.z - 12);
  const objetivoX = cx + Math.sin(c.fase + c.s * 0.01) * 6;
  const rumboPista = Math.atan2(-dir.x, -dir.z);
  const error = (c.x - objetivoX) * 0.04 - (c.rumbo - rumboPista);
  return { gas: 1, freno: 0, volante: THREE.MathUtils.clamp(error * 2.5, -1, 1) };
}

function fisicaJugador(c, dt) {
  let mando = { gas: teclas.ArrowUp ? 1 : 0, freno: teclas.ArrowDown ? 1 : 0, volante: (teclas.ArrowLeft ? 1 : 0) - (teclas.ArrowRight ? 1 : 0) };
  if (AUTO) mando = pilotoAutomatico(c);
  if (estadoCarrera === 'fin') mando = { gas: 0, freno: 1, volante: 0 };
  else if (estadoCarrera !== 'carrera') mando.gas = mando.freno = 0;

  let a = 0;
  if (mando.gas) a += 17 * (1 - Math.max(c.v, 0) / VMAX) + 2;
  if (mando.freno) a -= c.v > 0.5 ? 34 : 7;
  a -= c.v * 0.04 + Math.sign(c.v) * 1.2;           // rozamiento
  c.v = THREE.MathUtils.clamp(c.v + a * dt, VMAX_ATRAS, VMAX);
  if (!mando.gas && !mando.freno && Math.abs(c.v) < 0.4) c.v = 0;
  c.acel = THREE.MathUtils.lerp(c.acel, a, 1 - Math.exp(-dt * 4));
  c.gas = mando.gas;

  c.giro = THREE.MathUtils.lerp(c.giro, mando.volante, 1 - Math.exp(-dt * 8));
  const agarre = THREE.MathUtils.clamp(Math.abs(c.v) / 10, 0, 1) * (1 - 0.45 * Math.abs(c.v) / VMAX);
  c.rumbo += c.giro * 1.7 * agarre * dt * Math.sign(c.v || 1);

  c.x += -Math.sin(c.rumbo) * c.v * dt;
  c.z += -Math.cos(c.rumbo) * c.v * dt;
  limitarParedes(c);
  c.s = -c.z;
}

function limitarParedes(c) {
  const { cx, dir } = marcoPista(c.z);
  const lat = c.x - cx;
  const limite = W - 1.6;
  if (Math.abs(lat) > limite) {
    c.x = cx + Math.sign(lat) * limite;
    c.v *= 1 - 0.9 * (1 / 60);
    const rumboPista = Math.atan2(-dir.x, -dir.z);
    c.rumbo = THREE.MathUtils.lerp(c.rumbo, rumboPista, 0.12);
  }
}

function fisicaRival(c, dt) {
  if (estadoCarrera !== 'carrera' && estadoCarrera !== 'fin') return;
  const ventaja = c.s - jugador.s;
  let objetivo = c.velObjetivo + Math.sin(performance.now() * 0.0003 + c.fase) * 2;
  if (c.secuestrador && !mision.rescatado) { if (ventaja > 160) objetivo *= 0.8; }   // se deja alcanzar, pero no regala nada
  else if (ventaja > 120) objetivo *= 0.82;
  else if (ventaja < -90) objetivo *= 1.18;
  c.v += THREE.MathUtils.clamp(objetivo - c.v, -20 * dt, 12 * dt);
  c.gas = c.v < objetivo ? 1 : 0;
  c.acel = THREE.MathUtils.lerp(c.acel, (objetivo - c.v) * 2, 1 - Math.exp(-dt * 3));
  c.s += c.v * dt;
  c.z = -c.s;
  const { cx, dir } = marcoPista(c.z);
  let carril = c.carril + Math.sin(c.s * 0.004 + c.fase) * 3;
  // esquiva al jugador si lo tiene justo delante o al lado
  const ds = jugador.s - c.s, dx = (jugador.x - cx) - carril;
  if (ds > -6 && ds < 16 && Math.abs(dx) < 4.5) carril -= Math.sign(dx || 1) * (4.5 - Math.abs(dx)) * 1.6;
  carril = THREE.MathUtils.clamp(carril, -W + 3, W - 3);
  const xObjetivo = cx + carril;
  const antes = c.x;
  c.x = THREE.MathUtils.lerp(c.x, xObjetivo, 1 - Math.exp(-dt * 2.2));
  const rumboPista = Math.atan2(-dir.x, -dir.z);
  c.rumbo = rumboPista - Math.atan2((c.x - antes) / Math.max(dt, 1e-3), Math.max(c.v, 1)) * 0.6;
  c.giro = THREE.MathUtils.clamp((c.x - antes) * -4, -1, 1);
}

function choques() {
  for (const o of coches) {
    if (o === jugador) continue;
    const dx = jugador.x - o.x, dz = jugador.z - o.z;
    const d = Math.hypot(dx * 1.9, dz) ;   // elipse: coches más largos que anchos
    if (d < 4.2) {
      const empuje = (4.2 - d) / 4.2;
      jugador.x += Math.sign(dx || 1) * empuje * 0.6;
      if (Math.sign(dz) > 0 && Math.abs(dx) < 1.8) jugador.v = Math.min(jugador.v, o.v - 2);
      else if (Math.abs(dx) < 1.8) o.v = Math.min(o.v, jugador.v - 2);
    }
  }
}

const vTmp = new THREE.Vector3(), vVel = new THREE.Vector3();
function colocarCoche(c, dt, t) {
  const g = c.g, ud = g.userData;
  g.position.set(c.x, 0, c.z);
  g.rotation.y = c.rumbo;
  // inclinación de la carrocería
  ud.cuerpo.rotation.x = THREE.MathUtils.lerp(ud.cuerpo.rotation.x, THREE.MathUtils.clamp(c.acel * 0.004, -0.06, 0.05), 0.2);
  ud.cuerpo.rotation.z = THREE.MathUtils.lerp(ud.cuerpo.rotation.z, -c.giro * Math.min(Math.abs(c.v) / VMAX, 1) * 0.06, 0.2);
  for (const r of ud.ruedas) r.children[0].rotation.x = r.children[1].rotation.x -= c.v * dt / 0.46;
  ud.ruedas[0].rotation.y = ud.ruedas[2].rotation.y = c.giro * 0.35;
  // fuego de escape
  const fuerza = c.gas ? 0.75 + Math.random() * 0.45 : 0.15 + Math.random() * 0.1;
  for (const f of ud.fuegos) {
    f.scale.set(1, THREE.MathUtils.lerp(f.scale.y, fuerza, 0.5), 1);
    f.visible = c.v > 1 || c.gas;
  }
  // el fuego ilumina un poco el suelo de detrás (solo en el coche del jugador)
  if (ud.luzFuego) ud.luzFuego.intensity = ud.fuegos[0].visible ? ud.fuegos[0].scale.y * luces.intensidadFuego : 0;
  // polvo de las ruedas traseras
  const vel = Math.abs(c.v);
  if (vel > 6) {
    vVel.set(-Math.sin(c.rumbo), 0, -Math.cos(c.rumbo)).multiplyScalar(c.v);
    const tasa = vel * 0.2 * dt;
    for (const sx of [-1, 1]) {
      if (Math.random() < tasa) {
        vTmp.set(sx * 1.05, 0.35, 1.6).applyMatrix4(g.matrixWorld);
        emitirPolvo(vTmp, vVel, 0.6 + vel / VMAX);
      }
    }
  }
}

// ---------- ¿Está el coche al sol? ----------
// Un rayo hacia el sol contra los acantilados cercanos. Lo usan la bandera (paso 6)
// y la luz de borde del coche (paso 9). Cada coche se comprueba cada pocos fotogramas.
const rayoSol = new THREE.Raycaster();
rayoSol.far = 400;
let turnoRayo = 0;
function actualizarLuzSol(dt) {
  const kActual = Math.floor(-jugador.z / L);
  const paredes = [];
  for (let k = kActual - 1; k <= kActual + 3; k++) {
    const g = tramos.get(k);
    if (g) for (const o of g.children) if (o.name === 'acantilado' || o.name === 'roca') paredes.push(o);
  }
  turnoRayo = (turnoRayo + 1) % coches.length;
  coches.forEach((c, i) => {
    const ud = c.g.userData;
    if (i === turnoRayo) {
      // bandera (arriba) y carrocería (a media altura) por separado
      rayoSol.set(new THREE.Vector3(0.55, 2.9, 1.6).applyMatrix4(c.g.matrixWorld), luces.dir);
      ud.objetivoSol = rayoSol.intersectObjects(paredes, false).length ? 0 : 1;
      rayoSol.set(new THREE.Vector3(0, 1.0, 0).applyMatrix4(c.g.matrixWorld), luces.dir);
      ud.objetivoCuerpo = rayoSol.intersectObjects(paredes, false).length ? 0 : 1;
    }
    const k = 1 - Math.exp(-dt * 6);
    ud.luzSol += ((ud.objetivoSol ?? 1) - ud.luzSol) * k;
    ud.luzCuerpo += ((ud.objetivoCuerpo ?? 1) - ud.luzCuerpo) * k;
    ud.matBandera.userData.uniformes.uLuzSol.value = ud.luzSol;
    ud.borde.uSombra.value = 1 - ud.luzCuerpo;      // paso 9: la luz de borde solo a la sombra
  });
}

// ---------- Cámara detrás del coche ----------
const camPos = new THREE.Vector3(), camMira = new THREE.Vector3();
// Solo para las capturas de prueba: ?camara=detalle acerca la cámara al coche del jugador.
const CAMARA_DETALLE = parametros.get('camara') === 'detalle' || parametros.get('camara') === 'frente';
const CAMARA_FRENTE = parametros.get('camara') === 'frente';
function actualizarCamara(dt, inicial = false) {
  if (parametros.get('camara') === 'causticas' && charcos.length) {
    const c = [...charcos].sort((a, b) => a.position.distanceToSquared(jugador.g.position) - b.position.distanceToSquared(jugador.g.position))[0];
    camera.position.set(c.position.x + 3.5, 3.2, c.position.z + 4.5);
    camera.lookAt(c.position.x, -0.3, c.position.z);
    return;
  }
  if (parametros.get('camara') === 'charco' && charcos.length) {
    const c = [...charcos].sort((a, b) => a.position.distanceToSquared(jugador.g.position) - b.position.distanceToSquared(jugador.g.position))[0];
    // al otro lado del charco, bajita, mirando al coche a través del agua
    const haciaCoche = new THREE.Vector3().subVectors(jugador.g.position, c.position).setY(0).normalize();
    camera.position.copy(c.position).addScaledVector(haciaCoche, -(c.userData.rx + 2)).setY(0.9);
    camera.lookAt(jugador.x, 0.6, jugador.z);
    return;
  }
  if (CAMARA_DETALLE) {
    const f = new THREE.Vector3(-Math.sin(jugador.rumbo), 0, -Math.cos(jugador.rumbo));
    const d = new THREE.Vector3(Math.cos(jugador.rumbo), 0, -Math.sin(jugador.rumbo));
    camera.position.set(jugador.x, 1.6, jugador.z).addScaledVector(f, CAMARA_FRENTE ? 5.5 : -4.2).addScaledVector(d, 3.6);
    camera.lookAt(jugador.x, 0.9, jugador.z);
    return;
  }
  const atras = new THREE.Vector3(Math.sin(jugador.rumbo), 0, Math.cos(jugador.rumbo));
  const deseada = new THREE.Vector3(jugador.x, 0, jugador.z).addScaledVector(atras, 8.2);
  deseada.y = 3.3;
  const mira = new THREE.Vector3(jugador.x, 1.3, jugador.z).addScaledVector(atras, -7);
  const k = inicial ? 1 : 1 - Math.exp(-dt * 6);
  camPos.lerp(deseada, k);
  camMira.lerp(mira, inicial ? 1 : 1 - Math.exp(-dt * 10));
  camera.position.copy(camPos);
  camera.lookAt(camMira);
}

// ---------- HUD ----------
const hudPos = document.getElementById('posicion');
const hudVel = document.getElementById('velocidad');
const hudCuenta = document.getElementById('cuenta');
const hudFps = document.getElementById('fps');
if (parametros.has('fps')) hudFps.hidden = false;

const hudObjetivo = document.getElementById('objetivo');
const hudBarra = document.getElementById('barra');
function puestoJugador() { return [...coches].sort((a, b) => b.s - a.s).indexOf(jugador) + 1; }
function enviarAlJuego(datos) { try { parent.postMessage({ tipo: 'huellas-carrera', ...datos }, '*'); } catch (e) { /* abierto suelto */ } }

function actualizarMision(dt, t) {
  animarPerro(perro, t, mision.rescatado || mision.alLado > 0);
  if (mision.salto) {
    const sj = mision.salto;
    sj.t = Math.min(1, sj.t + dt / 0.9);
    const destino = jugador.g.userData.cuerpo.localToWorld(new THREE.Vector3(0.4, 1.4, 0.4));
    perro.position.lerpVectors(sj.desde, destino, sj.t);
    perro.position.y += Math.sin(Math.PI * sj.t) * 3;
    perro.rotation.set(0, THREE.MathUtils.lerp(sj.rot0, jugador.rumbo + Math.PI / 2, sj.t), Math.sin(Math.PI * 2 * sj.t) * 0.4);
    if (sj.t >= 1) {
      jugador.g.userData.cuerpo.attach(perro);
      perro.position.set(0.4, 1.4, 0.4);
      perro.rotation.set(0, Math.PI / 2, 0);   // va de copiloto, mirando hacia delante
      mision.salto = null;
    }
  }
  if (estadoCarrera !== 'carrera' || mision.rescatado) return;
  const ds = secuestrador.s - jugador.s, lat = Math.abs(secuestrador.x - jugador.x);
  if (Math.abs(ds) < 6 && lat < 7) mision.alLado += dt; else mision.alLado = Math.max(0, mision.alLado - dt * 2);
  if (mision.alLado >= 1) {
    mision.rescatado = true;
    scene.attach(perro);
    mision.salto = { t: 0, desde: perro.position.clone(), rot0: perro.rotation.y };
    hudCuenta.textContent = '¡Saltó a tu auto!';
    setTimeout(() => { if (estadoCarrera === 'carrera') hudCuenta.textContent = ''; }, 1600);
    enviarAlJuego({ evento: 'rescate' });
  }
}

function terminar() {
  estadoCarrera = 'fin';
  const puesto = puestoJugador();
  const ok = mision.rescatado;
  mision.final = { puesto, ok };
  const caja = document.getElementById('final');
  caja.querySelector('h2').textContent = ok ? '¡Rescataste a tu perro!' : 'El auto negro se escapó…';
  caja.querySelector('p').textContent = ok
    ? `Cruzaste la meta en el puesto ${puesto} de ${coches.length}, con tu perro de copiloto.`
    : `Llegaste en el puesto ${puesto}, pero tu perro sigue en el auto negro. Alcanzalo y ponete a su lado.`;
  document.getElementById('reintentar').hidden = ok;
  caja.hidden = false;
  enviarAlJuego({ evento: 'fin', rescatado: ok, puesto });
}

function actualizarHud() {
  const puesto = puestoJugador();
  const falta = Math.max(0, S_META - jugador.s);
  hudBarra.style.setProperty('--jugador', `${Math.min(100, jugador.s / S_META * 100)}%`);
  hudBarra.style.setProperty('--perro', `${Math.min(100, (mision.rescatado ? jugador.s : secuestrador.s) / S_META * 100)}%`);
  if (estadoCarrera === 'fin') hudObjetivo.textContent = '';
  else if (mision.rescatado) hudObjetivo.textContent = `¡Tu perro está a salvo! Meta a ${(falta / 1000).toFixed(1).replace('.', ',')} km`;
  else {
    const ds = secuestrador.s - jugador.s;
    hudObjetivo.textContent = mision.alLado > 0 ? '¡Mantenete a su lado!' : ds > 0 ? `Auto negro con tu perro: ${Math.round(ds)} m adelante` : `Auto negro: ${Math.round(-ds)} m atrás — ponete a su lado`;
  }
  hudPos.innerHTML = `${puesto}<sup>º</sup><span> / ${coches.length}</span>`;
  hudVel.innerHTML = `${Math.round(Math.abs(jugador.v) * 3.6)}<span> km/h</span>`;
}

// ---------- Bucle ----------
const reloj = new THREE.Clock();
let fpsCuadros = 0, fpsTiempo = 0, fpsActual = 0;
const estadoPrueba = { fps: 0, cuadros: 0, msMedio: 0 };
window.__juego = { estado: estadoPrueba, jugador, coches, charcos, renderer, scene, camera, post, luces, mats };

// ---------- Calidad automática ----------
// Si el juego baja de 50 fps durante 2 s seguidos, se rebaja un escalón (de lo que menos se nota a
// lo que más) y se dice en la consola y en el contador de fps (tecla F). El mapa de sombras se queda
// en 2048 siempre. Desactivado con ?calidadFija y en las pruebas automáticas.
const escalones = [
  ['resolución de la niebla 1/2 → 1/3', () => { CALIDAD.escalaNiebla = 1 / 3; post.setSize(innerWidth, innerHeight); }],
  ['reflejo del agua 1/2 → 1/4', () => { CALIDAD.escalaReflejo = 0.25; post.setSize(innerWidth, innerHeight); }],
  ['densidad de píxeles → 1,5', () => cambiarPixelRatio(1.5)],
  ['oclusión ambiental apagada', () => { post.ao.enabled = false; }],
  ['densidad de píxeles → 1', () => cambiarPixelRatio(1)],
  ['bloom a 1/4 de resolución', () => { CALIDAD.escalaBloom = 0.25; post.setSize(innerWidth, innerHeight); }],
];
function cambiarPixelRatio(pr) {
  if (renderer.getPixelRatio() <= pr) return;
  renderer.setPixelRatio(pr);
  post.composer.setPixelRatio(pr);
  post.setSize(innerWidth, innerHeight);
}
const calidadAuto = parametros.has('calidadAuto') || (!parametros.has('calidadFija') && !navigator.webdriver);
const rebajas = [];
let tiempoLento = 0, esperaCalidad = 3;
function vigilarCalidad(dtReal) {
  if (!calidadAuto || !escalones.length) return;
  esperaCalidad -= dtReal;
  if (esperaCalidad > 0 || fpsActual === 0) return;
  tiempoLento = fpsActual < 50 ? tiempoLento + dtReal : 0;
  if (tiempoLento < 2) return;
  const [nombre, aplicar] = escalones.shift();
  aplicar();
  rebajas.push(nombre);
  console.info(`[calidad] por debajo de 50 fps: ${nombre}`);
  hudFps.title = 'Rebajado: ' + rebajas.join(' · ');
  tiempoLento = 0; esperaCalidad = 1.5;
}

function bucle() {
  const dtReal = reloj.getDelta();
  const dt = Math.min(dtReal, 1 / 20);
  const t = reloj.elapsedTime;
  uniformesGlobales.uTiempo.value = t;

  if (estadoCarrera === 'cuenta') {
    cuenta -= dt;
    hudCuenta.textContent = cuenta > 0.2 ? Math.ceil(cuenta - 0.2) : '¡YA!';
    if (cuenta <= 0) { estadoCarrera = 'carrera'; setTimeout(() => (hudCuenta.textContent = ''), 700); }
  }

  if (estadoCarrera === 'carrera' && jugador.s >= S_META) terminar();
  fisicaJugador(jugador, dt);
  for (const c of coches) if (!c.esJugador) fisicaRival(c, dt);
  choques();
  for (const c of coches) { colocarCoche(c, dt, t); c.g.updateMatrixWorld(); }
  actualizarMision(dt, t);
  actualizarPolvo(dt);
  actualizarTramos(jugador.z);
  actualizarUniformesCharcos();

  suelo.position.set(Math.round(jugador.x / 20) * 20, 0, Math.round(jugador.z / 20) * 20);
  actualizarCamara(dt);
  luces.actualizar(jugador.g.position, { jugador, dt, scene, charcos });
  actualizarLuzSol(dt);
  post.render(dt, { jugador, charcos });
  actualizarHud();

  // fps
  fpsCuadros++; fpsTiempo += dtReal;   // tiempo real, sin el límite de la física
  if (fpsTiempo >= 0.5) {
    fpsActual = fpsCuadros / fpsTiempo;
    hudFps.textContent = `${fpsActual.toFixed(0)} fps` + (rebajas.length ? ` · calidad −${rebajas.length}` : '');
    fpsCuadros = 0; fpsTiempo = 0;
  }
  vigilarCalidad(dtReal);
  estadoPrueba.fps = fpsActual;
  estadoPrueba.rebajas = rebajas;
  estadoPrueba.cuadros++;
  requestAnimationFrame(bucle);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  post.setSize(innerWidth, innerHeight);
});

// pantalla de inicio de la misión y botones de salida
document.getElementById('empezar').addEventListener('click', () => {
  document.getElementById('intro').hidden = true;
  estadoCarrera = 'cuenta';
});
for (const id of ['volver', 'salir-final']) document.getElementById(id).addEventListener('click', () => enviarAlJuego({ evento: 'salir', rescatado: mision.rescatado }));
document.getElementById('reintentar').addEventListener('click', () => location.reload());
addEventListener('keydown', (e) => { if (e.key === 'Escape') enviarAlJuego({ evento: 'salir', rescatado: mision.rescatado }); });
if (AUTO) document.getElementById('intro').hidden = true;
window.__mision = { mision, secuestrador, perro, S_META };

actualizarTramos(0);
actualizarCamara(0, true);
requestAnimationFrame(bucle);
