// ============================================================
// Mundo abierto · el perro (Shiba Inu de Quaternius, CC0)
// ============================================================
// Al empezar está perdido en la zona de búsqueda: olfatea el suelo y mira
// alrededor. Cuando lo encontrás corre hacia vos y desde ahí te sigue a todos
// lados (camina, galopa si quedó lejos y se sienta a esperarte cuando parás).
(function () {
  const HP = window.HP = window.HP || {};
  const LARGO = 0.95, GIRO_MODELO = 0; // el modelo mira hacia +Z

  HP.crearPerro = function (escena, lugar) {
    const M = HP.mundo;
    const grupo = new THREE.Group(); escena.add(grupo);
    const pos = new THREE.Vector3(lugar.x, M.alturaEn(lugar.x, lugar.z), lugar.z);
    const perro = { pos, grupo, estado: 'perdido', listo: false, rumbo: lugar.rumbo || 0, rapidez: 0 };
    let mixer = null, acc = {}, actual = null, tEstado = 0;

    function poner(nombre, fundido = 0.3) {
      const a = acc[nombre]; if (!a || a === actual) return;
      a.reset().setEffectiveWeight(1).play();
      if (actual) actual.crossFadeTo(a, fundido, false);
      actual = a;
    }

    HP.cargarGLB('SHIBA_GLB', '../modelos/perro_shiba.glb').then((gltf) => {
      const m = gltf.scene;
      m.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = o.geometry.attributes.position.count > 400; o.receiveShadow = true; o.frustumCulled = false;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((mt) => { mt.metalness = 0; mt.roughness = Math.max(mt.roughness, 0.75); mt.envMapIntensity = 0.7; mt.flatShading = false; });
        if (HP.suavizar) HP.suavizar(o.geometry); // sin facetas
      });
      // la caja se mide con la piel ya deformada por los huesos (el esqueleto y la
      // malla vienen en escalas distintas, así que la caja normal no sirve)
      const cajaPiel = () => {
        m.updateMatrixWorld(true);
        const c = new THREE.Box3(), v = new THREE.Vector3();
        m.traverse((o) => {
          if (!o.isSkinnedMesh) return;
          o.skeleton.update();
          const n = o.geometry.attributes.position.count;
          for (let i = 0; i < n; i += 7) { v.fromBufferAttribute(o.geometry.attributes.position, i); o.boneTransform(i, v); c.expandByPoint(o.localToWorld(v)); }
        });
        return c;
      };
      let caja = cajaPiel(); const tam = caja.getSize(new THREE.Vector3());
      m.scale.multiplyScalar(LARGO / Math.max(tam.x, tam.z));
      caja = cajaPiel();
      const c = caja.getCenter(new THREE.Vector3());
      m.position.set(-c.x, -caja.min.y, -c.z); m.rotation.y = GIRO_MODELO;
      grupo.add(m);
      mixer = new THREE.AnimationMixer(m);
      for (const clip of gltf.animations) acc[clip.name.split('|').pop()] = mixer.clipAction(clip);
      perro.listo = true;
      poner(perro.montado && perro.animMontado ? perro.animMontado : 'Idle_2_HeadLow', 0);
    }).catch((e) => console.warn('[perro] no se pudo cargar', e));

    perro.encontrar = function () { if (perro.estado === 'perdido') { perro.estado = 'feliz'; tEstado = 0; } };
    // salta de alegría (cuando lo acariciás)
    perro.festejar = function () { if (perro.estado === 'sigue') { perro.estado = 'feliz'; tEstado = 0; } };
    let tQuieto = 0;

    const tmp = new THREE.Vector3();
    // arriba de un vehículo: va sentado en su lugar (sigue mirando hacia adelante)
    perro.montado = false;
    perro.montadoEn = null;
    perro.montar = function (padre, asiento, anim = 'Idle', escala = 1) {
      grupo.scale.setScalar(escala);
      perro.montado = true; perro.montadoEn = padre; padre.add(grupo);
      grupo.position.copy(asiento); grupo.rotation.set(0, Math.PI, 0);
      if (mixer) poner(anim, 0.2); else perro.animMontado = anim;
    };
    perro.bajar = function (x, z) {
      perro.montado = false; perro.montadoEn = null; grupo.scale.setScalar(1); escena.add(grupo);
      pos.set(x, M.alturaEn(x, z), z); grupo.position.copy(pos); perro.rapidez = 0;
    };
    let perroEnAgua = false, tSacudon = 0;
    perro.foco = null; // { obj: { x, z }, hasta: segundos, distancia } — algo que le llama la atención
    perro.actualizar = function (dt, jugador) {
      if (perro.montado) { grupo.getWorldPosition(pos); if (mixer) mixer.update(dt); return; }
      tEstado += dt;
      let objX = pos.x, objZ = pos.z, vMax = 0;
      const dJ = Math.hypot(jugador.pos.x - pos.x, jugador.pos.z - pos.z);
      if (perro.estado === 'perdido') {
        // olfatea, mira alrededor y a veces come algo del suelo; si te ve cerca, te mira
        if (dJ < 9) { perro.rumboObj = Math.atan2(jugador.pos.x - pos.x, jugador.pos.z - pos.z); poner('Idle'); }
        else { const ciclo = tEstado % 14; poner(ciclo < 7 ? 'Idle_2_HeadLow' : ciclo < 10 ? 'Idle_2' : 'Eating'); }
      } else if (perro.estado === 'feliz') {
        // salta de alegría un momento y después corre hacia vos
        perro.rumboObj = Math.atan2(jugador.pos.x - pos.x, jugador.pos.z - pos.z);
        if (tEstado < 1.4) poner('Gallop_Jump', 0.15); else perro.estado = 'sigue';
      } else if (perro.foco && perro.foco.hasta > 0 && dJ < 30) {
        // algo le llamó la atención (un jabalí, las gallinas): corre hasta ahí y se queda mirando
        const f = perro.foco.obj, fx = f.x - pos.x, fz = f.z - pos.z, df = Math.hypot(fx, fz) || 1;
        const cerca = perro.foco.distancia || 3.5;
        objX = f.x - fx / df * cerca; objZ = f.z - fz / df * cerca;
        vMax = df > cerca + 0.5 ? 7.5 : 0;
        if (!vMax) perro.rumboObj = Math.atan2(fx, fz);
        if ((perro.foco.hasta -= dt) <= 0) perro.foco = null;
      } else {
        // te sigue: un poco atrás y al costado
        const r = jugador.rumbo;
        objX = jugador.pos.x - Math.sin(r) * 1.8 + Math.cos(r) * 1.1;
        objZ = jugador.pos.z - Math.cos(r) * 1.8 - Math.sin(r) * 1.1;
        const d = Math.hypot(objX - pos.x, objZ - pos.z);
        vMax = d > 7 ? 9.5 : d > 1.2 ? Math.min(5, 1.5 + d) : 0;
        if (d > 40) { pos.set(objX, M.alturaEn(objX, objZ), objZ); } // si quedó muy lejos, aparece atrás tuyo
      }
      // moverse hacia el objetivo
      const dx = objX - pos.x, dz = objZ - pos.z, l = Math.hypot(dx, dz);
      perro.rapidez += (vMax - perro.rapidez) * (1 - Math.exp(-6 * dt));
      if (l > 0.05 && perro.rapidez > 0.05) {
        const paso = Math.min(l, perro.rapidez * dt);
        pos.x += dx / l * paso; pos.z += dz / l * paso;
        perro.rumboObj = Math.atan2(dx, dz);
        M.colisiones.resolver(pos, 0.3, null);
      }
      pos.y = M.alturaEn(pos.x, pos.z);
      if (perro.estado === 'sigue') {
        if (perro.rapidez > 6) poner('Gallop', 0.25); else if (perro.rapidez > 0.6) poner('Walk', 0.25);
        else {
          // quieto un rato: olfatea el piso o busca algo, y vuelve a mirarte
          tQuieto += dt; const c = tQuieto % 16;
          if (tQuieto > 5 && c < 4) poner('Idle_2_HeadLow', 0.5); else if (tQuieto > 5 && c > 10 && c < 13) poner('Eating', 0.5);
          else { poner('Idle', 0.4); perro.rumboObj = Math.atan2(jugador.pos.x - pos.x, jugador.pos.z - pos.z); }
        }
        if (perro.rapidez > 0.6) tQuieto = 0;
        if (acc.Walk) acc.Walk.timeScale = Math.max(0.7, perro.rapidez / 2.6);
      }
      if (perro.rumboObj != null) { let d = perro.rumboObj - perro.rumbo; d = Math.atan2(Math.sin(d), Math.cos(d)); perro.rumbo += d * (1 - Math.exp(-6 * dt)); }
      grupo.position.copy(pos); grupo.rotation.y = perro.rumbo;
      // al salir del agua se sacude
      const mojado = M.agua ? M.agua(pos.x, pos.z) > 0.15 : false;
      if (perroEnAgua && !mojado && perro.estado === 'sigue') { tSacudon = 0.8; HP.sonido && HP.sonido.sacudon && HP.sonido.sacudon(); }
      perroEnAgua = mojado;
      if (tSacudon > 0) { tSacudon -= dt; grupo.rotation.z = Math.sin(tSacudon * 45) * 0.3 * (tSacudon / 0.8); vMax = 0; } else grupo.rotation.z = 0;
      // se inclina con la pendiente
      const n = M.normalEn(pos.x, pos.z);
      tmp.set(n.x, n.y, n.z);
      grupo.rotation.x = -Math.atan2(n.z * Math.cos(perro.rumbo) + n.x * Math.sin(perro.rumbo), n.y) * 0.8;
      if (mixer) mixer.update(dt);
    };
    return perro;
  };
})();
