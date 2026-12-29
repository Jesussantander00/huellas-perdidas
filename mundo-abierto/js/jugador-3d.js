// ============================================================
// Mundo abierto · jugador: movimiento libre en X y Z, salto y colisiones
// ============================================================
// El personaje camina hacia donde mira la cámara. Pisa siempre el terreno
// (la altura exacta de la malla), no puede trepar pendientes muy empinadas y
// no puede salir del valle. El cuerpo es el niño del juego (modelo de
// Mixamo) con sus animaciones reales; si no está disponible, un muñeco simple.
(function () {
  const HP = window.HP = window.HP || {};
  const CAMINAR = 4.2, CORRER = 8.5, ACEL = 14, GRAVEDAD = 22, SALTO = 7.2;
  const PENDIENTE_MAX = 0.68; // normal.y mínima que se puede subir (≈ 47°)

  function crearCuerpo() {
    const g = new THREE.Group();
    const piel = new THREE.MeshStandardMaterial({ color: 0xe0a77f, roughness: 0.7 });
    const ropa = new THREE.MeshStandardMaterial({ color: 0x2b3442, roughness: 0.85 });
    const pantalon = new THREE.MeshStandardMaterial({ color: 0x3a4a63, roughness: 0.9 });
    const bufanda = new THREE.MeshStandardMaterial({ color: 0xc8322b, roughness: 0.8 });
    const pelo = new THREE.MeshStandardMaterial({ color: 0x2a1c14, roughness: 0.9 });
    const caja = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; return o; };
    const pivote = (x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); g.add(p); return p; };
    const torso = caja(0.46, 0.56, 0.26, ropa, 0, 1.08, 0); g.add(torso);
    const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), piel); cabeza.position.set(0, 1.58, 0); cabeza.castShadow = true; g.add(cabeza);
    const gorro = new THREE.Mesh(new THREE.SphereGeometry(0.215, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), pelo); gorro.position.set(0, 1.6, -0.01); g.add(gorro);
    g.add(caja(0.5, 0.12, 0.3, bufanda, 0, 1.38, 0));
    const cola = caja(0.12, 0.34, 0.05, bufanda, 0.1, 1.2, -0.16); g.add(cola);
    const brazoI = pivote(-0.3, 1.32, 0), brazoD = pivote(0.3, 1.32, 0);
    brazoI.add(caja(0.13, 0.55, 0.14, ropa, 0, -0.27, 0)); brazoD.add(caja(0.13, 0.55, 0.14, ropa, 0, -0.27, 0));
    const piernaI = pivote(-0.12, 0.8, 0), piernaD = pivote(0.12, 0.8, 0);
    piernaI.add(caja(0.17, 0.8, 0.19, pantalon, 0, -0.4, 0)); piernaD.add(caja(0.17, 0.8, 0.19, pantalon, 0, -0.4, 0));
    return { g, brazoI, brazoD, piernaI, piernaD, cola };
  }

  // ---- el niño del juego (del menú: MODELO_GLB + MODELO_TEX + ANIM_MIXAMO; solo: modelos/nino*) ----
  // "correr" viene en el modelo; "quieto", "salto", "cae" y "aterriza" son de Mixamo.
  // Caminar = el mismo correr, más lento. La cadera no se desplaza: la física mueve al niño.
  async function cargarNino(cuerpo) {
    const [gltf, AM] = await Promise.all([
      HP.cargarGLB('MODELO_GLB', '../modelos/nino.glb'),
      HP.cargarJSON('ANIM_MIXAMO', '../modelos/nino_animaciones.json').catch(() => null),
    ]);
    const texs = HP.global('MODELO_TEX') || ['../modelos/nino_textura_0.jpg', '../modelos/nino_textura_1.jpg'];
    const modelo = gltf.scene;
    const tl = new THREE.TextureLoader();
    const mapas = texs ? texs.map((u) => { const t = tl.load(u); t.flipY = false; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }) : [];
    modelo.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
        if (mapas.length) m.map = /Body/.test(m.name) ? mapas[0] : mapas[1];
        m.metalness = 0; m.roughness = 0.75; m.envMapIntensity = 0.7; m.needsUpdate = true;
      });
    });
    modelo.updateMatrixWorld(true);
    const caja = new THREE.Box3().setFromObject(modelo), alto = caja.max.y - caja.min.y;
    const esc = 1.45 / alto, centro = caja.getCenter(new THREE.Vector3());
    modelo.scale.setScalar(esc);
    modelo.position.set(-centro.x * esc, -caja.min.y * esc, -centro.z * esc);
    const enSitio = (clip, fijarY) => {
      for (const t of clip.tracks) if (/Hips\.position$/.test(t.name)) {
        const v = t.values; for (let i = 0; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; if (fijarY) v[i + 1] = v[1]; }
      }
      return clip;
    };
    const mixer = new THREE.AnimationMixer(modelo), acc = {};
    if (gltf.animations[0]) acc.correr = mixer.clipAction(enSitio(gltf.animations[0]));
    if (AM) for (const k of ['quieto', 'salto', 'cae', 'aterriza']) {
      const d = AM[k]; if (!d) continue;
      const pistas = d.p.map((p) => /quaternion$/.test(p.n) ? new THREE.QuaternionKeyframeTrack(p.n, p.t, Float32Array.from(p.v)) : new THREE.VectorKeyframeTrack(p.n, p.t, Float32Array.from(p.v)));
      acc[k] = mixer.clipAction(enSitio(new THREE.AnimationClip(k, d.d, pistas), k === 'salto'));
    }
    if (acc.aterriza) { acc.aterriza.setLoop(THREE.LoopOnce, 1); acc.aterriza.clampWhenFinished = true; }
    if (acc.salto) { acc.salto.setLoop(THREE.LoopOnce, 1); acc.salto.clampWhenFinished = true; }
    for (const a of Object.values(acc)) { a.enabled = true; a.setEffectiveWeight(0); a.play(); }
    // se esconde el muñeco y entra el niño
    for (const c of [...cuerpo.g.children]) c.visible = false;
    cuerpo.g.add(modelo);
    cuerpo.nino = { mixer, acc, peso: { correr: 0, quieto: 1, salto: 0, cae: 0, aterriza: 0 }, aire: 0, tAterriza: 0 };
    console.info('[jugador] niño cargado: ' + Object.keys(acc).join(', '));
  }
  function animarNino(N, dt, rapidez, enSuelo, vy, saltoNuevo, aterrizo) {
    const obj = { correr: 0, quieto: 0, salto: 0, cae: 0, aterriza: 0 };
    if (saltoNuevo && N.acc.salto) { N.acc.salto.reset().play(); N.aire = 0; }
    if (aterrizo && N.acc.aterriza && rapidez < 2) { N.acc.aterriza.reset().play(); N.tAterriza = 0.45; }
    N.tAterriza -= dt;
    if (!enSuelo) { N.aire += dt; if (vy > 0 || N.aire < 0.5) obj.salto = 1; else obj.cae = 1; }
    else if (N.tAterriza > 0) obj.aterriza = 1;
    else if (rapidez > 0.4) obj.correr = 1;
    else obj.quieto = 1;
    if (!N.acc.salto) { obj.cae += obj.salto; obj.salto = 0; }
    if (!N.acc.cae) { obj.correr += obj.cae; obj.cae = 0; }
    if (!N.acc.quieto) { obj.correr += obj.quieto; obj.quieto = 0; }
    const k = 1 - Math.exp(-10 * dt);
    for (const n in N.acc) {
      N.peso[n] += ((obj[n] || 0) - N.peso[n]) * k;
      N.acc[n].setEffectiveWeight(N.peso[n]);
    }
    // caminar y correr con la misma animación: más lenta al caminar (los pies no "patinan")
    if (N.acc.correr) N.acc.correr.timeScale = enSuelo ? Math.max(0.45, Math.min(1.15, rapidez / 7)) : 0.6;
    N.mixer.update(dt);
  }

  HP.crearJugador = function (escena, inicio) {
    const M = HP.mundo;
    const cuerpo = crearCuerpo();
    escena.add(cuerpo.g);
    cargarNino(cuerpo).catch((e) => console.info('[jugador] sin modelo del niño (se usa el muñeco): ' + e.message));
    const pos = new THREE.Vector3(inicio.x, M.alturaEn(inicio.x, inicio.z), inicio.z);
    const vel = new THREE.Vector3();
    let vy = 0, enSuelo = true, rumbo = inicio.rumbo || Math.PI, fase = 0, coyote = 0, dobleUsado = false;

    // ---- arriba de un vehículo: el cuerpo va en el asiento y la física la hace el vehículo ----
    let montado = null;
    function montar(padre, asiento, verCuerpo) {
      montado = padre; padre.add(cuerpo.g);
      cuerpo.g.position.copy(asiento); cuerpo.g.rotation.set(0, Math.PI, 0); cuerpo.g.visible = verCuerpo;
      vel.set(0, 0, 0); vy = 0;
    }
    function desmontar(x, z, r) {
      montado = null; escena.add(cuerpo.g); cuerpo.g.visible = true; cuerpo.g.rotation.set(0, r, 0);
      pos.set(x, M.alturaEn(x, z), z); vel.set(0, 0, 0); vy = 0; enSuelo = true; rumbo = r;
    }
    // llevar al jugador a otro lugar (las pistas de desafío): y opcional, si no, al suelo
    function teletransportar(x, z, r, y) {
      pos.set(x, y != null ? y : M.alturaEn(x, z), z); vel.set(0, 0, 0); vy = 0; enSuelo = true; if (r != null) rumbo = r;
      cuerpo.g.position.copy(pos);
    }
    function actualizar(dt, E, yawCamara) {
      if (montado) { if (cuerpo.nino) animarNino(cuerpo.nino, dt, 0, true, 0, false, false); return; }
      // dirección deseada relativa a la cámara
      const s = Math.sin(yawCamara), c = Math.cos(yawCamara);
      const dx = E.mx * c + E.mz * s, dz = -E.mx * s + E.mz * c;
      const fuerza = Math.min(1, Math.hypot(E.mx, E.mz));
      const prof = M.agua ? M.agua(pos.x, pos.z) : 0;           // en el agua se camina más lento
      const vMax = (E.correr ? CORRER : CAMINAR) * fuerza * (prof > 0.2 ? Math.max(0.4, 1 - prof * 0.5) : 1);
      const l = Math.hypot(dx, dz) || 1;
      const objX = dx / l * vMax, objZ = dz / l * vMax;
      const k = 1 - Math.exp(-(enSuelo ? ACEL : ACEL * 0.3) * dt); // en el aire se controla menos
      vel.x += (objX - vel.x) * k; vel.z += (objZ - vel.z) * k;

      // paso horizontal con colisión de pendiente: si es muy empinado y subimos, se frena
      let nx = pos.x + vel.x * dt, nz = pos.z + vel.z * dt;
      const enPista = !!(HP.pista && HP.pista.activa);
      const hA = M.alturaEn(pos.x, pos.z), hN = M.alturaEn(nx, nz);
      if (!enPista && hN > hA + 0.02) {
        const n = M.normalEn(nx, nz);
        if (n.y < PENDIENTE_MAX) {
          // se desliza a lo largo de la pendiente (quita la parte que va cuesta arriba)
          const lh = Math.hypot(n.x, n.z) || 1, ux = -n.x / lh, uz = -n.z / lh;
          const contra = vel.x * ux + vel.z * uz;
          if (contra > 0) { vel.x -= ux * contra; vel.z -= uz * contra; }
          nx = pos.x + vel.x * dt; nz = pos.z + vel.z * dt;
        }
      }
      // límite del mundo: el valle, la carretera y el desierto (además las montañas ya son muy empinadas).
      // Si el paso entero sale del mundo, se prueba deslizando solo en X o solo en Z.
      if (!enPista && !M.dentro(nx, nz)) {
        if (M.dentro(nx, pos.z)) { nz = pos.z; vel.z = 0; }
        else if (M.dentro(pos.x, nz)) { nx = pos.x; vel.x = 0; }
        else { nx = pos.x; nz = pos.z; vel.x = vel.z = 0; }
      }
      pos.x = nx; pos.z = nz;
      // árboles, rocas, casas y cercas
      // en una pista de desafío solo cuentan sus plataformas (flota por encima de árboles y casas)
      if (enPista ? HP.pista.resolver(pos) : M.colisiones.resolver(pos, 0.35, pos.y)) {
        // si chocó, la velocidad que iba contra el obstáculo se pierde (no "empuja" para siempre)
        const dx = pos.x - (nx), dz = pos.z - (nz), l = Math.hypot(dx, dz);
        if (l > 1e-4) { const ux = dx / l, uz = dz / l, c = vel.x * ux + vel.z * uz; if (c < 0) { vel.x -= ux * c; vel.z -= uz * c; } }
      }

      // vertical: salto y gravedad
      const suelo = enPista ? Math.max(M.alturaEn(pos.x, pos.z), HP.pista.suelo(pos.x, pos.z, pos.y)) : M.alturaEn(pos.x, pos.z);
      coyote = enSuelo ? 0.12 : coyote - dt;
      if (enSuelo) dobleUsado = false;
      let saltoNuevo = false; const estabaEnSuelo = enSuelo;
      const fSalto = HP.saltoPista || 1;
      if (E.saltar && coyote > 0) { vy = SALTO * fSalto; enSuelo = false; coyote = 0; saltoNuevo = true; }
      else if (E.saltar && HP.dobleSalto && !dobleUsado && !enSuelo) { vy = SALTO * fSalto * 0.9; dobleUsado = true; saltoNuevo = true; }
      E.saltar = false;
      vy -= GRAVEDAD * dt;
      pos.y += vy * dt;
      // pegado al suelo al bajar lomas caminando (no "vuela" en cada bajada)
      if (pos.y <= suelo || (enSuelo && vy <= 0 && pos.y - suelo < 0.35)) { pos.y = suelo; vy = 0; enSuelo = true; }
      else enSuelo = false;

      // girar hacia donde camina
      const rapidez = Math.hypot(vel.x, vel.z);
      if (rapidez > 0.3) {
        const obj = Math.atan2(vel.x, vel.z);
        let d = obj - rumbo; d = Math.atan2(Math.sin(d), Math.cos(d));
        rumbo += d * (1 - Math.exp(-12 * dt));
      }
      cuerpo.g.position.copy(pos);
      cuerpo.g.rotation.y = rumbo;

      if (cuerpo.nino) { animarNino(cuerpo.nino, dt, rapidez, enSuelo, vy, saltoNuevo, enSuelo && !estabaEnSuelo && !saltoNuevo); return; }
      // animación simple del muñeco (si no cargó el niño)
      fase += dt * (2.2 + rapidez * 1.25);
      const amp = enSuelo ? Math.min(1, rapidez / CORRER) * 0.95 : 0.4;
      const sw = Math.sin(fase) * amp;
      cuerpo.piernaI.rotation.x = sw; cuerpo.piernaD.rotation.x = -sw;
      cuerpo.brazoI.rotation.x = -sw * 0.8; cuerpo.brazoD.rotation.x = sw * 0.8;
      cuerpo.cola.rotation.x = 0.2 + rapidez * 0.06 + Math.sin(fase * 2) * 0.1;
      cuerpo.g.position.y += enSuelo ? Math.abs(Math.cos(fase)) * 0.05 * amp : 0;
    }
    return { pos, vel, actualizar, montar, desmontar, teletransportar, fijarRumbo(r) { rumbo = r; }, get montado() { return !!montado; }, get enSuelo() { return enSuelo; }, get rumbo() { return rumbo; }, objeto: cuerpo.g };
  };
})();
