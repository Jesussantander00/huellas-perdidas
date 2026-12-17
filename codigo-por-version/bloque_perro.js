
  // ============================================================
  // v32 · Perro 3D hecho en Blender (low-poly, con cola y patas animadas)
  // ============================================================
  // El modelo viene embebido en window.PERRO_GLB (texto base64 de un .glb).
  // Mientras se carga (o si fallara), se ve el perro de bloques de siempre.
  G.perroModelo = null;
  function vestirPerro(g) {
    if (!G.perroModelo || !g || g.userData.vestido) return g;
    g.children.forEach((c) => { if (c !== g.brillo) c.visible = false; }); // ocultamos el perro de bloques
    const m = G.perroModelo.clone(true);
    m.position.y = 0.03; // apoya las patas igual que el perro viejo
    g.add(m);
    g.userData.vestido = true;
    g.cola = m.getObjectByName('cola') || g.cola;
    g.patas = ['pata_del_izq', 'pata_del_der', 'pata_tra_izq', 'pata_tra_der'].map((n) => m.getObjectByName(n)).filter(Boolean);
    return g;
  }
  (function cargarPerroGLB() {
    if (!window.PERRO_GLB || typeof THREE.GLTFLoader === 'undefined') return;
    try {
      const bin = atob(window.PERRO_GLB), buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      new THREE.GLTFLoader().parse(buf.buffer, '', (gltf) => {
        gltf.scene.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = true; o.receiveShadow = true;
          if (o.material) { o.material.metalness = 0; o.material.roughness = Math.max(o.material.roughness, 0.45); }
        });
        G.perroModelo = gltf.scene;
        if (meta) vestirPerro(meta); // el perro del nivel actual se cambia en el acto
      }, (e) => console.warn('No se pudo cargar el perro 3D; se usa el de bloques.', e));
    } catch (e) { console.warn('Perro 3D no disponible', e); }
  })();
  const crearPerroBase32 = crearPerro;
  crearPerro = function () { return vestirPerro(crearPerroBase32()); };
  const animarPerroBase32 = animarPerro;
  animarPerro = function () {
    animarPerroBase32();
    if (!meta || !meta.patas || !meta.patas.length) return;
    // Patas: trotan cuando corre hacia ti al ganar, y quietas el resto del tiempo
    const corriendo = nivelCompletado && Math.abs(personaje.position.x - meta.position.x) > 1.2;
    const a = corriendo ? Math.sin(tiempoMundo * 18) * 0.7 : 0;
    const [di, dd, ti, td] = meta.patas;
    const pon = (p, v) => { if (p) p.rotation.z += (v - p.rotation.z) * 0.35; };
    pon(di, a); pon(td, a); pon(dd, -a); pon(ti, -a);
  };

