// POSPROCESADO. Todo lo que se aplica a la imagen ya renderizada.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { CALIDAD } from './config.js';

// --- PASO 4: oclusión ambiental (GTAO) ---
// Los objetos transparentes (polvo, fuego, agua) no deben entrar en el búfer de normales
// y profundidad del AO: si entran, dejan halos oscuros alrededor.
class GTAOSinTransparentes extends GTAOPass {
  overrideVisibility() {
    const cache = this._visibilityCache;
    this.scene.traverse((o) => {
      cache.set(o, o.visible);
      if (o.isPoints || o.isLine || o.userData.sinAO || (o.material && o.material.transparent)) o.visible = false;
    });
  }
  // el AO puede ir a menor resolución que la imagen
  setSize(w, h) { super.setSize(Math.max(1, Math.round(w * CALIDAD.escalaAO)), Math.max(1, Math.round(h * CALIDAD.escalaAO))); }
}

// --- PASO 7: reflexión plana del agua ---
// Se renderiza la escena desde una cámara reflejada en el plano del agua, recortando lo que
// queda por debajo con un plano de recorte oblicuo (como THREE.Reflector), a una textura.
// Solo se hace cuando algún charco está a la vista.
function crearReflejo(renderer, scene, camera, mats) {
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const camRef = new THREE.PerspectiveCamera();
  camRef.matrixAutoUpdate = true;
  const plano = new THREE.Plane(), normal = new THREE.Vector3(0, 1, 0);
  const puntoEspejo = new THREE.Vector3(), posCam = new THREE.Vector3(), mira = new THREE.Vector3();
  const objetivo = new THREE.Vector3(), q = new THREE.Vector4(), planoClip = new THREE.Vector4();
  const frustum = new THREE.Frustum(), mtx = new THREE.Matrix4(), esfera = new THREE.Sphere();
  const matriz = mats.agua.uniforms.uMatrizReflejo.value;
  mats.agua.uniforms.uReflejo.value = rt.texture;

  return {
    setSize(w, h) { rt.setSize(Math.max(1, Math.round(w * CALIDAD.escalaReflejo)), Math.max(1, Math.round(h * CALIDAD.escalaReflejo))); },
    render(charcos) {
      // ¿se ve algún charco?
      frustum.setFromProjectionMatrix(mtx.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const visibles = charcos.filter((c) => {
        const a = c.userData.agua;
        if (!a.geometry.boundingSphere) a.geometry.computeBoundingSphere();
        esfera.copy(a.geometry.boundingSphere).applyMatrix4(a.matrixWorld);
        return frustum.intersectsSphere(esfera);
      });
      if (!visibles.length) return;
      const nivel = visibles[0].userData.agua.getWorldPosition(puntoEspejo).y;
      puntoEspejo.set(0, nivel, 0);

      // cámara reflejada
      posCam.setFromMatrixPosition(camera.matrixWorld);
      const vista = puntoEspejo.clone().sub(posCam);
      if (vista.dot(normal) > 0) return;               // cámara por debajo del agua
      camRef.position.copy(posCam); camRef.position.y = 2 * nivel - posCam.y;
      mira.set(0, 0, -1).applyMatrix4(new THREE.Matrix4().extractRotation(camera.matrixWorld)).add(posCam);
      objetivo.copy(mira); objetivo.y = 2 * nivel - mira.y;
      camRef.up.set(0, 1, 0).applyMatrix4(new THREE.Matrix4().extractRotation(camera.matrixWorld)); camRef.up.y *= -1;
      camRef.lookAt(objetivo);
      camRef.far = camera.far; camRef.near = camera.near; camRef.fov = camera.fov; camRef.aspect = camera.aspect;
      camRef.updateMatrixWorld();
      camRef.projectionMatrix.copy(camera.projectionMatrix);

      // matriz para proyectar en el shader del agua
      matriz.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
      matriz.multiply(camRef.projectionMatrix).multiply(camRef.matrixWorldInverse);

      // plano de recorte oblicuo: no dibuja nada por debajo del agua
      plano.setFromNormalAndCoplanarPoint(normal, puntoEspejo).applyMatrix4(camRef.matrixWorldInverse);
      planoClip.set(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant);
      const p = camRef.projectionMatrix;
      q.x = (Math.sign(planoClip.x) + p.elements[8]) / p.elements[0];
      q.y = (Math.sign(planoClip.y) + p.elements[9]) / p.elements[5];
      q.z = -1.0;
      q.w = (1.0 + p.elements[10]) / p.elements[14];
      planoClip.multiplyScalar(2.0 / planoClip.dot(q));
      p.elements[2] = planoClip.x; p.elements[6] = planoClip.y; p.elements[10] = planoClip.z + 1.0 - 0.003; p.elements[14] = planoClip.w;

      // sin el agua (se reflejaría a sí misma) y sin polvo, que apenas se notaría
      const ocultos = [];
      scene.traverse((o) => { if ((o.name === 'agua' || o.name === 'polvo') && o.visible) { o.visible = false; ocultos.push(o); } });
      const rtAnterior = renderer.getRenderTarget();
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, camRef);
      renderer.setRenderTarget(rtAnterior);
      ocultos.forEach((o) => (o.visible = true));
    },
  };
}

