
  // ============================================================
  // v44 · Perro animado de verdad (Shiba Inu de Quaternius, CC0)
  // ============================================================
  // window.SHIBA_GLB trae el modelo con esqueleto y 8 animaciones (Idle, Idle_2,
  // Idle_2_HeadLow, Walk, Gallop, Gallop_Jump, Jump_ToIdle, Eating). Reemplaza al
  // perro de v32 sin tocarlo: si no carga, sigue el perro anterior.
  // Comportamiento: lejos, olfatea el suelo y mira alrededor (está perdido); cuando
  // te acercas, te mira y salta de alegría; al ganar, galopa hacia ti.
  G.shiba = null;
  const P44 = { largo: 1.0, ultimo: performance.now() };
  (function cargarShiba44() {
    if (!window.SHIBA_GLB || typeof THREE.GLTFLoader === 'undefined' || !THREE.SkeletonUtils) return;
    try {
      const bin = atob(window.SHIBA_GLB), buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      new THREE.GLTFLoader().parse(buf.buffer, '', (gltf) => {
        gltf.scene.traverse((o) => {
          if (!o.isMesh) return;
          // rendimiento: solo la malla grande (el pelaje) proyecta sombra; ojos y nariz no hace falta.
          // Se deja el recorte por cámara: la esfera de la figura sin esqueleto es enorme, así que nunca se corta de más.
          o.castShadow = o.geometry.attributes.position.count > 400; o.receiveShadow = true;
          if (o.isSkinnedMesh) o.frustumCulled = false; // con esqueleto la caja de recorte no sigue al cuerpo animado
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach((m) => { m.metalness = 0; m.roughness = Math.max(m.roughness, 0.7); (m.userData.srgb || (m.userData.srgb = true, m.color.convertLinearToSRGB())); }); // el juego dibuja sin corrección de color: pasamos el color a sRGB
        });
        G.shiba = { escena: gltf.scene, clips: gltf.animations };
        if (meta) vestirShiba44(meta);
      }, (e) => console.warn('No se pudo cargar el Shiba; queda el perro anterior.', e));
    } catch (e) { console.warn('Shiba no disponible', e); }
  })();

  // caja (en el espacio del grupo del perro) de lo que se ve, sin el resplandor
  function cajaVisible44(g) {
    g.updateMatrixWorld(true);
    const caja = new THREE.Box3(), inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), v = new THREE.Vector3();
    g.children.forEach((c) => {
      if (!c.visible || c === g.brillo) return;
      c.traverse((o) => {
        if (!o.isMesh || !o.visible) return;
        const pos = o.geometry.attributes.position; if (!pos) return;
        for (let i = 0; i < pos.count; i += 3) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); caja.expandByPoint(v); }
      });
    });
    return caja;
  }

  // caja del perro ya puesto sobre su esqueleto (la figura sin esqueleto viene en otra escala)
  function cajaPiel44(m) {
    m.updateMatrixWorld(true);
    const caja = new THREE.Box3(), v = new THREE.Vector3();
    m.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      o.skeleton.update();
      const n = o.geometry.attributes.position.count;
      for (let i = 0; i < n; i += 4) { o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld); caja.expandByPoint(v); }
    });
    return caja;
  }

  function vestirShiba44(g) {
    if (!G.shiba || !g || g.userData.shiba44) return g;
    const piesY = (() => { const c = cajaVisible44(g); return isFinite(c.min.y) ? c.min.y : -0.4; })();
    const m = THREE.SkeletonUtils.clone(G.shiba.escena);
    // tamaño: el largo del perro (de la nariz a la cola) mide P44.largo unidades del grupo
    let caja = cajaPiel44(m), tam = caja.getSize(new THREE.Vector3());
    m.scale.setScalar(P44.largo / Math.max(tam.x, tam.z));
    caja = cajaPiel44(m); const centro = caja.getCenter(new THREE.Vector3());
    m.position.set(-centro.x, piesY - caja.min.y, -centro.z);
    const pivote = new THREE.Group(); pivote.name = 'shiba44'; pivote.add(m); // el pivote gira, el modelo queda centrado
    g.children.forEach((c) => { if (c !== g.brillo) c.visible = false; });
    g.add(pivote);
    // collar rojo con chapita dorada, sujeto al cuello (se mueve con la animación).
    // Se alinea con la dirección del cuello (de Neck2 a Neck3); medidas en unidades del mundo.
    const n2 = m.getObjectByName('Neck2'), n3 = m.getObjectByName('Neck3');
    if (n2 && n3) {
      g.updateMatrixWorld(true);
      const p1 = n2.getWorldPosition(new THREE.Vector3()), p2 = n3.getWorldPosition(new THREE.Vector3());
      const dir = p2.clone().sub(p1).normalize(), pos = p1.clone().lerp(p2, 0.55);
      const R = 0.122, tubo = 0.017;
      const collar = new THREE.Group();
      const aro = new THREE.Mesh(new THREE.TorusGeometry(R, tubo, 8, 24), new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.6 }));
      aro.scale.set(1, 1.22, 1); // el cuello es más alto que ancho
      const chapa = new THREE.Mesh(new THREE.CylinderGeometry(tubo * 1.3, tubo * 1.3, 0.008, 12), new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: 0.6, roughness: 0.35 }));
      chapa.rotation.z = Math.PI / 2;
      const qW = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
      const abajo = new THREE.Vector3(0, -1, 0).applyQuaternion(qW.clone().invert()); abajo.z = 0; abajo.normalize();
      chapa.position.copy(abajo.multiplyScalar((R + tubo * 0.7) * 1.22)); // la chapita cuelga hacia el pecho
      aro.castShadow = chapa.castShadow = true;
      collar.add(aro, chapa);
      collar.quaternion.copy(n2.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qW));
      collar.position.copy(n2.worldToLocal(pos.clone()));
      collar.scale.setScalar(1 / n2.getWorldScale(new THREE.Vector3()).x);
      n2.add(collar);
      g.userData.collar44 = collar;
    }
    const mixer = new THREE.AnimationMixer(m), acc = {};
    for (const c of G.shiba.clips) acc[c.name] = mixer.clipAction(c);
    ['Jump_ToIdle', 'Gallop_Jump'].forEach((n) => { if (acc[n]) acc[n].setLoop(THREE.LoopRepeat); });
    g.userData.shiba44 = { pivote, modelo: m, mixer, acc, actual: null, t: 0, ciclo: 0 };
    g.userData.vestido = true; // el perro de v32 ya no se aplica encima
    poner44(g, 'Idle', 0);
    return g;
  }

  function poner44(g, nombre, fundido = 0.3) {
    const S = g.userData.shiba44; if (!S || S.actual === nombre || !S.acc[nombre]) return;
    const nueva = S.acc[nombre]; nueva.reset(); nueva.setEffectiveWeight(1); nueva.play();
    if (S.actual && S.acc[S.actual]) S.acc[S.actual].crossFadeTo(nueva, fundido, false);
    S.actual = nombre; S.t = 0;
  }

  const crearPerroBase44 = crearPerro;
  crearPerro = function () { return vestirShiba44(crearPerroBase44()); };

  const animarPerroBase44 = animarPerro;
  animarPerro = function () {
    animarPerroBase44();
    const g = meta, S = g && g.userData.shiba44;
    const ahora = performance.now(), dt = Math.min(0.05, (ahora - P44.ultimo) / 1000); P44.ultimo = ahora;
    if (!S) return;
    S.t += dt;
    const dx = personaje.position.x - g.position.x, dist = Math.abs(dx);
    let mirar; // hacia dónde mira: ángulo en Y (el modelo mira a +Z)
    g.position.y = g.userData.yBase; // ya no flota: está parado en el suelo
    if (nivelCompletado && dist > 1.2) {           // corre hacia ti (la posición la mueve el código de v17)
      poner44(g, 'Gallop', 0.2); mirar = Math.sign(dx) * Math.PI / 2;
    } else if (nivelCompletado) {                  // llegó: salta de alegría a tu lado
      poner44(g, 'Jump_ToIdle', 0.25); mirar = Math.atan2(Math.sign(dx) || -1, 0.9);
    } else if (dist < 7 && personaje.visible && !muriendo) { // te vio: salta y te mira
      poner44(g, 'Jump_ToIdle', 0.3); mirar = Math.atan2(Math.sign(dx) || -1, 0.7);
    } else if (dist < 14 && personaje.visible) {    // te oye venir: atento, mirando hacia ti
      poner44(g, 'Idle', 0.4); mirar = Math.atan2(Math.sign(dx) || -1, 0.5);
    } else {                                       // perdido: olfatea el suelo y mira alrededor
      const fases = ['Idle_2_HeadLow', 'Idle', 'Idle_2'];
      if (!S.actual || !fases.includes(S.actual) || S.t > 4.5) { S.ciclo = (S.ciclo + 1) % fases.length; poner44(g, fases[S.ciclo], 0.5); }
      mirar = Math.atan2(-1, 0.35) + Math.sin(ahora / 2600) * 0.5;
    }
    g.rotation.y = 0; // el giro lo hace el pivote, suavizado
    let d = mirar - S.pivote.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
    S.pivote.rotation.y += d * Math.min(1, dt * 6);
    S.mixer.update(dt * (S.actual === 'Gallop' ? 1.15 : 1));
  };
