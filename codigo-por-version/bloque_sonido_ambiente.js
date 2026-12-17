
  // ============================================================
  // v48 · Sonido de ambiente por bioma (OpenGameArt, CC0)
  // ============================================================
  // window.AMBIENTE_SND trae dos grabaciones en MP3 (sirven también en iPhone):
  //  - campo: "Forest Ambience" de TinyWorlds (CC0): pájaros del bosque, en bucle.
  //  - cueva: "Dripping water loop" de qubodup (CC0): gotas en una cueva.
  // La nieve suma un silbido de viento helado hecho con ruido filtrado (sin archivo).
  // Todo pasa por el volumen "🔊 Efectos" y se apaga suave en la pausa y en el menú.
  const AMB48 = { buf: {}, cargando: false, capas: {}, cuenta: 0 };
  const VOL48 = { normal: { campo: 0.22 }, otono: { campo: 0.16 }, ciudad: { campo: 0.08 }, nieve: { frio: 0.1 }, cueva: { cueva: 0.4 } };
  function cargarAmbiente48() {
    if (AMB48.cargando || !window.AMBIENTE_SND || typeof contextoAudio === 'undefined') return;
    AMB48.cargando = true;
    for (const [k, b64] of Object.entries(window.AMBIENTE_SND)) {
      const bin = atob(b64), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      contextoAudio.decodeAudioData(u.buffer, (b) => { AMB48.buf[k] = b; }, () => console.warn('No se pudo leer el ambiente', k));
    }
  }
  function capa48(nombre) {
    if (AMB48.capas[nombre]) return AMB48.capas[nombre];
    const ctx = contextoAudio, g = ctx.createGain(); g.gain.value = 0;
    let fuente;
    if (nombre === 'frio') { // viento helado: ruido agudo que sube y baja despacio
      fuente = ctx.createBufferSource(); fuente.buffer = obtenerRuido(); fuente.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 2.5;
      const lfo = ctx.createOscillator(), prof = ctx.createGain(); lfo.frequency.value = 0.13; prof.gain.value = 600;
      lfo.connect(prof); prof.connect(f.frequency); lfo.start();
      fuente.connect(f); f.connect(g);
    } else {
      const b = AMB48.buf[nombre]; if (!b) return null;
      fuente = ctx.createBufferSource(); fuente.buffer = b; fuente.loop = true;
      fuente.loopStart = 0.05; fuente.loopEnd = b.duration - 0.05; // el MP3 trae un silencio corto al principio y al final
      fuente.connect(g);
    }
    g.connect(ctx.destination); // pasa por el volumen de efectos
    fuente.start();
    return (AMB48.capas[nombre] = { g, fuente });
  }
  function actualizarAmbiente48() {
    if ((AMB48.cuenta++ % 15) !== 0) return; // 4 veces por segundo basta
    if (typeof contextoAudio === 'undefined' || !audioActivado || contextoAudio.state !== 'running') return;
    cargarAmbiente48();
    const bio = (typeof bioActual !== 'undefined' && bioActual) || (temaActual === 'ciudad' ? 'ciudad' : 'normal');
    const sonando = juegoIniciado && !(typeof enPausa !== 'undefined' && enPausa);
    const metas = (sonando && VOL48[bio]) || {};
    for (const nombre of ['campo', 'cueva', 'frio']) {
      const objetivo = metas[nombre] || 0;
      const c = objetivo > 0 ? capa48(nombre) : AMB48.capas[nombre];
      if (!c) continue;
      c.g.gain.setTargetAtTime(objetivo, contextoAudio.currentTime, 0.6); // fundido suave de ~2 s
    }
  }
  const upd48Base = actualizarMejoras5;
  actualizarMejoras5 = function () { upd48Base(); actualizarAmbiente48(); };
  // en el menú de inicio el bucle del juego no llama a actualizarMejoras5: lo apagamos aparte
  setInterval(() => { if (!juegoIniciado) { AMB48.cuenta = 0; actualizarAmbiente48(); } }, 500);
