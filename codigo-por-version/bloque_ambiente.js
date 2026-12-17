
  // ============================================================
  // v35 · Luz y ambiente realistas ("cámara de cine")
  // ============================================================
  // 1) Resplandor (bloom): el sol, los huesos y las estrellas brillan de verdad.
  // 2) Corrección de color: luces altas suaves (curva de cine), un poco más de
  //    contraste, sombras levemente frías y luces cálidas, viñeta suave.
  // 3) Luz de cielo más natural: más luz del hemisferio (cielo/suelo), menos luz "plana".
  // Se puede apagar en la pausa (🌅 Ambiente). En equipos lentos se reduce solo:
  // calidad alta = todo; media = solo color; baja = como antes.
  G.amb35 = (() => { try { return localStorage.getItem('hp_ambiente') !== 'clasico'; } catch (e) { return true; } })();
  const post35 = { listo: false, dentro: false };
  (function prepararPost35() {
    if (!THREE.EffectComposer || !THREE.RenderPass || !THREE.ShaderPass) { console.warn('Postproceso no disponible; ambiente clásico.'); return; }
    try {
      const w = window.innerWidth, h = window.innerHeight;
      const opciones = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat };
      const rt = (renderizador.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget)
        ? Object.assign(new THREE.WebGLMultisampleRenderTarget(w, h, opciones), { samples: 4 }) // conserva el antialias
        : new THREE.WebGLRenderTarget(w, h, opciones);
      const comp = new THREE.EffectComposer(renderizador, rt);
      comp.addPass(new THREE.RenderPass(escena, camara));
      let bloom = null;
      if (THREE.UnrealBloomPass) { bloom = new THREE.UnrealBloomPass(new THREE.Vector2(w, h), 0.22, 0.3, 0.96); comp.addPass(bloom); }
      const color = new THREE.ShaderPass({
        uniforms: { tDiffuse: { value: null }, mezclaCine: { value: 0.3 }, sat: { value: 1.1 }, contraste: { value: 1.0 }, tono: { value: 1.0 }, vig: { value: 0.18 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: [
          'uniform sampler2D tDiffuse; uniform float mezclaCine, sat, contraste, tono, vig; varying vec2 vUv;',
          'void main(){',
          '  vec3 c = texture2D(tDiffuse, vUv).rgb;',
          '  vec3 s = c * c * (3.0 - 2.0 * c);',                               // curva en S: sombras más hondas, luces más limpias
          '  c = mix(c, s, mezclaCine);',
          '  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));',
          '  c = mix(vec3(l), c, sat);',                                       // un poco más de color
          '  c = (c - 0.5) * contraste + 0.5;',                                // un poco más de contraste
          '  c += mix(vec3(-0.012, 0.0, 0.022), vec3(0.022, 0.010, -0.014), smoothstep(0.15, 0.85, l)) * tono;', // sombras frías, luces cálidas
          '  vec2 d = (vUv - 0.5) * vec2(1.0, 0.82);',
          '  c *= mix(1.0 - vig, 1.0, smoothstep(0.78, 0.28, length(d)));',    // viñeta suave
          '  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);',
          '}'].join('\n'),
      });
      comp.addPass(color);
      Object.assign(post35, { listo: true, comp, bloom, color });
    } catch (e) { console.warn('No se pudo preparar el ambiente realista', e); }
  })();
  function tamPost35() {
    if (!post35.listo) return;
    post35.comp.setPixelRatio(renderizador.getPixelRatio());
    post35.comp.setSize(window.innerWidth, window.innerHeight);
  }
  tamPost35();
  window.addEventListener('resize', () => setTimeout(tamPost35, 0));
  const setPixelRatioBase35 = renderizador.setPixelRatio.bind(renderizador);
  renderizador.setPixelRatio = function (r) { setPixelRatioBase35(r); setTimeout(tamPost35, 0); };
  // Todo lo que dibuja la escena del juego pasa por la "cámara de cine"
  const renderBase35 = renderizador.render.bind(renderizador);
  renderizador.render = function (s, c) {
    const calidad = (typeof CAL !== 'undefined') ? CAL.nivel : 0;
    if (!G.amb35 || !post35.listo || post35.dentro || s !== escena || c !== camara || calidad >= 3) return renderBase35(s, c);
    post35.dentro = true;
    try {
      if (post35.bloom) post35.bloom.enabled = calidad === 0 && !esTactil; // el resplandor es lo más pesado
      post35.comp.render();
    } catch (e) { post35.listo = false; console.warn('Ambiente realista desactivado', e); renderBase35(s, c); }
    post35.dentro = false;
  };
  // Luz de cielo más natural en cada nivel
  function luces35() {
    const cueva = typeof bioActual !== 'undefined' && bioActual === 'cueva';
    if (G.amb35) { luzHemisferio.intensity = cueva ? 0.6 : 0.36; luzAmbiental.intensity = cueva ? 0.2 : 0.12; }
    else { luzHemisferio.intensity = cueva ? 0.5 : 0.25; luzAmbiental.intensity = 0.25; }
  }
  const alIniciarNivelBase35 = alIniciarNivel;
  alIniciarNivel = function (esReinicio, datos, indice) { alIniciarNivelBase35(esReinicio, datos, indice); luces35(); };
  // Interruptor en la pausa para comparar
  (() => {
    const mp = document.getElementById('menu-pausa'), ref = document.getElementById('ayuda-pausa'); if (!mp) return;
    const b = document.createElement('button'); b.className = 'boton-menu-pausa opcion-pausa';
    const pintar = () => { b.textContent = '🌅 Ambiente: ' + (G.amb35 ? 'realista' : 'clásico'); };
    b.onclick = () => { G.amb35 = !G.amb35; try { localStorage.setItem('hp_ambiente', G.amb35 ? 'realista' : 'clasico'); } catch (e) {} luces35(); pintar(); };
    if (ref && ref.parentNode === mp) mp.insertBefore(b, ref); else mp.appendChild(b);
    pintar();
  })();

