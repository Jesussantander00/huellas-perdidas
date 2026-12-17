
  // ============================================================
  // v54 · Música de juego y efectos agradables
  // ============================================================
  // 1) Música de verdad por zona (OpenGameArt, CC0), en window.MUSICA_JUEGO (MP3):
  //    campo  = "Happy Adventure (Loop)" de TinyWorlds     (alegre, en bucle)
  //    otono  = "Meadow Thoughts" de Écrivain               (arpa tranquila)
  //    nieve  = "Icy Heights" de Écrivain                   (invernal, en bucle)
  //    cueva  = "Dark Shrine Loop" de qubodup               (misteriosa)
  //    jefe   = "Fast fight / battle music (looped)" de XCVG (pelea con el Gran Jabalí)
  //    Suena también en el menú (más bajito), con fundidos al cambiar de zona, baja en la
  //    pausa y deja espacio a la fanfarria al ganar. Va por el volumen "🎵 Música".
  // 2) Efectos: los 46 pitidos sintetizados (tono) pasan a sonidos de Kenney "Interface
  //    Sounds" (CC0) en window.EFECTOS_KENNEY: hueso = pluck, checkpoint = confirmation,
  //    caída/muerte = minimize, etc. El tono original solo queda si algo falla.
  const MU54 = { buf: {}, ef: {}, cargado: false, actual: null, fuente: null, gan: null, ultimo: {} };
  function cargar54() {
    if (MU54.cargado || typeof contextoAudio === 'undefined') return;
    MU54.cargado = true;
    const leer = (b64, cb) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); contextoAudio.decodeAudioData(u.buffer, cb, () => {}); };
    for (const [k, v] of Object.entries(window.MUSICA_JUEGO || {})) leer(v, (b) => { MU54.buf[k] = b; });
    for (const [k, v] of Object.entries(window.EFECTOS_KENNEY || {})) leer(v, (b) => { MU54.ef[k] = b; });
  }
  // ---- música ----
  function pista54() {
    if (!juegoIniciado) return 'campo';
    if (typeof jefe !== 'undefined' && jefe && jefe.hp > 0 && Math.abs(personaje.position.x - jefe.g.position.x) < 16) return 'jefe';
    const bio = (typeof bioActual !== 'undefined' && bioActual) || null;
    if (bio === 'otono' || bio === 'nieve' || bio === 'cueva') return bio;
    return 'campo';
  }
  function volumen54() {
    if (!juegoIniciado) return 0.32;                                   // menú: de fondo
    if (typeof enPausa !== 'undefined' && enPausa) return 0.12;
    if (nivelCompletado) return 0.15;                                   // deja oír la fanfarria
    if (muriendo) return 0.25;
    return pista54() === 'jefe' ? 0.5 : 0.42;
  }
  function tocar54(nombre) {
    const b = MU54.buf[nombre]; if (!b) return false;
    const ctx = contextoAudio, t = ctx.currentTime;
    if (MU54.fuente) { const viejo = MU54.gan, f = MU54.fuente; viejo.gain.setTargetAtTime(0, t, 0.5); setTimeout(() => { try { f.stop(); } catch (e) {} }, 2500); }
    const g = ctx.createGain(); g.gain.value = 0; g.__musica = true; g.connect(ctx.destination); // va por el bus de música
    const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.05; s.loopEnd = b.duration - 0.05;
    s.connect(g); s.start(t, 0.05);
    MU54.fuente = s; MU54.gan = g; MU54.actual = nombre;
    return true;
  }
  setInterval(() => {
    if (typeof contextoAudio === 'undefined' || !audioActivado || contextoAudio.state !== 'running') return;
    cargar54();
    const quiero = pista54();
    if (quiero !== MU54.actual) tocar54(quiero);
    if (MU54.gan) MU54.gan.gain.setTargetAtTime(volumen54(), contextoAudio.currentTime, 0.6);
  }, 250);

  // ---- efectos: los pitidos se cambian por sonidos de Kenney ----
  function efecto54(nombre, vol = 0.5, ritmo = 1, retraso = 0) {
    const b = MU54.ef[nombre]; if (!b || !audioActivado) return false;
    const ahora = performance.now(); if (MU54.ultimo[nombre] && ahora - MU54.ultimo[nombre] < 45 && retraso === 0) return true; // sin repetirse encima
    MU54.ultimo[nombre] = ahora;
    const ctx = contextoAudio, s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; s.playbackRate.value = ritmo; g.gain.value = vol;
    s.connect(g); g.connect(ctx.destination); s.start(ctx.currentTime + retraso);
    return true;
  }
  // a qué se parece cada pitido: sube, baja, agudo, grave
  function elegir54(tipo, f1, f2, dur) {
    const sube = f2 > f1 * 1.08, baja = f2 < f1 * 0.92;
    if ((tipo === 'sawtooth' || tipo === 'square') && f1 < 260) return baja ? ['drop_003', 0.9] : ['drop_002', 1];
    if (baja) return [dur > 0.3 ? 'minimize_006' : 'minimize_004', 1];
    if (sube) return [dur > 0.25 ? 'maximize_008' : 'maximize_004', 1];
    if (f1 >= 1100) return ['glass_005', Math.min(1.25, f1 / 1320)];
    if (f1 >= 600) return ['pluck_002', Math.min(1.3, Math.max(0.8, f1 / 880))];
    if (f1 >= 350) return ['select_005', Math.min(1.2, Math.max(0.85, f1 / 523))];
    return ['bong_001', Math.max(0.75, f1 / 330)];
  }
  const tonoBase54 = tono;
  tono = function (tipo, f1, f2, dur, vol, retraso = 0) {
    if (!MU54.ef.pluck_001) return tonoBase54(tipo, f1, f2, dur, vol, retraso);
    const [nombre, ritmo] = elegir54(tipo, f1, f2, dur);
    if (!efecto54(nombre, Math.min(0.7, 0.25 + vol * 2.2), ritmo, retraso)) tonoBase54(tipo, f1, f2, dur, vol, retraso);
  };
  // (sonidoHueso, sonidoCheckpoint y sonidoMuerte llaman a tono por nombre: ya usan estos sonidos)
