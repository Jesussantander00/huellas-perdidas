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
})();
