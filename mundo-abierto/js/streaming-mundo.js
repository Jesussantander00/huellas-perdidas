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
          if (cerca !== t.cerca || forzar) { t.cerca = cerca; t.ver = cerca; cambio = true; for (const o of t.objs) o.visible = cerca; }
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
    const fr = new THREE.Frustum(), mProy = new THREE.Matrix4(), esf = new THREE.Sphere();
    return {
      capas,
      agregar(c) { capas.push(c); return c; },
      actualizar(dt, p, forzar) {
        t -= dt; if (t > 0 && !forzar) return; t = 0.25;
        for (const c of capas) c.actualizar(p, forzar);
      },
      // recorte por cámara (plan de realismo, fase 8): los trozos cercanos que quedan fuera de lo que ve la
      // cámara no se dibujan. Los que dan sombra cerca tuyo se dibujan igual (su sombra puede caer adelante).
      recortar(camara) {
        mProy.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse); fr.setFromProjectionMatrix(mProy);
        let fuera = 0;
        for (const c of capas) for (const t of c.trozos.values()) {
          if (!t.cerca) continue;
          if (t.cy === undefined) t.cy = HP.mundo && HP.mundo.alturaEn ? HP.mundo.alturaEn(t.cx, t.cz) : 0;
          esf.center.set(t.cx, t.cy + 6, t.cz); esf.radius = c.tam * 0.75 + 22;
          // exceptuados: solo los trozos cuyo centro está a distancia de sombra (no todo el trozo con margen)
          const cerquita = c.sombra > 0 && Math.hypot(t.cx - camara.position.x, t.cz - camara.position.z) < c.sombra + c.tam * 0.35;
          const ver = cerquita || fr.intersectsSphere(esf);
          if (!ver) fuera++;
          if (ver !== t.ver) { t.ver = ver; for (const o of t.objs) o.visible = ver; }
        }
        return fuera;
      },
      // para el gobernador de calidad: achica los radios
      escalar(f) { for (const c of capas) { c.radio *= f; c.sombra *= f; } t = 0; },
    };
  };
})();
