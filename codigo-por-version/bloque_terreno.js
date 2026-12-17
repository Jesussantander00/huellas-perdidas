
  // ============================================================
  // v53 · El camino es parte del paisaje
  // ============================================================
  // Antes el camino (cajas de 2 de fondo) y el campo de atrás se veían como dos
  // cosas distintas: otro color de pasto, un corte recto en el borde de atrás y
  // vacío celeste debajo de cada tramo. Ahora:
  // 1) El campo usa exactamente el mismo pasto que el camino (color y tamaño).
  // 2) Ladera trasera: desde el borde de atrás de cada tramo de suelo el terreno baja
  //    en curva suave hasta el campo, con el mismo material, y con matas de pasto,
  //    trébol y flores encima (InstancedMesh) para que no se note la unión.
  // 3) Tierra hacia abajo: cada tramo de suelo sigue hacia abajo hasta perderse en la
  //    niebla; los pozos se leen como barrancos y no como cajas flotando.
  // Solo decorado: no cambia colisiones ni dificultad.
  const TER53 = { listo: false, mats: {} };
  const PASTO53 = { // mismo material que la capa de arriba del camino (v40)
    normal: ['leafy_grass', 0x9fd88a], seco: ['dry_ground_01', 0xf0dc9a], otono: ['forest_leaves_02', 0xffffff], nieve: ['snow_02', 0xffffff],
  };
  function estilo53() {
    const bio = (typeof bioActual !== 'undefined' && bioActual) || null;
    if (bio === 'cueva') return null;
    if (bio === 'nieve' || bio === 'otono') return bio;
    if (temaActual === 'ciudad') return null;
    return temaActual === 'rural' ? 'seco' : 'normal';
  }
  function matPasto53(est) {
    if (TER53.mats[est]) return TER53.mats[est];
    const e = PASTO53[est]; const m = new THREE.MeshStandardMaterial({ roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); // por encima de la capa del camino donde se tocan
    vestirMaterial40(m, e[0], e[1], 0.7); if (m.map) m.map.anisotropy = 8;
    return (TER53.mats[est] = m);
  }
  // ladera: de (z=-1, y=top) a (z=-1-L, y=campo) en curva suave; en los costados también
  // baja hasta el campo (si no, se ve el corte como una raya). UV con la posición del mundo
  // (x, -z): así el pasto sigue sin cortes del camino a la ladera y de la ladera al campo.
  function geoLadera53(x0, x1, top, campo, L, pasos = 7) {
    const xs = [x0 - 1.8, x0 - 0.9, x0, x1, x1 + 0.9, x1 + 1.8], fx = [0, 0.55, 1, 1, 0.55, 0];
    const pos = [], uv = [], idx = [], nx = xs.length;
    for (let i = 0; i <= pasos; i++) {
      const u = i / pasos, k = u * u * (3 - 2 * u);
      const z = -0.55 - u * (L + 0.45), yPerfil = top + (campo - top) * k; // empieza 0,45 sobre el camino: no queda borde a la vista
      for (let c = 0; c < nx; c++) {
        const f = fx[c] * fx[c] * (3 - 2 * fx[c]);
        pos.push(xs[c], campo + (yPerfil - campo) * f, z);
        uv.push(xs[c] / 2.2, -z / 2.2);
      }
      if (i > 0) for (let c = 0; c < nx - 1; c++) { const a = (i - 1) * nx + c, b = i * nx + c; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // UV de las caras de arriba según la posición del mundo (x, -z)
  function uvMundo53(malla) {
    malla.updateMatrixWorld(true);
    const g = malla.geometry, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, v = new THREE.Vector3(), nn = new THREE.Vector3();
    const mn = new THREE.Matrix3().getNormalMatrix(malla.matrixWorld);
    for (let i = 0; i < p.count; i++) {
      nn.fromBufferAttribute(n, i).applyMatrix3(mn).normalize(); if (nn.y < 0.5) continue;
      v.fromBufferAttribute(p, i).applyMatrix4(malla.matrixWorld);
      uv.setXY(i, v.x / 2.2, -v.z / 2.2);
    }
    uv.needsUpdate = true;
  }
  function tramosSuelo53() {
    return plataformas.filter((p) => p.tema40 && p.alto >= 1 && !p.mueve && !p.cae && p.y > -900 && p.malla);
  }
  function armarTerreno53() {
    if (!tex40Listas) return false;
    const est = estilo53();
    const tramos = tramosSuelo53();
    const campo = SUELO_DECORADO_Y;
    // 3) tierra hacia abajo (también en ciudad y cueva: concreto o piedra hasta la niebla)
    for (const p of tramos) {
      const abajo = p.y - p.alto / 2, fondo = -26;
      if (abajo <= fondo + 1) continue;
      const h = abajo - fondo, geo = new THREE.BoxGeometry(p.ancho, h, 2);
      uvCaja40(geo, p.ancho, h, 2, 2.2);
      const col = new THREE.Mesh(geo, p.malla.material);
      col.position.set(p.x, abajo - h / 2 + 0.001, 0); col.receiveShadow = true; col.castShadow = false;
      agregarMejora(col);
    }
    // pozos: pared de tierra al fondo, para que se lean como zanjas y no como un hueco blanco
    const orden = tramos.slice().sort((p, q) => p.x - q.x);
    // (también antes del primer tramo y después del último, en los bordes del nivel)
    if (orden.length) { const f = orden[0], u = orden[orden.length - 1]; orden.unshift({ x: f.x - f.ancho / 2 - 20.5, ancho: 1, y: f.y, alto: f.alto, malla: f.malla }); orden.push({ x: u.x + u.ancho / 2 + 20.5, ancho: 1, y: u.y, alto: u.alto, malla: u.malla }); }
    for (let i = 1; i < orden.length; i++) {
      const izq = orden[i - 1], der = orden[i];
      const x0 = izq.x + izq.ancho / 2, x1 = der.x - der.ancho / 2;
      if (x1 - x0 < 0.3 || x1 - x0 > 30) continue;
      const arriba = Math.min(campo + 0.02, Math.min(izq.y + izq.alto / 2, der.y + der.alto / 2)), fondo = -26, h = arriba - fondo;
      const geo = new THREE.PlaneGeometry(x1 - x0 + 0.02, h);
      const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (x1 - x0) / 2.2, uv.getY(k) * h / 2.2);
      const mt = izq.malla.material.clone(); mt.color.multiplyScalar(0.55); // más oscura: es el fondo de la zanja
      const pared = new THREE.Mesh(geo, mt); pared.position.set((x0 + x1) / 2, arriba - h / 2, -1.15); pared.receiveShadow = true;
      agregarMejora(pared);
    }
    if (!est) return true;
    const mat = matPasto53(est);
    // 1) el campo de fondo con el mismo pasto (mismo color y tamaño de textura)
    for (const d of decorados) {
      if (!d.userData || !d.userData.suelo40 || d.userData.campo53) continue;
      d.material = mat; uvMundo53(d); d.receiveShadow = true; d.userData.campo53 = true;
    }
    // la capa de pasto de arriba del camino: mismo material y UV continuas con la ladera
    if (typeof capas40 !== 'undefined') for (const cap of capas40) { if (!cap.parent || cap.userData.capa53) continue; cap.material = mat; uvMundo53(cap); cap.userData.capa53 = true;
      cap.parent.children.forEach((o) => { if (o.isMesh && o.geometry.type === 'CylinderGeometry') o.material = mat; }); } // los rodillos de los costados, del mismo pasto (no más oscuros)
    // 2) laderas traseras y matas sobre ellas
    const tmp = new THREE.Object3D(), mats = (typeof P49 !== 'undefined' && P49.piezas.length) ? P49.piezas.map(() => []) : null;
    for (const p of tramos) {
      const top = p.y + p.alto / 2, alto = top - campo;
      if (alto < 0.05) continue;
      const L = Math.max(2.2, Math.min(9, 1.6 + alto * 1.3));
      const ladera = new THREE.Mesh(geoLadera53(p.x - p.ancho / 2 - 0.05, p.x + p.ancho / 2 + 0.05, top + 0.041, campo, L), mat);
      ladera.receiveShadow = true; agregarMejora(ladera);
      if (!mats) continue;
      const azar = crearGenerador(Math.floor(Math.abs(p.x) * 53 + top * 17) + 9);
      const n = Math.floor(p.ancho * 1.6);
      for (let i = 0; i < n; i++) {
        const u = 0.05 + azar() * 0.55, k = u * u * (3 - 2 * u);
        const x = p.x - p.ancho / 2 + azar() * p.ancho, z = -1 - u * L, y = top + (campo - top) * k;
        const kk = azar() < 0.5 ? 0 : azar() < 0.55 ? 1 : 2, pz = P49.piezas[kk]; if (!pz) continue;
        if (est === 'nieve' && kk !== 0) continue;                  // en la nieve, solo pasto seco asomando
        const altoM = (kk === 0 ? 0.45 : kk === 1 ? 0.38 : 0.2) * (0.6 + azar() * 0.7), s = altoM / pz.alto;
        tmp.position.set(x, y - pz.piso * s - 0.02, z); tmp.rotation.set(0, azar() * 6.28, 0); tmp.scale.setScalar(s); tmp.updateMatrix();
        mats[kk].push(tmp.matrix.clone());
      }
    }
    if (mats) {
      P49.piezas.forEach((pz, k) => {
        const ms = mats[k]; if (!ms.length) return;
        for (const pieza of pz.lista) {
          const mt = est === 'normal' ? pieza.mat : tinte49(pieza.mat, est === 'nieve' ? 'nieve' : est === 'otono' ? 'otono' : 'seco');
          const im = new THREE.InstancedMesh(pieza.geo, mt, ms.length);
          ms.forEach((m, i) => im.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(m, pieza.base)));
          im.instanceMatrix.needsUpdate = true; im.receiveShadow = true;
          agregarMejora(im);
        }
      });
    }
    return true;
  }
  const alIniciarNivelBase53 = alIniciarNivel;
  alIniciarNivel = function (esReinicio, datos, indice) {
    alIniciarNivelBase53(esReinicio, datos, indice);
    TER53.mats = {};
    const nivel = nivelActual;
    (function intentar(n) { // las texturas cargan aparte: se espera un poco si hace falta
      if (nivelActual !== nivel) return;
      if (!armarTerreno53() && n < 40) setTimeout(() => intentar(n + 1), 150);
    })(0);
  };
