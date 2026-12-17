
  // ============================================================
  // v33 · Hueso y estrella secreta hechos en Blender (low-poly)
  // ============================================================
  // Los modelos vienen en window.HUESO_GLB y window.ESTRELLA_GLB. Mientras cargan
  // (o si fallaran) se ven las formas de siempre. Se respetan el brillo y el aura.
  G.modelos33 = {};
  function cargarGLB33(b64, alListo) {
    if (!b64 || typeof THREE.GLTFLoader === 'undefined') return;
    try {
      const bin = atob(b64), buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      new THREE.GLTFLoader().parse(buf.buffer, '', (gltf) => alListo(gltf.scene), (e) => console.warn('Modelo 3D no disponible', e));
    } catch (e) { console.warn('Modelo 3D no disponible', e); }
  }
  // Cambia las mallas viejas de "contenedor" por una copia del modelo, con el material dado
  function vestir33(contenedor, modelo, material) {
    if (!contenedor || !modelo || contenedor.userData.vestido33) return;
    contenedor.children.forEach((c) => { if (c.isMesh) c.visible = false; });
    const copia = modelo.clone(true);
    copia.traverse((o) => { if (o.isMesh) { o.material = material; o.castShadow = true; } });
    contenedor.add(copia);
    contenedor.userData.vestido33 = true;
  }
  const matHueso33 = new THREE.MeshStandardMaterial({ color: 0xf0e4c4, emissive: 0x6a5320, emissiveIntensity: 0.3, roughness: 0.85, flatShading: true });
  const matEstrella33 = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xc88a00, emissiveIntensity: 0.7, roughness: 0.35, metalness: 0.1, flatShading: true });
  const vestirHueso33 = (env) => vestir33(env && env.children[0], G.modelos33.hueso, matHueso33);
  const vestirEstrella33 = (g) => vestir33(g, G.modelos33.estrella, matEstrella33);

  const crearHuesoMallaBase33 = crearHuesoMalla;
  crearHuesoMalla = function () { const env = crearHuesoMallaBase33(); vestirHueso33(env); return env; };
  const crearEstrellaSecretaBase33 = crearEstrellaSecreta;
  crearEstrellaSecreta = function () { const g = crearEstrellaSecretaBase33(); vestirEstrella33(g); return g; };

  cargarGLB33(window.HUESO_GLB, (m) => { G.modelos33.hueso = m; huesos.forEach((h) => vestirHueso33(h.malla)); });
  cargarGLB33(window.ESTRELLA_GLB, (m) => { G.modelos33.estrella = m; secretos.forEach((s) => vestirEstrella33(s.g)); });

