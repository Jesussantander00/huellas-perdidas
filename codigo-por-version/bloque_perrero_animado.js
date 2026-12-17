
  // ============================================================
  // v45 · Perreros con cuerpo de persona y animaciones reales (Granjero de Quaternius, CC0)
  // ============================================================
  // window.GRANJERO_GLB trae el modelo con esqueleto y 7 animaciones: Idle, Walk, Run,
  // Idle_Sword, Sword_Slash, HitRecieve y Death. La lógica de v37 (patrulla, persigue,
  // prepara, golpe, recupera) no cambia: aquí solo se elige qué animación se ve.
  // La red se arma con código y va en la mano derecha (hueso Wrist.R).
  G.granjero = null;
  const PR45 = { alto: 1.8, slash: { arriba: 0.3, impacto: 0.5, fin: 1.0 } };
  (function cargarGranjero45() {
    if (!window.GRANJERO_GLB || typeof THREE.GLTFLoader === 'undefined' || !THREE.SkeletonUtils) return;
    try {
      const bin = atob(window.GRANJERO_GLB), buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      new THREE.GLTFLoader().parse(buf.buffer, '', (gltf) => {
        gltf.scene.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = o.geometry.attributes.position.count > 400; o.receiveShadow = true; // rendimiento: solo las mallas grandes dan sombra
          if (o.isSkinnedMesh) o.frustumCulled = false; // si no, el torso desaparece (su caja de recorte no sigue la animación)
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach((m) => { m.metalness = 0; m.roughness = Math.max(m.roughness, 0.75); (m.userData.srgb || (m.userData.srgb = true, m.color.convertLinearToSRGB())); }); // colores de glTF (lineales) a sRGB
        });
        G.granjero = { escena: gltf.scene, clips: gltf.animations };
        medirSlash45();
        perreros.forEach(vestirGranjero45);
      }, (e) => console.warn('No se pudo cargar el granjero; quedan los perreros anteriores.', e));
    } catch (e) { console.warn('Granjero no disponible', e); }
  })();

  // mide en el corte (Sword_Slash) cuándo la mano está más arriba y cuándo baja del todo
  function medirSlash45() {
    const clip = G.granjero.clips.find((c) => c.name === 'Sword_Slash'); if (!clip) return;
    const m = THREE.SkeletonUtils.clone(G.granjero.escena), mano = m.getObjectByName('WristR') || m.getObjectByName('Wrist.R');
    if (!mano) return;
    const mx = new THREE.AnimationMixer(m), a = mx.clipAction(clip); a.play();
    const v = new THREE.Vector3(); let tMax = 0, yMax = -1e9, tMin = 0, yMin = 1e9;
    const pasos = 40;
    for (let i = 0; i <= pasos; i++) {
      a.time = clip.duration * i / pasos; mx.update(0); m.updateMatrixWorld(true); mano.getWorldPosition(v);
      if (v.y > yMax) { yMax = v.y; tMax = a.time; }
    }
    for (let i = 0; i <= pasos; i++) {
      const t = clip.duration * i / pasos; if (t <= tMax) continue;
      a.time = t; mx.update(0); m.updateMatrixWorld(true); mano.getWorldPosition(v);
      if (v.y < yMin) { yMin = v.y; tMin = t; }
    }
    PR45.slash = { arriba: tMax, impacto: tMin || clip.duration * 0.5, fin: clip.duration };
  }

  function crearRed45() {
    const red = new THREE.Group();
    const matPalo = new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: 0.5, metalness: 0.3 });
    const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.25, 8), matPalo);
    palo.position.y = 0.45; // el palo sale de la mano hacia arriba (eje Y local)
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.02, 8, 24), new THREE.MeshStandardMaterial({ color: 0xc8302a, roughness: 0.6 }));
    aro.position.y = 1.32; aro.rotation.x = Math.PI / 2;
    // la bolsa de malla sale del aro, más allá de la punta del palo
    const bolsa = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xf2f2ea, wireframe: true, transparent: true, opacity: 0.8 }));
    bolsa.position.y = 1.32; bolsa.scale.y = 1.5;
    palo.castShadow = aro.castShadow = true;
    red.add(palo, aro, bolsa);
    return red;
  }

  function vestirGranjero45(p) {
    if (!G.granjero || !p || p.granjero45 || !p.vivo) return;
    const g = p.g;
    const m = THREE.SkeletonUtils.clone(G.granjero.escena);
    const mats = [];
    m.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); mats.push(o.material); } });
    // altura: de los pies a la cabeza mide PR45.alto
    const mixer = new THREE.AnimationMixer(m), acc = {};
    for (const c of G.granjero.clips) acc[c.name] = mixer.clipAction(c);
    acc.Idle.play(); mixer.update(0);
    m.updateMatrixWorld(true);
    const caja = new THREE.Box3(), v = new THREE.Vector3();
    m.traverse((o) => { if (!o.isSkinnedMesh) return; o.skeleton.update(); for (let i = 0; i < o.geometry.attributes.position.count; i += 3) { o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld); caja.expandByPoint(v); } });
    const s = PR45.alto / (caja.max.y - caja.min.y); m.scale.setScalar(s);
    m.position.set(0, -caja.min.y * s, 0);
    const pivote = new THREE.Group(); pivote.rotation.y = Math.PI / 2; // el modelo mira a +Z; el perrero de v37 mira a +X
    pivote.add(m);
    g.children.forEach((c) => { if (c !== p.barra) c.visible = false; });
    g.add(pivote);
    // la red en la mano derecha: se orienta en el instante del golpe para que caiga hacia adelante y abajo
    const mano = m.getObjectByName('WristR') || m.getObjectByName('Wrist.R');
    if (mano) {
      acc.Idle.stop(); const corte = acc.Sword_Slash; corte.play(); corte.paused = true; corte.time = PR45.slash.impacto; mixer.update(0); g.updateMatrixWorld(true);
      const red = crearRed45();
      const qG = g.getWorldQuaternion(new THREE.Quaternion());
      const dirMundo = new THREE.Vector3(1, -0.25, 0.15).normalize().applyQuaternion(qG); // adelante (+X del grupo), un poco abajo y hacia la cámara
      const qW = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirMundo);
      red.quaternion.copy(mano.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qW));
      red.scale.setScalar(g.getWorldScale(new THREE.Vector3()).x / mano.getWorldScale(new THREE.Vector3()).x);
      mano.add(red);
      corte.stop(); corte.paused = false;
    }
    ['Sword_Slash', 'HitRecieve', 'Death'].forEach((n) => { if (acc[n]) { acc[n].setLoop(THREE.LoopOnce, 1); acc[n].clampWhenFinished = true; } });
    p.granjero45 = { m, mixer, acc, mats, actual: null };
    poner45(p, 'Walk', 0);
  }

  function poner45(p, nombre, fundido = 0.2) {
    const S = p.granjero45; if (!S || S.actual === nombre || !S.acc[nombre]) return null;
    const nueva = S.acc[nombre]; nueva.reset(); nueva.setEffectiveWeight(1); nueva.play();
    if (S.actual && S.acc[S.actual]) S.acc[S.actual].crossFadeTo(nueva, fundido, false);
    S.actual = nombre;
    return nueva;
  }

  function animarGranjeros45() {
    const jugando = juegoIniciado && !(typeof enPausa !== 'undefined' && enPausa) && performance.now() >= congeladoHasta;
    if (!jugando) return;
    const dt = 1 / 60, px = personaje.position.x;
    for (const p of perreros) {
      vestirGranjero45(p);
      const S = p.granjero45; if (!S) continue;
      const g = p.g, sl = PR45.slash;
      if (!p.vivo) {                                   // cae con la animación de muerte (no de espaldas como el muñeco)
        poner45(p, 'Death', 0.1); g.rotation.z = 0; g.position.y = p.y;
      } else if (p.aturdido > 0) {
        if (S.actual !== 'HitRecieve') { const a = poner45(p, 'HitRecieve', 0.08); if (a) a.timeScale = 1.6; }
      } else if (p.estado === 'patrulla') poner45(p, 'Walk', 0.25);
      else if (p.estado === 'persigue') poner45(p, Math.abs(px - p.x) > 1.45 ? 'Run' : 'Idle_Sword', 0.2);
      else if (p.estado === 'prepara' || p.estado === 'golpe' || p.estado === 'recupera') {
        // el corte se sincroniza con la lógica: sube la red al preparar, la baja en el golpe
        const a = S.acc.Sword_Slash;
        if (S.actual !== 'Sword_Slash') { poner45(p, 'Sword_Slash', 0.12); }
        a.paused = true;
        let t;
        if (p.estado === 'prepara') t = sl.arriba * Math.min(1, p.t / 0.45);
        else if (p.estado === 'golpe') t = sl.arriba + (sl.impacto - sl.arriba) * Math.min(1, p.t / 0.12);
        else t = sl.impacto + (sl.fin - sl.impacto) * Math.min(1, p.t / 0.7);
        a.time = Math.min(sl.fin - 0.001, t);
      }
      if (p.estado !== 'prepara' && p.estado !== 'golpe' && p.estado !== 'recupera' && S.acc.Sword_Slash) S.acc.Sword_Slash.paused = false;
      const vel = S.actual === 'Walk' ? 1.1 : S.actual === 'Run' ? 1.25 : 1;
      S.mixer.update(dt * vel);
      // destello rojo al recibir un golpe
      S.mats.forEach((mt) => mt.emissive && mt.emissive.setHex(p.flash > 0 ? 0x992222 : 0x000000));
    }
  }
  const upd45Base = actualizarMejoras5;
  actualizarMejoras5 = function () { upd45Base(); animarGranjeros45(); };
