// MATERIALES. Todo lo que define el aspecto de las superficies vive aquí.
// Versión base: colores planos, sin texturas.
import * as THREE from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';
import { GLSL_RUIDO, crearAleatorio } from './ruido.js';

export const uniformesGlobales = {
  uTiempo: { value: 0 },
};

// --- Bandera: ondea con el viento y tiene el borde roto ---
const GLSL_BANDERA_ONDA = /* glsl */`
uniform float uTiempo;
varying vec2 vUvB;
float ondaBandera(vec2 uv){
  float u = uv.x;
  float w = sin(u*8.0 - uTiempo*9.0 + uv.y*2.2)*0.085
          + sin(u*15.0 - uTiempo*13.0 + uv.y*4.0)*0.03;
  return w * (0.15 + u);
}
`;

// --- PASO 6: translucidez de la tela (aproximación de dispersión subsuperficial) ---
// La luz del sol que atraviesa la tela se suma como un rojo cálido y claro. Depende de:
//  - cuánto ilumina el sol la cara de atrás (N·L negativo respecto a la cara que vemos),
//  - y de lo alineados que estén el sol y la vista (dispersión hacia delante).
// uLuzSol vale 0 cuando la bandera está a la sombra de un acantilado.
const GLSL_TRANSLUCIDEZ = /* glsl */`
uniform vec3 uDirSol, uColorSol, uColorTransmitido;
uniform float uTranslucidez, uLuzSol;
vec3 translucidez(vec3 nVista, vec3 posMundo){
  vec3 N = normalize((vec4(nVista, 0.0) * viewMatrix).xyz);   // normal de la cara visible, en el mundo
  vec3 V = normalize(cameraPosition - posMundo);
  vec3 L = uDirSol;
  float porDetras = clamp(-dot(N, L), 0.0, 1.0);                         // el sol pega en la otra cara
  float haciaDelante = pow(clamp(dot(V, -normalize(L + N*0.35)), 0.0, 1.0), 3.0); // el sol está detrás, hacia nosotros
  return uColorTransmitido * uColorSol * (porDetras*0.8 + haciaDelante*1.4) * uTranslucidez * uLuzSol;
}
`;

function parchearBandera(m) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uTiempo = uniformesGlobales.uTiempo;
    Object.assign(s.uniforms, m.userData.uniformes);
    s.vertexShader = VS_POS_MUNDO[0] + GLSL_BANDERA_ONDA + s.vertexShader
      .replace(...VS_POS_MUNDO[1])
      .replace('#include <beginnormal_vertex>', `
        float e = 0.02;
        float f0 = ondaBandera(uv);
        float fu = ondaBandera(uv + vec2(e, 0.0));
        float fv = ondaBandera(uv + vec2(0.0, e));
        // el plano mide 1.1 x 0.7 m: pasamos la pendiente de uv a metros
        vec3 objectNormal = normalize(vec3(-(fu - f0)/(e*1.1), -(fv - f0)/(e*0.7), 1.0));`)
      .replace('#include <begin_vertex>', `
        vUvB = uv;
        vec3 transformed = position + vec3(0.0, -uv.x*uv.x*0.06, ondaBandera(uv));`);
    s.fragmentShader = 'varying vec2 vUvB;\nvarying vec3 vPosMundo;\n' + GLSL_RUIDO + GLSL_TRANSLUCIDEZ + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        // rotos: borde libre deshilachado y dos agujeros
        float borde = 0.84 + 0.07*snoise2(vec2(vUvB.y*9.0, 3.0)) + 0.04*snoise2(vec2(vUvB.y*31.0, 7.0));
        if (vUvB.x > borde) discard;
        if (length((vUvB - vec2(0.62, 0.32))*vec2(1.0, 1.6)) < 0.045 + 0.02*snoise2(vUvB*40.0)) discard;
        if (length((vUvB - vec2(0.74, 0.78))*vec2(1.0, 1.4)) < 0.035 + 0.015*snoise2(vUvB*50.0)) discard;
        if (vUvB.y < 0.03 + 0.03*max(0.0, snoise2(vec2(vUvB.x*14.0, 1.0)))*vUvB.x) discard;`)
      .replace('#include <opaque_fragment>', `
        // la tela es más fina y deja pasar más luz cerca del borde roto
        float finura = 0.8 + 0.4*smoothstep(0.4, 0.85, vUvB.x);
        outgoingLight += translucidez(normal, vPosMundo) * finura;
        #include <opaque_fragment>`);
  };
}

