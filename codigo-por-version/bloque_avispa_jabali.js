
  // ============================================================
  // v34 · Avispa y Gran Jabalí hechos en Blender (más detalle y realismo)
  // ============================================================
  // Modelos en window.AVISPA_GLB y window.JABALI_GLB. Mientras cargan (o si fallan)
  // se ven los de bloques. Se mantienen las alas que baten, las patas que trotan
  // y el destello rojo del jabalí antes de embestir.
  function prepararCopia34(modelo) {
    const copia = modelo.clone(true);
    copia.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      o.material = o.material.clone(); // cada enemigo con sus propios materiales
      if (typeof o.material.metalness === 'number') o.material.metalness = 0;
    });
    return copia;
  }
  function vestirAvispa34(g) {
    const modelo = G.modelos33 && G.modelos33.avispa;
    if (!modelo || !g || g.userData.vestido34) return;
    g.children.forEach((c) => { c.visible = false; });
    const copia = prepararCopia34(modelo); copia.scale.setScalar(0.9);
    const matAla = new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    const alas = ['ala_izq', 'ala_der'].map((n) => copia.getObjectByName(n)).filter(Boolean);
    alas.forEach((a) => a.traverse((o) => { if (o.isMesh) { o.material = matAla; o.castShadow = false; } }));
    g.add(copia);
    if (alas.length === 2) g.userData.alas = alas;
    g.userData.vestido34 = true;
  }
  function vestirJabali34(g) {
    const modelo = G.modelos33 && G.modelos33.jabali;
    if (!modelo || !g || g.userData.vestido34) return;
    g.children.forEach((c) => { c.visible = false; });
    const copia = prepararCopia34(modelo);
    const cuerpo = copia.getObjectByName('jabali_cuerpo'), mallasCuerpo = [];
    if (cuerpo) cuerpo.traverse((o) => {
      if (!o.isMesh) return;
      if (/ojo/.test(o.material.name)) o.material = new THREE.MeshBasicMaterial({ color: 0xff3b2f }); // ojos que brillan
      else mallasCuerpo.push(o);
    });
    const patas = ['pata_0', 'pata_1', 'pata_2', 'pata_3'].map((n) => copia.getObjectByName(n)).filter(Boolean);
    g.add(copia);
    if (patas.length === 4) g.userData.patas = patas;
    if (mallasCuerpo.length) g.userData.cuerpo = mallasCuerpo;
    g.userData.vestido34 = true;
  }
  const crearAvispaBase34 = crearAvispa;
  crearAvispa = function () { const g = crearAvispaBase34(); vestirAvispa34(g); return g; };
  const crearJabaliBase34 = crearJabali;
  crearJabali = function () { const g = crearJabaliBase34(); vestirJabali34(g); return g; };
  cargarGLB33(window.AVISPA_GLB, (m) => { G.modelos33.avispa = m; avispas.forEach((a) => vestirAvispa34(a.g)); });
  cargarGLB33(window.JABALI_GLB, (m) => { G.modelos33.jabali = m; if (jefe) vestirJabali34(jefe.g); });

