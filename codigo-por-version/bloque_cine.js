
  // ============================================================
  // v50 · Imagen de cine: sombras de nubes
  // ============================================================
  // 1) Sombras de nubes: manchas suaves que cruzan el paisaje con el viento. Se hacen
  //    en el sombreado de la luz del sol (no dibujan nada extra): a cada material
  //    estándar se le baja la luz directa del sol según un "ruido" que se mueve.
  // (Se probó desenfocar el fondo con la profundidad, pero el lienzo con antialias MSAA de r128
  //  no entrega profundidad: se descartó para no perder el antialias.)
  const NUBE50 = { t: { value: 0 }, fuerza: { value: 0.3 }, escala: { value: 0.11 } };
  const PARS50 = `
    uniform float uNubeT; uniform float uNubeFuerza; uniform float uNubeEscala;
    float hash50(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float ruido50(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash50(i), hash50(i + vec2(1.0, 0.0)), f.x), mix(hash50(i + vec2(0.0, 1.0)), hash50(i + vec2(1.0, 1.0)), f.x), f.y); }
    float nube50(vec3 vp){
      // posición en el mundo a partir de la de cámara (vale en WebGL1 y 2)
      vec3 v = -vp - viewMatrix[3].xyz;
      vec3 w = vec3(dot(viewMatrix[0].xyz, v), dot(viewMatrix[1].xyz, v), dot(viewMatrix[2].xyz, v));
      vec2 q = w.xz * uNubeEscala + vec2(uNubeT * 0.018, uNubeT * 0.006);
      float n = ruido50(q) * 0.65 + ruido50(q * 2.3 + 7.1) * 0.35;
      return 1.0 - uNubeFuerza * smoothstep(0.52, 0.72, n);
    }`;
  (function parcheNubes50() {
    if (!THREE.ShaderChunk || !THREE.ShaderChunk.lights_fragment_end) return;
    THREE.ShaderChunk.lights_pars_begin = PARS50 + THREE.ShaderChunk.lights_pars_begin;
    THREE.ShaderChunk.lights_fragment_end = THREE.ShaderChunk.lights_fragment_end +
      '\n#if NUM_DIR_LIGHTS > 0\n  { float sombraNube = nube50( vViewPosition ); reflectedLight.directDiffuse *= sombraNube; reflectedLight.directSpecular *= sombraNube; }\n#endif\n';
    // todos los materiales reciben los valores (uno compartido para todos)
    const previo = THREE.Material.prototype.onBeforeCompile;
    THREE.Material.prototype.onBeforeCompile = function (sh, r) {
      sh.uniforms.uNubeT = NUBE50.t; sh.uniforms.uNubeFuerza = NUBE50.fuerza; sh.uniforms.uNubeEscala = NUBE50.escala;
      if (previo) previo.call(this, sh, r);
    };
    // los materiales con su propio onBeforeCompile (tintes de v49) también los necesitan
    const ponerUniformes = (sh) => { sh.uniforms.uNubeT = NUBE50.t; sh.uniforms.uNubeFuerza = NUBE50.fuerza; sh.uniforms.uNubeEscala = NUBE50.escala; };
    G.uniformesNube50 = ponerUniformes;
  })();
  const renderBase50 = renderizador.render;
  renderizador.render = function (s, c) {
    if (s === escena) {
      NUBE50.t.value = performance.now() / 1000;
      const bio = (typeof bioActual !== 'undefined' && bioActual) || null;
      NUBE50.fuerza.value = (G.amb35 && bio !== 'cueva') ? (bio === 'nieve' ? 0.2 : 0.3) : 0;
    }
    return renderBase50.call(this, s, c);
  };