// --- Polvo: esferas instanciadas con transparencia propia por instancia ---
function parchearPolvo(m) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute float aAlpha;\nvarying float vAlpha;\n' + s.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlpha = aAlpha;');
    s.fragmentShader = 'varying float vAlpha;\n' + s.fragmentShader
      .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\ndiffuseColor.a *= vAlpha;');
  };
}

// Pasa la posición en el mundo al fragment shader.
const VS_POS_MUNDO = ['varying vec3 vPosMundo;\n', ['#include <worldpos_vertex>', `#include <worldpos_vertex>
  vPosMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;
  #ifdef USE_INSTANCING
    vPosMundo = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
  #endif`]];

// Relieve a partir de una altura calculada en el shader (derivadas de pantalla, Mikkelsen 2010).
const GLSL_RELIEVE = /* glsl */`
vec3 relieveDesdeAltura(vec3 posVista, vec3 n, float h, float fd){
  vec3 dx = dFdx(posVista), dy = dFdy(posVista);
  vec3 r1 = cross(dy, n), r2 = cross(n, dx);
  float det = dot(dx, r1) * fd;
  vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * n - grad);
}
vec3 srgbALineal(vec3 c){ return pow(c, vec3(2.2)); }
`;

// --- PASO 1: arena con ruido procedural en coordenadas del mundo ---
// Tres escalas: manchas grandes de color (~80 m), dunas medianas (~8 m) y grano fino (~5 cm).
// Tres tonos de arena. Como se calcula con la posición en el mundo, no hay mosaico que se repita.
export const GLSL_ARENA = /* glsl */`
uniform vec3 uArenaClara, uArenaMedia, uArenaOscura;
float alturaDunas(vec2 p){
  // ondulaciones alargadas, deformadas por ruido para que no sean rayas regulares
  float giro = fbm2(p*0.03, 2);
  float ondas = sin(dot(p, vec2(0.83, 0.55))*0.75 + giro*5.0);
  return 0.6*ondas*(0.6 + 0.4*snoise2(p*0.05)) + 0.5*fbm2(p*0.12, 2);
}
vec3 colorArena(vec2 p, float dunas, float grano, out float rugosidad){
  float manchas = fbm2(p*0.011 + 3.7, 2);
  float manchas2 = snoise2(p*0.035 - 11.0);
  vec3 c = mix(uArenaOscura, uArenaMedia, smoothstep(-0.45, 0.25, manchas + 0.25*manchas2));
  c = mix(c, uArenaClara, smoothstep(0.05, 0.9, dunas)*0.75 + smoothstep(0.35, 0.8, manchas)*0.35);
  c *= 0.92 + 0.08*smoothstep(-1.0, 0.0, dunas);  // valles un poco más oscuros
  c *= 1.0 + grano*0.05;
  rugosidad = 0.88 + 0.1*smoothstep(0.0, 1.0, -manchas);
  return c;
}
`;