// Pase de render que recuerda en qué búfer (y con qué textura de profundidad) dibujó la escena.
class RenderPassConProfundidad extends RenderPass {
  render(renderer, writeBuffer, readBuffer, dt, mask) {
    this.profundidad = readBuffer.depthTexture;
    super.render(renderer, writeBuffer, readBuffer, dt, mask);
  }
}

// --- PASO 10: niebla volumétrica del color del polvo ---
// Se marcha por cada rayo de cámara (a media resolución) acumulando polvo: más denso cerca del
// suelo (cae con la altura) y a lo lejos. En cada muestra se mira el mapa de sombras del sol:
// donde los acantilados tapan el sol la niebla no se ilumina, y aparecen los rayos de sol.
// La niebla empieza a unos metros de la cámara para que el coche del jugador se vea nítido.
const GLSL_MARCHA = /* glsl */`
#include <packing>
#define PASOS ${'${PASOS}'}
uniform sampler2D tProfundidad, tSombra;
uniform mat4 uProjInv, uCamMundo, uMatSombra;
uniform vec3 uCamPos, uDirSol, uColorSol, uColorPolvo, uAmbiente;
uniform float uDensidad, uAltura, uInicio, uDistMax, uRuido, uHaySombra;
varying vec2 vUv;
float ruidoIntercalado(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float visibleSol(vec3 p){
  if (uHaySombra < 0.5) return 1.0;
  vec4 sc = uMatSombra * vec4(p, 1.0);
  sc.xyz /= sc.w;
  if (sc.x < 0.0 || sc.x > 1.0 || sc.y < 0.0 || sc.y > 1.0 || sc.z > 1.0) return 1.0;
  return step(sc.z - 0.003, unpackRGBAToDepth(texture2D(tSombra, sc.xy)));
}
float fase(float c, float g){ float g2 = g*g; return (1.0 - g2) / pow(1.0 + g2 - 2.0*g*c, 1.5); }
void main(){
  float d = texture2D(tProfundidad, vUv).x;
  vec4 v = uProjInv * vec4(vUv*2.0 - 1.0, d*2.0 - 1.0, 1.0);
  vec3 p = (uCamMundo * vec4(v.xyz / v.w, 1.0)).xyz;
  vec3 rd = p - uCamPos;
  float L = length(rd);
  rd /= L;
  if (d >= 1.0) L = uDistMax;           // cielo
  L = min(L, uDistMax);
  float c = dot(rd, uDirSol);
  float ph = mix(1.0, fase(c, 0.5), 0.4);   // dispersión hacia delante: brilla mirando al sol
  float j = ruidoIntercalado(gl_FragCoord.xy + uRuido);
  float T = 1.0, tPrev = 0.0;
  vec3 S = vec3(0.0);
  for (int i = 0; i < PASOS; i++){
    float f = (float(i) + j) / float(PASOS);
    float t = L * f * f;                   // más muestras cerca de la cámara
    float dt = t - tPrev; tPrev = t;
    vec3 q = uCamPos + rd*t;
    float dens = uDensidad * exp(-max(q.y, 0.0) / uAltura) * smoothstep(uInicio, uInicio + 35.0, t);
    if (dens < 1e-6) continue;
    vec3 Li = uColorPolvo * (uColorSol * ph * visibleSol(q) + uAmbiente);
    float tau = dens * dt;
    float a = 1.0 - exp(-tau);
    S += T * Li * a;
    T *= 1.0 - a;
  }
  gl_FragColor = vec4(S, T);
}`;

