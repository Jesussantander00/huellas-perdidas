// LUCES. Sol, luz ambiente y todo lo que ilumina la escena.
// Versión base: sin sombras.
import * as THREE from 'three';
import { CALIDAD } from './config.js';

// Dirección del sol: por delante y a la derecha de la marcha.
export const SOL = {
  elevacion: 15,   // grados sobre el horizonte (paso 5: sol bajo, sombras largas)
  azimut: 25,      // grados desde -Z (hacia donde avanza la carrera) hacia +X
};

export function direccionSol() {
  const el = THREE.MathUtils.degToRad(SOL.elevacion);
  const az = THREE.MathUtils.degToRad(SOL.azimut);
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
}

// --- PASO 3: mapa de entorno del desierto para que el cromo tenga algo que reflejar ---
// Cielo degradado, horizonte polvoriento, suelo naranja y un sol, prefiltrado con PMREM.
function crearEntorno(renderer, dirSol) {
  const escena = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uSol: { value: dirSol } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `
      uniform vec3 uSol; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        vec3 cenit = vec3(0.10, 0.32, 0.78), horizonte = vec3(0.75, 0.70, 0.62), suelo = vec3(0.55, 0.26, 0.10);
        vec3 c = d.y > 0.0 ? mix(horizonte, cenit, pow(d.y, 0.45)) : mix(horizonte*0.85, suelo, pow(-d.y, 0.35));
        // paredes del cañón: franja oscura a los lados por encima del horizonte
        float pared = (1.0 - smoothstep(0.05, 0.35, d.y)) * smoothstep(0.35, 0.8, abs(d.x)) * step(0.0, d.y);
        c = mix(c, vec3(0.42, 0.2, 0.1), pared*0.8);
        float s = max(dot(d, uSol), 0.0);
        c += vec3(1.0, 0.85, 0.6) * (pow(s, 600.0)*12.0 + pow(s, 12.0)*0.6);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  escena.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), mat));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(escena, 0).texture;
  pmrem.dispose();
  return tex;
}

// Cúpula del cielo: degradado azul, horizonte más claro y un disco de sol muy brillante
// (por encima de 1) para que el bloom lo recoja. Sigue a la cámara.
function crearCielo(dirSol) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uSol: { value: dirSol } },
    vertexShader: `varying vec3 vDir;
      void main(){ vDir = position; vec4 p = modelViewMatrix*vec4(position, 1.0); gl_Position = projectionMatrix*p; }`,
    fragmentShader: `uniform vec3 uSol; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        vec3 cenit = vec3(0.025, 0.17, 0.72), horizonte = vec3(0.32, 0.52, 0.86);   // algo más saturado: ACES lo apaga
        vec3 c = mix(horizonte, cenit, pow(clamp(d.y, 0.0, 1.0), 0.5));
        float s = max(dot(d, uSol), 0.0);
        c += vec3(1.0, 0.8, 0.55) * pow(s, 40.0) * 0.6;              // halo
        c += vec3(1.0, 0.9, 0.75) * smoothstep(0.9993, 0.9996, s) * 40.0;  // disco del sol
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), m);
  cielo.name = 'cielo';
  cielo.frustumCulled = false;
  cielo.userData.sinAO = true;
  cielo.onBeforeRender = (r, s, cam) => { cielo.position.copy(cam.position); cielo.updateMatrixWorld(); };
  return cielo;
}

export function crearLuces(scene, renderer, mats) {
  const hemi = new THREE.HemisphereLight(0x9cc7ff, 0xc77a3a, 0.9);
  scene.add(hemi);

  const sol = new THREE.DirectionalLight(0xffdcb0, 2.6);   // sol bajo: luz más cálida
  scene.add(sol, sol.target);

  // --- PASO 5: sombras direccionales suaves ---
  renderer.shadowMap.enabled = true;
  // el mapa de sombras se actualiza una vez por fotograma (posprocesado.js lo pide);
  // si no, se volvería a dibujar en cada render extra: reflejo del agua y búfer del AO
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = CALIDAD.sombraSuave ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;   // bordes suavizados
  sol.castShadow = true;
  sol.shadow.mapSize.set(CALIDAD.mapaSombras, CALIDAD.mapaSombras);
  const ANCHO_SOMBRA = 40, ALTO_SOMBRA = 30;                 // semiejes de la caja de sombras (m)
  // Con el sol a 15°, el eje vertical de la caja se estira en el suelo: ±30 m cubren unos ±115 m de pista.
  Object.assign(sol.shadow.camera, { left: -ANCHO_SOMBRA, right: ANCHO_SOMBRA, top: ALTO_SOMBRA, bottom: -ALTO_SOMBRA, near: 1, far: 420 });
  sol.shadow.camera.updateProjectionMatrix();
  sol.shadow.bias = -0.00025;      // sin acné ni rayas en la arena
  sol.shadow.normalBias = 0.025;   // pequeño: más grande separa la sombra de las ruedas y parecen flotar

  scene.background = new THREE.Color(0x5aa9f0);

  const dir = direccionSol();
  const ejeDer = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
  const ejeArr = new THREE.Vector3().crossVectors(ejeDer, dir).normalize();
  const centro = new THREE.Vector3();

  const entorno = crearEntorno(renderer, dir);
  mats.entorno = entorno;
  for (const m of mats.materialesCoche) m.envMap = entorno;

  // la translucidez de la bandera necesita saber de dónde viene el sol
  const colorSol = sol.color.clone().multiplyScalar(sol.intensity / Math.PI);
  mats.ajustarBanderas = (m) => { m.userData.uniformes.uDirSol.value.copy(dir); m.userData.uniformes.uColorSol.value.copy(colorSol); };
  mats.materialesBandera.forEach(mats.ajustarBanderas);
  mats.agua.uniforms.uDirSol.value.copy(dir);
  mats.agua.uniforms.uColorSol.value.copy(colorSol);
  mats.uniformesCharcos.uDirSolC.value.copy(dir);
  mats.uniformesCharcos.uColorSolC.value.copy(colorSol);

  // --- PASO 11: luz del fuego de los escapes y cielo con sol ---
  // Una luz puntual naranja detrás del coche del jugador; main.js la hace parpadear con la llama.
  const crearLuzFuego = (padre) => {
    const l = new THREE.PointLight(0xff8a3a, 0, 7, 2);
    l.position.set(0, 0.45, 3.1);
    padre.add(l);
    return l;
  };
  scene.background = null;
  scene.add(crearCielo(dir));

  return {
    crearLuzFuego,
    intensidadFuego: 6,   // candelas con el gas a fondo
    sol, hemi, dir,
    // se llama cada fotograma con la posición del coche del jugador
    actualizar(posCoche, extra) {
      // la caja de sombras sigue al coche, adelantada hacia donde mira la cámara
      const ad = extra && extra.jugador ? extra.jugador.rumbo : 0;
      centro.set(posCoche.x - Math.sin(ad) * 35, 0, posCoche.z - Math.cos(ad) * 35);
      // se ajusta al tamaño de un texel del mapa: así las sombras no tiemblan al moverse
      const tx = (2 * ANCHO_SOMBRA) / sol.shadow.mapSize.x, ty = (2 * ALTO_SOMBRA) / sol.shadow.mapSize.y;
      const a = centro.dot(ejeDer), b = centro.dot(ejeArr);
      centro.addScaledVector(ejeDer, Math.round(a / tx) * tx - a).addScaledVector(ejeArr, Math.round(b / ty) * ty - b);
      sol.target.position.copy(centro);
      sol.position.copy(centro).addScaledVector(dir, 200);
    },
  };
}