// --- PASO 7: los charcos. El suelo se recorta dentro de cada charco (se ve el fondo hundido)
// y la arena de la orilla se oscurece por la humedad. modo = 'suelo' | 'fondo'.
export const MAX_CHARCOS = 4;
const GLSL_CHARCOS = /* glsl */`
uniform vec4 uCharcos[${MAX_CHARCOS}];      // centro x, centro z, radio x, radio z
uniform vec2 uGiroCharcos[${MAX_CHARCOS}];  // coseno y seno del giro de cada charco
uniform float uLuzCharcos[${MAX_CHARCOS}];  // 1 si el sol llega al charco, 0 si está a la sombra
// distancia normalizada al charco más cercano: < 1 dentro, 1 en la orilla
float distanciaCharco(vec2 p){
  float d = 99.0;
  for (int i = 0; i < ${MAX_CHARCOS}; i++){
    vec4 c = uCharcos[i];
    if (c.z <= 0.0) continue;
    vec2 q = p - c.xy;
    vec2 cs = uGiroCharcos[i];
    vec2 l = vec2(cs.x*q.x - cs.y*q.y, cs.y*q.x + cs.x*q.y);
    d = min(d, length(l / c.zw));
  }
  return d;
}
float luzCharcoCercano(vec2 p){
  float d = 99.0, luz = 0.0;
  for (int i = 0; i < ${MAX_CHARCOS}; i++){
    vec4 c = uCharcos[i];
    if (c.z <= 0.0) continue;
    vec2 q = p - c.xy;
    vec2 cs = uGiroCharcos[i];
    float di = length(vec2(cs.x*q.x - cs.y*q.y, cs.y*q.x + cs.x*q.y) / c.zw);
    if (di < d){ d = di; luz = uLuzCharcos[i]; }
  }
  return luz;
}

// --- PASO 8: cáusticas en el fondo del charco ---
// Red de líneas de luz (patrón de cáustica de agua de Dave Hoskins, iterado 5 veces), que se
// mueve despacio. Solo existe por debajo de la superficie, se desplaza según la dirección del
// sol y la profundidad, es más fuerte donde hay poca agua y se apaga al llegar a la orilla.
uniform float uTiempo, uNivelAgua, uFuerzaCausticas;
uniform vec3 uDirSolC, uColorSolC;
float patronCausticas(vec2 p, float t){
  vec2 i = p;
  float c = 1.0;
  const float inten = 0.005;
  for (int n = 0; n < 5; n++){
    float tn = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tn - i.x) + sin(tn + i.y), sin(tn - i.y) + cos(tn + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tn) / inten), p.y / (cos(i.y + tn) / inten)));
  }
  c /= 5.0;
  c = 1.17 - pow(c, 1.4);
  return pow(abs(c), 6.0);
}
vec3 causticas(vec3 pos, vec3 albedo, vec3 nMundo){
  float prof = uNivelAgua - pos.y;
  if (prof <= 0.0) return vec3(0.0);
  if (distanciaCharco(pos.xz) > 1.0) return vec3(0.0);
  float luz = luzCharcoCercano(pos.xz);
  if (luz <= 0.01) return vec3(0.0);
  // la luz entra inclinada: el dibujo se desplaza hacia el lado contrario al sol con la profundidad
  vec2 q = pos.xz - uDirSolC.xz / uDirSolC.y * prof * 0.75;
  float c = patronCausticas(q * 3.2, uTiempo * 0.35);
  float fuerza = smoothstep(0.0, 0.05, prof) * mix(1.0, 0.3, smoothstep(0.05, 0.38, prof));
  float orientacion = 0.4 + 0.6*max(dot(nMundo, uDirSolC), 0.0);
  return albedo * uColorSolC * c * fuerza * orientacion * luz * uFuerzaCausticas;
}
`;

