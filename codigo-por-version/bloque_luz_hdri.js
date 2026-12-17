
  // ============================================================
  // v46 · Luz de cielo real (HDRI de Poly Haven, CC0)
  // ============================================================
  // 1) window.HDRI_CIELO trae "Kloofendal 48d Partly Cloudy" achicado a 256x128.
  //    Con PMREM se convierte en luz de ambiente: cada material recibe el color real
  //    del cielo por arriba y del pasto por abajo, con reflejos suaves.
  // (Se probó SAO, sombra de contacto, pero ensuciaba nubes, sprites y montañas: se descartó.)
  // Se apaga con "🌅 Ambiente: clásico" en la pausa.
  const LUZ46 = { env: null, intensidad: { normal: 0.6, otono: 0.55, nieve: 0.65, cueva: 0.12 }, k: 0.6, marca: 0 };
  (function cargarHDRI46() {
    if (!window.HDRI_CIELO || !THREE.RGBELoader || !THREE.PMREMGenerator) return;
    try {
      new THREE.RGBELoader().setDataType(THREE.UnsignedByteType).load('data:application/octet-stream;base64,' + window.HDRI_CIELO, (tex) => {
        const pm = new THREE.PMREMGenerator(renderizador);
        LUZ46.env = pm.fromEquirectangular(tex).texture;
        tex.dispose(); pm.dispose();
        aplicarLuz46();
      });
    } catch (e) { console.warn('HDRI no disponible', e); }
  })();
  function aplicarLuz46() {
    const on = !!(LUZ46.env && G.amb35 && (typeof CAL === 'undefined' || CAL.nivel < 3));
    escena.environment = on ? LUZ46.env : null;
    const bio = (typeof bioActual !== 'undefined' && bioActual) || 'normal';
    LUZ46.k = LUZ46.intensidad[bio] != null ? LUZ46.intensidad[bio] : LUZ46.intensidad.normal;
    LUZ46.marca++; // los materiales se ajustan de a poco en ajustarMateriales46
    // el cielo ya ilumina: bajamos la luz "plana" para no lavar los colores
    if (on && typeof luzHemisferio !== 'undefined') {
      const cueva = bio === 'cueva';
      luzHemisferio.intensity = cueva ? 0.5 : 0.18; luzAmbiental.intensity = cueva ? 0.18 : 0.05;
    }
  }
  // cada material estándar recibe la intensidad del bioma (los nuevos también)
  let rev46 = 0;
  function ajustarMateriales46() {
    if (!escena.environment) return;
    if ((rev46++ % 30) !== 0) return; // dos veces por segundo basta
    escena.traverse((o) => {
      if (!o.isMesh) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) {
        if (!m || !m.isMeshStandardMaterial || m.userData.marca46 === LUZ46.marca) continue;
        m.userData.marca46 = LUZ46.marca;
        m.envMapIntensity = LUZ46.k * (m.metalness > 0.3 ? 1.6 : 1); // lo metálico refleja más
      }
    });
  }
  const alIniciarNivelBase46 = alIniciarNivel;
  alIniciarNivel = function (esReinicio, datos, indice) { alIniciarNivelBase46(esReinicio, datos, indice); aplicarLuz46(); };
  const upd46Base = actualizarMejoras5;
  actualizarMejoras5 = function () { upd46Base(); ajustarMateriales46(); };
  // el interruptor de ambiente de la pausa también apaga/enciende esto
  document.addEventListener('click', (e) => { if (e.target && /Ambiente/.test(e.target.textContent || '')) setTimeout(() => { aplicarLuz46(); if (typeof luces35 === 'function' && !escena.environment) luces35(); }, 0); }, true);
