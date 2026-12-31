// ============================================================
// Mundo abierto · árboles, piedras y plantas realistas
// ============================================================
// Modelos de Poly Haven (CC0) achicados con modelos/crear_realista_blender.py.
// Reemplazan a los de dibujo con el mismo nombre y el mismo tamaño, así el reparto
// (qué hay en cada lugar) y las colisiones no cambian.
(function () {
  const HP = window.HP = window.HP || {};

  // el archivo guarda posiciones y normales en enteros chicos: se pasan a números normales, ya ubicados
  function geometria(o) {
    const g = new THREE.BufferGeometry(), a = o.geometry.attributes, v = new THREE.Vector3(), n = a.position.count;
    const p = new Float32Array(n * 3), no = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      v.set(a.position.getX(i), a.position.getY(i), a.position.getZ(i)).divideScalar(32767).applyMatrix4(o.matrixWorld).toArray(p, i * 3);
      v.set(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)).normalize().toArray(no, i * 3);
      uv[i * 2] = a.uv.getX(i) / 65535; uv[i * 2 + 1] = a.uv.getY(i) / 65535;
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(o.geometry.index); g.computeBoundingBox(); return g;
  }

  const listos = new Map();
  function material(m) {
    if (listos.has(m.name)) return listos.get(m.name);
    const hoja = !!m.emissiveMap;
    const r = new THREE.MeshStandardMaterial({ name: m.name, map: m.map, normalMap: m.normalMap, roughness: 0.95, metalness: 0, envMapIntensity: hoja ? 1.15 : 1.1 });
    if (r.map) r.map.anisotropy = HP.finura || 4;
    if (hoja) { // el recorte de las hojas viaja en la textura "emisiva"
      r.alphaMap = m.emissiveMap; r.alphaMap.encoding = THREE.LinearEncoding; r.alphaTest = 0.36; r.side = THREE.DoubleSide;
      const planta = /Helecho|Mata/.test(m.name);
      r.color.setRGB(...(planta ? [0.95, 0.95, 0.85] : /Abeto/.test(m.name) ? [0.4, 0.5, 0.33] : [0.6, 0.76, 0.44]));
      if (HP.agregarViento) HP.agregarViento(r, 'hoja');
      HP.dosCaras(r, 0.4);
      r.userData.sombra = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: r.alphaMap, alphaTest: 0.36, side: THREE.DoubleSide });
    } else {
      if (m.name === 'Roca') r.color.setRGB(0.78, 0.84, 0.9);
      r.onBeforeCompile = (sh) => { sh.fragmentShader = HP.sinReflejo(sh.fragmentShader); };
      r.customProgramCacheKey = () => 'realista-mate';
    }
    listos.set(m.name, r); return r;
  }

  // plantillas: las de siempre (se pisan con las nuevas). Devuelve los nombres nuevos sueltos (Tocon, Tronco…)
  HP.ponerRealistas = async function (plantillas) {
    const gltf = await HP.cargarGLB('REALISTA_GLB', '../modelos/realista.glb');
    gltf.scene.updateMatrixWorld(true);
    const N = {};
    for (const nodo of gltf.scene.children) {
      const partes = [], caja = new THREE.Box3();
      nodo.traverse((o) => { if (!o.isMesh) return; const geo = geometria(o); caja.union(geo.boundingBox); partes.push({ geo, mat: material(o.material), local: new THREE.Matrix4() }); });
      N[nodo.name] = { partes, base: caja.min.y, ancho: Math.max(caja.max.x - caja.min.x, caja.max.z - caja.min.z), alto: caja.max.y - caja.min.y };
    }
    // mismo tamaño que el modelo viejo, girado y estirado un poco para que no se repitan
    function como(viejo, nuevo, { por = 'alto', k = 1, giro = 0, ex = 1, ez = 1, ey = 1, partes = null, mat = null, hunde = 0 } = {}) {
      const V = plantillas[viejo] || { alto: 1, ancho: 1, base: 0 }, s = V[por] / nuevo[por] * k;
      const local = new THREE.Matrix4().makeRotationY(giro).scale(new THREE.Vector3(s * ex, s * ey, s * ez));
      return { partes: (partes || nuevo.partes).map((p) => ({ geo: p.geo, mat: mat || p.mat, local })), base: (nuevo.base + nuevo.alto * hunde) * s * ey, ancho: nuevo.ancho * s, alto: nuevo.alto * s * ey };
    }
    // el abeto lleva las ramas dos veces (giradas): más tupido
    const ramas = N.Abeto.partes.find((p) => p.mat.alphaTest > 0), otra = ramas.geo.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(1.9).scale(new THREE.Vector3(0.95, 0.97, 0.95))); otra.computeBoundingBox(); N.Abeto.partes.push({ geo: otra, mat: ramas.mat, local: new THREE.Matrix4() });
    const cambios = {};
    [['Pine_1', 0, 1, 1], ['Pine_4', 2.1, 0.9, 1.08], ['Pine_5', 4.2, 1.1, 0.95]].forEach(([t, giro, ex, ey]) => { cambios[t] = como(t, N.Abeto, { giro, ex, ez: ex, ey, k: 1.1 }); });
    [['CommonTree_2', 0, 0.85, 1.12], ['CommonTree_3', 1.7, 0.95, 1], ['CommonTree_4', 3.3, 0.8, 1.15], ['CommonTree_5', 5, 0.9, 1.05], ['TwistedTree_1', 2.5, 1, 1]].forEach(([t, giro, ex, ey]) => { cambios[t] = como(t, N.Frondoso, { giro, ex, ez: ex * 0.95, ey, k: 0.95, hunde: 0.045 }); });
    const copa = N.Frondoso.partes.filter((p) => p.mat.alphaTest > 0), cajaCopa = copa[0].geo.boundingBox, soloCopa = { partes: copa, base: cajaCopa.min.y + 0.25, ancho: N.Frondoso.ancho, alto: cajaCopa.max.y - cajaCopa.min.y };
    for (const [t, giro] of [['Bush_Common', 0.6], ['Bush_Common_Flowers', 3.9]]) cambios[t] = como(t, soloCopa, { giro, por: 'ancho', k: 1.05 });
    cambios.Fern_1 = como('Fern_1', N.Helecho_1, { por: 'ancho', k: 0.95 });
    cambios.Plant_7_Big = como('Plant_7_Big', N.Mata, { k: 1.0 }); cambios.Clover_1 = como('Clover_1', N.Helecho_2, { por: 'ancho', k: 0.7 });
    // piedras: con su musgo en el valle; en el desierto y la Hondonada, la misma forma con la piedra de cada zona
    const formas = [N.Piedra_1, N.Piedra_3, N.Piedra_4];
    for (const pre of ['Rock_Medium_', 'RocaDesierto_', 'RocaCanon_', 'RocaCrater_', 'RocaMina_']) for (const k of [1, 2, 3]) {
      const v = plantillas[pre + k]; if (v) cambios[pre + k] = como(pre + k, formas[k - 1], { por: 'ancho', ey: 1.1, giro: k, mat: pre === 'Rock_Medium_' ? null : v.partes[0].mat });
    }
    if (plantillas.Rock_Medium_1) { cambios.Rock_Medium_4 = como('Rock_Medium_1', N.Piedra_2, { por: 'ancho' }); cambios.Rock_Medium_5 = como('Rock_Medium_2', N.Piedra_5, { por: 'ancho', giro: 2 }); cambios.RocaGrande = como('Rock_Medium_1', N.RocaGrande, { por: 'ancho', ey: 1.25, hunde: 0.3 }); }
    Object.assign(plantillas, cambios, { Tocon: N.Tocon, Tronco: N.Tronco });
    return N;
  };

  // más variedad de piedras, y troncos y tocones en el bosque
  HP.repartirRealistas = function (lista, M) {
    let sem = 4242; const r = () => { sem = (Math.imul(sem, 1664525) + 1013904223) >>> 0; return sem / 4294967296; };
    const B = M.SECTORES[1], nuevos = [];
    for (const p of lista) {
      if (/^Rock_Medium_/.test(p.tipo)) { const u = r(); if (p.esc > 2 && u < 0.6) p.tipo = 'RocaGrande'; else if (u < 0.4) p.tipo = 'Rock_Medium_' + (4 + Math.floor(r() * 2)); }
      if (p.capa === 'arbol' && Math.hypot(p.x - B.x, p.z - B.z) < B.r && r() < 0.16) {
        const a = r() * 6.283, x = p.x + Math.cos(a) * 2.6, z = p.z + Math.sin(a) * 2.6, tocon = r() < 0.5;
        if (M.libre(x, z, 2)) nuevos.push({ tipo: tocon ? 'Tocon' : 'Tronco', x, z, y: M.alturaEn(x, z), giro: r() * 6.283, esc: tocon ? 0.7 + r() * 0.4 : 1.1 + r() * 0.5, capa: 'roca', col: 0.4, radio: 0.5 });
      }
    }
    lista.push(...nuevos); return lista;
  };
})();
