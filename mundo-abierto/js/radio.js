// ============================================================
// Mundo abierto · la radio del auto (plan de realismo, fase 4)
// ============================================================
// Dos emisoras con música hecha por código (sin archivos): «FM Valle 98.5», folk tranquilo
// (guitarra punteada, bajo y percusión suave), y «Radio Ruta 104.3», rock (acordes con
// distorsión y batería). Suena por un filtro de parlante de auto. Al cambiar de emisora, el
// locutor la anuncia con la voz del navegador (si hay una en español) y cada tanto dice la hora.
// Solo suena mientras manejás. Tecla R o botón 📻: emisora siguiente / apagada.
(function () {
  const HP = (window.HP = window.HP || {});

  HP.crearRadio = function () {
    const EMISORAS = [
      { nombre: 'FM Valle 98.5', dice: 'Estás escuchando FM Valle, noventa y ocho punto cinco. La radio de San Huellas.', bpm: 92, estilo: 'folk',
        acordes: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], raiz: 57 },          // La: I–V–vi–IV
      { nombre: 'Radio Ruta 104.3', dice: 'Radio Ruta, ciento cuatro punto tres. Rock para la ruta.', bpm: 126, estilo: 'rock',
        acordes: [[0, 7, 12], [10, 17, 22], [5, 12, 17], [7, 14, 19]], raiz: 52 },       // Mi: I–bVII–IV–V (quintas)
    ];
    let actual = -1, encendida = false, ctx = null, salida = null, ganancia = null, sigNota = 0, paso = 0, compas = 0, tLocutor = 90;
    let semilla = 3; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
    const fq = (m) => 440 * Math.pow(2, (m - 69) / 12);

    function preparar() {
      if (ganancia || !HP.sonido || !HP.sonido.contexto) return !!ganancia;
      ctx = HP.sonido.contexto(); if (!ctx) return false;
      // parlante de auto: sin graves profundos ni agudos finos, un poco de cuerpo en los medios
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 110;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
      const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 900; pk.gain.value = 3;
      ganancia = ctx.createGain(); ganancia.gain.value = 0;
      ganancia.connect(hp).connect(pk).connect(lp).connect(HP.sonido.salida('musica'));
      salida = ganancia;
      return true;
    }
    // ---- instrumentos ----
    function env(t, ataque, dur, vol) { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(salida); return g; }
    function punteo(t, m, vol) { // guitarra: triángulo + un armónico que se apaga rápido
      const g = env(t, 0.005, 0.9, vol), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.5); f.connect(g);
      for (const [mult, tipo, v] of [[1, 'triangle', 1], [2, 'sine', 0.3]]) { const o = ctx.createOscillator(), gg = ctx.createGain(); o.type = tipo; o.frequency.value = fq(m) * mult; gg.gain.value = v; o.connect(gg).connect(f); o.start(t); o.stop(t + 1); }
    }
    function bajo(t, m, dur, vol) { const g = env(t, 0.01, dur, vol), o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = fq(m - 12); o.connect(g); o.start(t); o.stop(t + dur + 0.05); }
    let curva = null;
    function distorsion() { if (curva) return curva; curva = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curva[i] = Math.tanh(x * 6); } return curva; }
    function power(t, notas, dur, vol) { // acorde de rock: sierra + distorsión
      const g = env(t, 0.01, dur, vol), ws = ctx.createWaveShaper(); ws.curve = distorsion(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400; ws.connect(f).connect(g);
      for (const m of notas) for (const d of [-6, 6]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq(m); o.detune.value = d; const gg = ctx.createGain(); gg.gain.value = 0.18; o.connect(gg).connect(ws); o.start(t); o.stop(t + dur + 0.05); }
    }
    let bufRuido = null;
    function ruido(t, dur, tipo, frec, vol) {
      if (!bufRuido) { bufRuido = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate); const d = bufRuido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const s = ctx.createBufferSource(); s.buffer = bufRuido; const f = ctx.createBiquadFilter(); f.type = tipo; f.frequency.value = frec; s.connect(f).connect(env(t, 0.002, dur, vol)); s.start(t); s.stop(t + dur + 0.02);
    }
    function bombo(t, vol) { const o = ctx.createOscillator(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.15); o.connect(env(t, 0.003, 0.25, vol)); o.start(t); o.stop(t + 0.3); }
    // ---- un compás de dieciseisavos: el patrón de cada estilo ----
    function tocar(t, E, k) {
      const acorde = E.acordes[compas % E.acordes.length], R = E.raiz;
      if (E.estilo === 'folk') {
        // arpegio de guitarra, bajo en 1 y 3, golpecito suave y una melodía pentatónica que aparece a veces
        if (k % 2 === 0) { const n = acorde[[0, 1, 2, 1, 0, 2, 1, 2][(k / 2) % 8]] + (k % 8 === 4 ? 12 : 0); punteo(t, R + n, 0.06); }
        if (k === 0 || k === 8) bajo(t, R + acorde[0], 0.5, 0.11);
        if (k === 4 || k === 12) ruido(t, 0.06, 'bandpass', 2500, 0.035);
        if (k % 2 === 0) ruido(t, 0.02, 'highpass', 7000, 0.012);
        if (compas % 4 >= 2 && k % 4 === 2 && azar() < 0.55) { const penta = [0, 2, 4, 7, 9, 12]; punteo(t, R + 12 + penta[Math.floor(azar() * penta.length)], 0.05); }
      } else {
        // rock: acorde en corcheas, bajo pegado al bombo, caja en 2 y 4, platillo en corcheas
        if (k % 2 === 0) power(t, acorde.map((n) => R + n), 0.22, k % 8 === 0 ? 0.08 : 0.055);
        if (k % 2 === 0) bajo(t, R + acorde[0], 0.18, 0.12);
        if (k === 0 || k === 6 || k === 8 || k === 10) bombo(t, 0.22);
        if (k === 4 || k === 12) { ruido(t, 0.14, 'bandpass', 1800, 0.09); ruido(t, 0.1, 'highpass', 3000, 0.04); }
        if (k % 2 === 0) ruido(t, 0.03, 'highpass', 8000, 0.02);
      }
    }
    // ---- el locutor: la voz del navegador (si hay una en español) ----
    function decir(texto) {
      const el = document.getElementById('mensaje'); if (el) { el.textContent = '📻 ' + texto; el.classList.add('visible'); setTimeout(() => el.classList.remove('visible'), 3500); }
      try {
        if (!window.speechSynthesis) return;
        const voz = speechSynthesis.getVoices().find((v) => /^es/i.test(v.lang)); if (!voz) return;
        const u = new SpeechSynthesisUtterance(texto); u.voice = voz; u.lang = voz.lang; u.rate = 1.02; u.pitch = 0.95; u.volume = 0.8;
        speechSynthesis.cancel(); speechSynthesis.speak(u);
      } catch (e) { /* sin voz: queda el texto */ }
    }
    // ---- cada cuadro: programar las notas que vienen (con un poco de anticipación) ----
    function actualizar(dt, manejando) {
      const suena = encendida && manejando && actual >= 0;
      if (!preparar()) return;
      ganancia.gain.setTargetAtTime(suena ? 0.9 : 0, ctx.currentTime, suena ? 0.3 : 0.15);
      if (!suena) { sigNota = 0; return; }
      const E = EMISORAS[actual], dur = 60 / E.bpm / 4;
      if (!sigNota || sigNota < ctx.currentTime) sigNota = ctx.currentTime + 0.05;
      while (sigNota < ctx.currentTime + 0.25) {
        tocar(sigNota, E, paso);
        sigNota += dur; paso = (paso + 1) % 16; if (paso === 0) compas++;
      }
      // el locutor dice la hora cada tanto
      if ((tLocutor -= dt) <= 0) {
        tLocutor = 120 + Math.random() * 60;
        const h = HP.diaNoche ? HP.diaNoche.hora : 12, hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
        decir(E.nombre.split(' ')[0] === 'FM' ? 'Son las ' + hh + ' y ' + mm + ' en el valle. Seguimos con más música.' : 'Rock en la ruta. Son las ' + hh + ' y ' + mm + '. Manejá con cuidado.');
      }
    }
    function siguiente() {
      if (!preparar()) return;
      if (!encendida) { encendida = true; actual = 0; }
      else if (actual < EMISORAS.length - 1) actual++;
      else { encendida = false; actual = -1; decir('Radio apagada'); return; }
      compas = 0; paso = 0; sigNota = 0; semilla = 3 + actual * 7; tLocutor = 100;
      decir(EMISORAS[actual].dice);
    }
    return { actualizar, siguiente, get emisora() { return encendida ? EMISORAS[actual].nombre : null; } };
  };
})();
