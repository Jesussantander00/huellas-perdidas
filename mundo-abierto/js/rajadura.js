// ============================================================
// Mundo abierto · rajaduras: por donde salen los monstruos
// ============================================================
// La noche de la tormenta se abrió una grieta hacia la Hondonada, y desde entonces el aire se
// rasga en cualquier lado. Una rajadura es un tajo parado, de borde irregular y encendido, por
// el que se ve el otro lado (oscuro, con un remolino). La usan:
// · los focos y la grieta grande de cada zona de la Hondonada (quedan abiertas), y
// · los monstruos: se abre, salen caminando y se cierra detrás (HP.rajaduras.salir).
(function () {
  const HP = (window.HP = window.HP || {});
  const RUIDO = `
    float hR(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float nR(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hR(i), hR(i+vec2(1,0)), f.x), mix(hR(i+vec2(0,1)), hR(i+vec2(1,1)), f.x), f.y); }`;

  HP.crearRajaduras = function (escena, camaraTP) {
    const M = HP.mundo, uT = { value: 0 };
    const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
    const geoPiso = new THREE.CircleGeometry(1, 24); geoPiso.rotateX(-Math.PI / 2);
    const texPiso = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();

    // un tajo de `alto` metros; k: cuánto está abierto (0..1)
    function crear(color, alto) {
      const g = new THREE.Group(), u = { uT, uK: { value: 1 }, uC: { value: new THREE.Color(color) }, uS: { value: Math.random() * 50 } };
      const tajo = new THREE.Mesh(geo, new THREE.ShaderMaterial({
        uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec2 vU; uniform float uT, uK, uS; uniform vec3 uC; ${RUIDO}
          void main(){
            float y = vU.y, x = vU.x - 0.5;
            // el tajo quiebra de un lado a otro y es más ancho en el medio
            float eje = (nR(vec2(y * 5.0, uS)) - 0.5) * 0.24 + (nR(vec2(y * 17.0, uS + 9.0)) - 0.5) * 0.09;
            float panza = pow(max(sin(3.14159 * clamp(y * 0.94 + 0.05, 0.0, 1.0)), 0.0), 0.7);
            float ancho = (0.025 + 0.2 * uK) * panza * (0.8 + 0.4 * nR(vec2(y * 9.0 + uS, uT * 0.7))) * smoothstep(0.0, 0.12, uK);
            float d = abs(x - eje * (0.4 + 0.6 * uK)) - ancho;                    // < 0 = adentro
            // adentro: el otro lado, oscuro, con un remolino que sube
            vec2 q = vec2(x * 5.0, y * 4.0 - uT * 0.5);
            float hum = nR(q + nR(q * 1.7 + uT * 0.4) * 1.6) * 0.65 + nR(q * 3.1 - uT * 0.3) * 0.35;
            vec3 col = mix(uC * 0.05, uC * 0.95, smoothstep(0.42, 0.95, hum));
            float borde = exp(-abs(d) * 60.0), halo = exp(-max(d, 0.0) * 13.0);
            // rayitas que se escapan del borde
            float rayo = smoothstep(0.07, 0.0, abs(nR(vec2(x * 13.0 + uS, y * 11.0 + floor(uT * 7.0))) - 0.5)) * exp(-max(d, 0.0) * 22.0) * step(0.0, d);
            float dentro = smoothstep(0.006, -0.006, d);
            vec3 luz = uC * (halo * 0.5 + rayo * 0.5) + mix(uC, vec3(1.0), 0.65) * borde;
            float orilla = smoothstep(0.5, 0.36, abs(x)) * smoothstep(0.0, 0.05, y) * smoothstep(1.0, 0.94, y);
            float a = max(dentro * 0.97, clamp(halo * 0.45 + borde + rayo * 0.5, 0.0, 1.0)) * orilla * min(1.0, uK * 6.0);
            gl_FragColor = vec4(mix(luz, col + luz * 0.6, dentro), a);
          }` }));
      tajo.scale.set(alto * 1.05, alto, 1); g.add(tajo);
      const piso = new THREE.Mesh(geoPiso, new THREE.MeshBasicMaterial({ map: texPiso, color, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })); piso.position.y = 0.12; piso.scale.setScalar(alto * 0.9); g.add(piso);
      return { g, tajo, piso, alto, u, poner(k) { u.uK.value = k; piso.scale.setScalar(alto * (0.25 + 0.65 * k)); piso.material.opacity = 0.42 * Math.min(1, k * 2); }, color(c) { u.uC.value.set(c); piso.material.color.set(c); } };
    }

    // las que se abren y se cierran solas (pocas y reusadas: no se crean al vuelo)
    const MAX = HP.esTactil ? 4 : 6, sueltas = [];
    for (let i = 0; i < MAX; i++) { const r = crear(0x9a6bff, 1); r.g.visible = false; r.vida = 0; escena.add(r.g); sueltas.push(r); }
    function abrir(x, z, alto = 3, color = 0x9a6bff, dura = 2.6) {
      let r = sueltas.find((o) => !o.g.visible) || sueltas.reduce((a, b) => (a.t / a.dura > b.t / b.dura ? a : b));
      r.alto = alto; r.tajo.scale.set(alto * 1.05, alto, 1); r.t = 0; r.dura = dura; r.u.uS.value = Math.random() * 50; r.color(color);
      r.x = x; r.z = z; r.g.position.set(x, M.alturaEn(x, z) - 0.05, z); r.g.rotation.y = camaraTP.yaw; r.poner(0.02); r.g.visible = true;
      return r;
    }

    // el monstruo sale caminando de (gx, gz) hasta donde está ahora; `demora`: cuándo empieza a salir
    const DURA = 1.15;
    function salir(e, gx, gz, demora = 0.55) {
      const tx = e.x, tz = e.z, d = Math.hypot(tx - gx, tz - gz) || 1;
      e.sale = { gx, gz, tx, tz, dura: DURA * Math.max(1, d / 3) }; e.t = -demora; e.estado = 'aparece';
      e.h = Math.atan2(tx - gx, tz - gz); e.x = gx; e.z = gz; e.g.visible = false;
      return e;
    }
    // abre una rajadura propia y saca por ella a los monstruos de la lista, de a uno
    function sacar(lista, x, z, color, alto) {
      const h = alto || Math.max(2.6, ...lista.map((e) => e.T.alto * 1.45 + (e.T.vuela || 0)));
      lista.forEach((e, i) => salir(e, x, z, 0.55 + i * 0.75));
      return abrir(x, z, h, color, 0.55 + lista.length * 0.75 + DURA + 0.5);
    }
    function actualizar(dt, t) {
      uT.value = t;
      for (const r of sueltas) {
        if (!r.g.visible) continue;
        r.t += dt;
        if (r.t >= r.dura) { r.g.visible = false; continue; }
        const k = Math.min(1, r.t / 0.5, (r.dura - r.t) / 0.45); r.poner(Math.max(0.02, k * k * (3 - 2 * k)));
        r.g.rotation.y = camaraTP.yaw;
      }
    }
    return (HP.rajaduras = { crear, abrir, salir, sacar, actualizar, sueltas });
  };
})();
