// ============================================================
// Mundo abierto · impacto: lo que se ve cuando algo pega
// ============================================================
// HP.crearImpacto(escena, camara) →
//   estela(base, punta, activa, dt, color): la cinta que deja la espada al pasar
//   chispas(punto, dx, dz, fuerza, color): salen del punto exacto del golpe, hacia donde va el golpe
//   polvo(x, y, z, n, vel, color, tam): tierra que se levanta (pisadas fuertes, frenadas, caídas)
//   patada(dx, dz, fuerza) y temblor(camara, k, dt): la cámara acompaña el golpe con una onda suave
// Todo sale de unas pocas mallas que ya están creadas: pegar no agrega objetos a la escena.
(function () {
  const HP = (window.HP = window.HP || {});
  HP.crearImpacto = function (escena, camara) {
    const V3 = THREE.Vector3;

    // ---------- estela ----------
    const MAX = 30, SUB = 3, N = (MAX - 1) * SUB + 1, VIDA = 0.17;
    const gE = new THREE.BufferGeometry(), pE = new Float32Array(N * 6), aE = new Float32Array(N * 4), idx = [];
    for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    gE.setIndex(idx); gE.setAttribute('position', new THREE.BufferAttribute(pE, 3)); gE.setAttribute('dato', new THREE.BufferAttribute(aE, 2)); gE.setDrawRange(0, 0);
    const mE = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uColor: { value: new THREE.Color(1, 0.97, 0.88) }, uFuerza: { value: 0.55 } },
      vertexShader: 'attribute vec2 dato; varying vec2 vD; void main(){ vD = dato; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // dato.x: qué tan nueva es (1 = recién pasó) · dato.y: 0 hacia el puño, 1 en la punta
      fragmentShader: 'uniform vec3 uColor; uniform float uFuerza; varying vec2 vD; void main(){ float filo = smoothstep(0.0, 0.85, vD.y) * (1.0 - smoothstep(0.94, 1.0, vD.y) * 0.6); float a = vD.x * vD.x * filo * uFuerza; if (a < 0.004) discard; gl_FragColor = vec4(uColor * (0.75 + 0.5 * vD.y), a); }' });
    const cinta = new THREE.Mesh(gE, mE); cinta.frustumCulled = false; cinta.visible = false; cinta.renderOrder = 5; escena.add(cinta);
    const pasos = []; // de la más vieja a la más nueva: { b, p, t }
    const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    // pasar: un momento del medio (hace cuánto fue: t). Se llama antes que estela en el mismo cuadro
    const medio = [];
    const uno = (b, p, t) => { if (pasos.length >= MAX) pasos.shift(); pasos.push({ b: b.clone().lerp(p, 0.25), p: p.clone(), t }); };
    function pasar(base, punta, t) { medio.push([base.clone(), punta.clone(), t]); }
    function estela(base, punta, activa, dt, color) {
      for (const q of pasos) q.t += dt;
      for (const m of medio) uno(...m); medio.length = 0;
      while (pasos.length && pasos[0].t > VIDA) pasos.shift();
      if (activa) {
        const u = pasos[pasos.length - 1];
        if (!u || u.p.distanceToSquared(punta) > 0.0009) uno(base, punta, 0);
        if (color) mE.uniforms.uColor.value.copy(color);
      }
      if (pasos.length < 2) { cinta.visible = false; if (!activa) pasos.length = 0; return; }
      let n = 0; const L = pasos.length;
      for (let i = 0; i < L - 1; i++) {
        const q0 = pasos[Math.max(0, i - 1)], q1 = pasos[i], q2 = pasos[i + 1], q3 = pasos[Math.min(L - 1, i + 2)];
        for (let s = 0; s < SUB + (i === L - 2 ? 1 : 0); s++) {
          const t = s / SUB, k = n * 6, v = Math.max(0, 1 - (q1.t + (q2.t - q1.t) * t) / VIDA);
          for (const [o, c] of [[0, 'b'], [3, 'p']]) for (const [j, e] of [[0, 'x'], [1, 'y'], [2, 'z']]) pE[k + o + j] = cr(q0[c][e], q1[c][e], q2[c][e], q3[c][e], t);
          aE[n * 4] = aE[n * 4 + 2] = v; aE[n * 4 + 1] = 0; aE[n * 4 + 3] = 1; n++;
        }
      }
      gE.setDrawRange(0, (n - 1) * 6); gE.attributes.position.needsUpdate = gE.attributes.dato.needsUpdate = true; cinta.visible = true;
    }

    // ---------- chispas: tiritas que vuelan, caen y rebotan ----------
    const NC = 72, pC = new Float32Array(NC * 12), cC = new Float32Array(NC * 16), iC = [];
    for (let i = 0; i < NC; i++) iC.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
    const gC = new THREE.BufferGeometry(); gC.setIndex(iC); gC.setAttribute('position', new THREE.BufferAttribute(pC, 3)); gC.setAttribute('tinte', new THREE.BufferAttribute(cC, 4));
    const mC = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec4 tinte; varying vec4 vT; void main(){ vT = tinte; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec4 vT; void main(){ gl_FragColor = vT; }' });
    const malla = new THREE.Mesh(gC, mC); malla.frustumCulled = false; malla.visible = false; malla.renderOrder = 6; escena.add(malla);
    const ch = Array.from({ length: NC }, () => ({ p: new V3(), v: new V3(), t: 1, vida: 1, r: 1, g: 1, b: 1, a: 0.012 })); let iCh = 0;
    function chispas(p, dx, dz, fuerza = 1, color = [1, 0.78, 0.35]) {
      const n = Math.round(9 + 9 * Math.min(2, fuerza));
      for (let i = 0; i < n; i++) {
        const c = ch[iCh++ % NC], ab = (Math.random() - 0.5) * 2.1, s = (2.2 + Math.random() * 4.2) * (0.75 + 0.3 * fuerza), co = Math.cos(ab), si = Math.sin(ab), claro = 0.35 + Math.random() * 0.65;
        c.p.copy(p); c.v.set((dx * co - dz * si) * s, (Math.random() - 0.15) * 3.6 * (0.8 + 0.2 * fuerza), (dx * si + dz * co) * s);
        c.t = 0; c.vida = 0.2 + Math.random() * 0.28; c.a = 0.008 + Math.random() * 0.01; c.r = color[0]; c.g = color[1] * (0.6 + 0.4 * claro) + 0.2 * claro; c.b = color[2] * claro + 0.25 * claro * claro;
      }
      destello.position.copy(p); tDest = 0.09; tamDest = 0.55 + 0.35 * Math.min(2, fuerza); destello.material.rotation = Math.random() * 6; destello.visible = true;
    }
    // destello: una estrella de luz de un par de cuadros, en el punto del golpe
    const lz = document.createElement('canvas'); lz.width = lz.height = 128;
    { const x = lz.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 62); g.addColorStop(0, 'rgba(255,250,230,1)'); g.addColorStop(0.18, 'rgba(255,225,150,.75)'); g.addColorStop(1, 'rgba(255,170,60,0)'); x.fillStyle = g; x.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 14 : i % 4 ? 40 : 62, a = i / 16 * 6.283; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } x.fill(); }
    const destello = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(lz), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); destello.visible = false; destello.renderOrder = 7; escena.add(destello);
    let tDest = 0, tamDest = 1;
    const ojo = new V3(), lado = new V3(), dir = new V3();
    function moverChispas(dt) {
      let vivas = 0;
      camara.getWorldPosition(ojo);
      for (let i = 0; i < NC; i++) {
        const c = ch[i], k = i * 12;
        if (c.t >= c.vida) { if (cC[i * 16 + 3] !== 0) for (let j = 0; j < 4; j++) cC[i * 16 + j * 4 + 3] = 0; continue; }
        c.t += dt; vivas++; c.v.y -= 11 * dt; c.v.multiplyScalar(Math.exp(-2.2 * dt)); c.p.addScaledVector(c.v, dt);
        const piso = HP.mundo.alturaEn(c.p.x, c.p.z) + 0.02; if (c.p.y < piso) { c.p.y = piso; c.v.y = Math.abs(c.v.y) * 0.35; }
        const f = 1 - c.t / c.vida, largo = 0.028; dir.copy(c.v).multiplyScalar(largo); lado.subVectors(c.p, ojo).cross(dir).normalize().multiplyScalar(c.a * (0.4 + 0.6 * f));
        for (let j = 0; j < 4; j++) { const s = j & 1 ? 1 : -1, e = j & 2 ? 1 : 0; pC[k + j * 3] = c.p.x - dir.x * e + lado.x * s; pC[k + j * 3 + 1] = c.p.y - dir.y * e + lado.y * s; pC[k + j * 3 + 2] = c.p.z - dir.z * e + lado.z * s; const q = i * 16 + j * 4; cC[q] = c.r; cC[q + 1] = c.g; cC[q + 2] = c.b; cC[q + 3] = f * (e ? 0.15 : 1); }
      }
      malla.visible = vivas > 0; if (vivas) gC.attributes.position.needsUpdate = gC.attributes.tinte.needsUpdate = true;
      if (tDest > 0) { tDest -= dt; const f = Math.max(0, tDest / 0.09); destello.scale.setScalar(tamDest * (1.25 - 0.45 * f)); destello.material.opacity = f; if (tDest <= 0) destello.visible = false; }
    }

    // ---------- polvo ----------
    const lp = document.createElement('canvas'); lp.width = lp.height = 64;
    { const x = lp.getContext('2d'); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, r = i ? 13 : 0, cx = 32 + Math.cos(a) * r, cy = 32 + Math.sin(a) * r, g = x.createRadialGradient(cx, cy, 1, cx, cy, 17); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } }
    const texP = new THREE.CanvasTexture(lp), nube = Array.from({ length: 22 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texP, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; escena.add(s); return { s, v: new V3(), t: 1, vida: 1, tam: 1, op: 0.5 }; }); let iP = 0;
    const TIERRA = 0x9c8a68;
    function polvo(x, y, z, n = 4, vel = 1.2, color = TIERRA, tam = 0.35, dx = 0, dz = 0) {
      const luz = 0.25 + 0.75 * (HP.diaNoche ? HP.diaNoche.dia : 1); // de noche el polvo no brilla
      for (let i = 0; i < n; i++) {
        const q = nube[iP++ % nube.length], a = Math.random() * 6.283, r = 0.3 + Math.random() * 0.7;
        q.s.position.set(x + Math.cos(a) * 0.12, y + 0.08, z + Math.sin(a) * 0.12); q.v.set(Math.cos(a) * r * vel + dx, 0.25 + Math.random() * 0.45, Math.sin(a) * r * vel + dz);
        q.t = 0; q.vida = 0.45 + Math.random() * 0.4; q.tam = tam * (0.7 + Math.random() * 0.6); q.op = 0.5; q.s.material.color.set(color).multiplyScalar(luz); q.s.material.rotation = a; q.s.visible = true;
      }
    }
    function moverPolvo(dt) { for (const q of nube) if (q.s.visible) { q.t += dt; const f = q.t / q.vida; if (f >= 1) { q.s.visible = false; continue; } q.s.position.addScaledVector(q.v, dt); q.v.multiplyScalar(Math.exp(-3.5 * dt)); q.s.scale.setScalar(q.tam * (0.6 + 1.7 * Math.sqrt(f))); q.s.material.opacity = q.op * (1 - f) * Math.min(1, f * 9); } }

    // ---------- cámara: una onda suave en vez de un salto al azar en cada cuadro ----------
    let tT = 0; const pat = new V3(), patV = new V3(), der = new V3(), arr = new V3();
    function patada(dx, dz, f) { patV.x += dx * f; patV.z += dz * f; patV.y -= f * 0.35; }
    function temblor(k, dt) {
      const menos = HP.menosMovimiento ? 0.2 : 1; tT += dt;
      patV.addScaledVector(pat, -260 * dt).multiplyScalar(Math.exp(-17 * dt)); pat.addScaledVector(patV, dt);
      if (pat.lengthSq() > 1e-8) camara.position.addScaledVector(pat, menos);
      if (k > 0.001) {
        const a = Math.min(0.6, k) * 0.2 * menos; der.setFromMatrixColumn(camara.matrixWorld, 0); arr.setFromMatrixColumn(camara.matrixWorld, 1);
        camara.position.addScaledVector(der, a * (Math.sin(tT * 47) * 0.6 + Math.sin(tT * 71 + 1.3) * 0.4)).addScaledVector(arr, a * (Math.sin(tT * 53 + 2.1) * 0.6 + Math.sin(tT * 83 + 0.4) * 0.4));
        camara.rotateZ(a * 0.1 * Math.sin(tT * 39 + 0.7));
      }
    }
    const api = { estela, pasar, chispas, polvo, patada, temblor, actualizar(dt) { moverChispas(dt); moverPolvo(dt); } };
    HP.impacto = api; return api;
  };
})();
