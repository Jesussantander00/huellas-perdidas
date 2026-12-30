// ============================================================
// Mundo abierto · cámara de tercera persona
// ============================================================
// Va detrás y un poco arriba del jugador, con movimiento amortiguado (sin
// tirones). El jugador la gira con el mouse o arrastrando el dedo; si no la
// toca, al correr gira sola para ponerse detrás y mostrar hacia dónde va (también si
// corre hacia la pantalla: da la vuelta y el chico sigue derecho). Nunca se mete
// dentro de una loma: si el terreno tapa al jugador, se acerca.
(function () {
  const HP = window.HP = window.HP || {};
  HP.crearCamara = function (camara, jugador) {
    const M = HP.mundo;
    let yaw = jugador.rumbo + Math.PI, pitch = 0.3, dist = 5.5, distReal = 5.5, quieto = 0, pitchExtra = 0;
    const foco = jugador.pos.clone().add(new THREE.Vector3(0, 1.3, 0));
    const deseada = new THREE.Vector3(), tmp = new THREE.Vector3();
    const SENS = 0.0032;
    let yawMov = null, dirMov = 0, tAtras = 0; // rumbo congelado mientras la cámara da la vuelta (ver más abajo)
    let guia = null, obj = jugador, distPie = dist, intYaw = 0, intPitch = 0, tInt = 0;

    function actualizar(dt, E) {
      // giro guiado (por ejemplo, al mirar por el catalejo)
      if (guia) {
        guia.t -= dt; let d = guia.yaw - yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        yaw += d * (1 - Math.exp(-3 * dt)); pitch += (0.12 - pitch) * (1 - Math.exp(-3 * dt));
        quieto = 0; yawMov = null; E.camDx = E.camDy = 0;
        if (guia.t <= 0) guia = null;
      }
      // vista desde adentro del auto: el ojo en el asiento, mirando hacia adelante (se puede mirar
      // alrededor con el mouse o el dedo, y vuelve sola hacia adelante)
      if (obj.adentro) {
        const a = obj.adentro();
        if (E.camDx || E.camDy) { intYaw = Math.max(-2.2, Math.min(2.2, intYaw - E.camDx * SENS)); intPitch = Math.max(-0.5, Math.min(0.5, intPitch + E.camDy * SENS)); E.camDx = E.camDy = 0; tInt = 0; }
        else if ((tInt += dt) > 1.2) { intYaw *= 1 - Math.min(1, dt * 2.5); intPitch *= 1 - Math.min(1, dt * 2.5); }
        E.zoom = 0;
        camara.up.copy(a.arriba || camara.up); camara.position.copy(a.ojo); camara.lookAt(a.mira); camara.rotateY(intYaw); camara.rotateX(intPitch); // la cabeza se inclina con el auto
        foco.copy(a.ojo);
        return;
      }
      camara.up.set(0, 1, 0); // afuera del auto, la cámara va derecha
      // giro manual
      const tocando = Math.abs(E.camDx) + Math.abs(E.camDy) > 1.5; // un roce del mouse no cuenta
      if (E.camDx || E.camDy) {
        yaw -= E.camDx * SENS; pitch += E.camDy * SENS;
        pitch = Math.min(1.25, Math.max(-0.35, pitch));
        E.camDx = E.camDy = 0;
      }
      if (tocando) { quieto = 0; yawMov = null; } else quieto += dt;
      if (E.zoom) { dist = Math.min(obj === jugador ? 14 : 20, Math.max(2.8, dist + E.zoom * 0.8)); E.zoom = 0; }

      // vuelta automática: la cámara se pone detrás para ver hacia dónde se va
      const rapidez = Math.hypot(obj.vel.x, obj.vel.z), auto = obj !== jugador;
      const mando = Math.hypot(E.mx || 0, E.mz || 0), aPie = !auto || !!obj.relativo; // relativo: se maneja según la cámara (a pie o en el tigre)
      const calma = !!(HP.ajustes && HP.ajustes.menosMovimiento === true);
      if (aPie) {
        const dir = Math.atan2(E.mx || 0, E.mz || 0);
        let d = (obj.rumbo + Math.PI) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        if (yawMov != null) {
          // dando la vuelta: se sigue corriendo derecho hasta soltar o cambiar de dirección
          const cambio = Math.atan2(Math.sin(dir - dirMov), Math.cos(dir - dirMov));
          if (mando < 0.2 || Math.abs(cambio) > 0.6) { yawMov = null; tAtras = 0; }
          else yaw += Math.sign(d) * Math.min(Math.abs(d) * (1 - Math.exp(-3.4 * dt)), 3.2 * dt);
        } else if (!calma && mando > 0.2 && rapidez > 1.5 && quieto > (rapidez > 5 ? 0.35 : 0.9)) {
          const peleando = !!(HP.enPeleaCerca && HP.enPeleaCerca());
          if (Math.abs(d) > (HP.esTactil ? 2.1 : 1.2)) { // (con teclas, también al ir de costado)
            // corre hacia la pantalla: si se mantiene, la cámara da la vuelta (peleando no: ahí retroceder es esquivar)
            if (!peleando && (tAtras += dt) > (rapidez > 5 ? 0.3 : 0.8)) { yawMov = yaw; dirMov = dir; }
          } else {
            tAtras = 0;
            yaw += Math.sin(d) * (peleando ? 0.4 : 1.15) * Math.min(1, rapidez / 6) * dt; // de costado: acompaña con una curva suave
          }
          if (!peleando) pitch += (Math.min(0.42, Math.max(0.16, pitch)) - pitch) * (1 - Math.exp(-1.2 * dt)); // ni mirando el piso ni el cielo
        } else if (mando < 0.2) tAtras = 0;
      } else yawMov = null;
      if (!aPie && quieto > 0.7 && rapidez > 1.5) { // manejando sigue siempre al auto
        let d = (obj.rumbo + Math.PI) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        yaw += d * (1 - Math.exp(-2.6 * dt)) * Math.min(1, rapidez / 4);
      }

      // el foco sigue al jugador con suavidad (más rápido en vertical al aterrizar)
      tmp.set(obj.pos.x, obj.pos.y + (obj.alto || 1.3), obj.pos.z);
      foco.x += (tmp.x - foco.x) * (1 - Math.exp(-14 * dt));
      foco.z += (tmp.z - foco.z) * (1 - Math.exp(-14 * dt));
      foco.y += (tmp.y - foco.y) * (1 - Math.exp(-7 * dt));

      // si el terreno se interpone (una loma atrás), primero se eleva la cámara;
      // solo si ni así se ve, se acerca
      // ¿el chico está adentro de un local? (desde afuera, el local entero tapa)
      const focoAdentro = !!(HP.pueblo && HP.pueblo.interiorEn(foco.x, foco.z, foco.y));
      const libreHasta = (p) => {
        const dx = Math.sin(yaw) * Math.cos(p), dy = Math.sin(p), dz = Math.cos(yaw) * Math.cos(p);
        for (let i = 1; i <= 10; i++) {
          const t = dist * i / 10;
          const px = foco.x + dx * t, py = foco.y + dy * t, pz = foco.z + dz * t;
          if (M.alturaEn(px, pz) + 0.35 > py || (HP.pueblo && HP.pueblo.tapa(px, py, pz, focoAdentro))) return Math.max(1.2, t - dist / 10);
        }
        return dist;
      };
      let extraObj = 0, lim = libreHasta(pitch);
      for (let k = 1; k <= 6 && lim < dist * 0.85; k++) { const l2 = libreHasta(Math.min(1.25, pitch + k * 0.1)); if (l2 > lim) { lim = l2; extraObj = Math.min(1.25, pitch + k * 0.1) - pitch; } }
      pitchExtra += (extraObj - pitchExtra) * (1 - Math.exp(-(extraObj > pitchExtra ? 8 : 2) * dt));
      const pf = pitch + pitchExtra;
      if (pitchExtra > 0.01) lim = Math.min(dist, Math.max(lim, libreHasta(pf)));
      const dirX = Math.sin(yaw) * Math.cos(pf), dirY = Math.sin(pf), dirZ = Math.cos(yaw) * Math.cos(pf);
      // acercarse rápido, alejarse despacio (no rebota)
      distReal += (lim - distReal) * (1 - Math.exp(-(lim < distReal ? 20 : 3) * dt));

      deseada.set(foco.x + dirX * distReal, foco.y + dirY * distReal, foco.z + dirZ * distReal);
      const piso = M.alturaEn(deseada.x, deseada.z) + 0.4;
      if (deseada.y < piso) deseada.y = piso;
      // adentro de un local (almacén, veterinaria): la cámara no sale por las paredes ni el techo
      const local = HP.pueblo && HP.pueblo.interiorEn(foco.x, foco.z, foco.y);
      if (local) { deseada.x = Math.min(local.x1 - 0.3, Math.max(local.x0 + 0.3, deseada.x)); deseada.z = Math.min(local.z1 - 0.3, Math.max(local.z0 + 0.3, deseada.z)); deseada.y = Math.min(local.y1 - 0.25, deseada.y); }
      camara.position.copy(deseada);
      camara.lookAt(foco);
    }
    // seguir otro objetivo (un vehículo: más lejos y más alto); null = volver al jugador
    function seguir(o) {
      if (o) { if (obj === jugador) distPie = dist; obj = o; dist = o.dist || dist; pitch = Math.max(pitch, 0.22); }
      else { obj = jugador; dist = distPie; }
    }
    return { actualizar, seguir, camara, get objetivo() { return obj; }, mirarHacia(y, seg) { guia = { yaw: y, t: seg }; }, get yaw() { return yaw; }, get yawMov() { return yawMov != null ? yawMov : yaw; } };
  };
})();
