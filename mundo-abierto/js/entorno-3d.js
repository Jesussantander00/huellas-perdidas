// ============================================================
// Mundo abierto · entorno: cielo, sol, luz de ambiente y niebla
// ============================================================
// (La vegetación, las rocas y las construcciones se suman acá en los pasos 4 y 5.)
(function () {
  const HP = window.HP = window.HP || {};

  const SOL_DIR = new THREE.Vector3(-0.55, 0.62, -0.56).normalize(); // sol de media tarde, hacia el noroeste
  const HORIZONTE = new THREE.Color(0xc9dbe6);

  function crearCielo() {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uSol: { value: SOL_DIR }, uTiempo: { value: 0 }, uHorizonte: { value: HORIZONTE } },
      vertexShader: `varying vec3 vDir;
        void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
      fragmentShader: `varying vec3 vDir; uniform vec3 uSol, uHorizonte; uniform float uTiempo;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * n(p); p *= 2.07; a *= 0.5; } return s; }
        void main(){
          vec3 d = normalize(vDir);
          float alt = max(d.y, 0.0);
          vec3 cenit = vec3(0.22, 0.45, 0.80);
          vec3 col = mix(uHorizonte, cenit, pow(alt, 0.55));
          float s = max(dot(d, uSol), 0.0);
          col += vec3(1.0, 0.85, 0.6) * (pow(s, 8.0) * 0.35 + pow(s, 64.0) * 0.6);   // halo del sol
          col += vec3(1.0, 0.95, 0.85) * smoothstep(0.9993, 0.9997, s) * 3.0;      // disco
          // nubes: capa plana a lo lejos, más finas cerca del horizonte
          if (d.y > 0.0) {
            vec2 uv = d.xz / (d.y + 0.08) * 1.6 + vec2(uTiempo * 0.004, uTiempo * 0.0015);
            float c = smoothstep(0.48, 0.78, fbm(uv));
            vec3 colNube = mix(vec3(0.78, 0.80, 0.84), vec3(1.0, 0.97, 0.92), smoothstep(0.5, 0.9, fbm(uv + uSol.xz * 0.08)));
            colNube += vec3(1.0, 0.8, 0.55) * pow(s, 6.0) * 0.5;
            col = mix(col, colNube, c * smoothstep(0.0, 0.18, d.y) * 0.9);
          }
          col = mix(col, uHorizonte * 0.92, smoothstep(0.02, -0.12, d.y)); // bajo el horizonte = bruma
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), mat);
    m.frustumCulled = false; m.renderOrder = -1;
    return m;
  }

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
        hemi.intensity = 0.12;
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
      sol.position.copy(tmp).addScaledVector(SOL_DIR, 150);
    }
    return { sol, hemi, cielo, seguir, SOL_DIR };
  };
})();
