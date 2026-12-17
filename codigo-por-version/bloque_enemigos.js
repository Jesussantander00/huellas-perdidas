
  // ============================================================
  // v51 · Enemigos más reales
  // ============================================================
  // 1) Escarabajo: mariquita hecha en Blender (modelos/crear_escarabajo_blender.py,
  //    window.ESCARABAJO_GLB) con 6 patas articuladas que caminan "en trípode" como
  //    los insectos de verdad (3 patas apoyadas y 3 en el aire) y antenas que se mueven.
  // 2) Avispa: modelo con esqueleto y animaciones (Wasp de poly.pizza, CC0,
  //    window.AVISPA2_GLB): vuela, ataca cuando estás cerca y muere con su animación.
  // 3) Gran Jabalí: el mismo modelo de v34 con mejor movimiento: trote en diagonal al
  //    patrullar, galope con el lomo subiendo y bajando al embestir, cabeza gacha y
  //    vapor por la nariz antes de cargar, polvo detrás y respiración en reposo.
  G.mod51 = { escarabajo: null, avispa: null };

  // ---- 1) escarabajo ----
  cargarGLB33(window.ESCARABAJO_GLB, (m) => {
    m.traverse((o) => {
      if (!o.isMesh) return;
      const mt = o.material; (mt.userData.srgb || (mt.userData.srgb = true, mt.color.convertLinearToSRGB())); mt.metalness = 0;
      mt.roughness = mt.name === 'caparazon' ? 0.42 : 0.75; mt.envMapIntensity = 0.35; // brillo suave: si es muy liso refleja el cielo y se ve rosado
      o.castShadow = o.geometry.attributes.position.count > 60; o.receiveShadow = true;
    });
    G.mod51.escarabajo = m;
    enemigos.forEach((e) => vestirEscarabajo51(e.g));
  });
  function vestirEscarabajo51(g) {
    const modelo = G.mod51.escarabajo; if (!modelo || !g || g.userData.modelo51) return;
    g.children.forEach((c) => { c.visible = false; });
    const copia = modelo.clone(true); copia.scale.setScalar(1.05);
    g.add(copia);
    g.userData.patas51 = [0, 1, 2, 3, 4, 5].map((i) => copia.getObjectByName('pata_' + i));
    g.userData.antenas51 = [0, 1].map((i) => copia.getObjectByName('antena_' + i));
    g.userData.cuerpo51 = copia.getObjectByName('cuerpo');
    g.userData.modelo51 = true;
  }
  const crearEscarabajoBase51 = crearEscarabajo;
  crearEscarabajo = function () { const g = crearEscarabajoBase51(); vestirEscarabajo51(g); return g; };
  const actualizarEnemigosBase51 = actualizarEnemigos;
  actualizarEnemigos = function (t, jugando) {
    const r = actualizarEnemigosBase51(t, jugando);
    for (const e of enemigos) {
      const U = e.g.userData; if (!U.modelo51 || !e.vivo) continue;
      const fase = t * 12 * e.v + e.fase;
      U.patas51.forEach((p, i) => {
        if (!p) return;
        // trípode: patas 0, 4 y 2 van juntas; 3, 1 y 5 en contrafase
        const grupo = (i === 0 || i === 4 || i === 2) ? 0 : Math.PI, s = Math.sin(fase + grupo);
        p.rotation.z = s * 0.35;                                   // adelante / atrás
        p.rotation.x = Math.max(0, Math.cos(fase + grupo)) * 0.35 * (i < 3 ? -1 : 1); // levanta la pata al avanzar
      });
      U.antenas51.forEach((a, i) => { if (a) { a.rotation.y = Math.sin(t * 5 + i * 2 + e.fase) * 0.25; a.rotation.z = Math.sin(t * 3.3 + i) * 0.15; } });
      if (U.cuerpo51) U.cuerpo51.rotation.x = Math.sin(fase * 2) * 0.03; // se balancea al caminar
    }
    return r;
  };

  // ---- 2) avispa con esqueleto ----
  (function cargarAvispa51() {
    if (!window.AVISPA2_GLB || !THREE.SkeletonUtils) return;
    try {
      const bin = atob(window.AVISPA2_GLB), buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      new THREE.GLTFLoader().parse(buf.buffer, '', (gltf) => {
        gltf.scene.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = o.geometry.attributes.position.count > 400; o.receiveShadow = true;
          if (o.isSkinnedMesh) o.frustumCulled = false;
          const m = o.material; (m.userData.srgb || (m.userData.srgb = true, m.color.convertLinearToSRGB())); m.metalness = 0;
          if (/wing|ala|LightBlue/i.test(m.name) || m.transparent) { m.transparent = true; m.opacity = Math.min(m.opacity, 0.55); m.depthWrite = false; m.side = THREE.DoubleSide; }
        });
        G.mod51.avispa = { escena: gltf.scene, clips: gltf.animations };
        avispas.forEach((a) => vestirAvispa51(a));
      }, (e) => console.warn('No se pudo cargar la avispa animada', e));
    } catch (e) { console.warn('Avispa animada no disponible', e); }
  })();
  function vestirAvispa51(a) {
    const M = G.mod51.avispa; if (!M || !a || !a.g || a.avispa51) return;
    const g = a.g, m = THREE.SkeletonUtils.clone(M.escena);
    // tamaño con la figura sin esqueleto (medir con la piel puesta da NaN en este modelo)
    m.updateMatrixWorld(true);
    const caja = new THREE.Box3().setFromObject(m), tam = caja.getSize(new THREE.Vector3()), s = 0.95 / Math.max(tam.x, tam.y, tam.z, 0.001);
    const centro = caja.getCenter(new THREE.Vector3());
    m.scale.setScalar(s); m.position.set(-centro.x * s, -centro.y * s, -centro.z * s);
    const piv = new THREE.Group(); piv.add(m); // el modelo ya mira a +X, como la avispa del juego
    g.children.forEach((c) => { c.visible = false; });
    g.add(piv);
    const mixer = new THREE.AnimationMixer(m), acc = {};
    for (const c of M.clips) acc[c.name.split('|').pop().replace('Wasp_', '')] = mixer.clipAction(c);
    if (acc.Death) { acc.Death.setLoop(THREE.LoopOnce, 1); acc.Death.clampWhenFinished = true; }
    a.avispa51 = { mixer, acc, actual: null };
    poner51(a, 'Flying', 0);
  }
  function poner51(a, nombre, fundido = 0.2) {
    const S = a.avispa51; if (!S || S.actual === nombre || !S.acc[nombre]) return;
    const n = S.acc[nombre]; n.reset(); n.setEffectiveWeight(1); n.play();
    if (S.actual && S.acc[S.actual]) S.acc[S.actual].crossFadeTo(n, fundido, false);
    S.actual = nombre;
  }
  const crearAvispasBase51 = crearAvispas;
  crearAvispas = function (datos, indice) { crearAvispasBase51(datos, indice); avispas.forEach((a) => vestirAvispa51(a)); };
  const actualizarAvispasBase51 = actualizarAvispas;
  actualizarAvispas = function (t) {
    const r = actualizarAvispasBase51(t);
    for (const a of avispas) {
      if (!a.avispa51) { vestirAvispa51(a); continue; }
      if (!a.vivo) poner51(a, 'Death', 0.08);
      else {
        const cerca = Math.abs(personaje.position.x - a.g.position.x) < 2.2 && Math.abs(personaje.position.y - a.g.position.y) < 1.8;
        poner51(a, cerca ? 'Attack' : 'Flying', 0.25);
      }
      a.avispa51.mixer.update(1 / 60);
    }
    return r;
  };

  // ---- 3) Gran Jabalí: mejor movimiento ----
  const J51 = { polvo: 0, vapor: 0 };
  function nubecita51(x, y, z, color, tam, vx, vy) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(tam, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false }));
    m.position.set(x, y, z); agregarMejora(m);
    const ini = performance.now();
    (function vivir() {
      const k = (performance.now() - ini) / 650; if (k >= 1 || !m.parent) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); return; }
      m.position.x += vx; m.position.y += vy; m.scale.setScalar(1 + k * 2.2); m.material.opacity = 0.55 * (1 - k);
      requestAnimationFrame(vivir);
    })();
  }
  const actualizarJefeBase51 = actualizarJefe;
  actualizarJefe = function () {
    const r = actualizarJefeBase51();
    const j = jefe; if (!j || j.hp <= 0 || !j.g.userData.vestido34) return r;
    const g = j.g, U = g.userData, copia = g.children.find((c) => c.visible); if (!copia) return r;
    const t = performance.now() / 1000;
    if (!U.base51) U.base51 = { y: copia.position.y, rx: copia.rotation.x, rz: copia.rotation.z };
    const B = U.base51;
    // patas: trote en diagonal (patrulla) o galope de a pares (embestida)
    if (U.patas && U.patas.length === 4) {
      const embiste = j.estado === 'embiste', vel = embiste ? 20 : 8, amp = embiste ? 0.55 : 0.3;
      U.patas.forEach((p, i) => {
        const fase = embiste ? (i < 2 ? 0 : 0.9) : (i === 0 || i === 3 ? 0 : Math.PI);
        p.rotation.z = (j.estado === 'aturdido' || j.estado === 'aviso') ? p.rotation.z * 0.8 : Math.sin(t * vel + fase) * amp;
      });
    }
    let bob = 0, cabeceo = 0;
    if (j.estado === 'embiste') { bob = Math.abs(Math.sin(t * 20)) * 0.12; cabeceo = Math.sin(t * 20) * 0.06; }
    else if (j.estado === 'patrulla') { bob = Math.abs(Math.sin(t * 8)) * 0.035; cabeceo = Math.sin(t * 8) * 0.02; }
    else if (j.estado === 'aviso') { cabeceo = -0.12; }                         // agacha la cabeza antes de cargar
    else { bob = Math.sin(t * 2.4) * 0.02; }                                    // respira
    copia.position.y = B.y + bob;
    copia.rotation.z = B.rz + cabeceo;
    // vapor por la nariz al avisar y polvo detrás al embestir
    const dir = j.dir > 0 ? 1 : -1, x = g.position.x, top = j.top;
    if (j.estado === 'aviso' && (J51.vapor -= 1 / 60) <= 0) { J51.vapor = 0.18; nubecita51(x + dir * 2.0, top + 0.7, 0.25, 0xf4f4f4, 0.07, dir * 0.012, 0.004); nubecita51(x + dir * 2.0, top + 0.7, -0.25, 0xf4f4f4, 0.07, dir * 0.012, 0.004); }
    if (j.estado === 'embiste' && (J51.polvo -= 1 / 60) <= 0) { J51.polvo = 0.07; nubecita51(x - dir * 1.2, top + 0.1, (Math.random() - 0.5) * 0.8, temaActual === 'rural' ? 0xd8c29a : 0xbfb49a, 0.12, -dir * 0.01, 0.01); }
    return r;
  };
