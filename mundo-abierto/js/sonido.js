// ============================================================
// Mundo abierto · sonido (todo sintetizado con Web Audio, sin archivos)
// ============================================================
// Ambiente: viento y lluvia según el clima, pájaros cuando hay sol, truenos.
// Efectos: pasos (pasto, tierra o charcos), aterrizaje, ladridos, hueso,
// objeto de la misión y final. El navegador solo deja sonar después del
// primer toque o tecla. El botón 🔊 lo silencia (y se recuerda).
(function () {
  const HP = window.HP = window.HP || {};
  const CLAVE = 'hp_mundo_sonido';

  HP.crearSonido = function () {
    let ctx = null, master = null, ruido = null, viento = null, lluvia = null, filtroViento = null;
    let mudo = false;
    try { mudo = localStorage.getItem(CLAVE) === '0'; } catch (e) {}
    const boton = document.getElementById('b-sonido');
    const pintar = () => { boton.textContent = mudo ? '🔇' : '🔊'; boton.title = mudo ? 'Activar sonido' : 'Silenciar'; };
    pintar();

    function iniciar() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = mudo ? 0 : 0.8; master.connect(ctx.destination);
      // 2 s de ruido blanco reutilizable
      ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const fuente = () => { const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true; s.start(0, Math.random() * 2); return s; };
      // viento: ruido grave que sube y baja
      filtroViento = ctx.createBiquadFilter(); filtroViento.type = 'lowpass'; filtroViento.frequency.value = 350; filtroViento.Q.value = 0.8;
      viento = ctx.createGain(); viento.gain.value = 0;
      fuente().connect(filtroViento).connect(viento).connect(master);
      // lluvia: ruido agudo
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
      lluvia = ctx.createGain(); lluvia.gain.value = 0;
      fuente().connect(hp).connect(lp).connect(lluvia).connect(master);
    }
    for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, iniciar, { passive: true });
    boton.addEventListener('click', (e) => {
      e.stopPropagation(); mudo = !mudo; pintar(); iniciar();
      try { localStorage.setItem(CLAVE, mudo ? '0' : '1'); } catch (er) {}
      if (master) master.gain.setTargetAtTime(mudo ? 0 : 0.8, ctx.currentTime, 0.05);
    });
    const listo = () => ctx && ctx.state === 'running' && !mudo;

    // ---------- piezas para armar efectos ----------
    function rafaga(t0, dur, frec, tipo, vol, q = 1, pan = 0) {
      const s = ctx.createBufferSource(); s.buffer = ruido;
      const f = ctx.createBiquadFilter(); f.type = tipo; f.frequency.value = frec; f.Q.value = q;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.01, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      s.connect(f).connect(g); if (p) { p.pan.value = pan; g.connect(p).connect(master); } else g.connect(master);
      s.start(t0, Math.random() * 1.5, dur + 0.05);
    }
    function tono(t0, dur, f0, f1, vol, forma = 'sine', pan = 0) {
      const o = ctx.createOscillator(); o.type = forma;
      o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      o.connect(g); if (p) { p.pan.value = pan; g.connect(p).connect(master); } else g.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.02);
    }

    const ef = {
      paso(superficie, fuerza = 1) {
        if (!listo()) return; const t = ctx.currentTime, v = 0.09 * fuerza * (0.8 + Math.random() * 0.4);
        if (superficie === 'charco') { rafaga(t, 0.12, 2200, 'bandpass', v * 1.1, 1.2); rafaga(t, 0.07, 500, 'lowpass', v * 0.6); }
        else if (superficie === 'tierra') rafaga(t, 0.09, 650 + Math.random() * 200, 'bandpass', v * 1.3, 1.4);
        else if (superficie === 'madera') { rafaga(t, 0.07, 320, 'bandpass', v * 1.8, 3); tono(t, 0.06, 140, 90, v * 0.8); }
        else rafaga(t, 0.11, 1400 + Math.random() * 600, 'bandpass', v, 0.7);
      },
      aterrizar(fuerza) { if (!listo()) return; const t = ctx.currentTime; rafaga(t, 0.18, 280, 'lowpass', 0.25 * fuerza); tono(t, 0.12, 110, 60, 0.12 * fuerza); },
      ladrido(veces = 2, distancia = 0) {
        if (!listo()) return; const vol = 0.2 / (1 + distancia * 0.08);
        for (let i = 0; i < veces; i++) {
          const t = ctx.currentTime + i * 0.28 + Math.random() * 0.05;
          tono(t, 0.13, 720, 380, vol, 'sawtooth'); rafaga(t, 0.1, 1100, 'bandpass', vol * 0.6, 2);
        }
      },
      hueso() { if (!listo()) return; const t = ctx.currentTime; [880, 1175, 1568].forEach((f, i) => tono(t + i * 0.07, 0.25, f, f, 0.08, 'triangle')); },
      objeto() { if (!listo()) return; const t = ctx.currentTime; [523, 659, 784, 1047].forEach((f, i) => tono(t + i * 0.09, 0.4, f, f, 0.08, 'triangle')); },
      final() {
        if (!listo()) return; const t = ctx.currentTime;
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tono(t + i * 0.14, 0.5, f, f, 0.09, 'triangle'));
        ef.ladrido(3);
      },
      trueno(fuerza) {
        if (!listo()) return; const t = ctx.currentTime;
        rafaga(t, 3.5 * fuerza + 1, 90, 'lowpass', 0.5 * Math.min(1, fuerza + 0.2), 0.7);
        rafaga(t + 0.1, 1.2, 220, 'lowpass', 0.3 * fuerza, 0.7);
      },
      pajaro() {
        const t = ctx.currentTime, pan = Math.random() * 1.6 - 0.8, base = 2400 + Math.random() * 1800, notas = 2 + Math.floor(Math.random() * 4);
        for (let i = 0; i < notas; i++) tono(t + i * (0.09 + Math.random() * 0.05), 0.07 + Math.random() * 0.05, base * (0.9 + Math.random() * 0.3), base * (1.1 + Math.random() * 0.4), 0.025, 'sine', pan);
      },
    };

    // ---------- ambiente, cada cuadro ----------
    let tPajaro = 3;
    ef.ambiente = function (dt, clima, enBosque, altura) {
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime, a = clima.actual;
      const vV = 0.03 + HP.climaU.uViento.value * 0.11 + Math.max(0, altura - 25) * 0.002;
      viento.gain.setTargetAtTime(vV * (enBosque ? 0.7 : 1), t, 0.4);
      filtroViento.frequency.setTargetAtTime(250 + HP.climaU.uViento.value * 500 + Math.sin(t * 0.7) * 80, t, 0.5);
      lluvia.gain.setTargetAtTime(a.lluvia * 0.22, t, 0.6);
      // pájaros si hay sol (más en el bosque)
      if ((tPajaro -= dt) <= 0) {
        tPajaro = (enBosque ? 1.5 : 3.5) + Math.random() * 5;
        if (a.nubes < 0.55 && a.lluvia < 0.1 && !mudo) ef.pajaro();
      }
    };
    // motor: dos osciladores (zumbido + aspereza) que suben con las vueltas; 0 = apagado
    let motorN = null;
    ef.motor = function (vueltas, encendido, gas) {
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      if (!motorN) {
        const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(); o1.type = 'sawtooth'; o2.type = 'square';
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; f.Q.value = 2;
        const g = ctx.createGain(); g.gain.value = 0; const g2 = ctx.createGain(); g2.gain.value = 0.35;
        o1.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(master); o1.start(); o2.start();
        motorN = { o1, o2, f, g };
      }
      const fr = 38 + vueltas * 95;
      motorN.o1.frequency.setTargetAtTime(fr, t, 0.08); motorN.o2.frequency.setTargetAtTime(fr * 0.5, t, 0.08);
      motorN.f.frequency.setTargetAtTime(300 + vueltas * 900 + (gas ? 500 : 0), t, 0.1);
      motorN.g.gain.setTargetAtTime(encendido && !mudo ? 0.05 + vueltas * 0.05 + (gas ? 0.025 : 0) : 0, t, encendido ? 0.15 : 0.4);
    };
    // chirrido de gomas al derrapar en el asfalto (0 = nada, 1 = fuerte): un ruido continuo afinado
    let chirN = null;
    ef.chirrido = function (k) {
      if (!ctx || ctx.state !== 'running') return;
      if (!chirN) {
        const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true;
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 6;
        const f2 = ctx.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = 3200; f2.gain.value = 8;
        const g = ctx.createGain(); g.gain.value = 0; s.connect(f).connect(f2).connect(g).connect(master); s.start();
        chirN = { f, g };
      }
      const t = ctx.currentTime;
      chirN.g.gain.setTargetAtTime(mudo ? 0 : k * 0.09, t, 0.05);
      chirN.f.frequency.setTargetAtTime(1700 + k * 700 + Math.random() * 150, t, 0.05);
    };
    // pasar de marcha: el motor baja un instante
    ef.cambio = function () { if (!listo()) return; const t = ctx.currentTime; rafaga(t, 0.12, 400, 'lowpass', 0.05, 1); };
    // para la radio: el contexto y la salida
    ef.contexto = () => ctx;
    ef.salida = () => master;
    // golpe al chocar y portazo al subir o bajar
    ef.golpe = function (fuerza) { if (!listo()) return; const t = ctx.currentTime; rafaga(t, 0.3, 180, 'lowpass', 0.35 * fuerza); tono(t, 0.2, 90, 45, 0.2 * fuerza); };
    ef.puerta = function () { if (!listo()) return; const t = ctx.currentTime; rafaga(t, 0.12, 600, 'bandpass', 0.18, 2); tono(t, 0.08, 160, 90, 0.08); };
    // ---- animales y agua (vol: 0..1 según la distancia; pan: -1 izquierda .. 1 derecha) ----
    // gallina: dos o tres «coc» cortos que suben de tono
    ef.gallina = function (vol = 1, pan = 0) {
      if (!listo() || vol < 0.02) return; const t = ctx.currentTime, n = 2 + Math.floor(Math.random() * 3), f = 520 + Math.random() * 160;
      for (let i = 0; i < n; i++) { const ti = t + i * 0.11; tono(ti, 0.07, f * (1 + i * 0.06), f * 0.7, 0.05 * vol, 'triangle', pan); rafaga(ti, 0.05, 1800, 'bandpass', 0.03 * vol, 4, pan); }
    };
    // jabalí: gruñido grave y áspero
    ef.jabali = function (vol = 1, pan = 0) {
      if (!listo() || vol < 0.02) return; const t = ctx.currentTime, d = 0.35 + Math.random() * 0.3;
      tono(t, d, 95, 70, 0.09 * vol, 'sawtooth', pan); rafaga(t, d, 260, 'lowpass', 0.12 * vol, 1.5, pan);
      if (Math.random() < 0.5) { tono(t + d + 0.08, 0.2, 110, 80, 0.06 * vol, 'sawtooth', pan); rafaga(t + d + 0.08, 0.2, 300, 'lowpass', 0.08 * vol, 1.5, pan); }
    };
    // rana: «croac» de noche cerca del agua
    ef.rana = function (vol = 1, pan = 0) {
      if (!listo() || vol < 0.02) return; const t = ctx.currentTime;
      for (let i = 0; i < 2; i++) { const ti = t + i * 0.16; tono(ti, 0.12, 230, 180, 0.05 * vol, 'square', pan); rafaga(ti, 0.1, 700, 'bandpass', 0.04 * vol, 3, pan); }
    };
    // agua de la orilla: un chapoteo suave
    ef.orilla = function (vol = 1, pan = 0) {
      if (!listo() || vol < 0.02) return; const t = ctx.currentTime;
      rafaga(t, 0.5 + Math.random() * 0.4, 900 + Math.random() * 500, 'bandpass', 0.05 * vol, 0.8, pan);
    };
    // bocina de auto: dos tonos juntos, cortos (vol: 0..1 según la distancia)
    ef.bocina = function (vol = 1) {
      if (!listo() || vol < 0.02) return; const t = ctx.currentTime;
      for (const [t0, d] of [[0, 0.22], [0.3, 0.35]]) { tono(t + t0, d, 415, 405, 0.05 * vol, 'square'); tono(t + t0, d, 523, 515, 0.04 * vol, 'square'); }
    };
    // palomas que salen volando: aleteos rápidos
    ef.aleteo = function () {
      if (!listo()) return; const t = ctx.currentTime;
      for (let i = 0; i < 10; i++) rafaga(t + i * 0.045 + Math.random() * 0.02, 0.05, 900 + Math.random() * 600, 'bandpass', 0.05, 1.2);
    };
    // entrar a un portal: un barrido que sube, con brillo
    ef.portal = function () {
      if (!listo()) return; const t = ctx.currentTime;
      tono(t, 0.9, 180, 1400, 0.07, 'sine'); tono(t + 0.05, 0.85, 270, 2100, 0.04, 'triangle');
      rafaga(t, 0.9, 1800, 'bandpass', 0.05, 2);
    };
    // se rasga el aire (sale un monstruo): crujido y un zumbido grave que baja; v = cuánto se oye
    ef.grieta = function (v = 1) {
      if (!listo()) return; const t = ctx.currentTime;
      for (let i = 0; i < 5; i++) rafaga(t + i * 0.05 + Math.random() * 0.03, 0.07, 700 + Math.random() * 1500, 'bandpass', 0.09 * v, 3);
      tono(t, 1.1, 240, 48, 0.1 * v, 'sawtooth'); tono(t + 0.05, 1.2, 95, 40, 0.14 * v, 'sine');
    };
    // sacudirse (el perro al salir del agua)
    ef.sacudon = function () {
      if (!listo()) return; const t = ctx.currentTime;
      for (let i = 0; i < 6; i++) rafaga(t + i * 0.07, 0.08, 2500 + Math.random() * 1500, 'highpass', 0.07, 1);
    };
    // pausa todo el sonido del mundo (mientras jugás un desafío clásico encima)
    ef.pausar = function (si) { if (!ctx) return; if (si) ctx.suspend(); else ctx.resume(); };
    return ef;
  };
})();
