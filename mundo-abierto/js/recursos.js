// ============================================================
// Mundo abierto · recursos (modelos 3D)
// ============================================================
// Los modelos ya vienen dentro del juego principal (index.html) como texto
// base64: si el mundo se abre desde el menú los tomamos de ahí (sin volver a
// descargar nada). Si se abre solo, se leen los archivos de la carpeta modelos/
// (nino.glb, nino_textura_*.jpg, nino_animaciones.json, perro_shiba.glb, naturaleza.glb).
(function () {
  const HP = window.HP = window.HP || {};

  function global(nombre) {
    try { if (window[nombre]) return window[nombre]; } catch (e) {}
    try { if (window.parent !== window && window.parent[nombre]) return window.parent[nombre]; } catch (e) {}
    return null;
  }
  function base64ABuffer(b64) {
    const bin = atob(b64), buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    return buf.buffer;
  }
  // ---------- internet que se corta ----------
  // Si una descarga falla se vuelve a pedir (a los 0,6, 2, 5 y 10 segundos). Antes, un corte dejaba el mundo
  // sin árboles o con monstruos que pegaban pero no se veían.
  const ESPERAS = [600, 2000, 5000, 10000], deRed = (u) => typeof u === 'string' && !/^(data|blob):/.test(u);
  for (const clase of ['FileLoader', 'ImageLoader']) {
    const P = THREE[clase] && THREE[clase].prototype; if (!P || P.reintenta) continue;
    const cargar = P.load; P.reintenta = true;
    P.load = function (url, ok, avance, mal) {
      if (!deRed(url)) return cargar.call(this, url, ok, avance, mal);
      let n = 0; const pedir = () => cargar.call(this, url, ok, avance, (e) => { if (n < ESPERAS.length) setTimeout(pedir, ESPERAS[n++]); else if (mal) mal(e); });
      return pedir();
    };
  }
  async function traer(ruta) {
    for (let n = 0; ; n++) {
      try { const r = await fetch(ruta); if (r.ok) return r; throw new Error('sin ' + ruta); } catch (e) { if (n >= ESPERAS.length) throw e; await new Promise((s) => setTimeout(s, ESPERAS[n])); }
    }
  }
  // nombre: variable global (p. ej. 'SHIBA_GLB'); ruta: archivo de respaldo
  HP.cargarGLB = function (nombre, ruta) {
    return new Promise((ok, mal) => {
      if (!THREE.GLTFLoader) return mal(new Error('sin GLTFLoader'));
      const cargador = new THREE.GLTFLoader();
      const b64 = nombre && global(nombre);
      if (b64) { try { cargador.parse(base64ABuffer(b64), '', ok, mal); } catch (e) { mal(e); } return; }
      if (!ruta) return mal(new Error('sin ' + nombre));
      cargador.load(ruta, ok, undefined, mal);
    });
  };
  // datos JSON (p. ej. las animaciones de Mixamo): del juego principal o del archivo
  HP.cargarJSON = async function (nombre, ruta) {
    const g = nombre && global(nombre);
    if (g) return g;
    return (await traer(ruta)).json();
  };
  HP.global = global;

  // ---------- juntar piezas quietas (plan de realismo, fase 8) ----------
  // Cada pieza suelta es un dibujo más para la tarjeta de video. Las piezas que no se mueven
  // y comparten material se juntan en una sola (misma forma, mismo color: un solo dibujo).
  // opciones.directos: solo los hijos directos (cuando hay subgrupos que se mueven, como ruedas).
  // opciones.excluir(o): piezas que se dejan sueltas (las que se deforman o se esconden).
  HP.fusionar = function (raiz, opciones = {}) {
    const excluir = opciones.excluir || (() => false), directos = !!opciones.directos;
    raiz.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(raiz.matrixWorld).invert();
    const cubos = new Map();
    const sirve = (c) => c.isMesh && !c.isSkinnedMesh && !c.isInstancedMesh && !Array.isArray(c.material) && c.visible && c.geometry && c.geometry.isBufferGeometry &&
      !c.children.length && !c.morphTargetInfluences && !excluir(c);
    (function visitar(o) {
      for (const c of o.children) {
        if (sirve(c)) { const k = c.material.uuid + '|' + c.castShadow + '|' + c.receiveShadow + '|' + c.renderOrder; (cubos.get(k) || cubos.set(k, []).get(k)).push(c); }
        else if (!directos && !c.isMesh && c.visible && c.children.length && !excluir(c)) visitar(c);
      }
    })(raiz);
    let quitadas = 0;
    const m = new THREE.Matrix4();
    for (const lista of cubos.values()) {
      if (lista.length < 2) continue;
      // atributos que tienen todas (posición siempre; normal y uv si las tienen todas)
      const geos = lista.map((o) => { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); m.multiplyMatrices(inv, o.matrixWorld); g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals(); return g; });
      const nombres = ['position', 'normal', 'uv'].filter((n) => geos.every((g) => g.attributes[n] && g.attributes[n].itemSize === geos[0].attributes[n].itemSize));
      const total = geos.reduce((s, g) => s + g.attributes.position.count, 0);
      const junta = new THREE.BufferGeometry();
      for (const n of nombres) {
        const tam = geos[0].attributes[n].itemSize, arr = new Float32Array(total * tam); let off = 0;
        for (const g of geos) {
          const a = g.attributes[n];
          if (!a.isInterleavedBufferAttribute && a.array.length === a.count * tam) arr.set(a.array, off * tam);
          else for (let i = 0; i < a.count; i++) { arr[(off + i) * tam] = a.getX(i); if (tam > 1) arr[(off + i) * tam + 1] = a.getY(i); if (tam > 2) arr[(off + i) * tam + 2] = a.getZ(i); }
          off += a.count;
        }
        junta.setAttribute(n, new THREE.BufferAttribute(arr, tam));
      }
      junta.computeBoundingSphere();
      for (const g of geos) g.dispose();
      const o0 = lista[0], nueva = new THREE.Mesh(junta, o0.material);
      nueva.castShadow = o0.castShadow; nueva.receiveShadow = o0.receiveShadow; nueva.renderOrder = o0.renderOrder; nueva.name = 'junta';
      raiz.add(nueva);
      for (const o of lista) { o.parent.remove(o); quitadas++; }
      quitadas--; // la nueva cuenta como una
    }
    return quitadas; // cuántos dibujos menos
  };

  // una persona hecha de muchas piezas de color liso (el granjero: 12) pasa a ser una sola pieza con
  // los colores pintados en los vértices: 12 dibujos menos 11, y lo mismo en las sombras.
  // Hay que llamarla después de elegir los colores de la ropa.
  HP.juntarPersona = function (m) {
    const l = []; m.traverse((o) => { if (o.isSkinnedMesh && !Array.isArray(o.material) && !o.material.map && !o.material.transparent) l.push(o); });
    if (l.length < 2) return 0;
    const base = l[0], hs = base.skeleton.bones;
    const igual = (o) => o.skeleton === base.skeleton || (o.skeleton.bones.length === hs.length && o.skeleton.bones.every((b, i) => b === hs[i] && o.skeleton.boneInverses[i].elements.every((v, k) => Math.abs(v - base.skeleton.boneInverses[i].elements[k]) < 1e-5)));
    const van = l.filter((o) => igual(o) && o.bindMatrix.equals(base.bindMatrix)); if (van.length < 2) return 0;
    let nv = 0, ni = 0; for (const o of van) { nv += o.geometry.attributes.position.count; ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; }
    const A = { position: new Float32Array(nv * 3), normal: new Float32Array(nv * 3), color: new Float32Array(nv * 3), skinIndex: new Uint16Array(nv * 4), skinWeight: new Float32Array(nv * 4) }, idx = new Uint32Array(ni);
    let v = 0, k = 0;
    for (const o of van) {
      const g = o.geometry, a = g.attributes, c = o.material.color, n = a.position.count, pl = Math.max(1e-6, a.skinWeight.getX(0) + a.skinWeight.getY(0) + a.skinWeight.getZ(0) + a.skinWeight.getW(0));
      for (let i = 0; i < n; i++) {
        const q = (v + i) * 3, w = (v + i) * 4;
        A.position[q] = a.position.getX(i); A.position[q + 1] = a.position.getY(i); A.position[q + 2] = a.position.getZ(i);
        if (a.normal) { A.normal[q] = a.normal.getX(i); A.normal[q + 1] = a.normal.getY(i); A.normal[q + 2] = a.normal.getZ(i); }
        A.color[q] = c.r; A.color[q + 1] = c.g; A.color[q + 2] = c.b;
        A.skinIndex[w] = a.skinIndex.getX(i); A.skinIndex[w + 1] = a.skinIndex.getY(i); A.skinIndex[w + 2] = a.skinIndex.getZ(i); A.skinIndex[w + 3] = a.skinIndex.getW(i);
        A.skinWeight[w] = a.skinWeight.getX(i) / pl; A.skinWeight[w + 1] = a.skinWeight.getY(i) / pl; A.skinWeight[w + 2] = a.skinWeight.getZ(i) / pl; A.skinWeight[w + 3] = a.skinWeight.getW(i) / pl;
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[k++] = g.index.getX(i) + v; else for (let i = 0; i < n; i++) idx[k++] = v + i;
      v += n;
    }
    const geo = new THREE.BufferGeometry(); for (const [n, arr] of Object.entries(A)) geo.setAttribute(n, new THREE.BufferAttribute(arr, n.startsWith('skin') ? 4 : 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const mat = base.material.clone(); mat.color.setRGB(1, 1, 1); mat.vertexColors = true; mat.name = 'persona'; if (HP.velar) HP.velar(mat);
    const s = new THREE.SkinnedMesh(geo, mat); s.name = 'persona'; s.castShadow = base.castShadow; s.receiveShadow = base.receiveShadow; s.frustumCulled = base.frustumCulled;
    s.position.copy(base.position); s.quaternion.copy(base.quaternion); s.scale.copy(base.scale); base.parent.add(s); s.bind(base.skeleton, base.bindMatrix); s.normalizeSkinWeights();
    for (const o of van) { o.parent.remove(o); o.geometry.dispose(); }
    return van.length - 1;
  };
})();
