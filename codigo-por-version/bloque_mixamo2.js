
  // ============================================================
  // v52 · Más animaciones reales de Mixamo para el niño
  // ============================================================
  // Nuevos clips en window.ANIM_MIXAMO (AJ, sin dedos, recortados en Node):
  //  - cae ("Falling Idle"): cayendo, en bucle.
  //  - planea ("Falling"): cae con los brazos abiertos, en bucle (al planear).
  //  - aterriza ("Falling To Landing", desde que toca el suelo): se agacha y se levanta.
  //  - dash ("Fast Run"): carrera inclinada mientras dura el dash.
  //  - voltereta ("Front Flip", solo el tramo del giro y SIN la rotación de cadera):
  //    da la pose recogida; el giro de 360° lo sigue haciendo el código de v38.
  // Las poses hechas con código de v38 para planear y aterrizar se apagan (G.mix52).
  const MX52 = { aterrizaT: -1, vueltaPrev: -1 };
  function preparar52() {
    if (G.mix52 || !G.mix41 || !MX.acc.cae) return;
    const A = MX.acc;
    A.aterriza.setLoop(THREE.LoopOnce, 1); A.aterriza.clampWhenFinished = true;
    A.voltereta.paused = true; // su tiempo lo marca el giro de v38
    ['cae', 'planea', 'aterriza', 'dash', 'voltereta'].forEach((k) => { MX.w[k] = MX.w[k] || 0; });
    G.mix52 = true;
  }
  animarMixamo41 = function () {
    prepararMixamo41(); if (!G.mix41) return;
    preparar52();
    const suelo = enElSuelo, vel = Math.abs(velocidadX) / velocidadMaxima;
    const ganando = nivelCompletado && !muriendo;
    const kAtq = (performance.now() - ATQ.t0) / ATQ.dur, atacando = kAtq >= 0 && kAtq < 1 && !muriendo;
    const A = MX.acc;
    if (atacando && !MX.atqActivo) { A.espada.reset(); A.espada.timeScale = 2.2; A.espada.play(); }
    MX.atqActivo = atacando;
    if (muriendo && !MX.golpeActivo && causaMuerte !== 'caida') { A.golpe.reset(); A.golpe.timeScale = 0.8; A.golpe.play(); }
    MX.golpeActivo = muriendo;
    if (!suelo && MX.sueloPrev && !muriendo) { A.salto.time = MX.saltoDesp; A.salto.paused = false; A.salto.timeScale = Math.max(0.5, (MX.saltoApice - MX.saltoDesp) / 0.32); }
    if (!suelo && A.salto.time >= MX.saltoApice) { A.salto.time = MX.saltoApice; A.salto.paused = true; }
    // aterrizaje: al tocar el suelo después de caer rápido
    const nuevo = G.mix52;
    if (nuevo && suelo && !MX.sueloPrev && (MX.vyPrev52 || 0) < -0.12 && !muriendo) {
      A.aterriza.reset(); A.aterriza.timeScale = 1.7; A.aterriza.play(); MX52.aterrizaT = 0;
    }
    if (MX52.aterrizaT >= 0) { MX52.aterrizaT += 1 / 60; if (MX52.aterrizaT > 0.42 || !suelo || vel > 0.35) MX52.aterrizaT = -1; }
    MX.sueloPrev = suelo; MX.vyPrev52 = velocidadY;
    // voltereta: el tiempo del clip sigue al giro de v38 (0 a 0,42 s)
    const vuelta = (typeof A38 !== 'undefined') ? A38.vueltaT : -1;
    if (nuevo && vuelta >= 0) A.voltereta.time = Math.min(0.999, vuelta / 0.42) * A.voltereta.getClip().duration;
    const planea = nuevo && typeof A38 !== 'undefined' && A38.planeo > 0.5;
    const dash = nuevo && G.dashT > 0;
    // --- pesos deseados ---
    const meta = { quieto: 0, salto: 0, victoria: 0, espada: 0, golpe: 0, cae: 0, planea: 0, aterriza: 0, dash: 0, voltereta: 0 };
    if (muriendo && causaMuerte !== 'caida') meta.golpe = 1;
    else if (ganando) meta.victoria = 1;
    else if (atacando) meta.espada = kAtq < 0.85 ? 1 : (1 - kAtq) / 0.15;
    else if (nuevo && vuelta >= 0) meta.voltereta = 1;
    else if (dash) meta.dash = 1;
    else if (!suelo && !muriendo) {
      if (planea) meta.planea = 1;
      else if (nuevo && velocidadY < -0.06) meta.cae = 1;   // ya bajando: pose de caída
      else meta.salto = 1;
    }
    else if (nuevo && MX52.aterrizaT >= 0) meta.aterriza = 1;
    else if (suelo && vel < 0.12) meta.quieto = 1;
    let suma = 0;
    const claves = Object.keys(meta).filter((k) => A[k]);
    for (const k of claves) {
      const vel2 = k === 'espada' || k === 'voltereta' || k === 'aterriza' ? 0.45 : k === 'dash' ? 0.35 : 0.18;
      MX.w[k] = (MX.w[k] || 0) + (meta[k] - (MX.w[k] || 0)) * vel2; if (MX.w[k] < 0.001) MX.w[k] = 0;
      suma += MX.w[k];
    }
    if (suma > 1) for (const k of claves) MX.w[k] /= suma;
    for (const k of claves) A[k].setEffectiveWeight(MX.w[k]);
    accionCorrer.setEffectiveWeight(Math.max(0, 1 - Math.min(1, suma)));
  };
