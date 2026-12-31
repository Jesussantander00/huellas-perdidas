// ============================================================
// Mundo abierto · posprocesado (etapa 6, inspirado en graficos.js)
// ============================================================
// La escena se dibuja en una textura y después pasa por:
//   · Brillo (bloom): lo muy claro (el sol, su reflejo en el agua, los faros,
//     las luciérnagas) se desparrama en un halo suave. Se calcula a 1/4 y a
//     1/8 de la resolución, así cuesta poco.
//   · Corrección de color: un poco más de saturación y contraste, sombras
//     apenas frías y luces apenas cálidas, y una viñeta suave en los bordes.
//   · Antialias: con WebGL2 la textura tiene 4 muestras por píxel (alta); si
//     no, un FXAA liviano en la última pasada.
// Tiene tres niveles: 2 (antialias de 4 muestras + brillo), 1 (FXAA + brillo)
// y 0 (apagado: se dibuja directo, como antes). Si los fps no alcanzan, el
// gobernador de calidad baja de nivel antes de tocar cualquier otra cosa.
(function () {
  const HP = window.HP = window.HP || {};
  const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const NOMBRES = ['apagado', 'FXAA + brillo', 'antialias ×4 + brillo', 'ultra (rincones, rayos de sol y nitidez)'];

  HP.crearPosprocesado = function (renderizador, escena, camara, nivelInicial) {
    const gl2 = renderizador.capabilities.isWebGL2;
    let nivel = Math.max(0, Math.min(3, nivelInicial));
    if (nivel >= 2 && !gl2) nivel = 1;
    const plano = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); plano.frustumCulled = false;
    const escenaPlano = new THREE.Scene(); escenaPlano.add(plano);
    const camPlano = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const sh = (frag, u) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false });
    function pasada(m, destino) { plano.material = m; renderizador.setRenderTarget(destino); renderizador.render(escenaPlano, camPlano); }

    // ---------- texturas intermedias ----------
    const rt = {}, tam = new THREE.Vector2();
    function nuevo(w, h, multi) {
      const op = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: !!multi || multi === false, stencilBuffer: false };
      const r = multi ? new THREE.WebGLMultisampleRenderTarget(w, h, op) : new THREE.WebGLRenderTarget(w, h, op);
      if (multi) r.samples = 4;
      r.texture.encoding = THREE.sRGBEncoding; // la escena sale ya con tono y sRGB, igual que en pantalla
      return r;
    }
    function ajustar() {
      renderizador.getDrawingBufferSize(tam);
      const w = tam.x, h = tam.y, clave = w + 'x' + h + ':' + nivel;
      if (rt.clave === clave) return;
      for (const k of ['escena', 'a', 'b', 'c', 'd', 'ao', 'ao2', 'r1', 'r2']) if (rt[k]) { if (rt[k].depthTexture) rt[k].depthTexture.dispose(); rt[k].dispose(); rt[k] = null; }
      rt.escena = nuevo(w, h, nivel >= 2 ? true : false);
      if (nivel === 3) { // la distancia de cada punto: con eso se calculan los rincones y los rayos de sol
        const d = rt.escena.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter;
        const w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1); rt.ao = nuevo(w2, h2); rt.ao2 = nuevo(w2, h2); rt.ao.texture.encoding = rt.ao2.texture.encoding = THREE.LinearEncoding;
        rt.r1 = nuevo(w >> 2, h >> 2); rt.r2 = nuevo(w >> 2, h >> 2);
        mAO.uniforms.uTexel.value.set(1 / w2, 1 / h2); mAOb.uniforms.uTexel.value.set(1 / w2, 1 / h2);
      }
      const w4 = Math.max(1, w >> 2), h4 = Math.max(1, h >> 2), w8 = Math.max(1, w >> 3), h8 = Math.max(1, h >> 3);
      rt.a = nuevo(w4, h4); rt.b = nuevo(w4, h4); rt.c = nuevo(w8, h8); rt.d = nuevo(w8, h8);
      rt.clave = clave;
      mBrillo.uniforms.uTexel.value.set(1 / w, 1 / h);
      mFinal.uniforms.uTexel.value.set(1 / w, 1 / h);
      mFinal.uniforms.uFxaa.value = nivel === 1 ? 1 : 0; mFinal.uniforms.uNit.value = nivel === 3 ? 0.42 : nivel === 2 ? 0.25 : nivel === 1 ? 0.16 : 0;
      if (nivel < 3) { mFinal.uniforms.uAo.value = 0; mFinal.uniforms.uRayos.value = 0; mFinal.uniforms.tAo.value = mFinal.uniforms.tRayos.value = null; }
    }

    // ---------- pasadas ----------
    // 1) lo brillante, a 1/4 (promedio de 4 muestras para que no titile)
    const mBrillo = sh(`uniform sampler2D tA; uniform vec2 uTexel; uniform float uUmbral; varying vec2 vUv;
      void main(){
        vec3 c = (texture2D(tA, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tA, vUv + uTexel * vec2(1.0, -1.0)).rgb
                + texture2D(tA, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tA, vUv + uTexel * vec2(1.0, 1.0)).rgb) * 0.25;
        float l = max(c.r, max(c.g, c.b));
        gl_FragColor = vec4(c * smoothstep(uUmbral, uUmbral + 0.22, l), 1.0);
      }`, { tA: { value: null }, uTexel: { value: new THREE.Vector2() }, uUmbral: { value: 0.8 } });
    // 2) desenfoque gaussiano separable (9 muestras con 5 lecturas)
    const mBlur = sh(`uniform sampler2D tA; uniform vec2 uDir; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(tA, vUv).rgb * 0.227;
        c += (texture2D(tA, vUv + uDir * 1.385).rgb + texture2D(tA, vUv - uDir * 1.385).rgb) * 0.316;
        c += (texture2D(tA, vUv + uDir * 3.231).rgb + texture2D(tA, vUv - uDir * 3.231).rgb) * 0.070;
        gl_FragColor = vec4(c, 1.0);
      }`, { tA: { value: null }, uDir: { value: new THREE.Vector2() } });
    // ---------- solo en ultra ----------
    const GLSL_FONDO = `uniform sampler2D tFondo; uniform vec2 uCerca; uniform vec2 uLente; varying vec2 vUv;
      float metros(vec2 u){ float d = texture2D(tFondo, u).x; return uCerca.x * uCerca.y / (uCerca.y - d * (uCerca.y - uCerca.x)); }
      vec3 punto(vec2 u){ float z = metros(u); return vec3((u * 2.0 - 1.0) * uLente * z, -z); }`;
    const uF = () => ({ tFondo: { value: null }, uCerca: { value: new THREE.Vector2() }, uLente: { value: new THREE.Vector2() }, uTexel: { value: new THREE.Vector2() } });
    // sombra de los rincones: donde el piso toca una pared, debajo de un auto, entre el pasto… llega menos luz del cielo
    const mAO = sh(GLSL_FONDO + `uniform vec2 uTexel;
      void main(){
        float z0 = metros(vUv);
        vec3 P = punto(vUv);
        vec3 a = punto(vUv + vec2(uTexel.x, 0.0)) - P, b = P - punto(vUv - vec2(uTexel.x, 0.0)), c = punto(vUv + vec2(0.0, uTexel.y)) - P, d = P - punto(vUv - vec2(0.0, uTexel.y));
        vec3 N = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
        float gira = 6.2831853 * fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
        float R = 0.85 + z0 * 0.012, rU = min(0.16, R / z0 / uLente.y * 0.5), s = 0.0; vec2 asp = vec2(uTexel.x / uTexel.y, 1.0);
        for (int i = 0; i < 14; i++) {
          float k = (float(i) + 0.5) / 14.0, an = gira + float(i) * 2.399963;
          vec3 V = punto(vUv + vec2(cos(an), sin(an)) * asp * rU * k) - P; float vv = dot(V, V);
          s += max(0.0, dot(V, N) - 0.012 * z0 * 0.12 - 0.015) / (vv + 0.02) * max(0.0, 1.0 - vv / (R * R)) * k;
        }
        float ao = clamp(1.0 - s * 2.0 * R / 14.0 * 1.35, 0.0, 1.0);
        gl_FragColor = vec4(vec3(mix(ao, 1.0, smoothstep(45.0, 90.0, z0))), 1.0);
      }`, uF());
    // se alisa sin pasarse de un objeto a otro
    const mAOb = sh(GLSL_FONDO + `uniform vec2 uTexel, uDir; uniform sampler2D tA;
      void main(){
        float z0 = metros(vUv), t = 0.0, p = 0.0;
        for (int i = -3; i <= 3; i++) { vec2 u = vUv + uDir * uTexel * float(i) * 1.5; float w = exp(-float(i * i) * 0.16) * exp(-abs(metros(u) - z0) * 9.0 / (0.6 + z0 * 0.12)); t += texture2D(tA, u).r * w; p += w; }
        gl_FragColor = vec4(vec3(t / p), 1.0);
      }`, Object.assign(uF(), { tA: { value: null }, uDir: { value: new THREE.Vector2(1, 0) } }));
    // rayos de sol: la luz del cielo alrededor del sol se estira hacia afuera; lo que la tapa deja su sombra en el aire
    const mCielo = sh(`uniform sampler2D tA, tFondo; uniform vec2 uSolP; uniform float uAsp; varying vec2 vUv;
      void main(){ float libre = step(0.99999, texture2D(tFondo, vUv).x); vec2 d = (vUv - uSolP) * vec2(uAsp, 1.0); vec3 c = texture2D(tA, vUv).rgb;
        gl_FragColor = vec4(c * c * libre * exp(-dot(d, d) * 5.0), 1.0); }`, { tA: { value: null }, tFondo: { value: null }, uSolP: { value: new THREE.Vector2() }, uAsp: { value: 1 } });
    const mRayos = sh(`uniform sampler2D tA; uniform vec2 uSolP; uniform float uLargo; varying vec2 vUv;
      void main(){ vec2 paso = (uSolP - vUv) * uLargo / 16.0, u = vUv + paso * fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); vec3 s = vec3(0.0); float w = 1.0, t = 0.0;
        for (int i = 0; i < 16; i++) { s += texture2D(tA, clamp(u, 0.001, 0.999)).rgb * w; t += w; w *= 0.94; u += paso; } gl_FragColor = vec4(s / t, 1.0); }`, { tA: { value: null }, uSolP: mCielo.uniforms.uSolP, uLargo: { value: 0.9 } });
    const solV = new THREE.Vector3(), miraV = new THREE.Vector3();
    function extras() {
      const F = rt.escena.depthTexture, th = Math.tan(camara.fov * Math.PI / 360);
      for (const m of [mAO, mAOb]) { m.uniforms.tFondo.value = F; m.uniforms.uCerca.value.set(camara.near, camara.far); m.uniforms.uLente.value.set(th * camara.aspect, th); }
      pasada(mAO, rt.ao); mAOb.uniforms.tA.value = rt.ao.texture; mAOb.uniforms.uDir.value.set(1, 0); pasada(mAOb, rt.ao2); mAOb.uniforms.tA.value = rt.ao2.texture; mAOb.uniforms.uDir.value.set(0, 1); pasada(mAOb, rt.ao);
      const U = mFinal.uniforms, E = HP.solVisible; U.tAo.value = rt.ao.texture; U.uAo.value = 0.85; U.uRayos.value = 0;
      if (E) { // el sol tiene que estar adelante y alto; con nubes no hay rayos
        const de = camara.getWorldDirection(miraV).dot(E.dir); let f = Math.max(0, (de - 0.35) / 0.4) * E.fuerza;
        solV.copy(camara.position).addScaledVector(E.dir, 500).project(camara); f *= Math.max(0, Math.min(1, (1.5 - Math.max(Math.abs(solV.x), Math.abs(solV.y))) / 0.6));
        if (f > 0.01) { mCielo.uniforms.uSolP.value.set(solV.x * 0.5 + 0.5, solV.y * 0.5 + 0.5); mCielo.uniforms.uAsp.value = camara.aspect; mCielo.uniforms.tA.value = rt.escena.texture; mCielo.uniforms.tFondo.value = F; pasada(mCielo, rt.r1);
          mRayos.uniforms.uLargo.value = 0.9; mRayos.uniforms.tA.value = rt.r1.texture; pasada(mRayos, rt.r2); mRayos.uniforms.uLargo.value = 0.16; mRayos.uniforms.tA.value = rt.r2.texture; pasada(mRayos, rt.r1);
          U.tRayos.value = rt.r1.texture; U.uRayos.value = Math.min(1, f); U.uColorSol.value.copy(E.color); }
      }
    }
    const mCopia = sh(`uniform sampler2D tA; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tA, vUv); }`, { tA: { value: null } });
    // 3) final: suma el brillo, corrige el color, viñeta y FXAA
    const mFinal = sh(`uniform sampler2D tEscena, tB1, tB2; uniform vec2 uTexel; uniform float uBloom, uSat, uContraste, uVineta, uFxaa, uCalidez, uNoche, uNit, uAo, uRayos; uniform sampler2D tAo, tRayos; uniform vec3 uColorSol;
      varying vec2 vUv;
      vec3 fxaa(vec2 uv){
        vec3 rgbNW = texture2D(tEscena, uv + vec2(-1.0, -1.0) * uTexel).rgb, rgbNE = texture2D(tEscena, uv + vec2(1.0, -1.0) * uTexel).rgb;
        vec3 rgbSW = texture2D(tEscena, uv + vec2(-1.0, 1.0) * uTexel).rgb, rgbSE = texture2D(tEscena, uv + vec2(1.0, 1.0) * uTexel).rgb;
        vec3 rgbM = texture2D(tEscena, uv).rgb, L = vec3(0.299, 0.587, 0.114);
        float lNW = dot(rgbNW, L), lNE = dot(rgbNE, L), lSW = dot(rgbSW, L), lSE = dot(rgbSE, L), lM = dot(rgbM, L);
        float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
        if (lMax - lMin < max(0.0312, lMax * 0.125)) return rgbM;
        vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), ((lNW + lSW) - (lNE + lSE)));
        float red = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
        dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + red), -8.0, 8.0) * uTexel;
        vec3 a = 0.5 * (texture2D(tEscena, uv - dir / 6.0).rgb + texture2D(tEscena, uv + dir / 6.0).rgb);
        vec3 b = a * 0.5 + 0.25 * (texture2D(tEscena, uv - dir * 0.5).rgb + texture2D(tEscena, uv + dir * 0.5).rgb);
        float lB = dot(b, L);
        return (lB < lMin || lB > lMax) ? a : b;
      }
      void main(){
        vec3 c = uFxaa > 0.5 ? fxaa(vUv) : texture2D(tEscena, vUv).rgb;
        if (uNit > 0.0) { // nitidez: resalta el detalle fino sin pasarse del tono de los puntos vecinos
          vec3 n1 = texture2D(tEscena, vUv + vec2(uTexel.x, 0.0)).rgb, n2 = texture2D(tEscena, vUv - vec2(uTexel.x, 0.0)).rgb, n3 = texture2D(tEscena, vUv + vec2(0.0, uTexel.y)).rgb, n4 = texture2D(tEscena, vUv - vec2(0.0, uTexel.y)).rgb;
          vec3 mn = min(c, min(min(n1, n2), min(n3, n4))), mx = max(c, max(max(n1, n2), max(n3, n4)));
          c = clamp(c + (c - (n1 + n2 + n3 + n4) * 0.25) * uNit * 2.0, mix(c, mn, 0.7), mix(c, mx, 0.7));
        }
        if (uAo > 0.0) { float o = texture2D(tAo, vUv).r, cl = dot(c, vec3(0.299, 0.587, 0.114)); c *= mix(1.0, o, uAo * (1.0 - 0.6 * smoothstep(0.55, 0.95, cl))); } // (a pleno sol se nota menos)
        if (uRayos > 0.0) { vec3 r = texture2D(tRayos, vUv).rgb * uColorSol * uRayos * 0.55; c = c + r - c * r; }
        c += (texture2D(tB1, vUv).rgb * 0.55 + texture2D(tB2, vUv).rgb * 0.75) * uBloom;
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        c = mix(vec3(l), c, uSat);
        c = (c - 0.5) * uContraste + 0.5;
        c *= mix(vec3(1.0 - 0.03 * uCalidez, 1.0, 1.0 + 0.04 * uCalidez), vec3(1.0 + 0.035 * uCalidez, 1.0, 1.0 - 0.04 * uCalidez), smoothstep(0.15, 0.85, l));
        // noche de película: lo que queda en sombra se apaga y se pone azul; las luces y lo cálido conservan su color
        float frio = uNoche * (1.0 - smoothstep(0.3, 0.75, max(c.r, max(c.g, c.b)))) * (1.0 - smoothstep(0.1, 0.45, c.r - c.b));
        c = mix(c, mix(c, vec3(l), 0.55) * vec3(0.78, 0.93, 1.28), frio);
        vec2 v = vUv - 0.5; c *= 1.0 - uVineta * pow(length(v) * 1.35, 2.6);
        c += (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; // el cielo sin escalones de color
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
      }`, {
      tEscena: { value: null }, tB1: { value: null }, tB2: { value: null }, uTexel: { value: new THREE.Vector2() },
      uBloom: { value: 0.9 }, uSat: { value: 1.08 }, uContraste: { value: 1.05 }, uVineta: { value: 0.32 }, uFxaa: { value: 0 }, uCalidez: { value: 1 }, uNoche: { value: 0 },
      uNit: { value: 0 }, uAo: { value: 0 }, uRayos: { value: 0 }, tAo: { value: null }, tRayos: { value: null }, uColorSol: { value: new THREE.Color(1, 1, 1) },
    });

    function render() {
      if (nivel === 0) { renderizador.setRenderTarget(null); renderizador.render(escena, camara); return; }
      ajustar();
      renderizador.setRenderTarget(rt.escena); renderizador.render(escena, camara);
      if (nivel === 3) extras();
      // brillo a 1/4 y a 1/8
      mBrillo.uniforms.tA.value = rt.escena.texture; pasada(mBrillo, rt.a);
      mBlur.uniforms.tA.value = rt.a.texture; mBlur.uniforms.uDir.value.set(1 / rt.a.width, 0); pasada(mBlur, rt.b);
      mBlur.uniforms.tA.value = rt.b.texture; mBlur.uniforms.uDir.value.set(0, 1 / rt.a.height); pasada(mBlur, rt.a);
      mCopia.uniforms.tA.value = rt.a.texture; pasada(mCopia, rt.c);
      mBlur.uniforms.tA.value = rt.c.texture; mBlur.uniforms.uDir.value.set(1 / rt.c.width, 0); pasada(mBlur, rt.d);
      mBlur.uniforms.tA.value = rt.d.texture; mBlur.uniforms.uDir.value.set(0, 1 / rt.c.height); pasada(mBlur, rt.c);
      // de noche el brillo se nota más (faros, luna, luciérnagas): el umbral baja un poco
      const dia = HP.diaNoche ? HP.diaNoche.dia : 1;
      mBrillo.uniforms.uUmbral.value = 0.74 + 0.14 * dia;
      mFinal.uniforms.uNoche.value = (1 - dia) * 0.7; mFinal.uniforms.uCalidez.value = 1 + 1.6 * (HP.diaNoche ? HP.diaNoche.atardecer : 0);
      mFinal.uniforms.tEscena.value = rt.escena.texture; mFinal.uniforms.tB1.value = rt.a.texture; mFinal.uniforms.tB2.value = rt.c.texture;
      pasada(mFinal, null);
    }
    const api = {
      render,
      get nivel() { return nivel; },
      get nombre() { return NOMBRES[nivel]; },
      poner(n) { nivel = Math.max(0, Math.min(gl2 ? 3 : 1, n)); rt.clave = null; },
      // baja un escalón; devuelve qué cambió (o null si ya estaba apagado)
      bajar() { if (nivel === 0) return null; const antes = NOMBRES[nivel]; api.poner(nivel - 1); return antes + ' → ' + NOMBRES[nivel]; },
      uniforms: mFinal.uniforms,
    };
    return api;
  };
})();
