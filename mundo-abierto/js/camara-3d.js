// ============================================================
// Mundo abierto · cámara de tercera persona
// ============================================================
// Va detrás y un poco arriba del jugador, con movimiento amortiguado (sin
// tirones). El jugador la gira con el mouse o arrastrando el dedo; si no la
// toca, al correr gira sola para ponerse detrás y mostrar hacia dónde va (también si
// corre hacia la pantalla: da la vuelta y el chico sigue derecho). Nunca se mete
// dentro de una loma: si el terreno tapa al jugador, se acerca.
// · Pelea: se corre a un costado y se acerca, así Nico no tapa al monstruo. Con uno fijado gira alrededor
//   de Nico lo justo para que los dos queden separados en la pantalla y mira al punto entre ambos.
// · Lo sólido (troncos, postes, autos, casas) la acerca. Las hojas, la gente, las motos y los
//   monstruos que se cruzan se vuelven transparentes de a poco ("velo", hecho en la tarjeta de video).
// · Velocidad: al correr y manejar abre el campo de visión y se inclina apenas en las curvas (no con «menos movimiento»).
(function () {
  const HP = window.HP = window.HP || {};

  // ---------- el velo ----------
  // Un punteado borra los puntos que están muy cerca de la cámara o que tapan a Nico (A) o al monstruo fijado (B).
  // Se le pone a un material con HP.velar(material); los demás no gastan nada.
  const velo = { uVeloA: new Float32Array(4), uVeloB: new Float32Array(4), uVeloR: new Float32Array([1, 1, 1, 1]) }; // A y B: x, y en la pantalla, profundidad, fuerza; R: radios
  THREE.ShaderChunk.clipping_planes_pars_fragment += `
#ifdef HP_VELO
  uniform vec4 uVeloA, uVeloB, uVeloR;
  float veloDe(vec4 q, vec2 r, float w){ return mix(1.0, smoothstep(0.55, 1.2, length((gl_FragCoord.xy - q.xy) / r)), smoothstep(q.z, q.z - 0.4, w) * q.w); }
#endif`;
  THREE.ShaderChunk.clipping_planes_fragment = `
#ifdef HP_VELO
  float wV = 1.0 / gl_FragCoord.w;
  if (wV < max(1.5, max(uVeloA.z, uVeloB.z * uVeloB.w))) { // (lo que está más lejos que Nico ni se calcula)
    float seVe = min(smoothstep(0.4, 1.5, wV), min(veloDe(uVeloA, uVeloR.xy, wV), veloDe(uVeloB, uVeloR.zw, wV)));
    if (seVe < 0.99 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) >= max(seVe, 0.08)) discard; }
#endif
` + THREE.ShaderChunk.clipping_planes_fragment;
  for (const l of Object.values(THREE.ShaderLib)) for (const k in velo) l.uniforms[k] = { value: velo[k] };
  HP.velar = function (m) { if (m.defines && 'HP_VELO' in m.defines) return m; m.defines = Object.assign({}, m.defines, { HP_VELO: '' }); m.needsUpdate = true; return m; };
  // una copia que se vela, para lo que está cerca; lo lejano sigue con el material común, que es más liviano
  HP.copiaVelada = function (m) {
    if (m.defines && 'HP_VELO' in m.defines) return m;
    const u = m.userData; m.userData = {}; const c = m.clone(); m.userData = u; c.userData = u;
    c.onBeforeCompile = m.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey')) c.customProgramCacheKey = m.customProgramCacheKey;
    c.defines = Object.assign({}, m.defines, { HP_VELO: '' }); return c;
  };
  const velarTodo = (g) => { let n = 0; g.traverse((o) => { if (o.isMesh) { n++; for (const m of [].concat(o.material)) HP.velar(m); } }); return n > 0; };

  HP.crearCamara = function (camara, jugador, renderizador) {
    const M = HP.mundo;
    let yaw = jugador.rumbo + Math.PI, pitch = 0.3, dist = 5.5, distReal = 5.5, quieto = 0, pitchExtra = 0;
    const foco = jugador.pos.clone().add(new THREE.Vector3(0, 1.3, 0));
    const deseada = new THREE.Vector3(), tmp = new THREE.Vector3();
    const SENS = 0.0032;
    let yawMov = null, dirMov = 0, tAtras = 0; // rumbo congelado mientras la cámara da la vuelta (ver más abajo)
    // pelea: a qué lado va, cuánto gira alrededor de Nico, cuánto se corre y hacia dónde mira de más
    let lado = 1, ladoV = 1, orbita = 0, hombro = 0, tLado = 0, tFino = 0, distV = 5.5, rol = 0, rumboAntes = 0, tVelar = 0, fijadoAntes = null;
    const miraExtra = new THREE.Vector3(), metaExtra = new THREE.Vector3(), tamD = new THREE.Vector2(), FOV = camara.fov;
    let guia = null, obj = jugador, distPie = dist, intYaw = 0, intPitch = 0, tInt = 0;

    // campo de visión: se abre con la velocidad
    function abrir(meta, dt) { const f = meta + (camara.fov - meta) * Math.exp(-2.4 * dt); if (Math.abs(f - camara.fov) > 0.004) { camara.fov = f; camara.updateProjectionMatrix(); } }
    // lo sólido entre Nico y la cámara: { duro, fino } = hasta dónde se puede alejar (fino: troncos, postes y autos que pasan)
    const solidos = { duro: 0, fino: 0 };
    function mirarSolidos(cerca, x, y, z, dx, dy, dz, L) {
      let duro = L, fino = L; const RAD = 0.16;
      for (const o of cerca) {
        if (o.camara === undefined) o.camara = !(o.c && o.alto <= 2 && o.r >= 0.38 && o.r <= 0.5) && !(!o.c && o.alto > 20 && HP.pueblo && HP.pueblo.tapa(o.x, M.alturaEn(o.x, o.z) + 1, o.z)); // no: la gente parada (se vela) ni las casas del pueblo (ya se miran aparte)
        if (!o.camara) continue;
        const t = M.colisiones.rayo(o, x, y, z, dx, dy, dz, L, RAD); if (t >= L) continue;
        // un tronco pegado a la espalda se vela: no hace falta que la cámara se ponga encima de Nico
        const tope = o.velable ? Math.max(t, 2.7) : t;
        if (o.c && o.r < 0.62) fino = Math.min(fino, tope); else duro = Math.min(duro, tope);
      }
      const auto = (ax, az, h, hl, ha) => { // caja que se mueve
        if (Math.abs(ax - x) + Math.abs(az - z) > L + 6) return; const o = { c: false, x: ax, z: az, hw: ha, hd: hl, cs: Math.cos(h), sn: Math.sin(h), techo: M.alturaEn(ax, az) + 1.55 };
        fino = Math.min(fino, M.colisiones.rayo(o, x, y - (obj === jugador ? 0.6 : 0), z, dx, dy, dz, L, RAD)); // a pie, que tampoco le tape las piernas
      };
      const V = HP.vehiculos, W = window.__mundo;
      if (V) for (const v of V.lista) if (v !== V.conduciendo && !v.oculto && !v.moto) auto(v.x, v.z, v.h, 2.2, 0.95);
      if (W && W.trafico) for (const a of W.trafico.autos) if (a.g.visible) auto(a.x, a.z, a.g.rotation.y, a.T.largo / 2, a.T.ancho / 2);
      solidos.duro = duro; solidos.fino = fino; return solidos;
    }
    // el velo: dónde están Nico y el monstruo fijado en la pantalla
    function ponerVelo(f, montado, dt) {
      const W = window.__mundo;
      if (W && (tVelar -= dt) <= 0) { // la gente y las motos que van apareciendo
        tVelar = 0.7;
        const l = [...W.trafico.gente, ...W.pueblo.vecinos, W.vivo.tomas, W.vivo.ramon, ...HP.vehiculos.lista.filter((v) => v.moto)].map((o) => o && o.g).concat(...(W.cuervos ? [...(W.cuervos.banda || []), W.cuervos.mica].filter(Boolean) : []).map((n) => [n.moto && n.moto.g, n.j && n.j.g]));
        for (const g of l) if (g && !g.userData.velado) g.userData.velado = velarTodo(g);
      }
      if (!renderizador) return;
      renderizador.getDrawingBufferSize(tamD); camara.updateMatrixWorld();
      const px = tamD.y / 2 / Math.tan(camara.fov * Math.PI / 360);
      const poner = (q, i, x, y, z, rx, ry, margen) => {
        tmp.set(x, y, z).applyMatrix4(camara.matrixWorldInverse); const w = -tmp.z; if (w < 0.5) { q[3] = 0; return; }
        q[0] = tamD.x / 2 + tmp.x / w * px; q[1] = tamD.y / 2 + tmp.y / w * px; q[2] = w - margen; velo.uVeloR[i] = rx / w * px; velo.uVeloR[i + 1] = ry / w * px;
      };
      const cine = !!(HP.cine && HP.cine.activa), a = cine ? 0 : 1, b = f && !cine ? 1 : 0, k = 1 - Math.exp(-7 * dt);
      velo.uVeloA[3] += (a - velo.uVeloA[3]) * k; poner(velo.uVeloA, 0, obj.pos.x, obj.pos.y + 0.95, obj.pos.z, montado ? 1 : 0.6, 1.15, montado ? 2 : 0.6);
      velo.uVeloB[3] += (b - velo.uVeloB[3]) * k; if (f) poner(velo.uVeloB, 2, f.x, f.y + (f.vueloActual || 0) + f.alto * 0.5, f.z, f.T.radio + 0.4, f.alto * 0.62 + 0.15, f.T.radio + 0.5);
    }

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
        foco.copy(a.ojo); orbita = hombro = rol = 0; miraExtra.set(0, 0, 0); abrir(FOV, dt); ponerVelo(null, true, dt);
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

      // ---- pelea ----
      const CJ = HP.combate && HP.combate.J, f = aPie && CJ && CJ.fijado && !CJ.fijado.quitado ? CJ.fijado : null;
      const suelta = !f && !auto && !!(HP.enPeleaCerca && HP.enPeleaCerca()), suave = (v) => 1 - Math.exp(-v * dt);
      let orbObj = 0, distObj = dist; metaExtra.set(0, 0, 0);
      if (f) {
        const ex = f.x - obj.pos.x, ez = f.z - obj.pos.z, D = Math.hypot(ex, ez), alto = Math.min(4.5, f.alto);
        if (D > 0.3) { let d = Math.atan2(-ex, -ez) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); const v = 5 * Math.min(1, D / 1.6) * dt; yaw += Math.max(-v, Math.min(v, d * suave(7))); }
        pitch += ((alto > 2.2 ? 0.2 : 0.29) - pitch) * suave(2.2); quieto = 0; yawMov = null;
        distObj = Math.max(3.3, Math.min(5.5, dist * 0.74)) + Math.max(0, alto - 1.9) * 0.9 + Math.min(1.5, Math.max(0, D - 5) * 0.12) + (auto ? 1.5 : 0);
        // cuánto girar para que el monstruo quede a un costado de Nico
        const sep = 0.27 + Math.min(0.12, f.T.radio * 0.07); orbObj = 0.3; while (orbObj < 0.95 && Math.atan2(D * Math.sin(orbObj), distObj + D * Math.cos(orbObj)) < sep) orbObj += 0.03;
        const c = Math.min(1, 7 / Math.max(D, 0.1)) * 0.5; metaExtra.set(ex * c, (f.y + (f.vueloActual || 0) + alto * 0.5 - obj.pos.y - (obj.alto || 1.3)) * 0.45, ez * c);
      } else if (suelta) { distObj = Math.max(3.2, dist * 0.84); if (quieto > 1 && pitch < 0.3) pitch += (0.3 - pitch) * suave(1); }
      if (f && !fijadoAntes && Math.abs(orbita) < 0.05) ladoV = lado; fijadoAntes = f;
      ladoV += (lado - ladoV) * suave(3.2); orbita += (orbObj * ladoV - orbita) * suave(f ? 4.5 : 2.2);
      hombro += ((suelta ? 0.95 * ladoV : 0) - hombro) * suave(3); miraExtra.lerp(metaExtra, suave(5)); distV += (distObj - distV) * suave(f || suelta ? 4 : 6);
      const yawV = yaw + orbita;

      // el foco sigue al jugador con suavidad (más rápido en vertical al aterrizar)
      tmp.set(obj.pos.x, obj.pos.y + (obj.alto || 1.3), obj.pos.z);
      const peso = auto || calmaTodo() ? 14 : 14 - 4.5 * Math.min(1, rapidez / 7); // corriendo se queda un poco atrás y te alcanza al frenar
      foco.x += (tmp.x - foco.x) * (1 - Math.exp(-peso * dt));
      foco.z += (tmp.z - foco.z) * (1 - Math.exp(-peso * dt));
      foco.y += (tmp.y - foco.y) * (1 - Math.exp(-7 * dt));

      // si el terreno se interpone (una loma atrás), primero se eleva la cámara;
      // solo si ni así se ve, se acerca
      // ¿el chico está adentro de un local? (desde afuera, el local entero tapa)
      const focoAdentro = !!(HP.pueblo && HP.pueblo.interiorEn(foco.x, foco.z, foco.y));
      // el hombro: el punto desde donde sale la cámara, corrido a un costado (sin meterse en una pared)
      const cerca = focoAdentro ? null : M.colisiones.cerca(foco.x, foco.z, distV + 1.5);
      const hx = Math.cos(yaw), hz = -Math.sin(yaw); let hom = hombro;
      if (Math.abs(hom) > 0.05) { const s = Math.sign(hom), L = Math.abs(hom) + 0.3; let q = L; if (cerca) { const r = mirarSolidos(cerca, foco.x, foco.y, foco.z, hx * s, 0, hz * s, L); q = Math.min(r.duro, r.fino); } while (q > 0.3 && HP.pueblo && HP.pueblo.tapa(foco.x + hx * s * q, foco.y, foco.z + hz * s * q, focoAdentro)) q -= 0.15; hom = s * Math.max(0, Math.min(Math.abs(hom), q - 0.3)); }
      const ox = foco.x + hx * hom, oz = foco.z + hz * hom;
      const libreHasta = (p, y0 = yawV, dist = distV) => {
        const dx = Math.sin(y0) * Math.cos(p), dy = Math.sin(p), dz = Math.cos(y0) * Math.cos(p);
        for (let i = 1; i <= 10; i++) {
          const t = dist * i / 10;
          const px = ox + dx * t, py = foco.y + dy * t, pz = oz + dz * t;
          if (M.alturaEn(px, pz) + 0.35 > py || (HP.pueblo && HP.pueblo.tapa(px, py, pz, focoAdentro))) return Math.max(1.2, t - dist / 10);
        }
        return dist;
      };
      let extraObj = 0, lim = libreHasta(pitch);
      for (let k = 1; k <= 6 && lim < distV * 0.85; k++) { const l2 = libreHasta(Math.min(1.25, pitch + k * 0.1)); if (l2 > lim) { lim = l2; extraObj = Math.min(1.25, pitch + k * 0.1) - pitch; } }
      pitchExtra += (extraObj - pitchExtra) * (1 - Math.exp(-(extraObj > pitchExtra ? 8 : 2) * dt));
      const pf = pitch + pitchExtra;
      if (pitchExtra > 0.01) lim = Math.min(distV, Math.max(lim, libreHasta(pf)));
      const dirX = Math.sin(yawV) * Math.cos(pf), dirY = Math.sin(pf), dirZ = Math.cos(yawV) * Math.cos(pf);
      // troncos, postes, autos y casas de afuera del pueblo: la cámara se pone adelante. Lo que solo pasa (un poste al correr) no la mueve
      if (cerca) {
        const r = mirarSolidos(cerca, ox, foco.y, oz, dirX, dirY, dirZ, distV + 0.2);
        tFino = r.fino < distV ? Math.min(0.45, tFino + dt) : Math.max(0, tFino - dt);
        lim = Math.min(lim, Math.max(1.2, r.duro - 0.2)); if (tFino > 0.16) lim = Math.min(lim, Math.max(1.2, r.fino - 0.2));
      } else tFino = 0;
      // peleando con este costado tapado: si el otro está libre, cruza
      if ((f || suelta) && lim < distV * 0.7) {
        if ((tLado += dt) > 0.35) { const y2 = yaw - orbita; let l2 = libreHasta(pf, y2); if (cerca) { const r = mirarSolidos(cerca, foco.x, foco.y, foco.z, Math.sin(y2) * Math.cos(pf), dirY, Math.cos(y2) * Math.cos(pf), distV); l2 = Math.min(l2, r.duro, r.fino); } if (l2 > lim + 0.8) lado = -lado; tLado = -0.8; }
      } else tLado = Math.min(0, tLado + dt);
      // acercarse rápido, alejarse despacio (no rebota)
      distReal += (lim - distReal) * (1 - Math.exp(-(lim < distReal ? 20 : 3) * dt));

      deseada.set(ox + dirX * distReal, foco.y + dirY * distReal, oz + dirZ * distReal);
      const piso = M.alturaEn(deseada.x, deseada.z) + 0.4;
      if (deseada.y < piso) deseada.y = piso;
      // adentro de un local (almacén, veterinaria): la cámara no sale por las paredes ni el techo
      const local = HP.pueblo && HP.pueblo.interiorEn(foco.x, foco.z, foco.y);
      if (local) { deseada.x = Math.min(local.x1 - 0.3, Math.max(local.x0 + 0.3, deseada.x)); deseada.z = Math.min(local.z1 - 0.3, Math.max(local.z0 + 0.3, deseada.z)); deseada.y = Math.min(local.y1 - 0.25, deseada.y); }
      camara.position.copy(deseada);
      camara.lookAt(tmp.set(ox, foco.y, oz).add(miraExtra));
      // velocidad: se abre el campo de visión y se inclina apenas hacia adentro de la curva
      const quieta = calmaTodo(), cine = !!(HP.cine && HP.cine.activa);
      let w = obj.rumbo - rumboAntes; w = Math.atan2(Math.sin(w), Math.cos(w)) / Math.max(dt, 1e-3); rumboAntes = obj.rumbo;
      rol += ((quieta || aPie ? 0 : Math.max(-0.04, Math.min(0.04, w * rapidez * 0.0024))) - rol) * suave(3); if (Math.abs(rol) > 1e-4) camara.rotateZ(rol);
      if (cine) { camara.fov = FOV; camara.updateProjectionMatrix(); } else abrir(FOV + (quieta || f ? 0 : aPie ? 5 * Math.min(1, Math.max(0, (rapidez - 4) / 3.5)) : 14 * Math.pow(Math.min(1, rapidez / 30), 1.2)), dt);
      ponerVelo(f, auto, dt);
    }
    const calmaTodo = () => !!HP.menosMovimiento;
    // seguir otro objetivo (un vehículo: más lejos y más alto); null = volver al jugador
    function seguir(o) {
      if (o) { if (obj === jugador) distPie = dist; obj = o; dist = o.dist || dist; pitch = Math.max(pitch, 0.22); }
      else { obj = jugador; dist = distPie; }
    }
    return { actualizar, seguir, camara, velo, get lado() { return lado; }, get objetivo() { return obj; }, mirarHacia(y, seg) { guia = { yaw: y, t: seg }; }, get yaw() { return yaw + orbita; }, get yawMov() { return yawMov != null ? yawMov : yaw; } };
  };
})();