function parchearArena(m, modo = 'suelo') {
  m.customProgramCacheKey = () => 'arena-' + modo;   // suelo y fondo comparten código pero no programa
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.uniformes);
    s.vertexShader = VS_POS_MUNDO[0] + s.vertexShader.replace(...VS_POS_MUNDO[1]);
    const recorte = modo === 'suelo' ? 'if (dCharco < 0.985) discard;' : '';
    s.fragmentShader = 'varying vec3 vPosMundo;\n' + GLSL_RUIDO + GLSL_RELIEVE + GLSL_ARENA + GLSL_CHARCOS + (m.userData.glslExtra || '') + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float dCharco = distanciaCharco(vPosMundo.xz);
        ${recorte}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 pA = vPosMundo.xz;
        // el grano se apaga a lo lejos para que no parpadee
        float desvanece = 1.0 - smoothstep(0.15, 0.6, fwidth(pA.x)*18.0);
        float grano = (snoise2(pA*19.0) + 0.5*snoise2(pA*47.0)) * desvanece;
        float dunas = alturaDunas(pA);
        float rugArena;
        diffuseColor.rgb = colorArena(pA, dunas, grano, rugArena);
        // arena mojada: más oscura y más lisa en la orilla y en el fondo
        float mojado = dCharco < 1.6 ? 1.0 - smoothstep(1.0, 1.35 + 0.15*snoise2(pA*0.9), dCharco) : 0.0;
        diffuseColor.rgb *= mix(1.0, 0.55, mojado);
        rugArena = mix(rugArena, 0.35, mojado);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = rugArena;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float hRelieve = (dunas*0.35 + grano*0.0016) * (1.0 - 0.7*mojado);
        normal = relieveDesdeAltura(-vViewPosition, normal, hRelieve, faceDirection);`)
      .replace('#include <opaque_fragment>', (modo === 'fondo'
        ? 'outgoingLight += causticas(vPosMundo, diffuseColor.rgb, normalize((vec4(normal, 0.0) * viewMatrix).xyz));\n' : '')
        + '#include <opaque_fragment>');
  };
}

// Superficie del agua: reflexión plana (la escena se renderiza reflejada en una textura,
// ver posprocesado.js), mezclada con lo que hay debajo según el ángulo (Fresnel de Schlick).
// Las ondas pequeñas deforman el reflejo.
function crearAgua(uniformesCharcos) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTiempo: uniformesGlobales.uTiempo,
      uReflejo: { value: null },
      uMatrizReflejo: { value: new THREE.Matrix4() },
      uDirSol: { value: new THREE.Vector3(0, 1, 0) },
      uColorSol: { value: new THREE.Color(1, 1, 1) },
      uColorAgua: { value: new THREE.Color(0x2a5a5c) },
      uFuerzaOndas: { value: 1.0 },
    },
    vertexShader: /* glsl */`
      uniform mat4 uMatrizReflejo;
      varying vec3 vPosMundo; varying vec4 vUvReflejo; varying vec2 vLocal;
      void main(){
        vec4 pm = modelMatrix * vec4(position, 1.0);
        vPosMundo = pm.xyz;
        vUvReflejo = uMatrizReflejo * pm;
        vLocal = position.xy;
        gl_Position = projectionMatrix * viewMatrix * pm;
      }`,
    fragmentShader: GLSL_RUIDO + /* glsl */`
      uniform sampler2D uReflejo;
      uniform float uTiempo, uFuerzaOndas;
      uniform vec3 uDirSol, uColorSol, uColorAgua;
      varying vec3 vPosMundo; varying vec4 vUvReflejo; varying vec2 vLocal;
      float ondas(vec2 p){
        return 0.6*snoise3(vec3(p*1.7, uTiempo*0.5)) + 0.3*snoise3(vec3(p*4.3 + 7.0, uTiempo*1.1));
      }
      void main(){
        vec2 p = vPosMundo.xz;
        const float e = 0.04;
        float h = ondas(p);
        vec2 g = vec2(ondas(p + vec2(e, 0.0)) - h, ondas(p + vec2(0.0, e)) - h) / e;
        vec3 n = normalize(vec3(-g.x*0.05*uFuerzaOndas, 1.0, -g.y*0.05*uFuerzaOndas));
        vec3 V = normalize(cameraPosition - vPosMundo);
        float F = 0.02 + 0.98*pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 5.0);
        vec2 uv = vUvReflejo.xy / vUvReflejo.w + n.xz*0.05;
        vec3 reflejo = texture2D(uReflejo, uv).rgb;
        vec3 H = normalize(uDirSol + V);
        vec3 brillo = uColorSol * pow(max(dot(n, H), 0.0), 800.0) * 8.0;
        float absorcion = 0.22;                                   // poca profundidad: casi transparente
        float orilla = smoothstep(1.0, 0.82, length(vLocal));     // se funde con la arena mojada
        float alfa = (F + (1.0 - F)*absorcion) * orilla;
        vec3 c = (reflejo*F + uColorAgua*(1.0 - F)*absorcion + brillo) * orilla;
        gl_FragColor = vec4(c / max(alfa, 1e-3), alfa);
      }`,
  });
}

// --- PASO 2: mapa de normales procedural para rocas y acantilados ---
// La altura sale de ruido (grietas verticales + capas de sedimento + desconchones) y se
// proyecta en triplanar: cada eje usa su plano, así no se estira en las paredes.
// La normal se perturba con el gradiente de esa altura (sin polígonos nuevos).
export const GLSL_ROCA = /* glsl */`
uniform vec3 uRocaClara, uRocaMedia, uRocaOscura;
uniform float uFuerzaNormal;
// q.x = horizontal del plano, q.y = vertical (altura en el mundo)
float alturaPared(vec2 q){
  // capas de sedimento: escalones horizontales con borde suave, algo ondulados
  float ond = snoise2(q*vec2(0.05, 0.2))*1.1;
  float capa = fract(q.y*0.55 + ond);
  float capas = smoothstep(0.0, 0.2, capa)*(1.0 - smoothstep(0.6, 1.0, capa));
  capas = capas*0.11 + sin(q.y*7.0 + ond*4.0)*0.012;
  // grietas verticales: ruido muy estirado en vertical, solo la cresta
  float g = 1.0 - abs(snoise2(vec2(q.x*0.45 + snoise2(q*vec2(0.1, 0.5))*0.12, q.y*0.025)));
  float grietas = -smoothstep(0.8, 1.0, g)*0.1;
  float g2 = 1.0 - abs(snoise2(vec2(q.x*1.3 + 5.0, q.y*0.06)));
  grietas -= smoothstep(0.9, 1.0, g2)*0.04;
  // desconchones: placas que han saltado, con borde marcado
  float d = fbm2(q*0.33 + 17.0, 2);
  float desconchon = -smoothstep(0.18, 0.36, d)*0.06;
  return capas + grietas + desconchon + snoise2(q*3.0)*0.006;
}
float alturaTecho(vec2 q){
  float d = fbm2(q*0.33 + 3.0, 3);
  float g = 1.0 - abs(snoise2(q*0.6));
  return fbm2(q*0.6, 2)*0.06 - smoothstep(0.18, 0.36, d)*0.05 - smoothstep(0.92, 1.0, g)*0.08;
}
// Triplanar: cada plano evalúa su propia altura y su gradiente (diferencias finitas en el
// plano) y se mezclan los gradientes de superficie según la normal. Los planos con poco
// peso se saltan, así una pared casi vertical solo paga uno o dos planos.
vec3 gradienteRoca(vec3 p, vec3 n, out float cavidad, out float capaColor){
  vec3 w = pow(abs(n), vec3(4.0)); w /= (w.x + w.y + w.z);
  const float e = 0.04;
  vec3 grad = vec3(0.0);
  cavidad = 0.0;
  if (w.x > 0.08){                     // plano ZY
    vec2 q = vec2(p.z, p.y);
    float h = alturaPared(q);
    grad += w.x*vec3(0.0, alturaPared(q + vec2(0.0, e)) - h, alturaPared(q + vec2(e, 0.0)) - h)/e;
    cavidad += w.x*h;
  }
  if (w.z > 0.08){                     // plano XY
    vec2 q = vec2(p.x, p.y);
    float h = alturaPared(q);
    grad += w.z*vec3(alturaPared(q + vec2(e, 0.0)) - h, alturaPared(q + vec2(0.0, e)) - h, 0.0)/e;
    cavidad += w.z*h;
  }
  if (w.y > 0.08){                     // plano XZ (partes de arriba)
    vec2 q = p.xz;
    float h = alturaTecho(q);
    grad += w.y*vec3(alturaTecho(q + vec2(e, 0.0)) - h, 0.0, alturaTecho(q + vec2(0.0, e)) - h)/e;
    cavidad += w.y*h;
  }
  capaColor = sin(p.y*0.9 + snoise2(p.xz*0.03)*2.0);
  return grad;
}
`;

function parchearRoca(m) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.uniformes);
    m.userData.shader = s;
    s.vertexShader = VS_POS_MUNDO[0] + s.vertexShader.replace(...VS_POS_MUNDO[1]);
    s.fragmentShader = 'varying vec3 vPosMundo;\n' + GLSL_RUIDO + GLSL_RELIEVE + GLSL_ROCA + GLSL_CHARCOS + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 nGeoMundo = normalize((vec4(normalize(vNormal), 0.0) * viewMatrix).xyz);
        float cavidad, capaColor;
        vec3 gradRoca = gradienteRoca(vPosMundo, nGeoMundo, cavidad, capaColor);
        // a lo lejos el detalle es más pequeño que un píxel: se atenúa para evitar brillos sueltos
        float lejos = smoothstep(0.04, 0.3, length(fwidth(vPosMundo)));
        gradRoca *= 1.0 - 0.85*lejos;
        vec3 cRoca = mix(uRocaOscura, uRocaMedia, smoothstep(-0.6, 0.4, capaColor));
        cRoca = mix(cRoca, uRocaClara, smoothstep(0.55, 1.0, capaColor)*0.6);
        cRoca *= 0.8 + 0.2*smoothstep(-0.2, 0.05, cavidad);   // grietas y desconchones más oscuros
        cRoca *= 0.93 + 0.07*snoise2(vPosMundo.xz*0.4 + vPosMundo.y*0.3);
        diffuseColor.rgb *= cRoca;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          // gradiente de superficie: se quita la parte paralela a la normal y se resta
          vec3 nM = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          vec3 g = gradRoca * uFuerzaNormal;
          nM = normalize(nM - (g - dot(g, nM)*nM));
          normal = normalize((viewMatrix * vec4(nM, 0.0)).xyz);
        }`)
      .replace('#include <opaque_fragment>', `
        // rocas hundidas: también reciben las cáusticas
        outgoingLight += causticas(vPosMundo, diffuseColor.rgb, normalize((vec4(normal, 0.0) * viewMatrix).xyz));
        #include <opaque_fragment>`);
  };
}

