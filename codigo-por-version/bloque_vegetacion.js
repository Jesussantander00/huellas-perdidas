
  // ============================================================
  // v36 · Árboles, arbustos y rocas realistas hechos en Blender
  // ============================================================
  // Modelos en window.VEGETACION_GLB: roble_1/2, pino_1/2, arbusto_1/2, roca_1/2/3.
  // Se reparten igual que antes (mismo azar por posición) y cambian de color según
  // el bioma: normal, seco (campo), otoño y nieve (copas y rocas nevadas).
  G.veg36 = null; G.bio36 = null;
  const pend36 = [];
  const PAL36 = {
    seco:  { hoja1: 0x9a8a4a, hoja2: 0x7d7040, hoja3: 0xb5a35a, pino1: 0x5f6a3e, pino2: 0x6f7a48, musgo: 0x8a8448 },
    otono: { hoja1: 0xd9822b, hoja2: 0xb5531d, hoja3: 0xf2b13a, musgo: 0x9a7a3a },
    nieve: { hoja1: 0x4d7a6a, hoja2: 0x3a6658, hoja3: 0xeef4fa, pino1: 0xeef4fa, pino2: 0x2f5e50, musgo: 0xe9f1f8 },
  };
  const cacheMat36 = {};
  function material36(m, estilo) {
    const pal = PAL36[estilo]; if (!pal || pal[m.name] === undefined) return m;
    const k = estilo + ':' + m.name;
    if (!cacheMat36[k]) { cacheMat36[k] = m.clone(); cacheMat36[k].color.setHex(pal[m.name]); if (estilo === 'nieve' && pal[m.name] > 0xd00000) cacheMat36[k].roughness = 0.6; }
    return cacheMat36[k];
  }
  function vestirDeco36(p) {
    if (!G.veg36 || !p.g.parent) return; // ya no está en escena (cambió de nivel)
    const modelo = G.veg36[p.nombre]; if (!modelo) return;
    p.g.children.forEach((c) => { if (!(c.geometry && c.geometry.type === 'CircleGeometry')) c.visible = false; }); // conserva la sombra suave del suelo
    const copia = modelo.clone(true);
    copia.scale.setScalar(p.esc); copia.rotation.y = p.giro;
    copia.traverse((o) => { if (o.isMesh) { o.material = material36(o.material, p.estilo); o.castShadow = true; o.receiveShadow = true; } });
    p.g.add(copia); p.g.userData.copia36 = copia; p.g.userData.modelo36 = true;
  }
  function registrar36(nombre, esc, giro, estilo) {
    const g = decorados[decorados.length - 1]; if (!g) return;
    const p = { g, nombre, esc, giro, estilo };
    if (G.veg36) vestirDeco36(p); else pend36.push(p);
  }
  const estilo36 = (seco) => (G.bio36 === 'nieve' || G.bio36 === 'otono') ? G.bio36 : (seco ? 'seco' : 'normal');

  const crearArbolBase36 = crearArbol;
  crearArbol = function (x, z, esc, seco) {
    crearArbolBase36(x, z, esc, seco);
    const r = crearGenerador(Math.floor(Math.abs(x) * 131 + Math.abs(z) * 71) + 7), tipo = r(), v = r() < 0.5 ? 1 : 2;
    registrar36((tipo < 0.8 && tipo >= 0.45 ? 'roble_' : 'pino_') + v, esc, r() * 6.28, estilo36(seco));
  };
  const crearArbustoBase36 = crearArbusto;
  crearArbusto = function (x, z, esc, seco) {
    crearArbustoBase36(x, z, esc, seco);
    const r = crearGenerador(Math.floor(Math.abs(x) * 97 + Math.abs(z) * 53) + 5);
    registrar36('arbusto_' + (r() < 0.5 ? 1 : 2), esc, r() * 6.28, estilo36(seco));
  };
  const crearRocaDecoradaBase36 = crearRocaDecorada;
  crearRocaDecorada = function (x, z, esc) {
    crearRocaDecoradaBase36(x, z, esc);
    const r = crearGenerador(Math.floor(Math.abs(x) * 61 + Math.abs(z) * 29) + 13);
    registrar36('roca_' + (1 + Math.floor(r() * 3)), esc * (0.9 + r() * 0.4), r() * 6.28, estilo36(false));
  };
  // El bioma se conoce antes de decorar (para elegir los colores)
  const decorarNivelBase36 = decorarNivel;
  decorarNivel = function (datos, indice) { G.bio36 = (typeof BIOMAS !== 'undefined' && BIOMAS[indice]) || null; return decorarNivelBase36(datos, indice); };
  // Al limpiar, sacamos las copias antes (comparten geometría con el modelo: no hay que borrarla)
  const limpiarDecoradoBase36 = limpiarDecorado;
  limpiarDecorado = function () { decorados.forEach((g) => { if (g.userData.copia36) { g.remove(g.userData.copia36); g.userData.copia36 = null; } }); pend36.length = 0; limpiarDecoradoBase36(); };
  // El recoloreo de biomas viejo no toca los modelos nuevos (ya traen su color de bioma)
  const recolorar29Base36 = recolorar29;
  recolorar29 = function (raices, bio) { recolorar29Base36(raices.filter((r) => !(r.userData && r.userData.modelo36)), bio); };
  cargarGLB33(window.VEGETACION_GLB, (m) => {
    G.veg36 = {}; m.children.forEach((c) => { G.veg36[c.name] = c; c.position.set(0, 0, 0); });
    pend36.splice(0).forEach(vestirDeco36);
  });

