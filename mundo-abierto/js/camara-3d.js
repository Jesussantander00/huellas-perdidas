// ============================================================
// Mundo abierto · cámara de tercera persona
// ============================================================
// Va detrás y un poco arriba del jugador, con movimiento amortiguado (sin
// tirones). El jugador la gira con el mouse o arrastrando el dedo; si no la
// toca, al caminar vuelve sola de a poco a ponerse detrás. Nunca se mete
// dentro de una loma: si el terreno tapa al jugador, se acerca.
(function () {
  const HP = window.HP = window.HP || {};
  HP.crearCamara = function (camara, jugador) {
    const M = HP.mundo;
    let yaw = jugador.rumbo + Math.PI, pitch = 0.3, dist = 5.5, distReal = 5.5, quieto = 0;
    const foco = jugador.pos.clone().add(new THREE.Vector3(0, 1.3, 0));
    const deseada = new THREE.Vector3(), tmp = new THREE.Vector3();
    const SENS = 0.0032;
    let guia = null, obj = jugador, distPie = dist;

    function actualizar(dt, E) {
      // giro guiado (por ejemplo, al mirar por el catalejo)
      if (guia) {
        guia.t -= dt; let d = guia.yaw - yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        yaw += d * (1 - Math.exp(-3 * dt)); pitch += (0.12 - pitch) * (1 - Math.exp(-3 * dt));
        quieto = 0; E.camDx = E.camDy = 0;
        if (guia.t <= 0) guia = null;
      }
      // giro manual
      if (E.camDx || E.camDy) {
        yaw -= E.camDx * SENS; pitch += E.camDy * SENS;
        pitch = Math.min(1.25, Math.max(-0.35, pitch));
        E.camDx = E.camDy = 0; quieto = 0;
      } else quieto += dt;
      if (E.zoom) { dist = Math.min(obj === jugador ? 14 : 20, Math.max(2.8, dist + E.zoom * 0.8)); E.zoom = 0; }

      // vuelta automática detrás del jugador al caminar, si hace rato no se toca
      const rapidez = Math.hypot(obj.vel.x, obj.vel.z), auto = obj !== jugador;
      if (quieto > (auto ? 0.7 : 1.6) && rapidez > 1.5) {
        let d = (obj.rumbo + Math.PI) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        yaw += d * (1 - Math.exp(-(auto ? 2.6 : 1.2) * dt)) * Math.min(1, rapidez / 4);
      }

      // el foco sigue al jugador con suavidad (más rápido en vertical al aterrizar)
      tmp.set(obj.pos.x, obj.pos.y + (obj.alto || 1.3), obj.pos.z);
      foco.x += (tmp.x - foco.x) * (1 - Math.exp(-14 * dt));
      foco.z += (tmp.z - foco.z) * (1 - Math.exp(-14 * dt));
      foco.y += (tmp.y - foco.y) * (1 - Math.exp(-7 * dt));

      // si el terreno se interpone, acercar la cámara
      let lim = dist;
      const dirX = Math.sin(yaw) * Math.cos(pitch), dirY = Math.sin(pitch), dirZ = Math.cos(yaw) * Math.cos(pitch);
      for (let i = 1; i <= 10; i++) {
        const t = dist * i / 10;
        const px = foco.x + dirX * t, py = foco.y + dirY * t, pz = foco.z + dirZ * t;
        if (M.alturaEn(px, pz) + 0.35 > py) { lim = Math.max(1.2, t - dist / 10); break; }
      }
      // acercarse rápido, alejarse despacio (no rebota)
      distReal += (lim - distReal) * (1 - Math.exp(-(lim < distReal ? 20 : 3) * dt));

      deseada.set(foco.x + dirX * distReal, foco.y + dirY * distReal, foco.z + dirZ * distReal);
      const piso = M.alturaEn(deseada.x, deseada.z) + 0.4;
      if (deseada.y < piso) deseada.y = piso;
      camara.position.copy(deseada);
      camara.lookAt(foco);
    }
    // seguir otro objetivo (un vehículo: más lejos y más alto); null = volver al jugador
    function seguir(o) {
      if (o) { if (obj === jugador) distPie = dist; obj = o; dist = o.dist || dist; pitch = Math.max(pitch, 0.22); }
      else { obj = jugador; dist = distPie; }
    }
    return { actualizar, seguir, get objetivo() { return obj; }, mirarHacia(y, seg) { guia = { yaw: y, t: seg }; }, get yaw() { return yaw; } };
  };
})();
