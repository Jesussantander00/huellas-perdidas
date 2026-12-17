
  // ============================================================
  // v49 · Naturaleza de calidad (Stylized Nature MegaKit de Quaternius, CC0)
  // ============================================================
  // window.NATURALEZA_GLB junta 24 modelos (árboles, pinos, secos, retorcido, arbustos,
  // helechos, plantas, flores, hongos, rocas, trébol y pasto) armados con
  // modelos/naturaleza-quaternius/armar_naturaleza_blender.py (texturas a 256 px).
  // 1) Cambia los árboles/arbustos/rocas de v36 por estos, con el mismo tamaño y la
  //    misma regla de estación (otoño: robles anaranjados; nieve: pinos nevados).
  // 2) Pone flores, trébol u hongos al pie de algunos árboles.
  // 3) Pasto alto en el borde delantero de las plataformas de tierra (con InstancedMesh:
  //    cientos de matas en pocas llamadas de dibujo).
  G.nat49 = null;
  const N49 = { tintes: {}, alturaVieja: {} };
  const TINTE49 = { // color que multiplica la textura de las hojas según la estación
    normal: null, seco: 0xeee6b4, otono: 0xff8a3a, nieve: 0xdfe9ee,
  };
  const clave49 = (n) => n.replace(/(_\d)\d{3}$/, '$1').replace(/\.\d+$/, '');
  cargarGLB33(window.NATURALEZA_GLB, (escenaGLB) => {
    const dic = {};
    escenaGLB.children.slice().forEach((c) => {
      c.position.set(0, 0, 0); c.updateMatrixWorld(true);
      c.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        if (m.map) m.map.encoding = THREE.LinearEncoding; // el juego dibuja sin corrección de color
        (m.userData.srgb || (m.userData.srgb = true, m.color.convertLinearToSRGB())); m.metalness = 0;
        if (m.transparent || /Leaves|Leaf|Flowers|Grass/i.test(m.name)) {
          // hojas recortadas: alphaToCoverage suaviza el borde con el antialias y evita que se "granulen" a lo lejos
          m.transparent = false; m.alphaTest = 0.3; m.alphaToCoverage = true; m.side = THREE.DoubleSide; m.depthWrite = true;
          if (m.map) m.map.anisotropy = 4;
        }
        m.needsUpdate = true;
        o.castShadow = true; o.receiveShadow = true;
      });
      const caja = new THREE.Box3().setFromObject(c);
      c.userData.alto49 = caja.max.y - caja.min.y; c.userData.piso49 = caja.min.y;
      dic[clave49(c.name)] = c;
    });
    G.nat49 = dic;
    prepararPasto49();
    decorados.forEach((g) => { if (g.userData.p49) redecorar49(g.userData.p49); }); // el nivel actual se cambia en el acto
    if (typeof plataformas !== 'undefined') bordes49();
  });

  // material con tinte por estación (se cachea: todos los árboles iguales comparten material)
  function tinte49(m, estilo) {
    const t = TINTE49[estilo]; if (!t || !/Leaves|Leaf/i.test(m.name)) return m;
    const k = estilo + ':' + m.uuid;
    if (!N49.tintes[k]) {
      const c = m.clone(); c.color.setHex(t);
      if (estilo === 'otono' || estilo === 'nieve') {
        // multiplicar un verde por naranja da marrón: usamos solo la luz/sombra de la hoja y le ponemos el color de la estación
        c.onBeforeCompile = (sh) => {
          sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>',
            'vec4 texelColor = texture2D( map, vUv ); texelColor = mapTexelToLinear( texelColor ); float l49 = dot( texelColor.rgb, vec3( 0.3, 0.59, 0.11 ) ); texelColor.rgb = vec3( clamp( l49 * 1.9, 0.0, 1.0 ) ); diffuseColor *= texelColor;');
        };
        c.customProgramCacheKey = () => 'tinte49';
      }
      N49.tintes[k] = c;
    }
    return N49.tintes[k];
  }
  function altoViejo49(nombre) {
    if (N49.alturaVieja[nombre]) return N49.alturaVieja[nombre];
    const v = G.veg36 && G.veg36[nombre]; if (!v) return null;
    const c = new THREE.Box3().setFromObject(v); return (N49.alturaVieja[nombre] = c.max.y - c.min.y);
  }
  // qué modelo nuevo usar para cada pieza vieja
  function elegir49(nombre, estilo, r) {
    const de = (lista) => lista[Math.floor(r * lista.length) % lista.length];
    if (/^roble_/.test(nombre)) {
      if (estilo === 'seco') return r < 0.25 ? de(['Dead_1', 'Dead_2']) : de(['Tree_1', 'Tree_3', 'Tree_5']);
      if (estilo === 'normal' && r > 0.88) return 'Twisted_1';
      return de(['Tree_1', 'Tree_2', 'Tree_3', 'Tree_5']);
    }
    if (/^pino_/.test(nombre)) return de(['Pine_1', 'Pine_2', 'Pine_3']);
    if (/^arbusto_/.test(nombre)) {
      if (estilo === 'nieve') return 'Bush';
      if (estilo === 'otono') return de(['Bush', 'Bush', 'Fern']);
      return de(['Bush', 'BushFlowers', 'Fern', 'PlantBig_1', 'Plant_1']);
    }
    if (/^roca_/.test(nombre)) return de(['RockMedium_1', 'RockMedium_2', 'RockMedium_3']);
    return null;
  }
  function redecorar49(p) {
    if (!G.nat49 || !p.g.parent) return;
    const azar = crearGenerador(Math.floor(Math.abs(p.g.position.x) * 173 + Math.abs(p.g.position.z) * 59) + 3);
    const r = azar();
    const clave = elegir49(p.nombre, p.estilo, r), modelo = clave && G.nat49[clave];
    if (!modelo) return;
    const hViejo = altoViejo49(p.nombre) || 1, hNuevo = modelo.userData.alto49 || 1;
    const esArbol = /^(roble|pino)_/.test(p.nombre);
    const esc = p.esc * (hViejo / hNuevo) * (esArbol ? 1.12 : 1); // los árboles, un poco más altos
    if (p.g.userData.copia36) { p.g.remove(p.g.userData.copia36); p.g.userData.copia36 = null; }
    if (p.g.userData.copia49) p.g.remove(p.g.userData.copia49);
    p.g.children.forEach((c) => { if (!(c.geometry && c.geometry.type === 'CircleGeometry')) c.visible = false; });
    const grupo = new THREE.Group();
    const copia = modelo.clone(true);
    copia.scale.setScalar(esc); copia.rotation.y = p.giro; copia.position.y = -modelo.userData.piso49 * esc;
    copia.traverse((o) => { if (o.isMesh) o.material = tinte49(o.material, p.estilo); });
    grupo.add(copia);
    // al pie de algunos árboles: flores, trébol u hongos (no en la nieve)
    if (esArbol && p.estilo !== 'nieve' && azar() < 0.7) {
      const opciones = p.estilo === 'otono' ? ['Mushroom', 'Mushroom', 'Clover_1'] : p.estilo === 'seco' ? ['GrassWispy_1', 'Clover_1'] : ['FlowerGroup_1', 'FlowerGroup_2', 'Clover_1', 'Mushroom'];
      const n = 1 + Math.floor(azar() * 3);
      for (let i = 0; i < n; i++) {
        const m2 = G.nat49[opciones[Math.floor(azar() * opciones.length)]]; if (!m2) continue;
        const c2 = m2.clone(true), s2 = (0.35 + azar() * 0.25) / (m2.userData.alto49 || 1) * (m2 === G.nat49.Mushroom ? 0.6 : 1);
        c2.scale.setScalar(s2);
        const ang = azar() * 6.28, dist = 0.5 + azar() * 0.7;
        c2.position.set(Math.cos(ang) * dist, -m2.userData.piso49 * s2, Math.sin(ang) * dist); c2.rotation.y = azar() * 6.28;
        c2.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.material = tinte49(o.material, p.estilo); } });
        grupo.add(c2);
      }
    }
    p.g.add(grupo); p.g.userData.copia49 = grupo; p.g.userData.modelo36 = true;
  }
  // guardamos los datos de cada pieza para poder cambiarla cuando cargue el kit
  const registrar36Base49 = registrar36;
  registrar36 = function (nombre, esc, giro, estilo) {
    registrar36Base49(nombre, esc, giro, estilo);
    const g = decorados[decorados.length - 1]; if (!g) return;
    g.userData.p49 = { g, nombre, esc, giro, estilo };
    if (G.nat49) redecorar49(g.userData.p49);
  };
  const vestirDeco36Base49 = vestirDeco36;
  vestirDeco36 = function (p) { // si el kit ya cargó, no hace falta poner el modelo viejo
    if (G.nat49 && p.g.userData.p49) { redecorar49(p.g.userData.p49); return; }
    vestirDeco36Base49(p);
    if (G.nat49 && p.g.userData.p49) redecorar49(p.g.userData.p49);
  };
  const limpiarDecoradoBase49 = limpiarDecorado;
  limpiarDecorado = function () { decorados.forEach((g) => { if (g.userData.copia49) { g.remove(g.userData.copia49); g.userData.copia49 = null; } }); limpiarDecoradoBase49(); };

  // ---- 3) pasto en el borde de las plataformas ----
  const P49 = { piezas: [] }; // por cada malla del modelo de pasto: { geo, mat }
  function prepararPasto49() {
    P49.piezas = [];
    for (const n of ['TallGrass', 'GrassWispy_1', 'Clover_1']) {
      const m = G.nat49[n]; if (!m) continue;
      const lista = [];
      m.traverse((o) => { if (o.isMesh) { o.updateMatrixWorld(true); lista.push({ geo: o.geometry, mat: o.material, base: o.matrixWorld.clone() }); } });
      P49.piezas.push({ nombre: n, lista, alto: m.userData.alto49 || 1, piso: m.userData.piso49 || 0 });
    }
  }
  function bordes49() {
    if (!G.nat49 || !P49.piezas.length) return;
    const bio = (typeof bioActual !== 'undefined' && bioActual) || null;
    if (bio === 'nieve' || bio === 'cueva' || temaActual === 'ciudad') return;
    const matrices = P49.piezas.map(() => []);
    const tmp = new THREE.Object3D();
    for (const p of plataformas) {
      if (!p.tema40 || p.alto < 1 || p.mueve || p.cae || p.y < -900) continue;
      const top = p.y + p.alto / 2, azar = crearGenerador(Math.floor(Math.abs(p.x) * 37 + p.y * 11) + 1);
      for (let x = p.x - p.ancho / 2 + 0.25; x < p.x + p.ancho / 2 - 0.2; x += 0.42 + azar() * 0.3) {
        const k = azar() < 0.55 ? 0 : azar() < 0.6 ? 1 : 2, pz = P49.piezas[k]; if (!pz) continue;
        const alto = (k === 0 ? 0.42 : k === 1 ? 0.35 : 0.18) * (0.7 + azar() * 0.6), s = alto / pz.alto;
        tmp.position.set(x, top - pz.piso * s - 0.02, 0.88 + azar() * 0.14); // borde delantero (la plataforma mide 2 de fondo)
        tmp.rotation.set(0.25 + azar() * 0.15, azar() * 6.28, 0); // se asoma un poco hacia afuera
        tmp.scale.setScalar(s); tmp.updateMatrix();
        matrices[k].push(tmp.matrix.clone());
      }
    }
    const verano = bio !== 'otono' && temaActual !== 'rural';
    P49.piezas.forEach((pz, k) => {
      const ms = matrices[k]; if (!ms.length) return;
      for (const pieza of pz.lista) {
        const mat = verano ? pieza.mat : tinte49(pieza.mat, bio === 'otono' ? 'otono' : 'seco');
        const im = new THREE.InstancedMesh(pieza.geo, mat, ms.length);
        ms.forEach((m, i) => im.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(m, pieza.base)));
        im.instanceMatrix.needsUpdate = true; im.castShadow = false; im.receiveShadow = true;
        agregarMejora(im);
      }
    });
  }
  const alIniciarNivelBase49 = alIniciarNivel;
  alIniciarNivel = function (esReinicio, datos, indice) { alIniciarNivelBase49(esReinicio, datos, indice); bordes49(); };
