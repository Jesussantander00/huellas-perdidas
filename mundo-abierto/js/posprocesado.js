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
  const NOMBRES = ['apagado', 'FXAA + brillo', 'antialias ×4 + brillo'];

  HP.crearPosprocesado = function (renderizador, escena, camara, nivelInicial) {
    const gl2 = renderizador.capabilities.isWebGL2;
    let nivel = Math.max(0, Math.min(2, nivelInicial));
    if (nivel === 2 && !gl2) nivel = 1;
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
      for (const k of ['escena', 'a', 'b', 'c', 'd']) if (rt[k]) rt[k].dispose();
      rt.escena = nuevo(w, h, nivel === 2 ? true : false);
      const w4 = Math.max(1, w >> 2), h4 = Math.max(1, h >> 2), w8 = Math.max(1, w >> 3), h8 = Math.max(1, h >> 3);
      rt.a = nuevo(w4, h4); rt.b = nuevo(w4, h4); rt.c = nuevo(w8, h8); rt.d = nuevo(w8, h8);
      rt.clave = clave;
      mBrillo.uniforms.uTexel.value.set(1 / w, 1 / h);
      mFinal.uniforms.uTexel.value.set(1 / w, 1 / h);
      mFinal.uniforms.uFxaa.value = nivel === 1 ? 1 : 0;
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
    const mCopia = sh(`uniform sampler2D tA; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tA, vUv); }`, { tA: { value: null } });
    // 3) final: suma el brillo, corrige el color, viñeta y FXAA
    const mFinal = sh(`uniform sampler2D tEscena, tB1, tB2; uniform vec2 uTexel; uniform float uBloom, uSat, uContraste, uVineta, uFxaa, uCalidez;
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
        c += (texture2D(tB1, vUv).rgb * 0.55 + texture2D(tB2, vUv).rgb * 0.75) * uBloom;
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        c = mix(vec3(l), c, uSat);
        c = (c - 0.5) * uContraste + 0.5;
        c *= mix(vec3(1.0 - 0.03 * uCalidez, 1.0, 1.0 + 0.04 * uCalidez), vec3(1.0 + 0.035 * uCalidez, 1.0, 1.0 - 0.04 * uCalidez), smoothstep(0.15, 0.85, l));
        vec2 v = vUv - 0.5; c *= 1.0 - uVineta * pow(length(v) * 1.35, 2.6);
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
      }`, {
      tEscena: { value: null }, tB1: { value: null }, tB2: { value: null }, uTexel: { value: new THREE.Vector2() },
      uBloom: { value: 0.9 }, uSat: { value: 1.08 }, uContraste: { value: 1.05 }, uVineta: { value: 0.32 }, uFxaa: { value: 0 }, uCalidez: { value: 1 },
    });

    function render() {
      if (nivel === 0) { renderizador.setRenderTarget(null); renderizador.render(escena, camara); return; }
      ajustar();
      renderizador.setRenderTarget(rt.escena); renderizador.render(escena, camara);
      // brillo a 1/4 y a 1/8
      mBrillo.uniforms.tA.value = rt.escena.texture; pasada(mBrillo, rt.a);
      mBlur.uniforms.tA.value = rt.a.texture; mBlur.uniforms.uDir.value.set(1 / rt.a.width, 0); pasada(mBlur, rt.b);
      mBlur.uniforms.tA.value = rt.b.texture; mBlur.uniforms.uDir.value.set(0, 1 / rt.a.height); pasada(mBlur, rt.a);
      mCopia.uniforms.tA.value = rt.a.texture; pasada(mCopia, rt.c);
      mBlur.uniforms.tA.value = rt.c.texture; mBlur.uniforms.uDir.value.set(1 / rt.c.width, 0); pasada(mBlur, rt.d);
      mBlur.uniforms.tA.value = rt.d.texture; mBlur.uniforms.uDir.value.set(0, 1 / rt.c.height); pasada(mBlur, rt.c);
      // de noche el brillo se nota más (faros, luna, luciérnagas): el umbral baja un poco
      const dia = HP.diaNoche ? HP.diaNoche.dia : 1;
      mBrillo.uniforms.uUmbral.value = 0.62 + 0.2 * dia;
      mFinal.uniforms.tEscena.value = rt.escena.texture; mFinal.uniforms.tB1.value = rt.a.texture; mFinal.uniforms.tB2.value = rt.c.texture;
      pasada(mFinal, null);
    }
    const api = {
      render,
      get nivel() { return nivel; },
      get nombre() { return NOMBRES[nivel]; },
      poner(n) { nivel = Math.max(0, Math.min(gl2 ? 2 : 1, n)); rt.clave = null; },
      // baja un escalón; devuelve qué cambió (o null si ya estaba apagado)
      bajar() { if (nivel === 0) return null; const antes = NOMBRES[nivel]; api.poner(nivel - 1); return antes + ' → ' + NOMBRES[nivel]; },
      uniforms: mFinal.uniforms,
    };
    return api;
  };
})();