// --- PASO 3: materiales PBR del coche con mapas de rugosidad ---
// Se generan una vez al arrancar, a partir de ruido. Cada cara de las cajas usa el mapa
// entero, así que los bordes del mapa caen en las aristas: ahí se concentra el óxido.

function texturaDatos(n, rellenar, srgb = false) {
  const datos = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4;
    const [r, g, b, a] = rellenar((x + 0.5) / n, (y + 0.5) / n);
    datos[i] = r * 255; datos[i + 1] = g * 255; datos[i + 2] = b * 255; datos[i + 3] = (a ?? 1) * 255;
  }
  const t = new THREE.DataTexture(datos, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function crearMapasCoche() {
  const sn = new SimplexNoise(crearAleatorio(42));
  const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * sn.noise(x * f, y * f); a *= 0.5; f *= 2.1; } return s; };
  const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
  const N = 512;
  const mascara = new Float32Array(N * N);
  // máscara de óxido: bordes, bajos (parte inferior de cada cara), juntas y algunas manchas
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N, v = (j + 0.5) / N;
    const n1 = fbm(u * 6, v * 6), n2 = fbm(u * 14 + 9, v * 14), n3 = fbm(u * 40, v * 40, 3);
    const borde = Math.min(u, 1 - u, v, 1 - v);
    const enBorde = (1 - ss(0.005, 0.05 + 0.07 * n1, borde)) * (0.55 + 0.45 * ss(-0.4, 0.2, n2));
    const enBajos = 1 - ss(0.0, 0.16 + 0.12 * n1 + 0.05 * n2, v);            // v=0 es la parte de abajo
    const chorreo = (1 - ss(0.0, 0.42, v)) * ss(0.55, 0.8, sn.noise(u * 22, 0.5)) * 0.9;
    // una sola junta horizontal, cortada a trozos para que no parezca una cuadrícula
    const junta = (1 - ss(0.002, 0.012 + 0.012 * n2, Math.abs(v - 0.64 - 0.01 * n1))) * ss(-0.1, 0.3, sn.noise(u * 7, 3.3));
    const manchas = ss(0.42, 0.55, fbm(u * 3 + 4, v * 3 - 2));
    const bruto = Math.max(enBorde, enBajos, chorreo, junta * 0.95, manchas);
    mascara[j * N + i] = ss(0.4, 0.62, bruto + n3 * 0.3 + n2 * 0.15);
  }
  const mascaraOxido = texturaDatos(N, (u, v) => {
    const m = mascara[Math.floor(v * N) * N + Math.floor(u * N)];
    const tono = 0.5 + 0.5 * fbm(u * 25, v * 25, 3);
    return [m, tono, 0, 1];
  });
  // rugosidad (G) y metalicidad (B), como los lee three.js
  const rugPintura = texturaDatos(N, (u, v) => {
    const m = mascara[Math.floor(v * N) * N + Math.floor(u * N)];
    const desgaste = 0.5 + 0.1 * (0.5 + 0.5 * fbm(u * 18 + 3, v * 18, 3));          // pintura vieja 0,5-0,6
    const rayon = Math.abs(sn.noise(u * 2, v * 60)) < 0.02 ? -0.08 : 0;                // arañazos más pulidos
    const rug = desgaste + rayon;
    return [0, rug + (0.9 - rug) * m, 0.12 * (1 - m), 1];                               // óxido: 0,9 y metal 0
  });
  const rugCromo = texturaDatos(256, (u, v) => {
    const r = 0.1 + 0.1 * (0.5 + 0.5 * fbm(u * 10, v * 10, 3));                         // cromo 0,1-0,2
    return [0, r, 1, 1];
  });
  const rugOxido = texturaDatos(256, (u, v) => [0, 0.86 + 0.08 * (0.5 + 0.5 * fbm(u * 20, v * 20, 3)), 0, 1]);
  const colorOxido = texturaDatos(256, (u, v) => {
    const t = 0.5 + 0.5 * fbm(u * 16, v * 16, 4), t2 = 0.5 + 0.5 * fbm(u * 50 + 7, v * 50, 2);
    return [0.36 + 0.2 * t, 0.16 + 0.08 * t * t2, 0.07 + 0.03 * t2, 1];
  }, true);
  return { mascaraOxido, rugPintura, rugCromo, rugOxido, colorOxido };
}

