// ============================================================
// HUELLAS PERDIDAS · MEJORAS GRÁFICAS (12 pasos)
// ============================================================
// Este archivo se carga DESPUÉS del juego y lo mejora "desde afuera", sin
// tocar la jugabilidad: la cámara, los niveles y los controles siguen igual.
// Usa las variables globales del juego (escena, camara, renderizador,
// plataformas, luzDireccional...) y parchea los materiales con
// onBeforeCompile (se inyecta código GLSL en los shaders de Three.js).
//
// ?graf=N en la dirección deja activos solo los pasos 1..N (para comparar).
(function mejorasGraficas() {
  'use strict';
  const params = new URLSearchParams(location.search);
  const HASTA = params.has('graf') ? Number(params.get('graf')) : 12;
  const paso = (n) => n <= HASTA;
  if (HASTA <= 0) return;

  // ---------------- Ruido en GLSL (simplex 2D de Ashima + fbm) ----------------
  const GLSL_RUIDO = `
    vec3 hpMod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
    vec2 hpMod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
    vec3 hpPermute(vec3 x){return hpMod289(((x*34.0)+1.0)*x);}
    float snoise2(vec2 v){
      const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
      vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
      vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
      vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=hpMod289(i);
      vec3 p=hpPermute(hpPermute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
      vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0); m=m*m; m=m*m;
      vec3 x=2.0*fract(p*C.www)-1.0; vec3 h=abs(x)-0.5; vec3 ox=floor(x+0.5); vec3 a0=x-ox;
      m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
      vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw; return 130.0*dot(m,g);
    }
    float fbm2(vec2 p, int oct){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ if(i>=oct) break; s+=a*snoise2(p); p=p*2.03+17.1; a*=0.5; } return s; }
    float hash12(vec2 p){ vec3 p3=fract(vec3(p.xyx)*0.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
  `;

  // ---------------- Sistema de parches de materiales ----------------
  // Cada material puede recibir varios parches (suelo, roca, metal, borde...).
  // Se encadenan en un único onBeforeCompile y la clave de programa los lista,
  // para que Three.js compile un shader distinto para cada combinación.
  const Proto = THREE.Material.prototype;
  function parchear(mat, nombre, fn, uniformes) {
    if (!mat || !(mat.isMeshStandardMaterial || mat.isMeshPhongMaterial || mat.isMeshLambertMaterial)) return false;
    const ud = mat.userData;
    ud.hp = ud.hp || [];
    if (ud.hp.some((p) => p.n === nombre)) return false;
    ud.hp.push({ n: nombre, fn, u: uniformes || {} });
    if (!ud.hpEnganchado) {
      ud.hpEnganchado = true;
      // siempre se llama al anterior: la v50 del juego pone uno en el prototipo (sombras de nubes)
      const previo = mat.onBeforeCompile;
      const clavePrevia = mat.customProgramCacheKey !== Proto.customProgramCacheKey ? mat.customProgramCacheKey : null;
      mat.onBeforeCompile = function (sh, r) {
        if (previo) previo.call(this, sh, r);
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vPosMundoHP; varying vec3 vNormalMundoHP;')
          .replace('#include <project_vertex>', `#include <project_vertex>
            #ifdef USE_INSTANCING
              vPosMundoHP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
              vNormalMundoHP = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
            #else
              vPosMundoHP = (modelMatrix * vec4(transformed, 1.0)).xyz;
              vNormalMundoHP = normalize(mat3(modelMatrix) * objectNormal);
            #endif`);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPosMundoHP; varying vec3 vNormalMundoHP;\n' + GLSL_RUIDO + '\n//HP_DECL\n');
        for (const p of this.userData.hp) { Object.assign(sh.uniforms, p.u); p.fn(sh, this); }
        this.userData.hpShader = sh;
      };
      mat.customProgramCacheKey = function () {
        return (clavePrevia ? clavePrevia.call(this) : '') + '|hp:' + this.userData.hp.map((p) => p.n).join(',');
      };
    }
    mat.needsUpdate = true;
    return true;
  }
  // inserta código justo después de un #include del fragment shader
  const trasFrag = (sh, chunk, codigo) => { sh.fragmentShader = sh.fragmentShader.replace(`#include <${chunk}>`, `#include <${chunk}>\n${codigo}`); };
  const antesFrag = (sh, chunk, codigo) => { sh.fragmentShader = sh.fragmentShader.replace(`#include <${chunk}>`, `${codigo}\n#include <${chunk}>`); };

  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const uniformesGlobales = { uTiempoHP: { value: 0 } };

  // ============================================================
  // PASO 1 · Suelo procedural con ruido en tres escalas
  // ============================================================
  // Manchas grandes de color, matas medianas y grano fino, calculados con la
  // posición en el mundo (no con UV): no se repite en mosaico.
  const TONOS = {
    pasto:   { claro: v3(1.13, 1.12, 0.86), medio: v3(1, 1, 1), oscuro: v3(0.74, 0.84, 0.8) },
    tierra:  { claro: v3(1.12, 1.05, 0.95), medio: v3(1, 1, 1), oscuro: v3(0.76, 0.7, 0.68) },
    seco:    { claro: v3(1.1, 1.1, 1.08), medio: v3(1, 1, 1), oscuro: v3(0.86, 0.85, 0.85) },
    cemento: { claro: v3(1.07, 1.07, 1.08), medio: v3(1, 1, 1), oscuro: v3(0.84, 0.84, 0.88) },
  };
  function parcheSuelo(mat, tipo) {
    const t = TONOS[tipo];
    return parchear(mat, 'suelo', (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('//HP_DECL', '//HP_DECL\nuniform vec3 uTonoClaro, uTonoMedio, uTonoOscuro; uniform float uEscalaGrano;');
      trasFrag(sh, 'color_fragment', `{
        vec3 nW = normalize(vNormalMundoHP);
        // en las caras horizontales se usa xz; en las verticales, x+z y la altura
        vec2 p = abs(nW.y) > 0.6 ? vPosMundoHP.xz : vec2(vPosMundoHP.x + vPosMundoHP.z, vPosMundoHP.y * 1.3);
        float grande = fbm2(p * 0.06, 3);                       // manchas grandes de color
        float medio = snoise2(p * vec2(0.5, 0.85) + 7.3);       // matas / ondulaciones
        // grano: se apaga a lo lejos (donde un píxel cubre varios granos) para que no titile
        float fino = mix(hash12(floor(p * uEscalaGrano)), 0.5, smoothstep(0.25, 0.9, length(fwidth(p)) * uEscalaGrano));
        vec3 m = mix(uTonoOscuro, uTonoMedio, smoothstep(-0.4, 0.3, grande));
        m = mix(m, uTonoClaro, smoothstep(0.2, 0.85, medio) * 0.75);
        m *= 0.92 + 0.16 * fino;
        diffuseColor.rgb *= m;
      }`);
    }, { uTonoClaro: { value: t.claro }, uTonoMedio: { value: t.medio }, uTonoOscuro: { value: t.oscuro }, uEscalaGrano: { value: tipo === 'cemento' ? 22 : 34 } });
  }

  // ============================================================
  // PASO 2 · Mapa de normales en rocas y paredes de tierra
  // ============================================================
  // Relieve sacado de una función de altura (estratos, grietas verticales y
  // desconchones), sin añadir polígonos. Se calcula en las tres proyecciones
  // (triplanar) para que no se estire en ninguna cara.
  const GLSL_ROCA = `
    uniform float uFuerzaRoca, uEscalaRoca;
    float alturaRoca(vec2 q){
      q *= uEscalaRoca;
      // estratos: escalones horizontales de sedimento, levemente ondulados
      float y = q.y * 2.2 + snoise2(q * vec2(0.25, 0.6)) * 0.35;
      float capa = fract(y);
      float h = smoothstep(0.0, 0.12, capa) * 0.04 - capa * 0.02;
      h += snoise2(q * vec2(1.5, 5.0)) * 0.006;                               // textura de cada capa
      // grietas verticales: pocas, finas y algo quebradas
      float g = abs(snoise2(vec2(q.x * 0.9 + snoise2(q * 1.7) * 0.08, q.y * 0.15)));
      h -= (1.0 - smoothstep(0.0, 0.05, g)) * 0.05;
      // desconchones: zonas hundidas de bordes netos
      h -= smoothstep(0.42, 0.5, fbm2(q * 0.9 + 3.1, 2)) * 0.03;
      return h;
    }
    vec3 gradienteRoca(vec3 p, vec3 n){
      vec3 w = abs(n); w = pow(w, vec3(4.0)); w /= (w.x + w.y + w.z);
      const float e = 0.03; vec3 g = vec3(0.0);
      if (w.x > 0.05) { vec2 q = p.zy; float h0 = alturaRoca(q);
        g += w.x * vec3(0.0, alturaRoca(q + vec2(0.0, e)) - h0, alturaRoca(q + vec2(e, 0.0)) - h0) / e; }
      if (w.z > 0.05) { vec2 q = p.xy; float h0 = alturaRoca(q);
        g += w.z * vec3(alturaRoca(q + vec2(e, 0.0)) - h0, alturaRoca(q + vec2(0.0, e)) - h0, 0.0) / e; }
      if (w.y > 0.05) { vec2 q = p.xz * vec2(1.0, 1.0); float h0 = alturaRoca(q);
        g += w.y * vec3(alturaRoca(q + vec2(e, 0.0)) - h0, 0.0, alturaRoca(q + vec2(0.0, e)) - h0) / e; }
      return g;
    }`;
  function parcheRoca(mat, fuerza, escala, soloParedes) {
    return parchear(mat, 'roca' + (soloParedes ? 'P' : ''), (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('//HP_DECL', '//HP_DECL\n' + GLSL_ROCA);
      trasFrag(sh, 'normal_fragment_maps', `{
        vec3 nW = normalize(vNormalMundoHP);
        float k = ${soloParedes ? '1.0 - smoothstep(0.35, 0.7, abs(nW.y))' : '1.0'};
        if (k > 0.01) {
          vec3 g = gradienteRoca(vPosMundoHP, nW);
          g -= dot(g, nW) * nW;                                   // solo la parte tangente a la superficie
          vec3 gV = (viewMatrix * vec4(g, 0.0)).xyz;
          normal = normalize(normal - gV * uFuerzaRoca * k);
        }
      }`);
    }, { uFuerzaRoca: { value: fuerza }, uEscalaRoca: { value: escala } });
  }

  // ============================================================
  // PASO 3 · Metal PBR: rugosidad y metal por zonas + mapa de entorno
  // ============================================================
  // Acero pulido (metal 1, rugosidad 0,1–0,2), pintura gastada (0,5–0,6) y
  // óxido (metal 0, rugosidad 0,9) en bordes y partes bajas. Los reflejos
  // salen de un mapa de entorno hecho con el cielo de cada nivel.
  const GLSL_METAL = `
    uniform vec3 uColorOxido; uniform float uPintura;
    float mascaraOxido(){
      // manchas de óxido que se comen el metal desde los bordes de cada mancha
      float n = fbm2(vPosMundoHP.xy * 5.0 + vPosMundoHP.z * 3.0, 3);
      return smoothstep(0.22, 0.5, n);
    }`;
  function parcheMetal(mat, pintado) {
    return parchear(mat, 'metal' + (pintado ? 'P' : ''), (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('//HP_DECL', '//HP_DECL\n' + GLSL_METAL);
      trasFrag(sh, 'metalnessmap_fragment', `
        float oxidoHP = mascaraOxido();
        float rayasHP = snoise2(vPosMundoHP.xy * vec2(2.0, 60.0));
        if (uPintura > 0.5) {
          roughnessFactor = mix(0.5 + 0.1 * rayasHP, 0.9, oxidoHP);
          metalnessFactor = mix(0.15, 0.0, oxidoHP);
        } else {
          roughnessFactor = mix(0.15 + 0.05 * rayasHP, 0.9, oxidoHP);
          metalnessFactor = mix(1.0, 0.0, oxidoHP);
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, uColorOxido * (0.8 + 0.3 * hash12(floor(vPosMundoHP.xy * 90.0))), oxidoHP);`);
    }, { uColorOxido: { value: new THREE.Color(0.32, 0.12, 0.05) }, uPintura: { value: pintado ? 1 : 0 } });
  }

  // mapa de entorno: un degradado de cielo con un sol, pasado por PMREM
  let entorno = null, pmrem = null;
  function crearEntorno(colorArriba, colorAbajo, colorSol) {
    pmrem = pmrem || new THREE.PMREMGenerator(renderizador);
    const esc = new THREE.Scene();
    const geo = new THREE.SphereGeometry(10, 32, 16);
    const arriba = new THREE.Color(colorArriba), abajo = new THREE.Color(colorAbajo), suelo = abajo.clone().multiplyScalar(0.35);
    const col = [];
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 10;
      const c = y > 0 ? abajo.clone().lerp(arriba, Math.pow(y, 0.6)) : abajo.clone().lerp(suelo, Math.min(1, -y * 3));
      col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    esc.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const solM = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(colorSol).multiplyScalar(6) }));
    solM.position.set(6, 5, 5);
    esc.add(solM);
    const rt = pmrem.fromScene(esc, 0.02);
    if (entorno) entorno.dispose();
    entorno = rt.texture;
    return entorno;
  }

  // ============================================================
  // PASO 6 · Tela translúcida en las banderas
  // ============================================================
  // La luz que llega por detrás atraviesa la tela: se suma el color de la
  // tela tenido por la luz, más fuerte cuando el sol queda justo detrás
  // (mirando a contraluz). Una trama de hilos hace que no pase igual en
  // toda la superficie.
  function parcheTela(mat) {
    return parchear(mat, 'tela', (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('//HP_DECL', '//HP_DECL\nuniform float uFuerzaTela;');
      trasFrag(sh, 'lights_fragment_end', `
        #if NUM_DIR_LIGHTS > 0
        {
          vec3 haciaFrag = normalize(-vViewPosition);
          float trama = 0.8 + 0.2 * sin(vPosMundoHP.x * 220.0) * sin(vPosMundoHP.y * 220.0);
          for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
            vec3 Ld = directionalLights[i].direction;
            float atras = saturate(-dot(normal, Ld));                // luz del otro lado de la tela
            float contra = pow(saturate(dot(haciaFrag, Ld)), 3.0);   // la luz está detrás, mirando hacia ella
            vec3 tenido = diffuseColor.rgb * mix(vec3(1.0), diffuseColor.rgb, 0.5);
            reflectedLight.directDiffuse += tenido * directionalLights[i].color * (atras * 0.45 + contra * 1.6) * trama * uFuerzaTela;
          }
        }
        #endif`);
    }, { uFuerzaTela: { value: Number(params.get('tela') || 1.5) } });
  }

  // ============================================================
  // PASO 7 · Charcos con reflejo plano y ondas de lluvia
  // ============================================================
  // En los niveles con lluvia, la escena se dibuja otra vez desde una cámara
  // reflejada bajo el plano del charco más cercano al personaje (a un tercio
  // de resolución, sin recalcular sombras). Cada gota abre un anillo que se
  // expande y deforma el reflejo. Fresnel: casi espejo mirando de costado,
  // más oscuro mirando desde arriba.
  const REFLEJO = { escala: 1 / 3, rt: null, camara: new THREE.PerspectiveCamera(), matTex: new THREE.Matrix4(), altura: null };
  const charcosMallas = [];
  const uReflejo = { tReflejo: { value: null }, uMatTex: { value: REFLEJO.matTex } };
  function parcheCharco(mat, malla) {
    mat.roughness = 0.08; mat.metalness = 0.0;
    mat.color.setHex(0x1b2433); mat.emissive.setHex(0x0b121d); mat.emissiveIntensity = 1;
    mat.opacity = 0.94;
    const u = Object.assign({ uActivoReflejo: { value: 0 }, uCausticas: { value: paso(8) ? 1 : 0 } }, uReflejo, uniformesGlobales);
    charcosMallas.push({ malla, mat, u });
    return parchear(mat, 'charco', (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('//HP_DECL', `//HP_DECL
        uniform sampler2D tReflejo; uniform mat4 uMatTex; uniform float uActivoReflejo, uTiempoHP, uCausticas;
        // anillos de lluvia: una gota por celda, cada una con su fase
        vec2 ondas(vec2 p){
          vec2 g = vec2(0.0);
          for (int j = 0; j < 2; j++) {
            vec2 q = p * 1.3 + float(j) * 0.5;
            vec2 c = floor(q); vec2 f = fract(q);
            float h = hash12(c + float(j) * 7.0);
            vec2 centro = vec2(hash12(c + 3.1), hash12(c + 9.7)) * 0.6 + 0.2;
            float t = fract(uTiempoHP * 0.9 + h);
            vec2 d = f - centro; float r = length(d);
            float onda = sin((r - t * 0.5) * 28.0) * smoothstep(0.12, 0.0, abs(r - t * 0.5)) * (1.0 - t);
            g += d / max(r, 1e-3) * onda;
          }
          return g;
        }
        // cáusticas: la luz que atraviesa la superficie ondulada se concentra en líneas brillantes en el fondo
        float causticas(vec2 p, float t){
          vec2 i = p; float c = 1.0; const float inten = 0.005;
          for (int n = 0; n < 4; n++) {
            float tt = t * (1.0 - (3.5 / float(n + 1)));
            i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
            c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
          }
          c /= 4.0; c = 1.17 - pow(c, 1.4);
          return pow(abs(c), 8.0);
        }`);
      trasFrag(sh, 'normal_fragment_maps', `
        // las ondas se apagan a lo lejos para que no titilen
        vec2 gOnda = ondas(vPosMundoHP.xz) * (1.0 - smoothstep(0.02, 0.08, length(fwidth(vPosMundoHP.xz))));
        normal = normalize(normal + (viewMatrix * vec4(gOnda.x, 0.0, gOnda.y, 0.0)).xyz * 0.25);`);
      antesFrag(sh, 'aomap_fragment', `{
        vec3 V = normalize(vViewPosition);
        float F = 0.02 + 0.98 * pow(1.0 - saturate(dot(normal, V)), 5.0);
        F = clamp(F * 1.4 + 0.12, 0.0, 1.0);
        if (uActivoReflejo > 0.5) {
          vec4 c = uMatTex * vec4(vPosMundoHP, 1.0);
          vec2 uvR = c.xy / c.w + gOnda * 0.03;
          vec3 refl = texture2D(tReflejo, uvR).rgb;
          reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, refl, F);
          reflectedLight.directDiffuse *= 1.0 - F;
        }
        if (uCausticas > 0.5) {
          // fondo del charco visto a través del agua (más visible mirando desde arriba)
          vec2 pc = mod(vPosMundoHP.xz * 2.4 + gOnda * 0.3, 6.2831) - 250.0;
          float ca = causticas(pc, uTiempoHP * 0.6);
          vec3 luzFondo = vec3(0.0);
          #if NUM_DIR_LIGHTS > 0
            for (int i = 0; i < NUM_DIR_LIGHTS; i++) luzFondo += directionalLights[i].color * saturate(dot(normalize(vNormalMundoHP), vec3(0.0, 1.0, 0.0)));
          #endif
          luzFondo += vec3(0.25, 0.3, 0.4);
          float borde = smoothstep(0.0, 0.25, 1.0 - F);
          reflectedLight.directDiffuse += vec3(0.6, 0.8, 1.0) * luzFondo * ca * 0.4 * borde;
        }
      }`);
    }, u);
  }
  function renderReflejo(s, cam) {
    // charco visible más cercano al personaje
    let mejor = null, dmin = 1e9;
    for (const c of charcosMallas) {
      if (!c.malla.parent || !c.malla.visible) continue;
      const d = Math.abs(c.malla.position.x - personaje.position.x);
      if (d < dmin) { dmin = d; mejor = c; }
    }
    if (!mejor) return;
    const h = new THREE.Vector3().setFromMatrixPosition(mejor.malla.matrixWorld).y;
    const t = POST.tamano.x ? POST.tamano : renderizador.getDrawingBufferSize(new THREE.Vector2());
    const w = Math.max(1, Math.round(t.x * REFLEJO.escala)), hh = Math.max(1, Math.round(t.y * REFLEJO.escala));
    if (!REFLEJO.rt || REFLEJO.rt.width !== w || REFLEJO.rt.height !== hh) {
      if (REFLEJO.rt) REFLEJO.rt.dispose();
      REFLEJO.rt = new THREE.WebGLRenderTarget(w, hh, { type: tipoHDR });
      uReflejo.tReflejo.value = REFLEJO.rt.texture;
    }
    // cámara virtual: posición y mirada reflejadas respecto del plano y = h
    const cr = REFLEJO.camara;
    cr.copy(cam, false);
    const pos = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
    const rot = new THREE.Matrix4().extractRotation(cam.matrixWorld);
    const mira = new THREE.Vector3(0, 0, -1).applyMatrix4(rot).add(pos);
    const arriba = new THREE.Vector3(0, 1, 0).applyMatrix4(rot);
    pos.y = 2 * h - pos.y; mira.y = 2 * h - mira.y; arriba.y = -arriba.y;
    cr.position.copy(pos); cr.up.copy(arriba); cr.lookAt(mira);
    cr.updateMatrixWorld();
    cr.projectionMatrix.copy(cam.projectionMatrix);
    REFLEJO.matTex.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(cr.projectionMatrix).multiply(cr.matrixWorldInverse);
    // plano de corte oblicuo: no dibujar lo que está bajo el charco
    const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), -h).applyMatrix4(cr.matrixWorldInverse);
    const cp = new THREE.Vector4(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant);
    const e = cr.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    cp.multiplyScalar(2 / cp.dot(q));
    e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1 - 0.003; e[14] = cp.w;
    cr.projectionMatrixInverse.copy(cr.projectionMatrix).invert();
    for (const c of charcosMallas) { c.u.uActivoReflejo.value = Math.abs(c.malla.position.y - mejor.malla.position.y) < 0.05 ? 1 : 0; c.malla.visible = false; }
    const sombraAuto = renderizador.shadowMap.autoUpdate, sombraNec = renderizador.shadowMap.needsUpdate;
    renderizador.shadowMap.autoUpdate = false; renderizador.shadowMap.needsUpdate = false;
    renderizador.setRenderTarget(REFLEJO.rt);
    renderizador.state.buffers.depth.setMask(true);
    renderBase(s, cr);
    renderizador.shadowMap.autoUpdate = sombraAuto; renderizador.shadowMap.needsUpdate = sombraNec;
    for (const c of charcosMallas) c.malla.visible = true;
    renderizador.setRenderTarget(null);
  }

  // ============================================================
  // PASO 9 · Luz de borde (Fresnel) en el personaje y el perro cuando están a la sombra
  // ============================================================
  // Si el sol no les llega (sombra proyectada o cara de espaldas), el borde
  // de la silueta toma el color del cielo. Suave: es para que se lean contra
  // el fondo, no para que brillen como neón.
  const uBorde = { uColorBorde: { value: new THREE.Color(0xbfdcff) }, uFuerzaBorde: { value: Number(params.get('borde') || 1.2) } };
  function parcheBorde(mat) {
    return parchear(mat, 'borde', (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('//HP_DECL', '//HP_DECL\nuniform vec3 uColorBorde; uniform float uFuerzaBorde;');
      antesFrag(sh, 'aomap_fragment', `{
        float sombraB = 1.0;
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
          sombraB = getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]);
        #endif
        float alSol = 0.0;
        #if NUM_DIR_LIGHTS > 0
          alSol = saturate(dot(normal, directionalLights[0].direction)) * sombraB;
        #endif
        float fres = smoothstep(0.35, 0.9, 1.0 - saturate(dot(normal, normalize(vViewPosition))));
        reflectedLight.indirectDiffuse += uColorBorde * fres * uFuerzaBorde * (1.0 - smoothstep(0.0, 0.35, alSol));
      }`);
    }, uBorde);
  }
  function aplicarBordes() {
    const lista = [];
    try { lista.push(personaje); } catch (e) {}
    try { if (typeof meta !== 'undefined' && meta && meta.traverse) lista.push(meta); } catch (e) {}
    for (const raiz of lista) raiz.traverse((o) => {
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m && m.isMeshStandardMaterial) parcheBorde(m); });
    });
    try { uBorde.uColorBorde.value.copy(luzHemisferio.color).lerp(new THREE.Color(0xffffff), 0.2); } catch (e) {}
  }

  // ============================================================
  // Clasificación de lo que hay en la escena
  // ============================================================
  const coloresPasto = [0x5fae4f, 0x4a9a42, 0x7bb36a];
  const coloresSeco = [0xb8a050, 0x9a8a40, 0xd39a5c, 0xb98a4e];
  const materialesMetal = new Set();
  function tipoDePlataforma(m) {
    const img = m.map && m.map.image;
    try {
      if (img === texturaPasto.image) return 'pasto';
      if (img === texturaTierra.image) return 'tierra';
      if (img === texturaTierraSeca.image) return 'seco';
      if (img === texturaMaderaVieja.image) return 'seco';
      if (img === texturaCemento.image || img === texturaPastoUrbano.image) return 'cemento';
    } catch (e) { /* alguna textura no existe en esta versión */ }
    return 'tierra';
  }
  function tipoPorColor(c) {
    const hsl = {}; c.getHSL(hsl);
    if (hsl.s < 0.15) return 'cemento';
    if (hsl.h > 0.18 && hsl.h < 0.48) return 'pasto';
    return 'seco';
  }
  function mejorarMalla(o) {
    const lista = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of lista) {
      if (!m || m.userData.hpVisto) continue;
      m.userData.hpVisto = true;
      const hex = m.color ? m.color.getHex() : -1;
      // paso 1 y 2: suelo y paredes de tierra
      if (o.userData.hpPlataforma) {
        const tipo = tipoDePlataforma(m);
        if (paso(1)) parcheSuelo(m, tipo);
        if (paso(2) && o.userData.hpPlataforma === 'suelo' && tipo !== 'cemento') parcheRoca(m, 0.4, 1.0, true);
        continue;
      }
      if (paso(1)) {
        const esTerreno = (o.userData.propio && o.geometry.type === 'PlaneGeometry') ||
          (typeof matDec !== 'undefined' && (m === matDec.cerroPasto || m === matDec.cerroRural)) ||
          (o.geometry.type === 'SphereGeometry' && o.position.z < -30 && m.isMeshStandardMaterial && !m.transparent);
        if (esTerreno && m.isMeshStandardMaterial) { parcheSuelo(m, tipoPorColor(m.color)); continue; }
        if (coloresPasto.includes(hex) && m.isMeshStandardMaterial) { parcheSuelo(m, 'pasto'); continue; }
        if (coloresSeco.includes(hex) && m.isMeshStandardMaterial) { parcheSuelo(m, 'seco'); continue; }
        if (hex === 0x4a4a58) { parcheSuelo(m, 'cemento'); continue; }
      }
      if (paso(7) && hex === 0x2a3a52 && m.transparent) { parcheCharco(m, o); continue; }
      // paso 2: rocas
      if (paso(2) && typeof matDec !== 'undefined' && m === matDec.roca) { parcheRoca(m, 1.4, 1.6, false); continue; }
      // paso 3: metal (trampas, pinchos, postes)
      if (paso(3) && m.isMeshStandardMaterial && !m.transparent && (m.metalness >= 0.6 || (typeof matDec !== 'undefined' && m === matDec.poste))) {
        const pintado = typeof matDec !== 'undefined' && m === matDec.poste;
        parcheMetal(m, pintado);
        if (!pintado) m.color.lerp(new THREE.Color(0xd8dde2), 0.5);
        materialesMetal.add(m);
        m.envMap = entorno; m.envMapIntensity = 1.0;
      }
    }
  }
  function mejorarEscena() {
    try { for (const p of plataformas) p.malla.userData.hpPlataforma = p.alto >= 1 ? 'suelo' : 'chica'; } catch (e) {}
    escena.traverse((o) => { if (o.isMesh) mejorarMalla(o); });
    if (paso(6)) try { for (const b of banderas) parcheTela(b.tela.material); } catch (e) {}
    if (paso(9)) aplicarBordes();
    if (paso(11)) prepararBrillos();
  }

  // colores del cielo del nivel actual, para el mapa de entorno
  function coloresDelNivel() {
    try {
      const p = PALETAS[nivelActual];
      if (p) return [p.arriba, p.abajo, p.sol];
    } catch (e) {}
    return ['#4a90d9', '#cfe8ff', 0xffffff];
  }
  function alCargarNivel() {
    charcosMallas.length = 0;
    if (paso(3)) {
      const [a, b, s] = coloresDelNivel();
      crearEntorno(a, b, s);
      for (const m of materialesMetal) { m.envMap = entorno; m.needsUpdate = true; }
    }
    mejorarEscena();
  }

  // ============================================================
  // POSPROCESADO (base para los pasos 4, 10, 11 y 12)
  // ============================================================
  // La escena se dibuja en una textura (color en coma flotante + profundidad).
  // Luego, pasadas a pantalla completa: oclusión ambiental, niebla, brillo y,
  // al final, tono de color + antialias FXAA (el antialias del navegador no
  // funciona al dibujar en una textura).
  const VERT_PLANO = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const escenaPlano = new THREE.Scene();
  const camPlano = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const plano = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
  plano.frustumCulled = false; escenaPlano.add(plano);
  function pasada(material, destino) {
    plano.material = material;
    renderizador.setRenderTarget(destino);
    renderBase(escenaPlano, camPlano);
  }
  const shader = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT_PLANO, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });

  const POST = {
    activo: paso(4),
    ao: paso(4), escalaAO: 0.5,
    tamano: new THREE.Vector2(), rt: {},
  };
  const tipoHDR = renderizador.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
  function rtNuevo(w, h, conProfundidad, tipo) {
    const op = { type: tipo || tipoHDR, depthBuffer: !!conProfundidad, stencilBuffer: false };
    if (conProfundidad) { op.depthTexture = new THREE.DepthTexture(w, h); op.depthTexture.type = THREE.UnsignedIntType; }
    return new THREE.WebGLRenderTarget(w, h, op);
  }
  function ajustarTamano() {
    const t = renderizador.getDrawingBufferSize(new THREE.Vector2());
    if (t.equals(POST.tamano) && POST.rt.escena) return;
    POST.tamano.copy(t);
    for (const k in POST.rt) POST.rt[k].dispose();
    const w = t.x, h = t.y;
    POST.rt.escena = rtNuevo(w, h, true);
    POST.rt.a = rtNuevo(w, h, false);
    const wa = Math.max(1, Math.round(w * POST.escalaAO)), ha = Math.max(1, Math.round(h * POST.escalaAO));
    POST.rt.ao = rtNuevo(wa, ha, false, THREE.UnsignedByteType);
    matAO.uniforms.uRes.value.set(wa, ha);
    matFinal.uniforms.uPx.value.set(1 / w, 1 / h);
    matMezcla.uniforms.uPxAO.value.set(1 / wa, 1 / ha);
  }

  // ---------------- PASO 4 · Oclusión ambiental (SSAO) ----------------
  // Se calcula solo con la profundidad, a media resolución: 8 muestras en
  // una semiesfera de radio corto (0,45 m) alrededor de cada punto. Si la
  // diferencia de profundidad es mucho mayor que el radio, la muestra no
  // cuenta: así no aparecen halos negros alrededor del personaje.
  const GLSL_PROF = `
    uniform sampler2D tDepth; uniform mat4 uProjInv;
    vec3 posVista(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 v = uProjInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return v.xyz / v.w; }`;
  const matAO = shader(`
    varying vec2 vUv; uniform mat4 uProj; uniform vec2 uRes; uniform float uRadio, uFuerza;
    ${GLSL_PROF}
    float hashAO(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    void main(){
      float d = texture2D(tDepth, vUv).x;
      if (d >= 0.99999) { gl_FragColor = vec4(1.0); return; }
      vec3 p = posVista(vUv);
      vec2 px = 1.0 / uRes;
      vec3 x1 = posVista(vUv + vec2(px.x, 0.0)) - p, x0 = p - posVista(vUv - vec2(px.x, 0.0));
      vec3 y1 = posVista(vUv + vec2(0.0, px.y)) - p, y0 = p - posVista(vUv - vec2(0.0, px.y));
      vec3 dx = abs(x1.z) < abs(x0.z) ? x1 : x0;
      vec3 dy = abs(y1.z) < abs(y0.z) ? y1 : y0;
      vec3 n = normalize(cross(dx, dy));
      vec3 t = normalize(cross(n, abs(n.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
      vec3 b = cross(n, t);
      float giro = hashAO(gl_FragCoord.xy) * 6.2831;
      float occ = 0.0;
      float sesgo = 0.02 + 0.004 * (-p.z);           // más tolerancia a lo lejos (menos precisión de profundidad)
      const int N = 8;
      for (int i = 0; i < N; i++) {
        float f = (float(i) + 0.5) / float(N);
        float z = mix(0.15, 1.0, fract(f * 7.0 + 0.3));
        float r = sqrt(1.0 - z * z);
        float a = giro + float(i) * 2.39996;
        vec3 s = p + (t * cos(a) * r + b * sin(a) * r + n * z) * uRadio * mix(0.15, 1.0, f * f);
        vec4 c = uProj * vec4(s, 1.0);
        vec2 uvS = c.xy / c.w * 0.5 + 0.5;
        float zEscena = posVista(uvS).z;
        float rango = smoothstep(0.0, 1.0, uRadio / max(abs(p.z - zEscena), 1e-4));
        occ += step(s.z + sesgo, zEscena) * rango;
      }
      float ao = 1.0 - uFuerza * occ / float(N) * (1.0 - smoothstep(30.0, 60.0, -p.z));
      gl_FragColor = vec4(vec3(ao), 1.0);
    }`, {
    tDepth: { value: null }, uProj: { value: new THREE.Matrix4() }, uProjInv: { value: new THREE.Matrix4() },
    uRes: { value: new THREE.Vector2() }, uRadio: { value: 0.45 }, uFuerza: { value: 1.1 },
  });

  // mezcla: color de la escena × AO (difuminada respetando bordes); aquí se suma la niebla en el paso 10
  const matMezcla = shader(`
    #include <packing>
    varying vec2 vUv; uniform sampler2D tColor, tAO; uniform vec2 uPxAO; uniform float uUsarAO;
    uniform float uNear, uFar, uVerAO;
    ${GLSL_PROF}
    float zLineal(vec2 uv){ return -posVista(uv).z; }
    // ---- PASO 10 · niebla de altura con rayos de sol ----
    uniform float uNiebla, uDensidad, uAltura, uBase, uInicio, uPasosN, uFuerzaRayos;
    uniform mat4 uCamMundo, uMatSombra; uniform vec3 uColorNiebla, uColorSol, uDirSol;
    uniform sampler2D tSombra; uniform float uHaySombra;
    float hashN(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    float luzEn(vec3 p){
      if (uHaySombra < 0.5) return 1.0;
      vec4 sc = uMatSombra * vec4(p, 1.0); sc.xyz /= sc.w;
      if (sc.x < 0.0 || sc.x > 1.0 || sc.y < 0.0 || sc.y > 1.0 || sc.z > 1.0) return 1.0;
      float d = unpackRGBAToDepth(texture2D(tSombra, sc.xy));
      return step(sc.z - 0.002, d);
    }
    vec3 aplicarNiebla(vec3 c, vec2 uv){
      float dProf = texture2D(tDepth, uv).x;
      vec3 pv = posVista(uv);
      vec3 pw = (uCamMundo * vec4(pv, 1.0)).xyz;
      vec3 cam = (uCamMundo * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      vec3 rd = pw - cam; float L = length(rd); rd /= L;
      if (dProf >= 0.99999) L = 140.0;                      // cielo: solo la parte baja recibe niebla
      float L0 = min(uInicio, L);
      float Lf = L - L0;                                      // el tramo cercano (personaje) queda nítido
      if (Lf <= 0.0) return c;
      vec3 p0 = cam + rd * L0;
      // integral exacta de densidad * exp(-(y - base) / altura) a lo largo del rayo
      float k = rd.y / uAltura;
      float d0 = uDensidad * exp(-(p0.y - uBase) / uAltura);
      float optica = abs(k) > 1e-4 ? d0 * (1.0 - exp(-k * Lf)) / k : d0 * Lf;
      float niebla = 1.0 - exp(-optica);
      // rayos de sol: marcha corta por el mapa de sombras (con salto al azar por píxel)
      float iluminada = 1.0;
      if (uPasosN > 0.5) {
        float Lr = min(Lf, 45.0); float salto = hashN(gl_FragCoord.xy);
        float suma = 0.0;
        for (int i = 0; i < 16; i++) {
          if (float(i) >= uPasosN) break;
          float t = (float(i) + salto) / uPasosN;
          suma += luzEn(p0 + rd * (Lr * t));
        }
        iluminada = mix(1.0, suma / uPasosN, Lr / max(Lf, 1e-3));
      }
      float cosT = dot(rd, uDirSol);
      float g = 0.5; float fase = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * cosT, 1.5) / 12.566;
      vec3 colorN = uColorNiebla * (0.75 + 0.25 * iluminada) + uColorSol * fase * iluminada * uFuerzaRayos;
      return mix(c, colorN, niebla);
    }
    void main(){
      vec4 col = texture2D(tColor, vUv);
      float ao = 1.0;
      if (uUsarAO > 0.5) {
        float z0 = zLineal(vUv), suma = 0.0, peso = 0.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
          vec2 o = vec2(float(i), float(j)) * uPxAO * 1.5;
          float w = 1.0 / (1.0 + abs(zLineal(vUv + o) - z0) * 8.0);
          suma += texture2D(tAO, vUv + o).r * w; peso += w;
        }
        ao = suma / peso;
      }
      vec3 c = col.rgb * ao;
      if (uNiebla > 0.5) c = aplicarNiebla(c, vUv);
      gl_FragColor = uVerAO > 0.5 ? vec4(vec3(ao), 1.0) : vec4(c, 1.0);
    }`, {
    tColor: { value: null }, tAO: { value: null }, tDepth: { value: null }, uProjInv: { value: new THREE.Matrix4() },
    uNiebla: { value: 0 }, uDensidad: { value: 0.012 }, uAltura: { value: 7 }, uBase: { value: 0 }, uInicio: { value: 10 }, uPasosN: { value: 12 }, uFuerzaRayos: { value: 1.0 },
    uCamMundo: { value: new THREE.Matrix4() }, uMatSombra: { value: new THREE.Matrix4() }, uColorNiebla: { value: new THREE.Color() }, uColorSol: { value: new THREE.Color() },
    uDirSol: { value: new THREE.Vector3() }, tSombra: { value: null }, uHaySombra: { value: 0 },
    uPxAO: { value: new THREE.Vector2() }, uUsarAO: { value: 1 }, uVerAO: { value: params.has('verAO') ? 1 : 0 }, uNear: { value: 0.1 }, uFar: { value: 1000 },
  });

  // final: tono de color (paso 12) + FXAA
  const matFinal = shader(`
    varying vec2 vUv; uniform sampler2D tColor; uniform vec2 uPx; uniform float uACES, uExposicion, uSaturacion;
    vec3 tono(vec3 c){
      if (uACES > 0.5) {
        // el juego pinta sus colores pensados para pantalla (sRGB): se pasan a luz lineal,
        // se comprime con ACES y se vuelve a codificar en sRGB
        c = pow(max(c, vec3(0.0)), vec3(2.2));
        c *= uExposicion / 0.6;
        const mat3 ACESIn = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
        const mat3 ACESOut = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
        c = ACESIn * c;
        vec3 a = c * (c + 0.0245786) - 0.000090537; vec3 b = c * (0.983729 * c + 0.4329510) + 0.238081;
        c = ACESOut * (a / b);
        c = clamp(c, 0.0, 1.0);
        // ACES apaga un poco el color en las luces altas: se devuelve algo de saturación
        float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = clamp(mix(vec3(lum), c, uSaturacion), 0.0, 1.0);
        return mix(pow(c, vec3(0.41666)) * 1.055 - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308))));
      }
      return clamp(c, 0.0, 1.0);
    }
    vec3 m(vec2 uv){ return tono(texture2D(tColor, uv).rgb); }
    void main(){
      vec3 nw = m(vUv + vec2(-1.0, -1.0) * uPx), ne = m(vUv + vec2(1.0, -1.0) * uPx);
      vec3 sw = m(vUv + vec2(-1.0, 1.0) * uPx), se = m(vUv + vec2(1.0, 1.0) * uPx), cM = m(vUv);
      vec3 L = vec3(0.299, 0.587, 0.114);
      float lNW = dot(nw, L), lNE = dot(ne, L), lSW = dot(sw, L), lSE = dot(se, L), lM = dot(cM, L);
      float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
      vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
      float red = max((lNW + lNE + lSW + lSE) * 0.03125, 1.0 / 128.0);
      dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + red), -8.0, 8.0) * uPx;
      vec3 A = 0.5 * (m(vUv + dir * (-1.0 / 6.0)) + m(vUv + dir * (1.0 / 6.0)));
      vec3 B = A * 0.5 + 0.25 * (m(vUv - dir * 0.5) + m(vUv + dir * 0.5));
      float lB = dot(B, L);
      gl_FragColor = vec4((lB < lMin || lB > lMax) ? A : B, 1.0);
    }`, {
    tColor: { value: null }, uPx: { value: new THREE.Vector2() }, uACES: { value: 0 }, uExposicion: { value: 1 }, uSaturacion: { value: Number(params.get('sat') || 1.3) },
  });

  const NIEBLA = { pasos: 12, densidadBase: null };
  function prepararNiebla(u, c) {
    u.uNiebla.value = 1;
    u.uCamMundo.value.copy(c.matrixWorld);
    const L = luzDireccional;
    const sm = L.shadow && L.shadow.map;
    u.uHaySombra.value = sm && renderizador.shadowMap.enabled && NIEBLA.pasos > 0 ? 1 : 0;
    if (sm) { u.tSombra.value = sm.texture; u.uMatSombra.value.copy(L.shadow.matrix); }
    u.uPasosN.value = NIEBLA.pasos;
    u.uDirSol.value.copy(dirSol);
    const f = escena.fog;
    if (f) u.uColorNiebla.value.copy(f.color);
    u.uColorSol.value.copy(L.color).multiplyScalar(L.intensity * 2.2);
    // a la altura del personaje la niebla es fina; más abajo (valles, suelo del fondo) se espesa
    u.uBase.value = personaje.position.y - 1.5;
    u.uInicio.value = c.position.distanceTo(personaje.position) + 3;
    const lluvia = (typeof hayLluvia !== 'undefined' && hayLluvia);
    u.uDensidad.value = lluvia ? 0.022 : 0.008;
  }
  // ---------------- PASO 12 · ACES + sRGB ----------------
  const EXPOSICION = { valor: Number(params.get('expo') || 0.55) };
  function renderConPost(s, c) {
    ajustarTamano();
    const rt = POST.rt;
    renderizador.setRenderTarget(rt.escena);
    renderBase(s, c);
    const prof = rt.escena.depthTexture;
    if (POST.ao) {
      matAO.uniforms.tDepth.value = prof;
      matAO.uniforms.uProj.value.copy(c.projectionMatrix);
      matAO.uniforms.uProjInv.value.copy(c.projectionMatrixInverse);
      pasada(matAO, rt.ao);
    }
    const u = matMezcla.uniforms;
    u.tColor.value = rt.escena.texture; u.tAO.value = rt.ao.texture; u.tDepth.value = prof;
    u.uProjInv.value.copy(c.projectionMatrixInverse); u.uUsarAO.value = POST.ao ? 1 : 0;
    if (paso(10)) prepararNiebla(u, c);
    pasada(matMezcla, rt.a);
    if (paso(11) && BRILLO.escala > 0) {
      crearBloom();
      if (BRILLO.bloom) {
        if (BRILLO.tam !== POST.tamano.x + 'x' + POST.tamano.y) { BRILLO.tam = POST.tamano.x + 'x' + POST.tamano.y; BRILLO.bloom.setSize(POST.tamano.x, POST.tamano.y); }
        BRILLO.bloom.render(renderizador, null, rt.a, 0, false);
      }
    }
    matFinal.uniforms.tColor.value = rt.a.texture;
    matFinal.uniforms.uACES.value = paso(12) ? 1 : 0;
    // los niveles oscuros (noche, cueva) se exponen más, como haría el ojo: si no, ACES aplasta las sombras
    const solDelNivel = Math.max(0.2, EXPOSICION.intensidadNivel || 1.25);
    matFinal.uniforms.uExposicion.value = EXPOSICION.valor * Math.pow(Math.min(1.7, Math.max(1, 1.25 / solDelNivel)), 0.75);
    pasada(matFinal, null);
  }

  // ============================================================
  // PASO 5 · Sombras suaves del sol bajo
  // ============================================================
  // Sol a ~SOL_ELEV grados sobre el horizonte, de frente y a la derecha: las
  // sombras se alargan hacia el fondo. El mapa de sombras (≥ 2048) sigue al
  // personaje, encajado en la grilla de texels para que no "tiemble" al
  // moverse. El borde se suaviza con 16 muestras en disco de Poisson giradas
  // al azar por píxel (más suave que el PCF de Three.js, mismo coste).
  const SOL = { elev: 22, az: 0.55, dist: 60, ancho: 24, alto: 15, compensa: 1.15 };
  const dirSol = new THREE.Vector3();
  function calcularDirSol() {
    const e = THREE.MathUtils.degToRad(SOL.elev);
    dirSol.set(Math.sin(SOL.az) * Math.cos(e), Math.sin(e), Math.cos(SOL.az) * Math.cos(e)).normalize();
  }
  calcularDirSol();
  const ejesSol = { r: new THREE.Vector3(), u: new THREE.Vector3(), f: new THREE.Vector3() };
  function prepararSombras() {
    const L = luzDireccional, sc = L.shadow.camera;
    const tam = Math.max(2048, L.shadow.mapSize.x);
    if (L.shadow.mapSize.x < 2048) { L.shadow.mapSize.set(2048, 2048); if (L.shadow.map) { L.shadow.map.dispose(); L.shadow.map = null; } }
    sc.left = -SOL.ancho; sc.right = SOL.ancho; sc.top = SOL.alto; sc.bottom = -SOL.alto;
    sc.near = 1; sc.far = SOL.dist * 2; sc.updateProjectionMatrix();
    L.shadow.bias = -0.0004; L.shadow.normalBias = 0.035; L.shadow.radius = 5;
    ejesSol.f.copy(dirSol).negate();
    ejesSol.r.crossVectors(ejesSol.f, new THREE.Vector3(0, 1, 0)).normalize();
    ejesSol.u.crossVectors(ejesSol.r, ejesSol.f).normalize();
    return tam;
  }
  function seguirConSombras() {
    const L = luzDireccional;
    const tam = prepararSombras();
    const p = personaje.position;
    const objetivo = new THREE.Vector3(p.x + 4, p.y - 1, -1.5);
    // encaje a la grilla de texels del mapa de sombras
    const texel = (SOL.ancho * 2) / tam;
    const a = Math.round(objetivo.dot(ejesSol.r) / texel) * texel;
    const b = Math.round(objetivo.dot(ejesSol.u) / (texel * SOL.alto / SOL.ancho)) * (texel * SOL.alto / SOL.ancho);
    const c = objetivo.dot(ejesSol.f);
    objetivo.copy(ejesSol.r).multiplyScalar(a).addScaledVector(ejesSol.u, b).addScaledVector(ejesSol.f, c);
    L.target.position.copy(objetivo); L.target.updateMatrixWorld();
    L.position.copy(objetivo).addScaledVector(dirSol, SOL.dist); L.updateMatrixWorld();
  }
  if (paso(5)) {
    const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
    const ini = chunk.indexOf('#if defined( SHADOWMAP_TYPE_PCF )');
    const fin = chunk.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
    const fin2 = chunk.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )');
    if (ini > 0 && fin > ini && fin2 > fin) {
      THREE.ShaderChunk.shadowmap_pars_fragment = chunk.slice(0, ini) + `#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float giroS = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831;
			mat2 rotS = mat2(cos(giroS), sin(giroS), -sin(giroS), cos(giroS));
			vec2 radioS = texelSize * shadowRadius;
			shadow = 0.0;
			vec2 poisson[16];
			poisson[0] = vec2(-0.94201624, -0.39906216); poisson[1] = vec2(0.94558609, -0.76890725);
			poisson[2] = vec2(-0.09418410, -0.92938870); poisson[3] = vec2(0.34495938, 0.29387760);
			poisson[4] = vec2(-0.91588581, 0.45771432); poisson[5] = vec2(-0.81544232, -0.87912464);
			poisson[6] = vec2(-0.38277543, 0.27676845); poisson[7] = vec2(0.97484398, 0.75648379);
			poisson[8] = vec2(0.44323325, -0.97511554); poisson[9] = vec2(0.53742981, -0.47373420);
			poisson[10] = vec2(-0.26496911, -0.41893023); poisson[11] = vec2(0.79197514, 0.19090188);
			poisson[12] = vec2(-0.24188840, 0.99706507); poisson[13] = vec2(-0.81409955, 0.91437590);
			poisson[14] = vec2(0.19984126, 0.78641367); poisson[15] = vec2(0.14383161, -0.14100790);
			for (int i = 0; i < 16; i++) shadow += texture2DCompare( shadowMap, shadowCoord.xy + rotS * poisson[i] * radioS, shadowCoord.z );
			shadow *= 1.0 / 16.0;
		` + chunk.slice(fin2);
    } else console.warn('[graficos] no se pudo parchear las sombras');
    renderizador.shadowMap.enabled = true;
    renderizador.shadowMap.needsUpdate = true;
    escena.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.needsUpdate = true; }); });
  }

  // ============================================================
  // PASO 11 · Luces que brillan de verdad + bloom solo en lo muy brillante
  // ============================================================
  // Las bombillas de las farolas, los cristales de la cueva y el sol pasan a
  // tener un brillo por encima de 1 (HDR). El bloom solo recoge lo que supera
  // un umbral alto (1,6), así el pasto o el cielo claro no se "lavan".
  // Además, las 3 fuentes más cercanas al personaje encienden una luz real
  // que ilumina el suelo y las paredes a su alrededor.
  const BRILLO = { bloom: null, escala: 0.5, emisores: [], luces: [] };
  function prepararBrillos() {
    try { if (!matDec.luz.userData.hpHDR) { matDec.luz.userData.hpHDR = true; matDec.luz.color.multiplyScalar(4.5); matDec.luz.toneMapped = false; } } catch (e) {}
    try { matCris.forEach((m) => { if (!m.userData.hpHDR) { m.userData.hpHDR = true; m.emissiveIntensity = 2.4; } }); } catch (e) {}
    try { if (!sol.material.userData.hpHDR) { sol.material.userData.hpHDR = true; sol.material.color.multiplyScalar(1); } } catch (e) {}
    if (!BRILLO.luces.length) {
      for (let i = 0; i < 3; i++) {
        const l = new THREE.PointLight(0xffd08a, 0, 7, 2);
        l.castShadow = false; escena.add(l); BRILLO.luces.push(l);
      }
    }
    // lista de emisores del nivel
    BRILLO.emisores.length = 0;
    escena.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      let color = null, fuerza = 0;
      try {
        if (o.material === matDec.luz) { color = new THREE.Color(0xffd08a); fuerza = 2.2; }
        else if (matCris.includes(o.material)) { color = o.material.color.clone(); fuerza = 2.0; }
      } catch (e) {}
      if (color) BRILLO.emisores.push({ o, color, fuerza });
    });
  }
  const _pE = new THREE.Vector3();
  function actualizarLucesEmisoras() {
    const p = personaje.position;
    const cerca = [];
    for (const e of BRILLO.emisores) {
      if (!e.o.parent) continue;
      e.o.getWorldPosition(_pE);
      const d = Math.abs(_pE.x - p.x) + Math.abs(_pE.y - p.y) * 0.5;
      if (d < 22) cerca.push({ e, d, pos: _pE.clone() });
    }
    cerca.sort((a, b) => a.d - b.d);
    // los cristales vienen en racimos: se salta los que están casi en el mismo lugar
    const elegidos = [];
    for (const c of cerca) { if (elegidos.every((x) => x.pos.distanceTo(c.pos) > 2)) elegidos.push(c); if (elegidos.length === 3) break; }
    BRILLO.luces.forEach((l, i) => {
      const c = elegidos[i];
      if (!c) { l.intensity = 0; return; }
      l.position.copy(c.pos); l.position.y -= 0.25; l.position.z += 0.4;
      l.color.copy(c.e.color);
      l.intensity = c.e.fuerza * (1 - smoothstepJS(14, 22, c.d));   // se apaga suave al alejarse (sin saltos)
      l.distance = c.e.fuerza > 2.1 ? 7 : 5;
    });
  }
  const smoothstepJS = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function crearBloom() {
    if (BRILLO.bloom || !THREE.UnrealBloomPass) return;
    const t = POST.tamano;
    BRILLO.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(t.x * BRILLO.escala, t.y * BRILLO.escala), 0.55, 0.45, 1.6);
    const setSizeBase = BRILLO.bloom.setSize.bind(BRILLO.bloom);
    BRILLO.bloom.setSize = (w, h) => setSizeBase(Math.max(1, Math.round(w * BRILLO.escala)), Math.max(1, Math.round(h * BRILLO.escala)));
    BRILLO.bloom.setSize(t.x, t.y);
  }

  // ---------------- Calidad automática ----------------
  // Si el juego baja de 50 imágenes por segundo durante 2 s, se recorta el
  // efecto más caro que quede, en este orden. Se puede fijar con ?calidadFija.
  const RECORTES = [];   // cada paso agrega aquí { nombre, aplicar }
  const GOB = { activo: !params.has('calidadFija') && !navigator.webdriver, t0: 0, cuadros: 0, hechos: [] };
  function gobernar(ahora) {
    if (!GOB.activo) return;
    if (!GOB.t0) { GOB.t0 = ahora; GOB.cuadros = 0; return; }
    GOB.cuadros++;
    const dt = ahora - GOB.t0;
    if (dt < 2000) return;
    const fps = GOB.cuadros * 1000 / dt;
    GOB.t0 = ahora; GOB.cuadros = 0;
    if (fps < 50 && RECORTES.length && !document.hidden) {
      const r = RECORTES.shift();
      r.aplicar(); GOB.hechos.push(r.nombre + ' (' + fps.toFixed(0) + ' fps)');
      console.info('[graficos] calidad reducida:', r.nombre, fps.toFixed(1), 'fps');
    }
  }
  RECORTES.push({ nombre: 'rayos de sol con 8 pasos (eran 12)', aplicar: () => { NIEBLA.pasos = 8; } });
  RECORTES.push({ nombre: 'AO a un cuarto de resolución', aplicar: () => { POST.escalaAO = 0.25; POST.tamano.set(0, 0); } });
  RECORTES.push({ nombre: 'reflejo de charcos a 1/5 de resolución', aplicar: () => { REFLEJO.escala = 0.2; } });
  RECORTES.push({ nombre: 'rayos de sol apagados (queda la niebla de altura)', aplicar: () => { NIEBLA.pasos = 0; } });
  RECORTES.push({ nombre: 'bloom a un cuarto de resolución', aplicar: () => { BRILLO.escala = 0.25; BRILLO.tam = ''; } });
  RECORTES.push({ nombre: 'AO apagada', aplicar: () => { POST.ao = false; } });

  // ---------------- Enganches con el juego ----------------
  const cargarNivelBase = cargarNivel;
  cargarNivel = function (...args) {
    const r = cargarNivelBase.apply(this, args);
    try { alCargarNivel(); } catch (e) { console.warn('[graficos] al cargar nivel', e); }
    return r;
  };
  // el juego va agregando objetos (mejoras, partículas...): cada tanto se revisa la escena
  let cuadro = 0;
  const renderBase = renderizador.render.bind(renderizador);
  let dentro = false;
  renderizador.render = function (s, c) {
    if (dentro || s !== escena || c !== camara || renderizador.getRenderTarget() !== null) return renderBase(s, c);
    // con la carrera o el mundo abierto encima, el juego de fondo no se dibuja (queda tapado)
    for (const id of ['marco-carrera', 'marco-mundo']) {
      const marco = document.getElementById(id);
      if (marco && marco.style.display === 'block') return;
    }
    dentro = true;
    try {
      uniformesGlobales.uTiempoHP.value = performance.now() / 1000;
      if (cuadro++ % 45 === 0) mejorarEscena();
      gobernar(performance.now());
      if (paso(5)) seguirConSombras();
      if (paso(11)) actualizarLucesEmisoras();
      // respeta el botón "🌅 Ambiente: clásico" de la pausa y la calidad más baja del juego
      const usarPost = POST.activo && !(typeof G !== 'undefined' && G.amb35 === false) && !(typeof CAL !== 'undefined' && CAL.nivel >= 3);
      // con el sol bajo, el suelo recibe menos luz: se compensa solo durante el dibujo
      const intBase = luzDireccional.intensity;
      EXPOSICION.intensidadNivel = intBase * (luzDireccional.visible ? 1 : 0.3);
      if (paso(5)) luzDireccional.intensity = intBase * SOL.compensa;
      // la niebla del juego (uniforme) se reduce: la reemplaza la niebla de altura del paso 10
      const nieblaBase = escena.fog ? escena.fog.density : 0;
      if (paso(10) && usarPost && escena.fog) escena.fog.density = nieblaBase * 0.45;
      const hayPost35 = typeof post35 !== 'undefined';
      const dentro35 = hayPost35 ? post35.dentro : false;
      if (usarPost && hayPost35) post35.dentro = true;   // la v35 deja pasar el dibujo sin su propio filtro
      try {
        if (paso(7) && charcosMallas.length) renderReflejo(s, c);
        if (usarPost) renderConPost(s, c); else renderBase(s, c);
      }
      finally { luzDireccional.intensity = intBase; if (escena.fog) escena.fog.density = nieblaBase; if (hayPost35) post35.dentro = dentro35; }
    } finally { dentro = false; }
  };
  try { alCargarNivel(); } catch (e) { console.warn('[graficos] inicio', e); }
  window.__graficos = { HASTA, mejorarEscena, parchear, POST, matAO, GOB, RECORTES, charcosMallas, BRILLO };
})();
