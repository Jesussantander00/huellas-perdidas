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
    const r = await fetch(ruta);
    if (!r.ok) throw new Error('sin ' + ruta);
    return r.json();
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
})();