class PasoNiebla extends Pass {
  constructor(camera, luces, renderPass) {
    super();
    this.camera = camera; this.luces = luces; this.renderPass = renderPass;
    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    this.marcha = new THREE.ShaderMaterial({
      defines: {},
      uniforms: {
        tProfundidad: { value: null }, tSombra: { value: null },
        uProjInv: { value: new THREE.Matrix4() }, uCamMundo: { value: new THREE.Matrix4() }, uMatSombra: { value: new THREE.Matrix4() },
        uCamPos: { value: new THREE.Vector3() },
        uDirSol: { value: luces.dir },
        uColorSol: { value: luces.sol.color.clone().multiplyScalar(luces.sol.intensity * 0.4) },
        uColorPolvo: { value: new THREE.Color(0xe0a777) },
        uAmbiente: { value: new THREE.Color(0.22, 0.2, 0.2) },
        uDensidad: { value: 0.005 },   // por metro, a ras de suelo
        uAltura: { value: 9.0 },        // la densidad se divide por e cada 9 m de altura
        uInicio: { value: 12.0 },       // metros desde la cámara sin niebla (el coche está a ~8,5 m)
        uDistMax: { value: 600.0 },
        uRuido: { value: 0 }, uHaySombra: { value: 1 },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: GLSL_MARCHA.replace('${PASOS}', String(CALIDAD.pasosNiebla)),
      depthTest: false, depthWrite: false,
    });
    this.mezcla = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, tNiebla: { value: null } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse, tNiebla; varying vec2 vUv;
        void main(){ vec4 c = texture2D(tDiffuse, vUv); vec4 n = texture2D(tNiebla, vUv); gl_FragColor = vec4(c.rgb*n.a + n.rgb, c.a); }`,
      depthTest: false, depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.marcha);
  }
  setSize(w, h) { this.rt.setSize(Math.max(1, Math.round(w * CALIDAD.escalaNiebla)), Math.max(1, Math.round(h * CALIDAD.escalaNiebla))); }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.marcha.uniforms, cam = this.camera, sol = this.luces.sol;
    u.tProfundidad.value = this.renderPass.profundidad;
    u.uProjInv.value.copy(cam.projectionMatrixInverse);
    u.uCamMundo.value.copy(cam.matrixWorld);
    u.uCamPos.value.setFromMatrixPosition(cam.matrixWorld);
    u.uHaySombra.value = sol.shadow.map ? 1 : 0;
    if (sol.shadow.map) { u.tSombra.value = sol.shadow.map.texture; u.uMatSombra.value.copy(sol.shadow.matrix); }
    u.uRuido.value = (u.uRuido.value + 17.3) % 1000;   // el ruido cambia cada fotograma: sin bandas fijas
    renderer.setRenderTarget(this.rt);
    this.quad.material = this.marcha;
    this.quad.render(renderer);
    this.mezcla.uniforms.tDiffuse.value = readBuffer.texture;
    this.mezcla.uniforms.tNiebla.value = this.rt.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.material = this.mezcla;
    this.quad.render(renderer);
  }
}

export function crearPosprocesado(renderer, scene, camera, { mats, luces }) {
  // --- PASO 12: mapeo de tonos fílmico ACES y salida en sRGB (los aplica OutputPass al final) ---
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = CALIDAD.exposicion;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // búfer en coma flotante: guarda valores por encima de 1 para el bloom y el mapeo de tonos
  // con textura de profundidad: la niebla necesita saber a qué distancia está cada píxel
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 0, depthTexture: new THREE.DepthTexture(1, 1) });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(innerWidth, innerHeight);

  const pasoEscena = new RenderPassConProfundidad(scene, camera);
  composer.addPass(pasoEscena);

  const w = innerWidth * renderer.getPixelRatio(), h = innerHeight * renderer.getPixelRatio();
  const ao = new GTAOSinTransparentes(scene, camera, w, h);
  ao.updateGtaoMaterial({
    radius: 0.55,            // radio corto en metros: bajos, pasos de rueda, rejillas, pie de las rocas
    distanceExponent: 1.4,
    thickness: 0.8,
    distanceFallOff: 0.6,    // el efecto se apaga deprisa fuera del radio: sin halos
    scale: 1.25,
    samples: CALIDAD.muestrasAO,
  });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 8 });
  ao.blendIntensity = 0.75;  // intensidad moderada
  ao.enabled = !!CALIDAD.ao;
  if (location.search.includes('verAO')) ao.output = GTAOPass.OUTPUT.Denoise;   // solo para revisar el AO
  composer.addPass(ao);

  const niebla = new PasoNiebla(camera, luces, pasoEscena);
  niebla.enabled = !!CALIDAD.niebla;
  composer.addPass(niebla);

  // --- PASO 11: bloom solo por encima de un umbral alto de brillo ---
  // El umbral está por encima de cualquier superficie iluminada por el sol: solo pasan el fuego,
  // el disco del sol y algún destello del agua.
  const bloom = new UnrealBloomPass(new THREE.Vector2(w * CALIDAD.escalaBloom, h * CALIDAD.escalaBloom), 0.45, 0.4, 2.2);
  bloom.enabled = !!CALIDAD.bloom;
  const tamBloom = bloom.setSize.bind(bloom);
  bloom.setSize = (wi, he) => tamBloom(Math.max(2, Math.round(wi * CALIDAD.escalaBloom)), Math.max(2, Math.round(he * CALIDAD.escalaBloom)));
  composer.addPass(bloom);

  composer.addPass(new OutputPass());

  const reflejo = crearReflejo(renderer, scene, camera, mats);
  reflejo.setSize(w, h);

  return {
    composer, ao, reflejo, niebla, bloom,
    setSize(wi, he) {
      composer.setSize(wi, he);
      reflejo.setSize(wi * renderer.getPixelRatio(), he * renderer.getPixelRatio());
    },
    render(dt, { charcos }) {
      renderer.shadowMap.needsUpdate = true;   // un solo mapa de sombras por fotograma
      reflejo.render(charcos);
      composer.render();
    },
  };
}
