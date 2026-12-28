// ============================================================
// Mundo abierto · agua (etapa 6)
// ============================================================
// La superficie de los lagos: plana, con olas que se mueven con el viento,
// reflejo del cielo (Fresnel: casi espejo mirando de costado, transparente
// mirando hacia abajo), brillo del sol o de la luna, color según la
// profundidad, espuma en la orilla y gotas cuando llueve. Al meterte se abren
// anillos alrededor tuyo (y del vehículo) y suena el chapoteo.
// Todo en un solo shader, sin dibujar la escena dos veces.
(function () {
  const HP = window.HP = window.HP || {};

  HP.crearAgua = function (escena, entorno) {
    const M = HP.mundo, lagos = [];
    const U = {
      uT: { value: 0 }, uViento: { value: 0.3 }, uLluvia: { value: 0 }, uDia: { value: 1 },
      uSol: { value: new THREE.Vector3(0, 1, 0) }, uLuna: { value: new THREE.Vector3(0, 1, 0) },
      uColSol: { value: new THREE.Color(1, 0.95, 0.85) }, uHorizonte: { value: new THREE.Color() }, uCenit: { value: new THREE.Color() },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
      transparent: true, depthWrite: false, fog: true,
      vertexShader: `attribute float prof; varying float vProf; varying vec3 vMundo;
        #include <fog_pars_vertex>
        void main(){ vProf = prof; vec4 w = modelMatrix * vec4(position, 1.0); vMundo = w.xyz;
          vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform float uT, uViento, uLluvia, uDia; uniform vec3 uSol, uLuna, uColSol, uHorizonte, uCenit;
        varying float vProf; varying vec3 vMundo;
        #include <fog_pars_fragment>
        float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
        float olas(vec2 p){
          float a = 0.6 + uViento;
          return (n2(p * 0.35 + vec2(uT * 0.25, uT * 0.12)) * 0.6 + n2(p * 0.9 - vec2(uT * 0.4, -uT * 0.3)) * 0.3 + n2(p * 2.3 + vec2(uT * 0.9, uT * 0.7)) * 0.12) * a;
        }
        // gotas de lluvia: un anillo que se abre en cada celda, cada una a su ritmo
        float gotas(vec2 p){
          vec2 c = floor(p * 1.3), f = fract(p * 1.3) - 0.5;
          float s = hh(c), t = fract(uT * 0.9 + s * 7.0);
          vec2 o = vec2(hh(c + 3.1), hh(c + 7.7)) - 0.5;
          float d = length(f - o * 0.6);
          return sin((d - t * 0.5) * 60.0) * smoothstep(0.08, 0.0, abs(d - t * 0.5)) * (1.0 - t) * step(s, uLluvia);
        }
        void main(){
          vec2 p = vMundo.xz; float e = 0.12;
          float h0 = olas(p), hx = olas(p + vec2(e, 0.0)), hz = olas(p + vec2(0.0, e));
          vec2 g = vec2(hx - h0, hz - h0) / e * 0.18;
          if (uLluvia > 0.01) { float g0 = gotas(p); g += vec2(gotas(p + vec2(0.03, 0.0)) - g0, gotas(p + vec2(0.0, 0.03)) - g0) * 0.25; }
          vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
          vec3 V = normalize(cameraPosition - vMundo);
          float cosV = max(dot(n, V), 0.0);
          float fres = 0.02 + 0.98 * pow(1.0 - cosV, 5.0);
          vec3 R = reflect(-V, n); R.y = abs(R.y);
          vec3 cielo = mix(uHorizonte, uCenit, pow(clamp(R.y, 0.0, 1.0), 0.6));
          float brillo = pow(max(dot(R, uSol), 0.0), 350.0) * 8.0 * smoothstep(-0.05, 0.1, uSol.y) * (1.0 - uLluvia * 0.8)
                       + pow(max(dot(R, uLuna), 0.0), 500.0) * 2.0 * (1.0 - uDia);
          vec3 fondo = mix(vec3(0.07, 0.24, 0.20), vec3(0.015, 0.07, 0.10), smoothstep(0.0, 1.1, vProf)) * (0.2 + 0.8 * uDia);
          vec3 col = mix(fondo, cielo, fres) + uColSol * brillo;
          // espuma y agua clarita en la orilla
          float esp = (1.0 - smoothstep(0.0, 0.16, vProf)) * (0.55 + 0.45 * n2(p * 4.0 + uT * 0.6));
          col = mix(col, vec3(0.85, 0.9, 0.9) * (0.25 + 0.75 * uDia), esp * 0.5);
          float a = mix(0.5, 0.94, smoothstep(0.0, 0.7, vProf));
          a = max(a, fres) * smoothstep(0.0, 0.04, vProf);
          gl_FragColor = vec4(col, a);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
          #include <fog_fragment>
        }`,
    });
    Object.assign(mat.uniforms, U);

    // malla polar: anillos hacia afuera, con la profundidad de cada punto
    for (const L of M.LAGOS) {
      const nv = M.nivelLago(L), A = 25, S = 96, pos = [], prof = [], idx = [];
      for (let i = 0; i <= A; i++) for (let j = 0; j < S; j++) {
        const rr = L.r * Math.pow(i / A, 0.8), a = j / S * Math.PI * 2, x = L.x + Math.cos(a) * rr, z = L.z + Math.sin(a) * rr;
        pos.push(x - L.x, 0, z - L.z); prof.push(nv - M.alturaEn(x, z));
        if (i < A) { const k = i * S + j, k2 = i * S + (j + 1) % S; idx.push(k, k2, k + S, k2, k2 + S, k + S); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('prof', new THREE.Float32BufferAttribute(prof, 1));
      geo.setIndex(idx);
      const m = new THREE.Mesh(geo, mat); m.position.set(L.x, nv, L.z); m.renderOrder = 2;
      escena.add(m); lagos.push({ L, m, nv });
    }

    // ---------- orilla: juncos con totoras, piedras y camalotes ----------
    function azar(semilla) { let a = semilla >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v3 = new THREE.Vector3(), sc = new THREE.Vector3();
    for (const { L, nv } of lagos) {
      const r = azar(4242 + Math.round(L.x)), hojas = [], totoras = [], piedras = [], hojitas = [];
      // grupos de juncos en la orilla (algunos con los pies en el agua), salteados
      for (let k = 0; k < 34; k++) {
        const a = r() * Math.PI * 2; if (Math.sin(a * 3 + 1) > 0.55) continue; // claros para llegar al agua
        const d = L.r * (0.84 + r() * 0.2), cx = L.x + Math.cos(a) * d, cz = L.z + Math.sin(a) * d;
        for (let j = 0; j < 7; j++) {
          const x = cx + (r() - 0.5) * 1.3, z = cz + (r() - 0.5) * 1.3, alto = 0.9 + r() * 0.8;
          const y = Math.max(M.alturaEn(x, z), nv - 0.3);
          hojas.push([x, y, z, alto, (r() - 0.5) * 0.35, (r() - 0.5) * 0.35]);
          if (r() < 0.35) totoras.push([x, y + alto * 0.82, z]);
        }
      }
      for (let k = 0; k < 22; k++) {
        const a = r() * Math.PI * 2, d = L.r * (0.93 + r() * 0.25), x = L.x + Math.cos(a) * d, z = L.z + Math.sin(a) * d;
        piedras.push([x, M.alturaEn(x, z) - 0.1, z, 0.25 + r() * 0.5, r() * 6]);
      }
      for (let k = 0; k < 14; k++) {
        const a = r() * Math.PI * 2, d = L.r * (0.3 + r() * 0.45);
        hojitas.push([L.x + Math.cos(a) * d, nv + 0.015, L.z + Math.sin(a) * d, 0.25 + r() * 0.25, r() * 6]);
      }
      const geoHoja = new THREE.ConeGeometry(0.05, 1, 4); geoHoja.translate(0, 0.5, 0);
      const mHoja = new THREE.InstancedMesh(geoHoja, new THREE.MeshStandardMaterial({ color: 0x4f7a2a, roughness: 0.9 }), hojas.length);
      hojas.forEach(([x, y, z, al, rx, rz], i) => { e.set(rx, 0, rz); q.setFromEuler(e); mtx.compose(v3.set(x, y, z), q, sc.set(1, al, 1)); mHoja.setMatrixAt(i, mtx); });
      const geoTot = new THREE.CylinderGeometry(0.05, 0.05, 0.22, 6);
      const mTot = new THREE.InstancedMesh(geoTot, new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 1 }), Math.max(1, totoras.length));
      totoras.forEach(([x, y, z], i) => { mtx.compose(v3.set(x, y, z), q.identity(), sc.set(1, 1, 1)); mTot.setMatrixAt(i, mtx); });
      mTot.count = totoras.length;
      const geoPie = new THREE.DodecahedronGeometry(1, 0); geoPie.scale(1, 0.55, 0.8);
      const mPie = new THREE.InstancedMesh(geoPie, new THREE.MeshStandardMaterial({ color: 0x4a4741, roughness: 0.95, flatShading: true, envMapIntensity: 0.4 }), piedras.length);
      piedras.forEach(([x, y, z, t, g], i) => { e.set(0, g, 0); q.setFromEuler(e); mtx.compose(v3.set(x, y, z), q, sc.set(t, t, t)); mPie.setMatrixAt(i, mtx); });
      const geoCam = new THREE.CircleGeometry(1, 10, 0.4, Math.PI * 2 - 0.5); geoCam.rotateX(-Math.PI / 2);
      const mCam = new THREE.InstancedMesh(geoCam, new THREE.MeshStandardMaterial({ color: 0x3f6b2a, roughness: 0.6 }), hojitas.length);
      hojitas.forEach(([x, y, z, t, g], i) => { e.set(0, g, 0); q.setFromEuler(e); mtx.compose(v3.set(x, y, z), q, sc.set(t, 1, t)); mCam.setMatrixAt(i, mtx); });
      for (const m of [mHoja, mTot, mPie, mCam]) { m.castShadow = m !== mCam; m.receiveShadow = true; escena.add(m); }
      mCam.renderOrder = 3;
      piedras.forEach(([x, , z, t]) => { if (t > 0.5) M.colisiones.circulo(x, z, t * 0.8, t * 0.5); });
    }

    // anillos al moverse dentro del agua
    const geoAnillo = new THREE.RingGeometry(0.85, 1, 32); geoAnillo.rotateX(-Math.PI / 2);
    const anillos = Array.from({ length: 10 }, () => {
      const m = new THREE.Mesh(geoAnillo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      m.visible = false; m.renderOrder = 3; escena.add(m); return { m, t: 1 };
    });
    let iAnillo = 0;
    function anillo(x, z, y, grande) {
      const a = anillos[iAnillo++ % anillos.length];
      a.t = 0; a.grande = grande ? 2.2 : 1; a.m.position.set(x, y + 0.02, z); a.m.visible = true;
    }

    const cenitDia = new THREE.Color(0.22, 0.45, 0.8), cenitNoche = new THREE.Color(0.01, 0.02, 0.05);
    let tAnillo = 0, tChapoteo = 0;
    function actualizar(dt, t, jugador) {
      U.uT.value = t;
      const dn = HP.diaNoche, cl = HP.clima;
      U.uDia.value = dn ? dn.dia : 1;
      U.uSol.value.copy(entorno.SOL_DIR); if (dn) U.uLuna.value.copy(entorno.cielo.material.uniforms.uLuna.value);
      U.uColSol.value.copy(entorno.sol.color);
      U.uHorizonte.value.copy(entorno.HORIZONTE);
      U.uCenit.value.copy(cenitNoche).lerp(cenitDia, U.uDia.value).lerp(entorno.HORIZONTE, cl ? cl.actual.nubes * 0.6 : 0);
      U.uLluvia.value = cl ? cl.actual.lluvia : 0;
      U.uViento.value = HP.climaU ? HP.climaU.uViento.value : 0.3;
      // anillos y chapoteo: el jugador (o el vehículo) dentro del agua
      const V = HP.vehiculos && HP.vehiculos.conduciendo, p = V || jugador.pos;
      const prof = M.agua(p.x, p.z);
      const vel = V ? Math.abs(V.v) : Math.hypot(jugador.vel.x, jugador.vel.z);
      if (prof > 0.05) {
        const lago = lagos.find((l) => Math.hypot(p.x - l.L.x, p.z - l.L.z) < l.L.r);
        if (lago && (tAnillo -= dt) <= 0) { tAnillo = vel > 1 ? (V ? 0.12 : 0.35) : 1.2; anillo(p.x, p.z, lago.nv, !!V); }
        if (vel > 1 && (tChapoteo -= dt) <= 0) { tChapoteo = V ? 0.25 : (vel > 6 ? 0.3 : 0.45); HP.sonido && HP.sonido.paso && HP.sonido.paso('charco', V ? 1.4 : 1); }
      }
      for (const a of anillos) {
        if (!a.m.visible) continue;
        a.t += dt * 0.8;
        if (a.t >= 1) { a.m.visible = false; continue; }
        const s = (0.3 + a.t * 1.6) * a.grande; a.m.scale.set(s, 1, s);
        a.m.material.opacity = (1 - a.t) * 0.45 * (0.3 + 0.7 * U.uDia.value);
      }
    }
    return { actualizar, lagos, material: mat };
  };
})();