const GLSL_OXIDO = /* glsl */`
uniform sampler2D uMascaraOxido;
uniform vec3 uColorOxido1, uColorOxido2;
`;

// --- PASO 9: luz de borde Fresnel cuando el coche está a la sombra ---
// Contorno cálido y fino solo donde la superficie se ve de canto (la normal casi
// perpendicular a la vista). uSombra lo pone main.js: 0 al sol, 1 a la sombra.
const GLSL_BORDE = /* glsl */`
uniform float uSombra, uFuerzaBorde;
uniform vec3 uColorBorde;
vec3 luzBorde(vec3 n, vec3 haciaCamara){
  float nv = clamp(dot(n, haciaCamara), 0.0, 1.0);
  float fresnel = pow(1.0 - nv, 5.0);
  fresnel = smoothstep(0.3, 0.95, fresnel);          // fino: solo el último tramo del borde
  return uColorBorde * fresnel * uSombra * uFuerzaBorde;
}
`;

// Parche de los materiales del coche: luz de borde siempre, y óxido sobre la pintura si se pide.
function parchearCoche(m, conOxido) {
  m.customProgramCacheKey = () => (conOxido ? 'coche-pintura' : 'coche');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.uniformes);
    let f = (conOxido ? GLSL_OXIDO : '') + GLSL_BORDE + s.fragmentShader;
    if (conOxido) f = f.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 mo = texture2D(uMascaraOxido, vRoughnessMapUv).rg;
      vec3 cOxido = mix(uColorOxido1, uColorOxido2, mo.g);
      diffuseColor.rgb = mix(diffuseColor.rgb * (0.9 + 0.1*mo.g), cOxido, mo.r);`);
    s.fragmentShader = f.replace('#include <opaque_fragment>', `
      outgoingLight += luzBorde(normal, normalize(vViewPosition));
      #include <opaque_fragment>`);
  };
}

