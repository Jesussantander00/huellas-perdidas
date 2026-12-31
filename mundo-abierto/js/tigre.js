// ============================================================
// Mundo abierto · Brasa, el tigre (plan del juego, fase 2)
// ============================================================
// · Modelo: el lobo de Quaternius (CC0) pintado de tigre: naranja con rayas negras (hechas en la
//   tarjeta de video, siguen al cuerpo al moverse), pecho y panza crema, orejas más chicas, cabeza más grande.
// · Crece en 3 etapas (cachorro → joven → adulto) con los monstruos que derrotan juntos.
// · Te sigue (al paso o al galope); si quedás lejos (manejando, portales) aparece a tu lado.
// · Pelea con vos: ataca al enemigo fijado o al que se te acerca.
// · Rugido (R caminando / 🐯): aturde a los monstruos cercanos. Rastreo (H / 🐾, desde joven): huellas que
//   brillan en el piso hacia el objetivo o el monstruo más cercano. Montarlo (adulto, E): corre, salta y da zarpazos.
(function () {
  const HP = (window.HP = window.HP || {});

  HP.crearTigre = function (escena, jugador, camaraTP, combate) {
    const M = HP.mundo, D = HP.guardado.datos, V3 = THREE.Vector3;
    const T = (D.tigre = D.tigre || { etapa: 1, exp: 0 });
    const q = new URLSearchParams(location.search);
    if (q.get('tigre')) T.etapa = Math.max(1, Math.min(3, +q.get('tigre') || 1));
    const ETAPAS = {
      1: { nombre: 'cachorro', escala: 0.2, vel: 8, dano: 0.5, rugido: 5, alcance: 1.1, expSig: 12 },
      2: { nombre: 'joven', escala: 0.3, vel: 9.5, dano: 1, rugido: 7, alcance: 1.4, expSig: 35 },
      3: { nombre: 'adulto', escala: 0.44, vel: 11, dano: 1.5, rugido: 9, alcance: 1.9, expSig: Infinity },
    };
    const E_ = () => ETAPAS[T.etapa];

    // ---------- sonidos ----------
    const S = HP.sonido;
    function rugidoSonido(fuerza) {
      const c = S && S.contexto && S.contexto(); if (!c || c.state !== 'running') return;
      const t = c.currentTime, o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; o.frequency.setValueAtTime(130 - fuerza * 30, t); o.frequency.exponentialRampToValueAtTime(70 - fuerza * 15, t + 1.0);
      o2.frequency.setValueAtTime(67, t); o2.frequency.exponentialRampToValueAtTime(40, t + 1.0);
      f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(260, t + 1.0); f.Q.value = 4;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.28 * (0.6 + fuerza * 0.4), t + 0.08); g.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 28; lg.gain.value = 35; lfo.connect(lg).connect(o.frequency); // la vibración del rugido
      o.connect(f); o2.connect(f); f.connect(g).connect(S.salida()); o.start(t); o2.start(t); lfo.start(t); o.stop(t + 1.2); o2.stop(t + 1.2); lfo.stop(t + 1.2);
    }
    function olfateo() {
      const c = S && S.contexto && S.contexto(); if (!c || c.state !== 'running') return;
      for (let i = 0; i < 3; i++) { const t = c.currentTime + i * 0.16, n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * 0.1, c.sampleRate), d = b.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1; n.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2500; const g = c.createGain(); g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1); n.connect(f).connect(g).connect(S.salida()); n.start(t); }
    }

    // ---------- el cuerpo ----------
    const B = { x: jugador.pos.x - 2, z: jugador.pos.z - 2, y: 0, h: 0, vel: 0, vy: 0, estado: 'sigue', t: 0, objetivo: null, tAtaque: 0, tRugido: 0, tRastreo: 0, montado: false, oculto: false,
      g: new THREE.Group(), modelo: null, mixer: null, acc: {}, actual: null, huesos: {}, listo: false, posV: new V3(), velV: new V3(), escalaVista: E_().escala };
    B.y = M.alturaEn(B.x, B.z); B.g.position.set(B.x, B.y, B.z); escena.add(B.g);
    const matsRayas = [];
    // pieles: el color del pelo, de las rayas y de la panza (se ganan en las grietas sin fin)
    const uPiel = { uRaya: { value: new V3(0.06, 0.045, 0.035) }, uPanza: { value: new V3(0.88, 0.8, 0.64) } }; let pelo = 0xb8622a;
    function ponerPiel(q) { pelo = q.pelo; uPiel.uRaya.value.set(...q.raya); uPiel.uPanza.value.set(...q.panza); for (const c of matsRayas) c.color.setHex(pelo).convertSRGBToLinear(); }
    function pintarTigre(m) {
      m.traverse((n) => {
        if (!n.isMesh) return; n.castShadow = true; n.frustumCulled = false; if (HP.suavizar) HP.suavizar(n.geometry);
        n.material = (Array.isArray(n.material) ? n.material : [n.material]).map((mt) => {
          const c = mt.clone(); c.metalness = 0; c.roughness = 0.85;
          // todo el pelaje naranja con rayas; la panza, las patas por abajo y el hocico, crema (en el shader)
          if (mt.name === 'Main' || mt.name === 'Main_Light') { c.color.setHex(pelo).convertSRGBToLinear(); rayas(c, n.geometry); }
          else if (mt.name === 'Nose') c.color.setHex(0x3a2420).convertSRGBToLinear();
          if (HP.velar) HP.velar(c);
          return c;
        });
        if (n.material.length === 1) n.material = n.material[0];
      });
    }
    // rayas en la tarjeta de video, con la posición del modelo en reposo (así se mueven con la piel).
    // El largo del cuerpo es el eje más largo de la malla; "arriba" es el del medio (el más corto es el ancho).
    function rayas(mat, geo) {
      geo.computeBoundingBox(); const bb = geo.boundingBox.clone(), tam = new V3();
      if (geo.attributes.position.normalized) { bb.min.divideScalar(32767); bb.max.divideScalar(32767); } // el modelo viene comprimido: en el dibujo los puntos van de -1 a 1 (sin esto no salían las rayas)
      bb.getSize(tam);
      const ejes = [['x', tam.x], ['y', tam.y], ['z', tam.z]].sort((a, b) => b[1] - a[1]);
      const vec = (k) => new V3(k === 'x' ? 1 : 0, k === 'y' ? 1 : 0, k === 'z' ? 1 : 0);
      const L = ejes[0][0], A = ejes[1][0];
      const uni = { uLargo: vec(L), uArriba: vec(A), uLMin: bb.min[L], uLRango: tam[L], uAMin: bb.min[A], uARango: tam[A] };
      mat.onBeforeCompile = (sh) => {
        for (const [k, v] of Object.entries(uni)) sh.uniforms[k] = { value: v }; Object.assign(sh.uniforms, uPiel);
        sh.vertexShader = 'varying vec3 vPosTigre;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vPosTigre = position;');
        sh.fragmentShader = 'varying vec3 vPosTigre;\nuniform vec3 uLargo; uniform vec3 uArriba; uniform float uLMin; uniform float uLRango; uniform float uAMin; uniform float uARango; uniform vec3 uRaya; uniform vec3 uPanza;\n' + sh.fragmentShader.replace('#include <color_fragment>',
          '#include <color_fragment>\n' +
          '  float l = (dot(vPosTigre, uLargo) - uLMin) / uLRango;   // 0 = una punta, 1 = la otra\n' +
          '  float a = (dot(vPosTigre, uArriba) - uAMin) / uARango;  // 0 = patas, 1 = lomo\n' +
          '  // rayas que cruzan el cuerpo, onduladas y de grosor variable\n' +
          '  float s = sin(l * 82.0 + sin(a * 9.0) * 1.3 + sin(l * 23.0) * 1.1);\n' +
          '  float raya = smoothstep(0.55, 0.78, s) * smoothstep(0.38, 0.55, a);\n' +
          '  // panza, patas por abajo y hocico: crema\n' +
          '  float crema = 1.0 - smoothstep(0.30, 0.42, a);\n' +
          '  crema = max(crema, (1.0 - smoothstep(0.05, 0.1, min(l, 1.0 - l))) * smoothstep(0.35, 0.5, a) * (1.0 - smoothstep(0.62, 0.72, a)));\n' +
          '  diffuseColor.rgb = mix(diffuseColor.rgb, uPanza, crema);\n' +
          '  diffuseColor.rgb = mix(diffuseColor.rgb, uRaya, raya * (1.0 - crema));');
      };
      mat.customProgramCacheKey = () => 'rayas-tigre';
      matsRayas.push(mat);
    }
    const url = HP.MONSTRUOS_GLB && HP.MONSTRUOS_GLB.tigre;
    if (url) HP.cargarGLB(null, url).then((gltf) => {
      const m = gltf.scene; B.modelo = m; pintarTigre(m);
      m.traverse((n) => { if (n.isBone) B.huesos[n.name] = n; });
      B.base = m.scale.x; m.scale.setScalar(B.base * B.escalaVista);
      B.g.add(m); B.mixer = new THREE.AnimationMixer(m);
      for (const clip of gltf.animations) { const k = clip.name.split('|').pop(); if (!B.acc[k]) B.acc[k] = B.mixer.clipAction(clip); }
      for (const k of ['Attack', 'Jump_ToIdle', 'Gallop_Jump', 'Eating', 'Death']) if (B.acc[k]) { B.acc[k].setLoop(THREE.LoopOnce); B.acc[k].clampWhenFinished = true; }
      jugar('Idle'); B.listo = true;
    }).catch((e) => console.warn('[tigre] sin modelo', e));
    function jugar(nombre, fundido = 0.2, desde0 = false) {
      if (!B.mixer || !B.acc[nombre]) return;
      if (B.actual === nombre && !desde0) return;
      const a = B.acc[nombre]; a.reset().play();
      if (B.actual && B.acc[B.actual]) a.crossFadeFrom(B.acc[B.actual], fundido, false);
      B.actual = nombre;
    }
    // retoques de tigre encima de la animación: orejas chicas, cabeza grande, cola fina
    function retocar() {
      const H = B.huesos;
      for (const k of ['Ear1.L', 'Ear1.R']) if (H[k]) H[k].scale.setScalar(0.55);
      if (H.Head) H.Head.scale.setScalar(1.18);
      if (H.Tail1) H.Tail1.scale.set(0.8, 1, 0.8);
      if (H.Torso2) H.Torso2.scale.set(1.12, 1, 1.12);
    }

    // ---------- humo al aparecer ----------
    function puf() { if (combate && combate.particulas) combate.particulas(10, 'humo', B.x, B.y + 0.4, B.z, 1.8); }

    // ---------- crecer ----------
    function ganarExp(n = 1) {
      T.exp += n;
      const E = E_();
      if (T.etapa < 3 && T.exp >= E.expSig && T.etapa < (HP.topeTigre || 3)) { // la historia pone el tope: se lo monta recién después de las islas
        T.etapa++; HP.guardado.guardar();
        puf(); const N = E_();
        const txt = N.nombre === 'joven' ? '¡Brasa creció! Ya es un tigre joven' + (T.rastreo === false ? '.' : ' y rastrea huellas (H / 🐾).') : '¡Brasa es adulto! Ya lo podés montar (E)';
        if (HP.misiones) HP.misiones.mensaje(txt);
        rugidoSonido(1);
      }
    }

    // ---------- rugido ----------
    function rugir() {
      if (T.rugido === false) { if (HP.misiones) HP.misiones.mensaje('Brasa todavía no aprendió a rugir.'); return false; }
      if (B.tRugido > 0 || !B.listo || B.oculto) { if (B.tRugido > 0 && HP.misiones) HP.misiones.mensaje('Brasa está tomando aire… (' + Math.ceil(B.tRugido) + ' s)'); return false; }
      B.tRugido = 8; B.estado = 'rugir'; B.t = 0; jugar('Attack', 0.1, true); rugidoSonido(T.etapa / 3);
      const r = E_().rugido; let n = 0;
      for (const e of combate.enemigos) { if (e.estado === 'muere') continue; if (Math.hypot(e.x - B.x, e.z - B.z) < r) { combate.aturdir(e, 1.4); n++; } }
      onda(r); if (combate.J) combate.J.sacudon = Math.max(combate.J.sacudon, 0.2);
      return n;
    }
    // onda del rugido: un aro que se agranda
    const matOnda = new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
    const ondas = [];
    function onda(r) { const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48), matOnda.clone()); m.rotation.x = -Math.PI / 2; m.position.set(B.x, B.y + 0.3, B.z); escena.add(m); ondas.push({ m, t: 0, r }); }

    function moverOndas(dt) { for (let i = ondas.length - 1; i >= 0; i--) { const o = ondas[i]; o.t += dt; const k = o.t / 0.6; o.m.scale.setScalar(0.5 + k * o.r); o.m.material.opacity = 0.6 * (1 - k); if (k >= 1) { escena.remove(o.m); ondas.splice(i, 1); } } }

    // ---------- rastreo: huellas que brillan ----------
    const lzH = document.createElement('canvas'); lzH.width = lzH.height = 64;
    { const x = lzH.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(32, 40, 12, 10, 0, 0, 7); x.fill(); for (const [a, b] of [[17, 22], [27, 14], [38, 14], [48, 22]]) { x.beginPath(); x.ellipse(a, b, 5, 6.5, 0, 0, 7); x.fill(); } }
    const geoH = new THREE.PlaneGeometry(0.3, 0.3); geoH.rotateX(-Math.PI / 2);
    const matH = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lzH), color: 0x7ff0ff, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    const MAXH = 80, huellas = new THREE.InstancedMesh(geoH, matH, MAXH); huellas.count = 0; huellas.frustumCulled = false; huellas.renderOrder = 3; escena.add(huellas);
    let tHuellas = 0, destinoRastreo = null;
    function rastrear() {
      if (T.etapa < 2 || T.rastreo === false) { if (HP.misiones) HP.misiones.mensaje('Brasa todavía no aprendió a rastrear.'); return null; }
      if (B.tRastreo > 0 || B.oculto) return null;
      // qué rastrear: el monstruo más cercano (hasta 150 m), si no el objetivo del GPS o de la historia
      let dest = null, dm = 150;
      for (const e of combate.enemigos) { if (e.estado === 'muere') continue; const d = Math.hypot(e.x - jugador.pos.x, e.z - jugador.pos.z); if (d < dm) { dm = d; dest = { x: e.x, z: e.z, que: 'un monstruo' }; } }
      if (!dest && HP.gps && HP.gps.objetivo) { const o = HP.gps.objetivo(); if (o) dest = { x: o.x, z: o.z, que: o.nombre }; }
      if (!dest) { if (HP.misiones) HP.misiones.mensaje('Brasa no encuentra ningún rastro cerca.'); return null; }
      B.tRastreo = 4; B.estado = 'olfatea'; B.t = 0; jugar('Eating', 0.15, true); olfateo();
      destinoRastreo = dest;
      // las huellas: del jugador hacia el destino (por las calles si el GPS sabe el camino), hasta 70 m
      const ruta = HP.gps && HP.gps.rutaPorCalles ? HP.gps.rutaPorCalles(jugador.pos.x, jugador.pos.z, dest.x, dest.z) : [[jugador.pos.x, jugador.pos.z], [dest.x, dest.z]];
      const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), ee = new THREE.Euler(), vv = new V3(), ss = new V3(1, 1, 1);
      let n = 0, rec = 0;
      for (let i = 0; i < ruta.length - 1 && n < MAXH && rec < 70; i++) {
        const [x0, z0] = ruta[i], [x1, z1] = ruta[i + 1], L = Math.hypot(x1 - x0, z1 - z0), g = Math.atan2(x1 - x0, z1 - z0);
        for (let s = i === 0 ? 1.5 : 0; s < L && n < MAXH && rec + s < 70; s += 0.85) {
          const lado = (n % 2 ? 1 : -1) * 0.16, x = x0 + (x1 - x0) * s / L + Math.cos(g) * lado, z = z0 + (z1 - z0) * s / L - Math.sin(g) * lado;
          ee.set(0, g, 0); qq.setFromEuler(ee); m4.compose(vv.set(x, M.alturaEn(x, z) + 0.05 + (M.enManzana && M.enManzana(x, z) ? 0.15 : 0), z), qq, ss); huellas.setMatrixAt(n++, m4);
        }
        rec += L;
      }
      huellas.count = n; huellas.instanceMatrix.needsUpdate = true; tHuellas = 14;
      if (HP.misiones) HP.misiones.mensaje('🐾 Brasa encontró el rastro de ' + dest.que + '.');
      return dest;
    }

    // ---------- montar (adulto) ----------
    const camObj = { pos: B.posV, vel: B.velV, get rumbo() { return B.h; }, alto: 1.9, dist: 7, relativo: true };
    function montar() {
      if (T.etapa < 3 || B.montado || B.oculto || !B.listo) return false;
      B.montado = true; B.estado = 'montado'; B.vel = 0;
      const alto = 0.95 * (B.escalaVista / ETAPAS[3].escala);
      jugador.montar(B.g, new V3(0, alto, -0.1), true); jugador.objeto.rotation.set(0, 0, 0);
      camaraTP.seguir(camObj);
      if (HP.misiones) HP.misiones.mensaje(HP.esTactil ? 'Arriba de Brasa · palanca: correr · ⤒ saltar · ⚔️ zarpazo · ✋ bajar' : 'Arriba de Brasa · WASD: correr · Shift: galope · Espacio: saltar · clic/J: zarpazo · E: bajar');
      return true;
    }
    // el asiento sigue al lomo de Brasa (sube y baja con el galope); el chico va sentado, con los pies
    // a los costados, así que su origen queda un poco más abajo que el lomo
    const vAs = new V3();
    function acomodarJinete() {
      const lomo = B.huesos.Torso || B.huesos.Torso2; if (!lomo) return;
      lomo.getWorldPosition(vAs); B.g.worldToLocal(vAs);
      const k = B.escalaVista / ETAPAS[3].escala;
      jugador.objeto.position.set(0, vAs.y + 0.16 * k - 0.62, vAs.z - 0.05);
    }
    function bajar() {
      if (!B.montado) return false;
      B.montado = false; B.estado = 'sigue'; B.vel = 0;
      const lx = Math.cos(B.h), lz = -Math.sin(B.h);
      jugador.desmontar(B.x + lx * 1.4, B.z + lz * 1.4, B.h); camaraTP.seguir(null);
      return true;
    }
    function zarpazo() {
      if (!B.montado || B.estado === 'zarpa') return;
      B.zarpa = 0.5; jugar('Attack', 0.08, true);
      for (const e of combate.enemigos) {
        if (e.estado === 'muere') continue;
        const dx = e.x - B.x, dz = e.z - B.z, d = Math.hypot(dx, dz); let da = Math.atan2(dx, dz) - B.h; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
        if (d < 2.8 + e.T.radio && da < 1.3) combate.danar(e, E_().dano * 1.5 * (HP.fuerzaBrasa || 1), dx / (d || 1), dz / (d || 1), 6);
      }
    }
    HP.puntos.push({ extra: true, get x() { return B.x; }, get z() { return B.z; }, r: 1.8, aviso: 'Montar a Brasa 🐯', activo: () => T.etapa >= 3 && !B.montado && !B.oculto && B.listo && Math.hypot(jugador.vel.x, jugador.vel.z) < 1.5 && !(HP.vehiculos && HP.vehiculos.conduciendo), al: montar }); // solo quieto o despacio (si no, el cartel aparece todo el tiempo)
    HP.puntos.push({ extra: true, get x() { return B.montado ? B.x : 1e9; }, get z() { return B.montado ? B.z : 1e9; }, r: 6, aviso: 'Bajar de Brasa', activo: () => B.montado, al: bajar });
    // pose del chico arriba del tigre: sentado
    const qW = new THREE.Quaternion(), qP = new THREE.Quaternion(), qR = new THREE.Quaternion(), R = new V3();
    function rotW(b, eje, ang) { if (!b || !b.parent) return; b.getWorldQuaternion(qW); b.parent.getWorldQuaternion(qP); qR.setFromAxisAngle(eje, ang); qW.premultiply(qR); b.quaternion.copy(qP.invert().multiply(qW)); b.updateMatrixWorld(true); }
    const poseMoto = jugador.poseMontado; // (en la moto manda vehiculos.js)
    jugador.poseMontado = (N, dt) => {
      if (!B.montado) return poseMoto && poseMoto(N, dt);
      if (!N || !N.huesos) return;
      const H = N.huesos; R.set(-Math.cos(B.h), 0, Math.sin(B.h));
      rotW(H.LeftUpLeg, R, 1.3); rotW(H.RightUpLeg, R, 1.3); rotW(H.LeftLeg, R, -1.4); rotW(H.RightLeg, R, -1.4);
      const Fz = new V3(Math.sin(B.h), 0, Math.cos(B.h)); rotW(H.LeftUpLeg, Fz, -0.35); rotW(H.RightUpLeg, Fz, 0.35);
      rotW(H.Spine1, R, -0.25); rotW(H.RightArm, R, 0.8); rotW(H.LeftArm, R, 0.8);
    };

    // ---------- botones del celular ----------
    const css = document.createElement('style');
    css.textContent = `#bp-rugir{position:fixed;right:200px;bottom:176px;width:46px;height:46px;font-size:20px!important}
      #b-rastrear{position:fixed;top:156px;right:12px;width:48px;height:48px;border-radius:50%;border:2px solid rgba(255,255,255,.55);background:rgba(20,24,20,.45);color:#fff;font-size:20px;z-index:6;display:none}
      body.tactil.tigre-rastrea #b-rastrear{display:block} body.sin-rugido #bp-rugir,body.sin-palo #botones-pelea{display:none!important}`;
    document.head.appendChild(css);
    const bp = document.getElementById('botones-pelea');
    if (bp) { const b = document.createElement('button'); b.id = 'bp-rugir'; b.ariaLabel = 'Rugido de Brasa'; b.textContent = '🐯'; bp.appendChild(b); b.addEventListener('touchstart', (e) => { e.preventDefault(); rugir(); }, { passive: false }); }
    const br = document.createElement('button'); br.id = 'b-rastrear'; br.className = 'b-hud'; br.ariaLabel = 'Rastrear con Brasa'; br.textContent = '🐾'; document.body.appendChild(br);
    br.addEventListener('click', () => rastrear());
    addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const maneja = HP.vehiculos && HP.vehiculos.conduciendo;
      if (e.code === 'KeyR' && !maneja) rugir();
      if (e.code === 'KeyH' && !maneja) rastrear();
    });

    // =====================================================================
    // cada cuadro
    // =====================================================================
    const v1 = new V3();
    let tElegir = 0;
    function actualizar(dt, E) {
      B.t += dt; B.tAtaque -= dt; B.tRugido = Math.max(0, B.tRugido - dt); B.tRastreo = Math.max(0, B.tRastreo - dt);
      document.body.classList.toggle('tigre-rastrea', T.etapa >= 2 && T.rastreo !== false && !(HP.vehiculos && HP.vehiculos.conduciendo)); document.body.classList.toggle('sin-rugido', T.rugido === false);
      // tamaño según la etapa (crece de a poco)
      const esc = E_().escala; if (Math.abs(B.escalaVista - esc) > 0.001) { B.escalaVista += (esc - B.escalaVista) * Math.min(1, dt * 2); if (B.modelo) B.modelo.scale.setScalar(B.base * B.escalaVista); }
      // la historia lo tiene en una escena: quieto en un lugar, o todavía no apareció
      if (api.escena) {
        const s = api.escena; B.oculto = true; B.g.visible = s.ver; if (!s.ver) return;
        B.x = s.x; B.z = s.z; B.h = s.h; B.y = M.alturaEn(s.x, s.z); B.g.position.set(B.x, B.y, B.z); B.g.rotation.y = B.h; jugar(s.anim); if (B.mixer) { B.mixer.update(dt); retocar(); } moverOndas(dt); return;
      }
      const maneja = HP.vehiculos && HP.vehiculos.conduciendo;
      // manejando: Brasa va "en la caja" (no se ve) y aparece al bajar
      if (maneja && !B.oculto) { B.oculto = true; B.g.visible = false; }
      if (!maneja && B.oculto && !jugador.montado) { B.oculto = false; B.g.visible = true; B.x = jugador.pos.x - Math.sin(jugador.rumbo) * 2; B.z = jugador.pos.z - Math.cos(jugador.rumbo) * 2; puf(); }
      if (B.oculto) return;
      let mover = 0, girarA = null;
      const p = jugador.pos, dJ = Math.hypot(p.x - B.x, p.z - B.z);
      if (B.montado) {
        // montado: lo manejás vos (relativo a la cámara)
        const y = camaraTP.yawMov, s = Math.sin(y), c = Math.cos(y), dx = E.mx * c + E.mz * s, dz = -E.mx * s + E.mz * c, f = Math.min(1, Math.hypot(dx, dz));
        const vObj = f * (E.correr ? E_().vel * 1.3 : E_().vel * 0.75);
        if (f > 0.1) girarA = Math.atan2(dx, dz);
        B.vel += (vObj - B.vel) * Math.min(1, dt * 3);
        mover = B.vel;
        if (E.saltar && B.y <= M.alturaEn(B.x, B.z) + 0.05) { B.vy = 7.5; jugar('Gallop_Jump', 0.1, true); }
        E.saltar = false;
        if (B.zarpa > 0) B.zarpa -= dt;
        else jugar(B.vel > 6 ? 'Gallop' : B.vel > 0.4 ? 'Walk' : 'Idle');
      } else {
        // ¿con quién pelear? el fijado, o el que se acerca a vos
        if ((tElegir -= dt) <= 0) {
          tElegir = 0.3; B.objetivo = null;
          const fij = combate.J && combate.J.fijado;
          if (fij && !fij.quitado && fij.estado !== 'muere') B.objetivo = fij;
          else { let dm = 9; for (const e of combate.enemigos) { if (e.estado === 'muere' || e.estado === 'aparece' || e.estado === 'quieto' || e.estado === 'vuelve') continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < dm) { dm = d; B.objetivo = e; } } }
        }
        const o = B.objetivo && !B.objetivo.quitado && B.objetivo.estado !== 'muere' ? B.objetivo : null;
        if (dJ > 45 && !o) { B.x = p.x - Math.sin(jugador.rumbo) * 2.5; B.z = p.z - Math.cos(jugador.rumbo) * 2.5; puf(); }
        if (B.estado === 'rugir' || B.estado === 'olfatea') { if (B.t > (B.estado === 'rugir' ? 1.0 : 1.1)) B.estado = 'sigue'; if (o) girarA = Math.atan2(o.x - B.x, o.z - B.z); }
        else if (B.estado === 'ataca') {
          if (B.t > 0.28 && !B.pego && o) { B.pego = true; const dx = o.x - B.x, dz = o.z - B.z, d = Math.hypot(dx, dz) || 1; if (d < E_().alcance + o.T.radio + 0.6) combate.danar(o, E_().dano * (HP.fuerzaBrasa || 1), dx / d, dz / d, 2.5); }
          if (B.t > 0.7) B.estado = 'sigue';
        } else if (o) {
          // pelear: correr hasta el enemigo y atacar
          const dx = o.x - B.x, dz = o.z - B.z, d = Math.hypot(dx, dz); girarA = Math.atan2(dx, dz);
          if (d > E_().alcance + o.T.radio) { mover = Math.min(E_().vel, 2 + d * 2); jugar(mover > 5 ? 'Gallop' : 'Walk'); }
          else if (B.tAtaque <= 0) { B.estado = 'ataca'; B.t = 0; B.pego = false; B.tAtaque = 1.3; jugar('Attack', 0.08, true); }
          else jugar('Idle');
        } else {
          // seguirte: atrás y al costado
          const r = jugador.rumbo, sx = p.x - Math.sin(r) * 2.2 + Math.cos(r) * 1.3, sz = p.z - Math.cos(r) * 2.2 - Math.sin(r) * 1.3;
          const dx = sx - B.x, dz = sz - B.z, d = Math.hypot(dx, dz);
          if (d > 0.8) { girarA = Math.atan2(dx, dz); mover = Math.min(E_().vel, d * 1.8); }
          else girarA = null;
          jugar(mover > 5 ? 'Gallop' : mover > 0.4 ? 'Walk' : 'Idle');
        }
      }
      // moverse
      if (girarA !== null) { let dd = girarA - B.h; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); B.h += dd * Math.min(1, dt * (B.montado ? 4 : 7)); }
      let nx = B.x + Math.sin(B.h) * mover * dt, nz = B.z + Math.cos(B.h) * mover * dt;
      if (M.dentro(nx, nz)) { v1.set(nx, 0, nz); M.colisiones.resolver(v1, 0.35 + B.escalaVista * 0.6, null); B.x = v1.x; B.z = v1.z; }
      const suelo = M.alturaEn(B.x, B.z);
      B.vy -= 20 * dt; B.y = Math.max(suelo, B.y + B.vy * dt); if (B.y <= suelo) B.vy = 0;
      B.g.position.set(B.x, B.y, B.z); B.g.rotation.y = B.h;
      B.posV.set(B.x, B.y, B.z); B.velV.set(Math.sin(B.h) * mover, B.vy, Math.cos(B.h) * mover);
      if (B.montado) jugador.pos.copy(B.posV);
      // velocidad de la animación según cuánto avanza
      if (B.mixer) {
        const a = B.acc[B.actual]; if (a && (B.actual === 'Walk' || B.actual === 'Gallop')) a.timeScale = Math.max(0.6, Math.min(1.6, mover / (B.actual === 'Walk' ? 2.2 : 8) / (B.escalaVista / 0.44)));
        B.mixer.update(dt); retocar();
        if (B.montado) { B.g.updateMatrixWorld(true); acomodarJinete(); }
      }
      // ondas del rugido y huellas
      moverOndas(dt);
      if (tHuellas > 0) { tHuellas -= dt; matH.opacity = Math.min(1, tHuellas / 2) * (0.75 + 0.25 * Math.sin(B.t * 5)); if (tHuellas <= 0) huellas.count = 0; }
    }

    // el espíritu de Trueno, el tigre perdido (la escena final): el mismo tigre, de luz
    function fantasma() {
      const o = { g: new THREE.Group(), meta: 0, k: 0, mixer: null, acc: {}, actual: null, mats: [], anim(n) { const a = o.acc[n]; if (!a) return; a.reset().play(); if (o.actual && o.actual !== a) a.crossFadeFrom(o.actual, 0.15, false); o.actual = a; },
        actualizar(dt) { o.k += (o.meta - o.k) * Math.min(1, dt * 1.6); for (const m of o.mats) m.opacity = o.k * 0.75; if (o.mixer) o.mixer.update(dt); } };
      HP.cargarGLB(null, url).then((gltf) => {
        const m = gltf.scene; m.traverse((n) => { if (!n.isMesh) return; n.frustumCulled = false; const luz = new THREE.MeshLambertMaterial({ color: 0x0a1f30, emissive: 0x08304f, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, skinning: !!n.isSkinnedMesh, fog: false }); o.mats.push(luz); n.material = Array.isArray(n.material) ? n.material.map(() => luz) : luz; });
        m.scale.setScalar(m.scale.x * ETAPAS[3].escala * 1.12); o.g.add(m); o.mixer = new THREE.AnimationMixer(m); for (const c of gltf.animations) { const k = c.name.split('|').pop(); if (!o.acc[k]) o.acc[k] = o.mixer.clipAction(c); } if (o.acc.Attack) { o.acc.Attack.setLoop(THREE.LoopOnce); o.acc.Attack.clampWhenFinished = true; } o.anim('Idle');
      }).catch(() => {});
      return o;
    }
    const api = { ponerPiel, escena: null, fantasma, datos: T, sonar: rugidoSonido, onda, actualizar, rugir, rastrear, montar, bajar, zarpazo, ganarExp, get B() { return B; }, get etapa() { return T.etapa; }, get exp() { return T.exp; }, get montado() { return B.montado; }, get huellas() { return huellas.count; }, ETAPAS, set etapa(n) { T.etapa = Math.max(1, Math.min(3, n)); } };
    HP.tigre = api;
    return api;
  };
})();
