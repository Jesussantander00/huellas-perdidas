// ============================================================
// Mundo abierto · carga por zonas (streaming) y nivel de detalle (LOD)
// ============================================================
// El valle se divide en cuadrados ("trozos"). Cada capa (árboles, pasto,
// rocas…) dibuja con detalle solo los trozos cercanos al jugador; los árboles
// lejanos se reemplazan por siluetas simples (impostores) en una sola llamada.
// Solo los trozos muy cercanos proyectan sombra.
(function () {
  const HP = window.HP = window.HP || {};

  // tam: lado del trozo (m); radio: hasta dónde se ve con detalle; sombra: hasta dónde proyecta sombra
  HP.crearCapa = function (escena, { tam, radio, sombra = 0, alCambiar = null }) {
    const trozos = new Map();
    const capa = {
      tam, radio, sombra, trozos,
      // objeto ya armado (InstancedMesh o grupo) que vive en el trozo (i, j)
      agregar(i, j, obj) {
        const k = i + ',' + j;
        if (!trozos.has(k)) trozos.set(k, { i, j, cx: (i + 0.5) * tam, cz: (j + 0.5) * tam, objs: [], cerca: false });
        obj.visible = false; obj.frustumCulled = false; obj.castShadow = false;
        escena.add(obj); trozos.get(k).objs.push(obj);
      },
      actualizar(p, forzar) {
        let cambio = false;
        const r = capa.radio + tam * 0.71, rs = capa.sombra + tam * 0.71;
        for (const t of trozos.values()) {
          const d = Math.hypot(t.cx - p.x, t.cz - p.z);
          const cerca = d < r, sombra = d < rs;
          if (cerca !== t.cerca || forzar) { t.cerca = cerca; cambio = true; for (const o of t.objs) o.visible = cerca; }
          if (t.sombra !== sombra) { t.sombra = sombra; for (const o of t.objs) o.castShadow = sombra; }
        }
        if (cambio && alCambiar) alCambiar(trozos);
        return cambio;
      },
    };
    return capa;
  };

  // revisa las capas cada ~0,25 s (no hace falta en cada cuadro)
  HP.crearStreaming = function () {
    const capas = []; let t = 0;
    return {
      capas,
      agregar(c) { capas.push(c); return c; },
      actualizar(dt, p, forzar) {
        t -= dt; if (t > 0 && !forzar) return; t = 0.25;
        for (const c of capas) c.actualizar(p, forzar);
      },
      // para el gobernador de calidad: achica los radios
      escalar(f) { for (const c of capas) { c.radio *= f; c.sombra *= f; } t = 0; },
    };
  };
})();