// --- PASO 11: fuego de los escapes ---
// Material emisivo aditivo: núcleo casi blanco, cuerpo amarillo y puntas naranjas, todo
// movido con ruido que corre hacia la punta. Los valores pasan de 1 (HDR) para que el bloom
// solo recoja el fuego y el sol.
function crearFuego() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTiempo: uniformesGlobales.uTiempo,
      uIntensidad: { value: 1.0 },
      uNucleo: { value: new THREE.Color(1.0, 0.95, 0.85) },
      uCuerpo: { value: new THREE.Color(1.0, 0.5, 0.04) },     // saturados: ACES apaga el color de lo muy brillante
      uPuntas: { value: new THREE.Color(1.0, 0.14, 0.01) },
    },
    vertexShader: GLSL_RUIDO + /* glsl */`
      uniform float uTiempo;
      varying float vT, vRuido; varying vec3 vN, vV;
      void main(){
        vT = uv.y;                                  // 0 en la boca del escape, 1 en la punta
        vec3 p = position;
        // el ruido sube hacia la punta y deforma la llama
        float n = snoise3(vec3(p.xz*5.0, p.y*3.0 - uTiempo*9.0));
        vRuido = n;
        p.xz *= 1.0 + 0.35*n*vT;
        p.x += 0.04*sin(uTiempo*31.0 + p.y*7.0)*vT;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: GLSL_RUIDO + /* glsl */`
      uniform float uTiempo, uIntensidad;
      uniform vec3 uNucleo, uCuerpo, uPuntas;
      varying float vT, vRuido; varying vec3 vN, vV;
      void main(){
        float centro = pow(abs(dot(normalize(vN), normalize(vV))), 1.5);   // centro de la silueta: núcleo
        float parpadeo = 0.75 + 0.25*snoise2(vec2(uTiempo*13.0, vT*3.0));
        float calor = (1.0 - vT) * (0.75 + 0.35*vRuido) * parpadeo;
        vec3 c = mix(uPuntas, uCuerpo, smoothstep(0.15, 0.55, calor));
        c = mix(c, uNucleo, smoothstep(0.6, 0.95, calor*centro));
        float alfa = smoothstep(1.0, 0.5, vT + vRuido*0.25) * (0.15 + 0.85*centro*centro);
        float brillo = 0.7 + 4.5*calor*calor;      // núcleo muy por encima de 1
        gl_FragColor = vec4(c * brillo * alfa * uIntensidad, 1.0);
      }`,
  });
}

export function crearMateriales() {
  const plano = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });

  // la tela en sí es un rojo oscuro: iluminada de frente se ve apagada.
  // Un material por coche, porque cada bandera puede estar al sol o a la sombra.
  const materialesBandera = [];
  const bandera = () => {
    const m = new THREE.MeshStandardMaterial({ color: 0x8e110b, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
    m.userData.uniformes = {
      uDirSol: { value: new THREE.Vector3(0, 1, 0) },               // lo rellena luces.js
      uColorSol: { value: new THREE.Color(1, 1, 1) },
      uColorTransmitido: { value: new THREE.Color(1.0, 0.2, 0.05) }, // rojo más cálido y claro
      uTranslucidez: { value: 1.0 },
      uLuzSol: { value: 1.0 },
    };
    parchearBandera(m);
    materialesBandera.push(m);
    return m;
  };

  const polvo = plano(0xf2c48e, { transparent: true, depthWrite: false });
  parchearPolvo(polvo);

  const arena = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0 });
  arena.userData.uniformes = {
    uArenaClara: { value: new THREE.Color(0xf0c08a) },   // los THREE.Color ya se guardan en lineal
    uArenaMedia: { value: new THREE.Color(0xdc8a45) },
    uArenaOscura: { value: new THREE.Color(0xa85a30) },
  };
  const uniformesCharcos = {
    uCharcos: { value: Array.from({ length: MAX_CHARCOS }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uGiroCharcos: { value: Array.from({ length: MAX_CHARCOS }, () => new THREE.Vector2(1, 0)) },
    uLuzCharcos: { value: new Array(MAX_CHARCOS).fill(0) },
    uTiempo: uniformesGlobales.uTiempo,
    uNivelAgua: { value: -0.06 },
    uFuerzaCausticas: { value: 3.0 },
    uDirSolC: { value: new THREE.Vector3(0, 1, 0) },   // los rellena luces.js
    uColorSolC: { value: new THREE.Color(1, 1, 1) },
  };
  Object.assign(arena.userData.uniformes, uniformesCharcos);
  parchearArena(arena, 'suelo');
  // fondo del charco: la misma arena, mojada y sin recorte
  const fondoCharco = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0 });
  fondoCharco.userData.uniformes = arena.userData.uniformes;
  parchearArena(fondoCharco, 'fondo');
  const agua = crearAgua();

  const uniformesRoca = {
    uRocaClara: { value: new THREE.Color(0xd39466) },
    uRocaMedia: { value: new THREE.Color(0xb0663c) },
    uRocaOscura: { value: new THREE.Color(0x7d4026) },
    uFuerzaNormal: { value: 0.75 },
  };
  const roca = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, metalness: 0 });
  roca.userData.uniformes = Object.assign(uniformesRoca, uniformesCharcos);
  parchearRoca(roca);

  // coche
  const salida = { entorno: null };
  const mapas = crearMapasCoche();
  const materialesCoche = [];
  // el mapa de entorno lo pone luces.js en salida.entorno; las pinturas que se creen después lo heredan
  const pbr = (opciones) => { const m = new THREE.MeshStandardMaterial(opciones); m.envMap = salida.entorno; materialesCoche.push(m); return m; };
  const uniformesOxido = {
    uMascaraOxido: { value: mapas.mascaraOxido },
    uColorOxido1: { value: new THREE.Color(0x5a2410) },
    uColorOxido2: { value: new THREE.Color(0x9a4a1c) },
  };
  // Un juego de materiales por coche: cada coche puede estar al sol o a la sombra
  // (la luz de borde depende de eso). Los programas de shader se comparten igual.
  const coche = (color) => {
    const borde = {
      uSombra: { value: 0 },
      uFuerzaBorde: { value: 1.0 },
      uColorBorde: { value: new THREE.Color(1.0, 0.62, 0.32) },  // cálido
    };
    const conBorde = (m, conOxido = false) => {
      m.userData.uniformes = conOxido ? { ...uniformesOxido, ...borde } : borde;
      parchearCoche(m, conOxido);
      return m;
    };
    const oxido = conBorde(pbr({ map: mapas.colorOxido, roughnessMap: mapas.rugOxido, roughness: 1, metalness: 0 }));
    const p = conBorde(pbr({ color, roughnessMap: mapas.rugPintura, metalnessMap: mapas.rugPintura, roughness: 1, metalness: 1 }), true);
    return {
      borde,
      // orden de caras de BoxGeometry: +x, -x, +y, -y, +z, -z. La de abajo va oxidada entera.
      pintura: [p, p, p, oxido, p, p],
      oxido,
      cromo: conBorde(pbr({ color: 0xf2f4f6, roughnessMap: mapas.rugCromo, metalnessMap: mapas.rugCromo, roughness: 1, metalness: 1 })),
      goma: conBorde(pbr({ color: 0x1c1b1a, roughness: 0.85, metalness: 0 })),
      oscuro: pbr({ color: 0x2b2420, roughnessMap: mapas.rugOxido, roughness: 0.9, metalness: 0.3 }),
      pinchos: conBorde(pbr({ color: 0xb9bcbf, roughnessMap: mapas.rugCromo, roughness: 2.0, metalness: 1 })),
      mastil: conBorde(pbr({ color: 0x77706a, roughness: 0.5, metalness: 0.8 })),
    };
  };

  return Object.assign(salida, {
    materialesCoche,
    arena,
    roca,
    rocaFondoCharco: roca,
    fondoCharco,
    agua,
    uniformesCharcos,
    coche,
    bandera,
    materialesBandera,
    fuego: crearFuego(),
    polvo,
    cielo: null, // el cielo de la versión base es un color de fondo
  });
}
