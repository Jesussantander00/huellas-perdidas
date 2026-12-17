
  // ============================================================
  // v41 · Animaciones reales de Mixamo (captura de movimiento)
  // ============================================================
  // window.ANIM_MIXAMO trae 5 clips del mismo personaje (AJ), ya sin dedos:
  // quieto (respirar), salto, espada (corte), victoria y golpe (retroceso).
  // Se mezclan con "correr" según lo que hace el niño. Si no cargan, siguen
  // las poses hechas con código (v38).
  const MX = { acc: {}, w: {}, saltoDesp: 0.6, saltoApice: 0.9, sueloPrev: true };
  function prepararMixamo41() {
    if (G.mix41 || !mixerPersonaje || !window.ANIM_MIXAMO) return;
    for (const [clave, datos] of Object.entries(window.ANIM_MIXAMO)) {
      const pistas = datos.p.map((p) => {
        const v = Float32Array.from(p.v);
        if (/Hips\.position$/.test(p.n)) { // en el sitio: la cadera no se desplaza (la física mueve al niño)
          for (let i = 0; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; if (clave === 'salto') v[i + 1] = v[1]; }
        }
        return /quaternion$/.test(p.n) ? new THREE.QuaternionKeyframeTrack(p.n, p.t, v) : new THREE.VectorKeyframeTrack(p.n, p.t, v);
      });
      const clip = new THREE.AnimationClip(clave, datos.d, pistas);
      const a = mixerPersonaje.clipAction(clip);
      if (clave === 'espada' || clave === 'golpe') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      a.enabled = true; a.setEffectiveWeight(0); a.play();
      MX.acc[clave] = a; MX.w[clave] = 0;
    }
    // momentos del salto: despegue (después de agacharse) y punto más alto, medidos en la cadera
    const pc = window.ANIM_MIXAMO.salto && window.ANIM_MIXAMO.salto.p.find((p) => /Hips\.position$/.test(p.n));
    if (pc) {
      const ys = []; for (let i = 1; i < pc.v.length; i += 3) ys.push(pc.v[i]);
      let ap = 0; ys.forEach((y, i) => { if (y > ys[ap]) ap = i; });
      let mn = 0; for (let i = 0; i < ap; i++) if (ys[i] < ys[mn]) mn = i;
      MX.saltoDesp = pc.t[Math.min(ap, mn + 2)]; MX.saltoApice = pc.t[ap];
    }
    if (typeof huesosPierna !== 'undefined') huesosPierna.length = 0; // la pose quieta ahora la da "respirar"
    ATQ.dur = 650; ATQ.cd = 600; // el corte real dura un poco más
    G.mix41 = true;
  }
  function animarMixamo41() {
    prepararMixamo41(); if (!G.mix41) return;
    const suelo = enElSuelo, vel = Math.abs(velocidadX) / velocidadMaxima;
    const ganando = nivelCompletado && !muriendo;
    const kAtq = (performance.now() - ATQ.t0) / ATQ.dur, atacando = kAtq >= 0 && kAtq < 1 && !muriendo;
    const A = MX.acc;
    // --- espadazo: arranca al atacar ---
    if (atacando && !MX.atqActivo) { A.espada.reset(); A.espada.timeScale = 2.6; A.espada.play(); }
    MX.atqActivo = atacando;
    // --- golpe recibido ---
    if (muriendo && !MX.golpeActivo && causaMuerte !== 'caida') { A.golpe.reset(); A.golpe.timeScale = 0.8; A.golpe.play(); }
    MX.golpeActivo = muriendo;
    // --- salto: desde el despegue hasta lo más alto, y ahí se mantiene ---
    if (!suelo && MX.sueloPrev && !muriendo) { A.salto.time = MX.saltoDesp; A.salto.paused = false; A.salto.timeScale = Math.max(0.5, (MX.saltoApice - MX.saltoDesp) / 0.32); }
    if (!suelo && A.salto.time >= MX.saltoApice) { A.salto.time = MX.saltoApice; A.salto.paused = true; }
    MX.sueloPrev = suelo;
    // --- pesos deseados ---
    const meta = { quieto: 0, salto: 0, victoria: 0, espada: 0, golpe: 0 };
    if (muriendo && causaMuerte !== 'caida') meta.golpe = 1;
    else if (ganando) meta.victoria = 1;
    else if (atacando) meta.espada = kAtq < 0.85 ? 1 : (1 - kAtq) / 0.15;
    else if (!suelo && !muriendo) meta.salto = 1;
    else if (suelo && vel < 0.12) meta.quieto = 1;
    let suma = 0;
    for (const k of Object.keys(meta)) {
      const vel2 = k === 'espada' ? 0.45 : 0.18;
      MX.w[k] += (meta[k] - MX.w[k]) * vel2; if (MX.w[k] < 0.001) MX.w[k] = 0;
      suma += MX.w[k];
    }
    if (suma > 1) for (const k of Object.keys(meta)) MX.w[k] /= suma;
    for (const k of Object.keys(meta)) A[k].setEffectiveWeight(MX.w[k]);
    accionCorrer.setEffectiveWeight(Math.max(0, 1 - Math.min(1, suma)));
  }
  const upd41Base = actualizarMejoras5;
  actualizarMejoras5 = function () { animarMixamo41(); upd41Base(); };

