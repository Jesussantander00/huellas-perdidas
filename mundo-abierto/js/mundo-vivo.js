// ============================================================
// Mundo abierto · mundo vivo (etapa 5)
// ============================================================
// Lo que hace que el mundo se sienta habitado, además del ciclo de día y noche:
//   · Don Ramón, el granjero: aparece en la granja cuando termina la historia,
//     habla con vos y da misiones secundarias.
//   · Animales: gallinas en el patio de la granja (de noche se meten en el
//     gallinero), jabalíes en el bosque que escapan si te acercás, pájaros que
//     cruzan el cielo de día y luciérnagas de noche.
//   · Misiones secundarias: «Las gallinas de Don Ramón» y «Carrera del cañón»
//     (contrarreloj con aros por la carretera).
//   · Desafíos: los 10 niveles clásicos, como piedras con una huella repartidas
//     por el mundo. Se juegan encima del mundo y al terminar volvés al mismo lugar.
(function () {
  const HP = window.HP = window.HP || {};

  // ---------- utilidades ----------
  function azar(semilla) { let a = semilla >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const angulo = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const fmt = (s) => { const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1); };

  HP.crearMundoVivo = function (escena, jugador, perro, misiones) {
    const M = HP.mundo, D = HP.guardado.datos, C = M.colisiones;
    D.secundarias = D.secundarias || {};
    D.clasicos = D.clasicos || { completados: [] };
    const SEC = D.secundarias;
    HP.puntos = HP.puntos || [];
    const marcas = [];                    // íconos para el mapa: () => [{ x, z, icono }]
    HP.marcasMapa = () => marcas.flatMap((f) => f());
    const V = () => HP.vehiculos;
    const tmp = new THREE.Vector3();
    function bloqueado(x, z, r) { tmp.set(x, 0, z); return C.resolver(tmp, r, null); }
    // el lugar libre más cercano a (x, z): sin obstáculos, fuera de caminos y cultivos
    function lugar(x, z, r = 1.2, conCamino = false) {
      for (let k = 0; k < 120; k++) {
        const a = k * 2.4, d = Math.sqrt(k) * 1.6, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
        if (M.dentro(px, pz) && (conCamino || M.libre(px, pz, r)) && !bloqueado(px, pz, r)) return { x: px, z: pz };
      }
      return { x, z };
    }

    // ---------- diálogos (cuadro con el nombre de quien habla) ----------
    const css = document.createElement('style');
    css.textContent = `
      #dialogo{position:fixed;left:50%;bottom:150px;transform:translateX(-50%) translateY(12px);max-width:min(620px,88vw);padding:12px 18px;border-radius:14px;
        background:rgba(18,24,18,.78);color:#fff;font-size:16px;line-height:1.4;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;z-index:8}
      #dialogo.visible{opacity:1;transform:translateX(-50%)}
      #dialogo b{display:block;color:#ffd36b;font-size:13px;letter-spacing:.04em;margin-bottom:2px}
      #secundaria{position:fixed;top:80px;left:50%;transform:translateX(-50%);padding:4px 12px;border-radius:14px;background:rgba(20,28,20,.42);color:#fff;font-size:13px;z-index:5;white-space:nowrap}
      #secundaria[hidden]{display:none}
      @media (max-height:450px){#dialogo{bottom:118px;font-size:14px}#secundaria{top:68px}}`;
    document.head.appendChild(css);
    const dialogo = document.createElement('div'); dialogo.id = 'dialogo'; dialogo.innerHTML = '<b></b><span></span>'; document.body.appendChild(dialogo);
    const linea2 = document.createElement('div'); linea2.id = 'secundaria'; linea2.hidden = true; document.body.appendChild(linea2);
    let tDialogo = 0;
    function decir(quien, texto, seg) {
      if (jugador.gesto) jugador.gesto('asentir', 1.9);
      dialogo.querySelector('b').textContent = quien; dialogo.querySelector('span').textContent = texto;
      dialogo.classList.add('visible'); tDialogo = seg || Math.max(4, texto.length / 14);
    }
    const mensaje = (t) => misiones.mensaje(t);

    // =====================================================================
    // 1) Gallinas y gallinero
    // =====================================================================
    const CASA_GALLINAS = lugar(63, -156, 1.6);   // al oeste del galpón, lejos de cercas y cultivos
    const gallinero = new THREE.Group();
    {
      const madera = new THREE.MeshStandardMaterial({ color: 0x9a7650, roughness: 0.95 });
      const techo = new THREE.MeshStandardMaterial({ color: 0x7c3b2c, roughness: 0.8 });
      const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 1.4), madera); cuerpo.position.y = 0.95; gallinero.add(cuerpo);
      for (const [x, z] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.1), madera); p.position.set(x, 0.22, z); gallinero.add(p); }
      const t = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.7, 4), techo); t.rotation.y = Math.PI / 4; t.scale.set(1, 1, 0.8); t.position.y = 1.85; gallinero.add(t);
      const puerta = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 0.05), new THREE.MeshStandardMaterial({ color: 0x2b2018 })); puerta.position.set(0, 0.8, 0.72); gallinero.add(puerta);
      const rampa = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.9), madera); rampa.position.set(0, 0.35, 1.1); rampa.rotation.x = 0.55; gallinero.add(rampa);
      gallinero.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      gallinero.position.set(CASA_GALLINAS.x, M.alturaEn(CASA_GALLINAS.x, CASA_GALLINAS.z), CASA_GALLINAS.z);
      gallinero.rotation.y = Math.PI / 2; // la puerta mira al este, al patio
      escena.add(gallinero);
      C.caja(CASA_GALLINAS.x, CASA_GALLINAS.z, 1.8, 1.5, Math.PI / 2, 2);
    }
    const PATIO = { x: CASA_GALLINAS.x + 4, z: CASA_GALLINAS.z, r: 3.5 };       // donde picotean
    const PUERTA = { x: CASA_GALLINAS.x + 1.4, z: CASA_GALLINAS.z };

    // una gallina: cuerpo, cola, cabeza, cresta, pico y patas (geometrías compartidas)
    const G = (() => {
      const blanco = new THREE.MeshStandardMaterial({ color: 0xf2ede2, roughness: 0.9 });
      const marron = new THREE.MeshStandardMaterial({ color: 0xa8653a, roughness: 0.9 });
      const rojo = new THREE.MeshStandardMaterial({ color: 0xd2342b, roughness: 0.7 });
      const naranja = new THREE.MeshStandardMaterial({ color: 0xe8a23a, roughness: 0.7 });
      const geo = {
        cuerpo: new THREE.SphereGeometry(0.2, 10, 8), cabeza: new THREE.SphereGeometry(0.095, 8, 6),
        cola: new THREE.ConeGeometry(0.11, 0.24, 6), cresta: new THREE.BoxGeometry(0.03, 0.08, 0.1),
        pico: new THREE.ConeGeometry(0.03, 0.08, 5), pata: new THREE.CylinderGeometry(0.012, 0.012, 0.2, 4),
      };
      return function (color) {
        const g = new THREE.Group(), mc = color ? marron : blanco;
        const c = new THREE.Mesh(geo.cuerpo, mc); c.scale.set(0.85, 0.85, 1.15); c.position.y = 0.3; g.add(c);
        const cola = new THREE.Mesh(geo.cola, mc); cola.position.set(0, 0.42, -0.2); cola.rotation.x = -0.6; g.add(cola);
        const cab = new THREE.Group(); cab.position.set(0, 0.48, 0.17); g.add(cab);
        cab.add(new THREE.Mesh(geo.cabeza, mc));
        const cr = new THREE.Mesh(geo.cresta, rojo); cr.position.set(0, 0.09, 0.01); cab.add(cr);
        const pi = new THREE.Mesh(geo.pico, naranja); pi.rotation.x = Math.PI / 2; pi.position.set(0, -0.01, 0.1); cab.add(pi);
        const patas = [-0.06, 0.06].map((x) => { const p = new THREE.Mesh(geo.pata, naranja); p.position.set(x, 0.1, 0); g.add(p); return p; });
        g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
        g.userData = { cab, patas };
        return g;
      };
    })();
    const rG = azar(77);
    // lugares donde se escapan (misión): alrededor de la granja, fuera de cultivos y edificios
    const SUELTAS = [[52, -140], [45, -168], [60, -186], [82, -138], [95, -126], [36, -150]].map(([x, z]) => lugar(x, z, 1));
    const gallinas = [];
    for (let i = 0; i < 8; i++) {
      const g = G(i % 3 === 0); escena.add(g);
      const a = rG() * 6.28, d = rG() * PATIO.r;
      gallinas.push({ g, x: PATIO.x + Math.cos(a) * d, z: PATIO.z + Math.sin(a) * d, h: rG() * 6.28, tx: 0, tz: 0, t: rG() * 2, modo: 'picar', suelta: -1, fase: rG() * 6 });
    }
    // si la misión está en curso, las que siguen sueltas arrancan en su lugar
    function soltar() {
      const quedan = SEC.gallinasSueltas || [];
      gallinas.forEach((ga, i) => {
        ga.suelta = i < SUELTAS.length && quedan.includes(i) ? i : -1;
        if (ga.suelta >= 0) { ga.x = SUELTAS[i].x; ga.z = SUELTAS[i].z; ga.modo = 'picar'; }
      });
    }
    if (SEC.gallinas === 1) soltar();

    // ¿se puede ir en línea recta de a a b sin chocar?
    function tramoLibre(a, b) {
      const d = Math.hypot(b.x - a.x, b.z - a.z);
      for (let s = 0.6; s < d; s += 0.6) if (bloqueado(a.x + (b.x - a.x) * s / d, a.z + (b.z - a.z) * s / d, 0.3)) return false;
      return true;
    }
    // ruta al patio: recta si se puede; si no, por el camino de tierra (que pasa entre las cercas)
    function rutaAlPatio(desde) {
      if (tramoLibre(desde, PATIO)) return [PATIO];
      const C2 = M.CAMINO.map(([x, z]) => ({ x, z }));
      let i0 = -1, iF = -1, d0 = Infinity, dF = Infinity;
      C2.forEach((p, i) => {
        const a = Math.hypot(p.x - desde.x, p.z - desde.z), b = Math.hypot(p.x - PATIO.x, p.z - PATIO.z);
        if (a < d0 && a < 45 && tramoLibre(desde, p)) { d0 = a; i0 = i; }
        if (b < dF && b < 45 && tramoLibre(p, PATIO)) { dF = b; iF = i; }
      });
      if (i0 < 0 || iF < 0) return [PATIO];
      const r = [], paso = i0 <= iF ? 1 : -1;
      for (let i = i0; i !== iF; i += paso) if ((i - i0) % 3 === 0) r.push(C2[i]);
      r.push(C2[iF], PATIO);
      return r;
    }
    function actualizarGallina(ga, dt, t, noche) {
      const jx = jugador.pos.x - ga.x, jz = jugador.pos.z - ga.z, dj = Math.hypot(jx, jz);
      let vel = 0, objetivo = null;
      if (ga.suelta >= 0) {
        // suelta: picotea cerca de donde está; si te acercás sale corriendo al gallinero
        if (ga.modo !== 'volver' && dj < 3.2 && !(V() && V().conduciendo)) {
          ga.modo = 'volver'; ga.tVolver = 0; ga.ruta = rutaAlPatio(ga); HP.sonido && HP.sonido.objeto && HP.sonido.objeto();
          mensaje('¡La gallina vuelve corriendo al gallinero!');
        }
        if (ga.modo === 'volver') {
          ga.tVolver += dt; vel = ga.ruta.length > 1 ? 5.5 : 4.2; // por el camino largo corren más
          while (ga.ruta.length > 1 && Math.hypot(ga.x - ga.ruta[0].x, ga.z - ga.ruta[0].z) < 1.5) ga.ruta.shift();
          objetivo = ga.ruta[0];
          if (Math.hypot(ga.x - PATIO.x, ga.z - PATIO.z) < 2 || ga.tVolver > 25) {
            if (ga.tVolver > 25) { ga.x = PATIO.x; ga.z = PATIO.z; } // trabada igual: llega de todos modos
            const quedan = SEC.gallinasSueltas; quedan.splice(quedan.indexOf(ga.suelta), 1); ga.suelta = -1; ga.modo = 'picar';
            if (!quedan.length) { SEC.gallinas = 2; mensaje('¡Volvieron todas las gallinas! Avisale a Don Ramón.'); }
            else mensaje('Gallinas en el gallinero: ' + (SUELTAS.length - quedan.length) + ' de ' + SUELTAS.length);
            HP.guardado.guardar();
          }
        }
      } else if (noche) {
        // de noche entran al gallinero
        objetivo = PUERTA; vel = 1.2;
        if (Math.hypot(ga.x - PUERTA.x, ga.z - PUERTA.z) < 0.6) { ga.g.visible = false; return; }
      } else if (dj < 1.8) {
        vel = 2.6; objetivo = { x: ga.x - jx, z: ga.z - jz };  // se corre si la pisás
      }
      ga.g.visible = true;
      if (!objetivo && ga.suelta < 0 || (ga.suelta >= 0 && ga.modo !== 'volver')) {
        // pasear y picotear
        if ((ga.t -= dt) <= 0) {
          if (ga.modo === 'picar') { ga.modo = 'andar'; ga.t = 0.6 + rG() * 1.4; const c = ga.suelta >= 0 ? SUELTAS[ga.suelta] : PATIO, a = rG() * 6.28, d = rG() * (ga.suelta >= 0 ? 2.5 : PATIO.r); ga.tx = c.x + Math.cos(a) * d; ga.tz = c.z + Math.sin(a) * d; }
          else { ga.modo = 'picar'; ga.t = 1 + rG() * 3; }
        }
        if (!objetivo && ga.modo === 'andar') { objetivo = { x: ga.tx, z: ga.tz }; vel = 0.9; }
      }
      if (objetivo && vel > 0) {
        const dx = objetivo.x - ga.x, dz = objetivo.z - ga.z, d = Math.hypot(dx, dz);
        if (d > 0.15) {
          const rodeo = ga.desvio > 0 ? (ga.desvio -= dt, 1.4) : 0;
          ga.h += angulo(Math.atan2(dx, dz) + rodeo - ga.h) * Math.min(1, dt * 10);
          ga.x += Math.sin(ga.h) * vel * dt; ga.z += Math.cos(ga.h) * vel * dt;
          tmp.set(ga.x, 0, ga.z);
          if (C.resolver(tmp, 0.25, null) && ga.modo === 'volver') ga.desvio = 0.8; // trabada contra una cerca: rodea
          ga.x = tmp.x; ga.z = tmp.z;
        } else vel = 0;
      }
      // animación: patas al andar, cabeza que picotea
      const u = ga.g.userData, f = t * (vel > 2 ? 22 : 12) + ga.fase;
      u.patas[0].rotation.x = vel ? Math.sin(f) * 0.6 : 0; u.patas[1].rotation.x = vel ? -Math.sin(f) * 0.6 : 0;
      u.cab.rotation.x = !vel && ga.modo === 'picar' ? Math.max(0, Math.sin(t * 7 + ga.fase)) * 1.1 : 0;
      ga.g.position.set(ga.x, M.alturaEn(ga.x, ga.z) + (vel ? Math.abs(Math.sin(f)) * 0.03 : 0), ga.z);
      ga.g.rotation.y = ga.h;
    }

    // =====================================================================
    // 2) Jabalíes del bosque (modelo del juego clásico, patas animadas)
    // =====================================================================
    const jabalies = [];
    const CASAS_JABALI = [[140, -20], [100, -60], [150, -70], [-120, -60], [-160, -110]].map(([x, z]) => lugar(x, z, 1.5));
    HP.cargarGLB('JABALI_GLB', '../modelos/jabali.glb').then((gltf) => {
      const base = gltf.scene;
      base.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      const caja = new THREE.Box3().setFromObject(base), piso = caja.min.y;
      CASAS_JABALI.forEach((c, i) => {
        const g = new THREE.Group(), m = base.clone(true);
        m.position.y = -piso; m.rotation.y = -Math.PI / 2; // el modelo mira a +X; lo giramos para que mire a +Z
        g.add(m); g.scale.setScalar(0.42 + (i % 3) * 0.04); escena.add(g);
        const patas = []; m.traverse((o) => { if (/^pata_/.test(o.name)) patas.push(o); });
        jabalies.push({ g, patas, casa: c, x: c.x, z: c.z, h: i * 1.7, t: 0, modo: 'quieto', tx: c.x, tz: c.z, fase: i * 1.3 });
      });
    }).catch(() => console.warn('[mundo vivo] sin jabalíes'));
    function actualizarJabali(j, dt, t) {
      const jx = j.x - jugador.pos.x, jz = j.z - jugador.pos.z, dj = Math.hypot(jx, jz);
      const asusta = V() && V().conduciendo ? 16 : 7;
      let vel = 0;
      if (dj < asusta && j.modo !== 'huir') { j.modo = 'huir'; j.t = 3; j.tx = j.x + jx / dj * 18; j.tz = j.z + jz / dj * 18; }
      if ((j.t -= dt) <= 0) {
        if (j.modo === 'andar' || j.modo === 'huir') { j.modo = 'quieto'; j.t = 2 + Math.random() * 4; }
        else { j.modo = 'andar'; j.t = 2 + Math.random() * 3; const a = Math.random() * 6.28, d = Math.random() * 12; j.tx = j.casa.x + Math.cos(a) * d; j.tz = j.casa.z + Math.sin(a) * d; }
      }
      if (j.modo !== 'quieto') {
        const dx = j.tx - j.x, dz = j.tz - j.z, d = Math.hypot(dx, dz);
        if (d > 0.4) {
          vel = j.modo === 'huir' ? 6.5 : 1.3;
          j.h += angulo(Math.atan2(dx, dz) - j.h) * Math.min(1, dt * 5);
          const nx = j.x + Math.sin(j.h) * vel * dt, nz = j.z + Math.cos(j.h) * vel * dt;
          if (M.dentro(nx, nz)) { j.x = nx; j.z = nz; }
          tmp.set(j.x, 0, j.z); if (C.resolver(tmp, 0.6, null)) { j.tx = j.casa.x; j.tz = j.casa.z; } j.x = tmp.x; j.z = tmp.z;
        }
      }
      const f = t * (vel > 3 ? 16 : 8) + j.fase;
      j.patas.forEach((p, k) => { p.rotation.z = vel ? Math.sin(f + (k % 2 ? Math.PI : 0) + (k > 1 ? Math.PI / 2 : 0)) * 0.5 : 0; });
      j.g.position.set(j.x, M.alturaEn(j.x, j.z) + (vel > 3 ? Math.abs(Math.sin(f)) * 0.06 : 0), j.z);
      j.g.rotation.y = j.h;
    }

    // =====================================================================
    // 3) Pájaros (de día) y luciérnagas (de noche)
    // =====================================================================
    const NP = 14;
    const geoAla = new THREE.BufferGeometry();
    geoAla.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.12, 0, 0, -0.12, 0.55, 0, 0], 3));
    geoAla.computeVertexNormals();
    const matPajaro = new THREE.MeshBasicMaterial({ color: 0x2b2b30, side: THREE.DoubleSide, fog: true });
    const alas = [new THREE.InstancedMesh(geoAla, matPajaro, NP), new THREE.InstancedMesh(geoAla, matPajaro, NP)];
    alas.forEach((a) => { a.frustumCulled = false; escena.add(a); });
    const bandada = { x: 0, z: 0, a: 0 }, pajaros = Array.from({ length: NP }, (_, i) => ({ ox: (Math.random() - 0.5) * 14, oz: (Math.random() - 0.5) * 14, oy: Math.random() * 5, f: Math.random() * 6 }));
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s1 = new THREE.Vector3(1, 1, 1), s2 = new THREE.Vector3(-1, 1, 1), pp = new THREE.Vector3();
    function actualizarPajaros(dt, t, dia) {
      alas[0].visible = alas[1].visible = dia > 0.3;
      if (dia <= 0.3) return;
      // la bandada da vueltas grandes alrededor del jugador
      bandada.a += dt * 0.07;
      const cx = jugador.pos.x + Math.cos(bandada.a) * 70, cz = jugador.pos.z + Math.sin(bandada.a * 1.3) * 70, rumbo = bandada.a + Math.PI / 2;
      const y0 = M.alturaEn(cx, cz) + 32;
      pajaros.forEach((p, i) => {
        const aleteo = Math.sin(t * 9 + p.f) * 0.7;
        pp.set(cx + p.ox + Math.sin(t * 0.5 + p.f) * 2, y0 + p.oy, cz + p.oz);
        for (let k = 0; k < 2; k++) {
          e.set(0, -rumbo, (k ? -1 : 1) * aleteo, 'YXZ'); q.setFromEuler(e);
          mtx.compose(pp, q, k ? s2 : s1); alas[k].setMatrixAt(i, mtx);
        }
      });
      alas[0].instanceMatrix.needsUpdate = alas[1].instanceMatrix.needsUpdate = true;
    }
    const NL = 70, geoLuz = new THREE.BufferGeometry(), posLuz = new Float32Array(NL * 3), semLuz = new Float32Array(NL);
    for (let i = 0; i < NL; i++) { posLuz[i * 3] = (Math.random() - 0.5) * 60; posLuz[i * 3 + 1] = 0.5 + Math.random() * 2; posLuz[i * 3 + 2] = (Math.random() - 0.5) * 60; semLuz[i] = Math.random() * 6.28; }
    geoLuz.setAttribute('position', new THREE.BufferAttribute(posLuz, 3)); geoLuz.setAttribute('semilla', new THREE.BufferAttribute(semLuz, 1));
    const luciernagas = new THREE.Points(geoLuz, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uCentro: { value: new THREE.Vector3() }, uFuerza: { value: 0 } },
      vertexShader: `attribute float semilla; uniform float uT; uniform vec3 uCentro; varying float vB;
        void main(){ vec3 p = position; p.xz = mod(p.xz - uCentro.xz + 30.0, 60.0) - 30.0 + uCentro.xz;
          p += vec3(sin(uT * 0.7 + semilla * 3.0), sin(uT * 1.1 + semilla) * 0.4, cos(uT * 0.6 + semilla * 2.0)) * 0.8;
          p.y += uCentro.y - 1.0;
          vB = pow(max(0.0, sin(uT * 1.7 + semilla * 5.0)), 3.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = (10.0 + 8.0 * vB) * 30.0 / -mv.z; }`,
      fragmentShader: `uniform float uFuerza; varying float vB;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * (0.25 + 0.75 * vB) * uFuerza; gl_FragColor = vec4(vec3(0.85, 1.0, 0.35) * a, a); }`,
    }));
    luciernagas.frustumCulled = false; escena.add(luciernagas);

    // =====================================================================
    // 4) Don Ramón (en la granja desde la mañana siguiente a la tormenta; la historia lo lleva a las ruinas)
    // =====================================================================
    const RAMON = lugar(84, -146, 1);
    const ramon = { g: new THREE.Group(), mixer: null, h: 2.4, listo: false, lugar: null };
    ramon.g.position.set(RAMON.x, M.alturaEn(RAMON.x, RAMON.z), RAMON.z); escena.add(ramon.g);
    HP.cargarGLB('GRANJERO_GLB', '../modelos/granjero.glb').then((gltf) => {
      const m = gltf.scene;
      m.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((mt) => { mt.metalness = 0; mt.roughness = Math.max(mt.roughness, 0.75); });
      });
      HP.juntarPersona(m); m.scale.setScalar(1.02); ramon.g.add(m);
      ramon.mixer = new THREE.AnimationMixer(m);
      const clip = gltf.animations.find((a) => a.name === 'Idle') || gltf.animations[0];
      if (clip) ramon.mixer.clipAction(clip).play();
      ramon.listo = true;
    }).catch(() => console.warn('[mundo vivo] sin Don Ramón'));
    C.circulo(RAMON.x, RAMON.z, 0.45, 1.9);
    const presente = () => HP.historia.desde('leyenda');
    let charla = 0;

    // ---------- acariciar a Brasa: el chico se agacha y salen corazones ----------
    const lzCorazon = document.createElement('canvas'); lzCorazon.width = lzCorazon.height = 64;
    { const x = lzCorazon.getContext('2d'); x.font = '52px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('❤️', 32, 36); }
    const texCorazon = new THREE.CanvasTexture(lzCorazon), corazones = [];
    function soltarCorazones() {
      const B = HP.tigre.B;
      for (let k = 0; k < 4; k++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texCorazon, transparent: true, depthWrite: false }));
        s.scale.set(0.35, 0.35, 1); s.position.set(B.x + (Math.random() - 0.5) * 0.5, B.y + 0.7, B.z + (Math.random() - 0.5) * 0.5);
        escena.add(s); corazones.push({ s, t: 1.6 + k * 0.15, v: 0.5 + Math.random() * 0.4 });
      }
    }
    HP.puntos.push({ extra: true, get x() { return HP.tigre ? HP.tigre.B.x : 1e9; }, get z() { return HP.tigre ? HP.tigre.B.z : 1e9; }, r: 1.5,
      aviso: 'Acariciar a Brasa 🐯',
      activo: () => HP.tigre.etapa < 3 && !HP.tigre.B.oculto && !HP.combate.enPelea && !(HP.vehiculos && HP.vehiculos.conduciendo) && Math.hypot(jugador.vel.x, jugador.vel.z) < 0.5 && Math.abs(HP.tigre.B.vel) < 0.5,
      al: () => { if (jugador.gesto) jugador.gesto('agachado', 1.8); soltarCorazones(); HP.tigre.sonar(0.1); } });
    function actualizarCorazones(dt) {
      for (let i = corazones.length - 1; i >= 0; i--) { const c = corazones[i]; c.t -= dt; c.s.position.y += c.v * dt; c.s.material.opacity = Math.min(1, c.t); if (c.t <= 0) { escena.remove(c.s); c.s.material.dispose(); corazones.splice(i, 1); } }
    }

    // ---------- Tomás, el vecino de la pradera: está desde el principio y da pistas ----------
    const TOMAS = lugar(9, 55, 1);
    const tomas = { g: new THREE.Group(), mixer: null, h: Math.PI, listo: false };
    tomas.g.position.set(TOMAS.x, M.alturaEn(TOMAS.x, TOMAS.z), TOMAS.z); escena.add(tomas.g);
    HP.cargarGLB('GRANJERO_GLB', '../modelos/granjero.glb').then((gltf) => {
      const m = gltf.scene;
      const ROPA = { Red: [0.02, 0.09, 0.035], LightBlue: [0.09, 0.05, 0.025], Beige: [0.12, 0.08, 0.04], Brown: [0.1, 0.1, 0.1] }; // camisa verde, pantalón marrón, pelo gris
      m.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false;
        o.material = (Array.isArray(o.material) ? o.material : [o.material]).map((mt) => {
          const c = mt.clone(); c.metalness = 0; c.roughness = Math.max(c.roughness, 0.75);
          if (ROPA[mt.name]) c.color.setRGB(...ROPA[mt.name]);
          return c;
        });
        if (o.material.length === 1) o.material = o.material[0];
      });
      HP.juntarPersona(m); m.scale.setScalar(0.97); tomas.g.add(m);
      tomas.mixer = new THREE.AnimationMixer(m);
      const clip = gltf.animations.find((a) => a.name === 'Idle') || gltf.animations[0];
      if (clip) tomas.mixer.clipAction(clip).play();
      tomas.listo = true;
    }).catch(() => console.warn('[mundo vivo] sin Tomás'));
    C.circulo(TOMAS.x, TOMAS.z, 0.45, 1.9);
    let charlaT = 0;
    function hablarTomas() {
      const p = misiones.estado.paso, F = misiones.LIBRE;
      let t;
      if (!HP.historia.desde('leyenda')) t = '¡Qué tormenta! ¿Viste el rayo? Cayó en las ruinas del cerro, para el oeste. Tené cuidado.';
      else if (!HP.historia.desde('piezas')) t = '¿Eso es… un tigre? ¡Es hermoso! Don Ramón te espera en la granja, al norte. Seguí el camino de tierra.';
      else if (!HP.historia.desde('taller')) t = '¿Piezas de moto? Vi una rueda en el campamento abandonado, al oeste. Y algo brillaba al pie del mirador.';
      else if (!HP.historia.desde('portal')) t = 'El taller Ruedas está en el pueblo, al norte de la plaza. Ojo con unos motoqueros de campera negra que andan por ahí.';
      else if (p < F) t = 'El portal de piedra empezó a brillar. Está acá nomás, al norte de tu casa. ¡Vos podés!';
      else if (HP.historia.charlaDe && HP.historia.charlaDe('tomas')) t = HP.historia.charlaDe('tomas');
      else if (atenderPedido()) return;
      else {
        const frases = [
          'Ese tigre tuyo ya es famoso en todo el valle.',
          '¿Viste la laguna, acá nomás al este? Con este calor da gusto mojarse los pies.',
          'Dicen que hay piedras con huellas por todo el valle. Hay una acá cerquita, junto al camino.',
          'De noche salen las luciérnagas por la pradera. Linda cosa.',
        ];
        t = frases[charlaT++ % frases.length];
      }
      decir('Tomás, el vecino', t);
    }
    HP.puntos.push({ extra: true, x: TOMAS.x, z: TOMAS.z, r: 2.8, activo: () => !tomas.lugar, aviso: () => pedido && pedido.tiene ? 'Devolverle ' + pedido.cosa.nombre + ' a Tomás' : 'Hablar con Tomás', al: hablarTomas });

    // ---------- el pedido del día: terminada la historia, Tomás pierde algo cada día ----------
    // Cada día de juego hay un pedido nuevo. Lo encontrás (⭐ en el mapa), se lo llevás y suma un favor.
    const COSAS = [
      { nombre: 'la canasta', icono: '🧺', donde: 'por el bosque', color: 0x9a6b3a, forma: 'canasta' },
      { nombre: 'el farol', icono: '🏮', donde: 'cerca de la laguna', color: 0x3a3f46, forma: 'farol' },
      { nombre: 'la regadera', icono: '🪣', donde: 'subiendo la colina', color: 0x4f7f9a, forma: 'balde' },
      { nombre: 'el sombrero', icono: '👒', donde: 'para el lado de la granja', color: 0xc9a85a, forma: 'sombrero' },
      { nombre: 'la bufanda', icono: '🧣', donde: 'por el campamento del oeste', color: 0xa33a2a, forma: 'bufanda' },
    ];
    const SITIOS = [[-30, -20], [-60, 48], [74, 22], [36, 62], [-18, -150], [104, -96], [-120, -70], [-150, -110], [40, -70], [12, -100]];
    if (!SEC.favores) SEC.favores = 0;
    let pedido = null; // { cosa, x, z, tiene, dia }
    const diaDeJuego = () => SEC.diaPedido || 0;
    function sitioLibre(k) {
      for (let n = 0; n < SITIOS.length; n++) {
        const [x0, z0] = SITIOS[(k + n) % SITIOS.length];
        for (let t = 0; t < 8; t++) { const x = x0 + Math.cos(t) * t * 2, z = z0 + Math.sin(t) * t * 2; if (M.libre(x, z, 1.5) && !(M.agua && M.agua(x, z) > 0)) return { x, z }; }
      }
      return { x: SITIOS[0][0], z: SITIOS[0][1] };
    }
    const objPedido = new THREE.Group(); objPedido.visible = false; escena.add(objPedido);
    function armarCosa(c) {
      while (objPedido.children.length) { const o = objPedido.children.pop(); o.geometry && o.geometry.dispose(); }
      const m = new THREE.MeshStandardMaterial({ color: c.color, roughness: 0.8, envMapIntensity: 0.4 });
      const geo = { canasta: new THREE.CylinderGeometry(0.28, 0.22, 0.3, 10), farol: new THREE.CylinderGeometry(0.12, 0.14, 0.4, 6), balde: new THREE.CylinderGeometry(0.2, 0.16, 0.32, 10), sombrero: new THREE.CylinderGeometry(0.42, 0.42, 0.05, 16), bufanda: new THREE.TorusGeometry(0.22, 0.07, 6, 14) }[c.forma];
      const o = new THREE.Mesh(geo, m); o.castShadow = true; o.position.y = c.forma === 'bufanda' ? 0.08 : 0.18; if (c.forma === 'bufanda') o.rotation.x = Math.PI / 2; objPedido.add(o);
      if (c.forma === 'sombrero') { const copa = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.22, 12), m); copa.position.y = 0.3; objPedido.add(copa); }
      if (c.forma === 'farol') { const vid = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd36b })); vid.position.y = 0.2; objPedido.add(vid); }
      const brillo = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.6, 24), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
      brillo.rotation.x = -Math.PI / 2; brillo.position.y = 0.03; brillo.name = 'brillo'; objPedido.add(brillo);
    }
    function nuevoPedido() {
      const d = diaDeJuego(), cosa = COSAS[d % COSAS.length], sitio = sitioLibre(d * 3 + 1);
      pedido = { cosa, x: sitio.x, z: sitio.z, tiene: false, dia: d, aceptado: false };
      armarCosa(cosa); objPedido.position.set(sitio.x, M.alturaEn(sitio.x, sitio.z), sitio.z);
    }
    function atenderPedido() {
      if (!misiones.terminada) return false;
      if (!pedido || pedido.hecho) {
        if (pedido && pedido.hecho) { decir('Tomás, el vecino', 'Hoy ya me salvaste el día. Mañana seguro pierdo otra cosa… ¡vení a verme! (Favores: ' + SEC.favores + ')'); return true; }
        return false;
      }
      if (pedido.tiene) {
        pedido.hecho = true; pedido.tiene = false; SEC.favores++; HP.guardado.guardar();
        const g = ['¡Gracias!', '¡Qué alivio!', '¡Sos un genio!'][SEC.favores % 3];
        decir('Tomás, el vecino', g + ' Te debo ' + (SEC.favores === 1 ? 'un favor' : SEC.favores + ' favores') + '. ' + (SEC.favores === 3 ? 'Tomá, esta medalla de buen vecino: te la ganaste. 🏅' : 'Volvé mañana, que seguro pierdo algo más.'), 6);
        if (SEC.favores === 3 && misiones.dar) misiones.dar('medalla');
        HP.sonido && HP.sonido.objeto && HP.sonido.objeto();
        return true;
      }
      pedido.aceptado = true; objPedido.visible = true;
      // la pista sale de la zona donde quedó de verdad
      let zona = null, dz = Infinity;
      for (const sc of (M.SECTORES || [])) { const d = Math.hypot(sc.x - pedido.x, sc.z - pedido.z); if (d < dz) { dz = d; zona = sc.id; } }
      const pista = { pradera: 'por la pradera', bosque: 'por el bosque', rural: 'por la granja', busqueda: 'por la zona de búsqueda, al oeste', colina: 'por la colina', pueblo: 'por el pueblo' }[zona] || 'por el valle';
      decir('Tomás, el vecino', '¡Qué cabeza la mía! Perdí ' + pedido.cosa.nombre + ' ' + pedido.cosa.icono + '. Creo que fue ' + pista + '. ¿Me ayudás a buscar? Te marqué el lugar en el mapa con una ⭐.', 7);
      return true;
    }
    HP.puntos.push({ extra: true, get x() { return pedido ? pedido.x : 1e9; }, get z() { return pedido ? pedido.z : 1e9; }, r: 2.2,
      aviso: () => 'Recoger ' + pedido.cosa.nombre + ' ' + pedido.cosa.icono,
      activo: () => !!(pedido && pedido.aceptado && !pedido.tiene && !pedido.hecho),
      al: () => { pedido.tiene = true; objPedido.visible = false; mensaje('¡Encontraste ' + pedido.cosa.nombre + '! Llevásela a Tomás, en la pradera.'); HP.sonido && HP.sonido.objeto && HP.sonido.objeto(); } });
    marcas.push(() => pedido && pedido.aceptado && !pedido.tiene && !pedido.hecho ? [{ x: pedido.x, z: pedido.z, icono: '⭐' }] : []);
    let horaAntes = HP.diaNoche ? HP.diaNoche.hora : 12;
    function actualizarPedido(dt, t) {
      if (!misiones.terminada) return;
      // pasa la medianoche: día nuevo, pedido nuevo
      const h = HP.diaNoche ? HP.diaNoche.hora : 12;
      if (h < horaAntes - 12) { SEC.diaPedido = diaDeJuego() + 1; pedido = null; objPedido.visible = false; }
      horaAntes = h;
      if (!pedido) nuevoPedido();
      if (objPedido.visible) { const b = objPedido.getObjectByName('brillo'); if (b) b.material.opacity = 0.3 + Math.sin(t * 3) * 0.2; objPedido.rotation.y += dt * 0.6; }
    }
    marcas.push(() => [{ x: TOMAS.x, z: TOMAS.z, icono: '🧑‍🌾' }]);
    let charlaR = false;
    function hablarRamon() {
      if (!misiones.terminada) { decir('Don Ramón', !HP.historia.desde('taller') ? 'Bujía, cadena, faro y rueda. Te las marqué en el mapa con 🔧. Llevate la camioneta, no seas tímido.' : !HP.historia.desde('portal') ? 'La moto está en el taller Ruedas, en el pueblo. Mi abuelo la quería más que a mí.' : 'El primer sello está en el portal de piedra, cerca de tu casa. Mirá bien las trampas antes de pasar.'); return; }
      const noche = HP.diaNoche && HP.diaNoche.esNoche, cuento = HP.historia.charlaDe && HP.historia.charlaDe('ramon');
      if (cuento && (charlaR = !charlaR)) { decir('Don Ramón', cuento, 8); return; } // primero la historia; la próxima vez, sus cosas
      if (!SEC.saludo) {
        SEC.saludo = true;
        decir('Don Ramón', '¡Cerraste el primer sello! Mi abuelo estaría orgulloso. Quedan tres, y cada vez va a ser más difícil.', 8);
        return;
      }
      if (!SEC.gallinas) {
        SEC.gallinas = 1; SEC.gallinasSueltas = SUELTAS.map((_, i) => i); soltar();
        decir('Don Ramón', 'Ahora tengo otro lío: con tanto alboroto se me escaparon seis gallinas. ¿Me ayudás? Acercate a cada una y va a volver corriendo al gallinero.', 8);
        HP.guardado.guardar(); return;
      }
      if (SEC.gallinas === 1) { { const n = SEC.gallinasSueltas.length; decir('Don Ramón', 'Todavía ' + (n === 1 ? 'falta una' : 'faltan ' + n) + '. Mirá en el mapa: andan por toda la granja.'); } return; }
      if (SEC.gallinas === 2) {
        SEC.gallinas = 3; misiones.dar('huevos');
        decir('Don Ramón', '¡Todas en casa! Tomá, una docena de huevos frescos. Y si te gusta manejar: en la bajada al desierto dejé una bandera. Mi sobrino hizo el cañón en ' + fmt(RECORD_SOBRINO).replace(/\.0$/, '') + '. A ver si le ganás.', 9);
        HP.guardado.guardar(); return;
      }
      const frases = [
        noche ? 'Ya es de noche… las gallinas se meten solas al gallinero. Andá con cuidado por el bosque, que salen los jabalíes.' : 'Linda tarde para recorrer el valle.',
        SEC.carrera ? 'Tu mejor tiempo en el cañón es ' + fmt(SEC.carrera) + '. ' + (SEC.carrera <= RECORD_SOBRINO ? '¡Le ganaste a mi sobrino!' : 'Mi sobrino lo hizo en ' + fmt(RECORD_SOBRINO).replace(/\.0$/, '') + '…') : 'La bandera de la carrera está en la bajada al desierto, junto al buggy.',
        'Dicen que los portales de piedra llevan a otro mundo, lleno de monstruos. Llevás ' + D.grietas.selladas.length + ' de 4 grietas selladas.',
        'Ese tigre no se te despega más, ¿eh? Igual que el de mi abuelo.',
      ];
      decir('Don Ramón', frases[charla++ % frases.length]);
    }
    HP.puntos.push({ extra: true, x: RAMON.x, z: RAMON.z, r: 2.8, activo: presente, aviso: 'Hablar con Don Ramón', al: hablarRamon });
    marcas.push(() => presente() ? [{ x: RAMON.x, z: RAMON.z, icono: '👨‍🌾' }] : []);
    marcas.push(() => SEC.gallinas === 1 ? gallinas.filter((g) => g.suelta >= 0).map((g) => ({ x: g.x, z: g.z, icono: '🐔' })) : []);

    // =====================================================================
    // 5) Carrera del cañón (contrarreloj por la carretera, con aros)
    // =====================================================================
    const CR = M.CARRETERA;
    // la largada: el punto de la carretera más cercano al buggy
    let s0 = 0, dMin = Infinity;
    for (const p of CR) { const d = Math.hypot(p.x - 461.5, p.z + 206); if (d < dMin) { dMin = d; s0 = p.s; } }
    const sFin = CR[CR.length - 1].s - 6;
    function puntoEn(s) { let i = 0; while (i < CR.length - 2 && CR[i + 1].s < s) i++; const a = CR[i], b = CR[i + 1], k = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s || 1))); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, y: (a.y != null ? a.y : M.alturaEn(a.x, a.z)) * (1 - k) + (b.y != null ? b.y : M.alturaEn(b.x, b.z)) * k, dir: Math.atan2(b.x - a.x, b.z - a.z) }; }
    const AROS = [];
    for (let s = s0 + 25; s < sFin; s += 45) AROS.push(puntoEn(s));
    AROS.push(puntoEn(sFin));
    const LARGO = sFin - s0 - 25, RECORD_SOBRINO = 26; // medido con la física de ahora: piloto automático a fondo 23,1 s, normal 26,9 s, con cuidado 31,9 s
    const geoAro = new THREE.TorusGeometry(4.6, 0.22, 8, 40);
    const matAro = new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.85, fog: false });
    const matAro2 = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, fog: false });
    const matMeta = new THREE.MeshBasicMaterial({ color: 0x5cff7a, transparent: true, opacity: 0.85, fog: false });
    const aros = AROS.map((a, i) => {
      const m = new THREE.Mesh(geoAro, i === AROS.length - 1 ? matMeta : matAro2);
      m.position.set(a.x, M.alturaEn(a.x, a.z) + 3.6, a.z); m.rotation.y = a.dir; m.visible = false; escena.add(m); return m;
    });
    // la bandera de largada, al costado del camino
    const BANDERA = (() => { const a = puntoEn(s0 + 4); return lugar(a.x + Math.cos(a.dir) * 8, a.z - Math.sin(a.dir) * 8, 1, true); })();
    {
      const g = new THREE.Group();
      const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 6), new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.5, roughness: 0.4 })); palo.position.y = 2; g.add(palo);
      const lz = document.createElement('canvas'); lz.width = 64; lz.height = 40; const cx = lz.getContext('2d');
      for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { cx.fillStyle = (i + j) % 2 ? '#111' : '#fff'; cx.fillRect(i * 8, j * 8, 8, 8); }
      const tela = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(lz), side: THREE.DoubleSide, roughness: 0.9 }));
      tela.position.set(0.8, 3.4, 0); g.add(tela); g.userData.tela = tela;
      g.position.set(BANDERA.x, M.alturaEn(BANDERA.x, BANDERA.z), BANDERA.z);
      g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      escena.add(g); BANDERA.g = g;
      C.circulo(BANDERA.x, BANDERA.z, 0.15, 4);
    }
    const carrera = { estado: 'nada', t: 0, i: 0 };
    const carreraLista = () => HP.historia && HP.historia.disponible('buggy');
    function empezarCarrera() {
      carrera.estado = 'lista'; carrera.i = 0; carrera.t = 0;
      decir('Carrera del cañón', (V() && V().conduciendo ? '' : 'Subí al buggy (o a la camioneta). ') + 'El reloj arranca en el primer aro. Pasá por todos hasta la meta verde, al final del cañón. Récord a vencer: ' + fmt(SEC.carrera || RECORD_SOBRINO) + '.', 7);
    }
    function terminarCarrera(gano) {
      const t = carrera.t; carrera.estado = 'nada'; aros.forEach((a) => { a.visible = false; });
      if (!gano) { mensaje('Carrera cancelada'); return; }
      const antes = SEC.carrera; if (!antes || t < antes) SEC.carrera = +t.toFixed(1);
      const medalla = t <= RECORD_SOBRINO ? '🥇' : t <= RECORD_SOBRINO * 1.25 ? '🥈' : '🥉';
      decir('Carrera del cañón', medalla + ' ¡Llegaste! Tiempo: ' + fmt(t) + (antes && t < antes ? ' · ¡nuevo récord!' : antes ? ' · récord: ' + fmt(antes) : '') + (t <= RECORD_SOBRINO ? ' · Le ganaste al sobrino de Don Ramón.' : ''), 7);
      HP.sonido && HP.sonido.objeto && HP.sonido.objeto();
      HP.guardado.guardar();
    }
    HP.puntos.push({
      extra: true, x: BANDERA.x, z: BANDERA.z, r: 4, activo: () => carreraLista() && carrera.estado === 'nada',
      aviso: () => 'Carrera del cañón' + (SEC.carrera ? ' · récord ' + fmt(SEC.carrera) : ''), al: empezarCarrera,
    });
    // en el buggy también se puede largar sin bajarse: pasás cerca de la bandera y E no sirve (baja), así que avisa
    let avisoBandera = 0;
    function actualizarCarrera(dt) {
      const ve = V() && V().conduciendo;
      if (carrera.estado === 'nada') {
        linea2.hidden = true;
        if (ve && carreraLista() && !HP.historia.sinMica && !(HP.cuervos && HP.cuervos.carrera) && Math.hypot(ve.x - BANDERA.x, ve.z - BANDERA.z) < 14 && (avisoBandera -= dt) <= 0) {
          avisoBandera = 30; empezarCarrera();
        }
        return;
      }
      const sig = AROS[carrera.i];
      aros.forEach((a, k) => { a.visible = k >= carrera.i && k < carrera.i + 3 || k === AROS.length - 1; if (k !== AROS.length - 1) a.material = k === carrera.i ? matAro : matAro2; });
      if (carrera.estado === 'corriendo') carrera.t += dt;
      const p = ve || jugador.pos;
      const d = Math.hypot(p.x - sig.x, p.z - sig.z);
      if (ve && d < 6.5) {
        if (carrera.estado === 'lista') { carrera.estado = 'corriendo'; carrera.t = 0; mensaje('¡Ya!'); }
        carrera.i++; HP.sonido && HP.sonido.hueso && HP.sonido.hueso();
        if (carrera.i >= AROS.length) return terminarCarrera(true);
      }
      if (carrera.estado === 'corriendo' && (!ve || d > 140)) return terminarCarrera(false);
      if (carrera.estado === 'lista' && Math.hypot(p.x - BANDERA.x, p.z - BANDERA.z) > 160) { terminarCarrera(false); return; }
      linea2.hidden = false;
      linea2.textContent = '🏁 ' + fmt(carrera.t) + ' · aro ' + Math.min(carrera.i + 1, AROS.length) + '/' + AROS.length + ' · récord ' + fmt(SEC.carrera || RECORD_SOBRINO);
    }
    marcas.push(() => carreraLista() ? [{ x: BANDERA.x, z: BANDERA.z, icono: '🏁' }] : []);

    // =====================================================================
    // 6) Portales: los cuatro sellos de los guardianes (HISTORIA.md).
    //    Cada uno lleva a una zona de la Hondonada, en este mismo mundo (grietas.js). El siguiente se
    //    abre al sellar la grieta anterior. (Los 10 niveles clásicos se juegan desde el menú.)
    // =====================================================================
    const LUGARES_PORTAL = [[14, 26], [134, -28], [-128, -66], [-28, -186]].map(([x, z]) => lugar(x, z, 1.4));
    const GR = (D.grietas = D.grietas || { selladas: [], rango: [0, 0, 0, 0] });
    const hecho = (i) => GR.selladas.includes(i);
    const abierto = (i) => hecho(i) || HP.historia.desde(['portal', 'mina0', 'islas0', 'crater0'][i]); // los abre la historia
    function cartelDesafio(i) {
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
      const ok = hecho(i), ab = abierto(i);
      x.fillStyle = ok ? 'rgba(255,205,60,.95)' : ab ? 'rgba(255,255,255,.92)' : 'rgba(90,90,90,.8)';
      x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill();
      x.fillStyle = ok ? '#5a3a00' : ab ? '#223' : '#ddd'; x.textAlign = 'center';
      x.font = 'bold 30px system-ui'; x.fillText(ok ? '✔' : ab ? '🌀' : '🔒', 64, 52);
      x.font = 'bold 40px system-ui'; x.fillText(String(i + 1), 64, 100);
      return new THREE.CanvasTexture(c);
    }
    // ---------- el portal: un arco de piedras con un remolino de luz adentro ----------
    const matArco = HP.vestirPiedra(new THREE.MeshStandardMaterial({ flatShading: true }), { tono: 0x8b8274, musgo: 0.8, grano: 0.6, relieve: 1.3 });
    const geoBloque = new THREE.DodecahedronGeometry(0.42, 0);
    const R_PORTAL = 1.35, ALTO_PORTAL = 1.75; // radio del remolino y altura de su centro
    const vertRemolino = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
    const fragRemolino = [
      'uniform float uT; uniform float uFuerza; uniform vec3 uA; uniform vec3 uB; varying vec2 vUv;',
      'void main(){',
      '  vec2 p = vUv * 2.0 - 1.0; float r = length(p); if (r > 1.0) discard;',
      '  float a = atan(p.y, p.x);',
      '  float espiral = sin(a * 3.0 + r * 9.0 - uT * 3.2) * 0.5 + 0.5;',
      '  float espiral2 = sin(a * 5.0 - r * 14.0 + uT * 2.1) * 0.5 + 0.5;',
      '  vec3 c = mix(uA, uB, espiral * 0.7 + espiral2 * 0.3);',
      '  c += vec3(1.0) * smoothstep(0.35, 0.0, r) * 0.55;            // centro brillante',
      '  float borde = smoothstep(1.0, 0.82, r);',
      '  float alfa = borde * mix(0.25, 0.92, uFuerza);',
      '  c = mix(vec3(0.32, 0.33, 0.36), c, uFuerza);                 // cerrado: gris y quieto',
      '  gl_FragColor = vec4(c, alfa);',
      '}'].join('\n');
    const geoRemolino = new THREE.CircleGeometry(R_PORTAL, 40);
    // el portal mira hacia el camino de tierra más cercano, así se ve al pasar
    function caraHaciaCamino(x, z) {
      let mejor = null; for (const [cx, cz] of (M.CAMINO || [])) { const d = Math.hypot(cx - x, cz - z); if (!mejor || d < mejor.d) mejor = { d, cx, cz }; }
      return mejor && mejor.d > 0.5 ? Math.atan2(mejor.cx - x, mejor.cz - z) : 0;
    }
    // arma un portal en (x, z) mirando hacia "cara"; tex: el cartel de arriba
    function crearPortal(L, cara, tex) {
      const g = new THREE.Group(), y = M.alturaEn(L.x, L.z);
      // arco: bloques de piedra en semicírculo sobre dos columnas
      for (let k = 0; k <= 10; k++) {
        const a = Math.PI * k / 10, b = new THREE.Mesh(geoBloque, matArco);
        b.position.set(Math.cos(a) * (R_PORTAL + 0.32), ALTO_PORTAL + Math.sin(a) * (R_PORTAL + 0.32), 0); b.rotation.set(k, k * 2, 0);
        b.castShadow = b.receiveShadow = true; g.add(b);
      }
      for (const lado of [-1, 1]) for (let k = 0; k < 3; k++) {
        const b = new THREE.Mesh(geoBloque, matArco); b.scale.set(1.05, 1.2, 1.05);
        b.position.set(lado * (R_PORTAL + 0.32), 0.35 + k * 0.62, 0); b.rotation.set(k, k * 1.3 + lado, 0); b.castShadow = b.receiveShadow = true; g.add(b);
      }
      const mat = new THREE.ShaderMaterial({ vertexShader: vertRemolino, fragmentShader: fragRemolino, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uT: { value: 0 }, uFuerza: { value: 1 }, uA: { value: new THREE.Color(0x2f6bff) }, uB: { value: new THREE.Color(0x7ff0ff) } } });
      const remolino = new THREE.Mesh(geoRemolino, mat); remolino.position.y = ALTO_PORTAL; g.add(remolino);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, fog: false }));
      sp.scale.set(0.9, 0.9, 1); sp.position.y = ALTO_PORTAL + R_PORTAL + 1.1; g.add(sp);
      const luz = new THREE.Mesh(new THREE.CircleGeometry(1.6, 28), new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.3, depthWrite: false }));
      luz.rotation.x = -Math.PI / 2; luz.position.y = 0.04; luz.scale.set(1, 0.6, 1); g.add(luz);
      g.position.set(L.x, y, L.z); g.rotation.y = cara; escena.add(g);
      // se choca con las columnas; por el medio se pasa
      const nx = Math.sin(cara), nz = Math.cos(cara), lx = nz, lz = -nx; // n: hacia donde mira; l: de costado
      for (const lado of [-1, 1]) C.circulo(L.x + lx * lado * (R_PORTAL + 0.32), L.z + lz * lado * (R_PORTAL + 0.32), 0.5, 3);
      return { g, sp, luz, remolino, x: L.x, z: L.z, nx, nz, lx, lz, cara };
    }
    const portales = LUGARES_PORTAL.map((L, i) => Object.assign(crearPortal(L, caraHaciaCamino(L.x, L.z), cartelDesafio(i)), { i }));
    function refrescarPortales() {
      portales.forEach((d) => {
        d.sp.material.map.dispose(); d.sp.material.map = cartelDesafio(d.i); d.sp.material.needsUpdate = true;
        const ok = hecho(d.i), ab = abierto(d.i), u = d.remolino.material.uniforms;
        u.uFuerza.value = ab ? 1 : 0;
        u.uA.value.set(ok ? 0xff9a1f : 0x2f6bff); u.uB.value.set(ok ? 0xffe27a : 0x7ff0ff);
        d.luz.visible = ab; d.luz.material.color.set(ok ? 0xffc23a : 0x7fd8ff);
      });
    }
    refrescarPortales();
    let ladoEntrada = 1, bloqueoPortal = -1; // por dónde entraste, y el portal recién usado (no vuelve a tragarte al salir)
    function entrarPortal(i) {
      if (!abierto(i)) { mensaje(i ? '🔒 El portal ' + (i + 1) + ' todavía está cerrado: se abre más adelante en la historia.' : '🔒 El portal está dormido. Todavía no es el momento.'); return false; }
      const d = portales[i]; ladoEntrada = Math.sign((jugador.pos.x - d.x) * d.nx + (jugador.pos.z - d.z) * d.nz) || 1;
      bloqueoPortal = i; GR.lado = ladoEntrada;
      return HP.grietas.entrar(i);
    }
    // salís por el mismo portal, del lado por donde entraste, mirando hacia afuera
    function salidaDe(i) {
      const p = portales[i], l = GR.lado || 1; bloqueoPortal = i;
      return { x: p.x + p.nx * l * 2.8, z: p.z + p.nz * l * 2.8, r: Math.atan2(p.nx * l, p.nz * l) };
    }
    portales.forEach((d) => HP.puntos.push({
      extra: true, x: d.x, z: d.z, r: 2.6,
      aviso: () => 'Portal ' + (d.i + 1) + (abierto(d.i) ? ' · ' + M.ZONAS[d.i].nombre + (hecho(d.i) ? ' · sellada ✔ (volver a entrar)' : '') : ' · 🔒 dormido'),
      al: () => entrarPortal(d.i),
    }));
    marcas.push(() => portales.map((d) => ({ x: d.x, z: d.z, icono: hecho(d.i) ? '🏆' : abierto(d.i) ? '🌀' : '🔒' })));

    // =====================================================================
    // cada cuadro
    // =====================================================================
    const cerca = (x, z, r) => Math.abs(jugador.pos.x - x) < r && Math.abs(jugador.pos.z - z) < r;
    // ---------- sonidos de animales y agua ----------
    const S = () => HP.sonido;
    function sonar(nombre, x, z, alcance) {
      const s = S(); if (!s || !s[nombre]) return;
      const dx = x - jugador.pos.x, dz = z - jugador.pos.z, d = Math.hypot(dx, dz); if (d > alcance) return;
      const a = Math.atan2(dx, dz) - (jugador.rumbo || 0);
      s[nombre](Math.pow(1 - d / alcance, 1.5), Math.max(-0.8, Math.min(0.8, -Math.sin(a))));
    }
    let tGallina = 2, tJabali = 4, tRana = 3, tOrilla = 1;
    function sonidosAnimales(dt, noche) {
      // gallinas: cacarean de día cuando estás cerca de la granja
      if ((tGallina -= dt) <= 0) {
        tGallina = 1.5 + Math.random() * 4;
        const cerc = gallinas.filter((ga) => cerca(ga.x, ga.z, 35)); if (cerc.length && !noche) { const ga = cerc[Math.floor(Math.random() * cerc.length)]; sonar('gallina', ga.x, ga.z, 35); }
      }
      // jabalíes: gruñen de vez en cuando
      if ((tJabali -= dt) <= 0) {
        tJabali = 3 + Math.random() * 6;
        const j = jabalies.find((j) => j.g.visible && cerca(j.x, j.z, 40)); if (j) sonar('jabali', j.x, j.z, 40);
      }
      // laguna: el agua de la orilla siempre; las ranas, de noche
      for (const L of (M.LAGOS || [])) {
        const d = Math.hypot(jugador.pos.x - L.x, jugador.pos.z - L.z); if (d > L.r + 30) continue;
        if ((tOrilla -= dt) <= 0) { tOrilla = 1.2 + Math.random() * 2; const a = Math.atan2(jugador.pos.z - L.z, jugador.pos.x - L.x) + (Math.random() - 0.5); sonar('orilla', L.x + Math.cos(a) * L.r, L.z + Math.sin(a) * L.r, 26); }
        if (noche && (tRana -= dt) <= 0) { tRana = 0.6 + Math.random() * 2.5; const a = Math.random() * Math.PI * 2; sonar('rana', L.x + Math.cos(a) * L.r * 0.9, L.z + Math.sin(a) * L.r * 0.9, 45); }
      }
    }

    function actualizar(dt, t) {
      const dn = HP.diaNoche, dia = dn ? dn.dia : 1, noche = dn ? dn.esNoche : false;
      if (cerca(CASA_GALLINAS.x, CASA_GALLINAS.z, 160)) for (const ga of gallinas) actualizarGallina(ga, dt, t, noche);
      for (const j of jabalies) if (cerca(j.x, j.z, 140)) { j.g.visible = true; actualizarJabali(j, dt, t); } else j.g.visible = false;
      actualizarPajaros(dt, t, dia);
      const L = luciernagas.material.uniforms; L.uT.value = t; L.uCentro.value.copy(jugador.pos); L.uFuerza.value = Math.max(0, 1 - dia * 2.2) * (1 - (HP.clima ? HP.clima.actual.lluvia : 0)) * (jugador.pos.x < 300 ? 1 : 0);
      luciernagas.visible = L.uFuerza.value > 0.01;
      // Don Ramón: mira al jugador cuando está cerca
      const Tm = tomas.lugar || TOMAS; // la historia lo puede llevar a la plaza
      if (tomas.g.position.x !== Tm.x || tomas.g.position.z !== Tm.z) { tomas.g.position.set(Tm.x, M.alturaEn(Tm.x, Tm.z) + (M.enManzana(Tm.x, Tm.z) ? 0.15 : 0), Tm.z); if (Tm.h != null) tomas.h = Tm.h; }
      if (tomas.mixer && cerca(Tm.x, Tm.z, 60)) {
        tomas.mixer.update(dt);
        const dx = jugador.pos.x - Tm.x, dz = jugador.pos.z - Tm.z;
        const meta = Tm.h != null ? Tm.h : Math.hypot(dx, dz) < 10 ? Math.atan2(dx, dz) : Math.PI;
        tomas.h += angulo(meta - tomas.h) * Math.min(1, dt * 3); tomas.g.rotation.y = tomas.h;
      }
      const Rm = ramon.lugar || RAMON; ramon.g.visible = !!ramon.lugar || presente();
      if (ramon.g.position.x !== Rm.x || ramon.g.position.z !== Rm.z) { ramon.g.position.set(Rm.x, M.alturaEn(Rm.x, Rm.z) + (M.enManzana && M.enManzana(Rm.x, Rm.z) ? 0.15 : 0), Rm.z); if (Rm.h != null) ramon.h = Rm.h; }
      if (ramon.g.visible && ramon.mixer && cerca(Rm.x, Rm.z, 60)) {
        ramon.mixer.update(dt);
        const dx = jugador.pos.x - Rm.x, dz = jugador.pos.z - Rm.z;
        const meta = Math.hypot(dx, dz) < 9 ? Math.atan2(dx, dz) : Rm.h != null ? Rm.h : 2.4;
        ramon.h += angulo(meta - ramon.h) * Math.min(1, dt * 3); ramon.g.rotation.y = ramon.h;
      }
      if (BANDERA.g) { BANDERA.g.visible = carreraLista(); BANDERA.g.userData.tela.rotation.y = Math.sin(t * 3) * 0.25; }
      for (const d of portales) {
        if (!cerca(d.x, d.z, 90)) continue;
        d.remolino.material.uniforms.uT.value = t + d.i;
        if (d.luz.visible) d.luz.material.opacity = 0.22 + Math.sin(t * 2.5 + d.i) * 0.1;
        // caminar a través del remolino te mete en el portal
        const rx = jugador.pos.x - d.x, rz = jugador.pos.z - d.z, dn = rx * d.nx + rz * d.nz, dl = rx * d.lx + rz * d.lz, dist = Math.hypot(rx, rz);
        if (bloqueoPortal === d.i) { if (dist > 3.6) bloqueoPortal = -1; continue; }
        if (!HP.pausado && Math.abs(dn) < 0.45 && Math.abs(dl) < R_PORTAL - 0.25 && !(HP.vehiculos && HP.vehiculos.conduciendo)) { bloqueoPortal = d.i; entrarPortal(d.i); }
      }
      actualizarCarrera(dt);
      sonidosAnimales(dt, noche);
      if (corazones.length) actualizarCorazones(dt);
      actualizarPedido(dt, t);
      if (tDialogo > 0 && (tDialogo -= dt) <= 0) dialogo.classList.remove('visible');
    }
    return { actualizar, get pedido() { return pedido; }, atenderPedido, TOMAS, tomas, hablarTomas, gallinas, jabalies, portales, crearPortal, refrescarPortales, salidaDe, ramon, carrera, AROS, BANDERA, RAMON, entrarPortal, decir };
  };
})();
