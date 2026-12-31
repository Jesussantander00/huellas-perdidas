// ============================================================
// Mundo abierto · qué se dibuja alrededor (vegetación y piedras)
// ============================================================
// Una vez por cuadro, con la cámara ya puesta, le dice a detalle.js desde dónde se mira
// y qué entra en la pantalla.
(function () {
  const HP = window.HP = window.HP || {};
  HP.crearStreaming = function () {
    const fr = new THREE.Frustum(), mProy = new THREE.Matrix4(); let k = 1;
    const api = {
      detalle: null,     // lo pone crearVegetacion cuando termina de cargar
      centroFijo: null,  // pruebas: medir las distancias desde otro lado que la cámara
      actualizar() {},
      recortar(camara) {
        if (!api.detalle) return;
        fr.setFromProjectionMatrix(mProy.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse));
        api.detalle.k = k; api.detalle.actualizar(fr, api.centroFijo || camara.position);
      },
      // para el gobernador de calidad: acerca los cambios
      escalar(f) { k *= f; },
    };
    return api;
  };
})();
