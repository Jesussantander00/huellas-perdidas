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
    const partes = {}; // efectos, motores, ambiente y música: cada una con su barra en ⚙️
    let ctx = null, master = null, tope = null, ruido = null, viento = null, lluvia = null, filtroViento = null;
    let mudo = false;
    try { mudo = localStorage.getItem(CLAVE) === '0'; } catch (e) {}
    const boton = document.getElementById('b-sonido');
    const pintar = () => { boton.textContent = mudo ? '🔇' : '🔊'; boton.title = mudo ? 'Activar sonido' : 'Silenciar'; };
    pintar();

    function iniciar() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = mudo ? 0 : 0.8;
      // si suenan muchas cosas juntas (pelea con siete monstruos) el tope baja los picos en vez de saturar
      tope = ctx.createDynamicsCompressor(); tope.threshold.value = -14; tope.knee.value = 12; tope.ratio.value = 6; tope.attack.value = 0.004; tope.release.value = 0.18; master.connect(tope).connect(ctx.destination);
      for (const k of ['efectos', 'motores', 'ambiente', 'musica']) { partes[k] = ctx.createGain(); partes[k].connect(master); } ef.volumenes(true);
      // 2 s de ruido blanco reutilizable
      ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const fuente = () => { const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true; s.start(0, Math.random() * 2); return s; };
      // viento: ruido grave que sube y baja
      filtroViento = ctx.createBiquadFilter(); filtroViento.type = 'lowpass'; filtroViento.frequency.value = 350; filtroViento.Q.value = 0.8;
      viento = ctx.createGain(); viento.gain.value = 0;
      fuente().connect(filtroViento).connect(viento).connect(partes.ambiente);
      // lluvia: ruido agudo
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
      lluvia = ctx.createGain(); lluvia.gain.value = 0;
      fuente().connect(hp).connect(lp).connect(lluvia).connect(partes.ambiente);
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
      s.connect(f).connect(g); if (p) { p.pan.value = pan; g.connect(p).connect(partes.efectos); } else g.connect(partes.efectos);
      s.start(t0, Math.random() * 1.5, dur + 0.05);
    }
    function tono(t0, dur, f0, f1, vol, forma = 'sine', pan = 0) {
      const o = ctx.createOscillator(); o.type = forma;
      o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      o.connect(g); if (p) { p.pan.value = pan; g.connect(p).connect(partes.efectos); } else g.connect(partes.efectos);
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
    // un motor es una fila de explosiones: 24 seguidas, ninguna igual a la otra, que se repiten más rápido con las vueltas
    const EXPL = 50; let bufMotor = null, bufMoto = null; // explosiones por segundo a velocidad 1
    ef.explosiones = function (moto) {
      if (moto ? bufMoto : bufMotor) return moto ? bufMoto : bufMotor;
      const n = 24, paso = Math.round(ctx.sampleRate / EXPL), b = ctx.createBuffer(1, n * paso, ctx.sampleRate), d = b.getChannelData(0); let pico = 0;
      for (let i = 0; i < n; i++) {
        // la moto (un cilindro) pega seco y agudo; el auto (cuatro cilindros), más redondo y parejo
        const amp = moto ? 0.85 + Math.random() * 0.3 : (i % 4 === 0 ? 1 : 0.8) * (0.92 + Math.random() * 0.16), f1 = moto ? 145 : 88, f2 = moto ? 610 : 260, cae = moto ? 210 : 130; let r = 0;
        for (let k = 0; k < paso * 3; k++) { const t = k / ctx.sampleRate; r += ((Math.random() * 2 - 1) - r) * (moto ? 0.35 : 0.12); d[(i * paso + k) % d.length] += amp * Math.min(1, t * 1800) * Math.exp(-t * cae) * (Math.sin(6.283 * f1 * t) + (moto ? 0.55 : 0.3) * Math.sin(6.283 * f2 * t) + r * (moto ? 0.8 : 0.5)); }
      }
      for (let i = 0; i < d.length; i++) pico = Math.max(pico, Math.abs(d[i])); for (let i = 0; i < d.length; i++) d[i] /= pico;
      return moto ? (bufMoto = b) : (bufMotor = b);
    };
    let motorN = null, motoN = null, gasAntes = 0, tPum = 0;
    function motorVivo(moto) {
      const s = ctx.createBufferSource(); s.buffer = ef.explosiones(moto); s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.8; const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = moto ? 820 : 190; pk.gain.value = moto ? 7 : 5; pk.Q.value = 1.1;
      const adm = ctx.createBufferSource(); adm.buffer = ruido; adm.loop = true; const fa = ctx.createBiquadFilter(); fa.type = 'bandpass'; fa.Q.value = 1.4; const ga = ctx.createGain(); ga.gain.value = 0; // el aire que chupa al acelerar
      const g = ctx.createGain(); g.gain.value = 0; s.connect(pk).connect(f).connect(g); adm.connect(fa).connect(ga).connect(g); g.connect(partes.motores); s.start(); adm.start(); return { s, f, fa, ga, g };
    }
    ef.motor = function (vueltas, encendido, gas, moto) {
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime; if (moto) motoN = motoN || motorVivo(true); else if (encendido) motorN = motorN || motorVivo(false);
      const n = moto ? motoN : motorN, otro = moto ? motorN : motoN;
      if (otro) otro.g.gain.setTargetAtTime(0, t, 0.12); if (!n) return;
      const ex = moto ? 22 + vueltas * 105 : 26 + vueltas * 185; // explosiones por segundo
      n.s.playbackRate.setTargetAtTime(ex / EXPL * (0.985 + Math.random() * 0.03), t, 0.07);
      n.f.frequency.setTargetAtTime((moto ? 1100 : 420) + vueltas * (moto ? 3600 : 1700) + (gas ? (moto ? 1800 : 900) : 0), t, 0.09);
      n.fa.frequency.setTargetAtTime(500 + vueltas * 1700, t, 0.1); n.ga.gain.setTargetAtTime(gas ? 0.1 + vueltas * 0.22 : 0.02, t, 0.1);
      n.g.gain.setTargetAtTime(encendido ? (moto ? 0.15 : 0.17) + vueltas * 0.1 + (gas ? 0.07 : 0) : 0, t, encendido ? 0.12 : 0.35);
      // la moto petardea al soltar el acelerador con muchas vueltas
      if (moto && encendido) { if (gasAntes && !gas && vueltas > 0.55) tPum = t + 0.7; if (t < tPum && Math.random() < 0.09) { rafaga(t, 0.05, 420, 'lowpass', 0.28, 1); rafaga(t, 0.03, 1900, 'bandpass', 0.12, 1); } }
      gasAntes = gas;
    };
    // chirrido de gomas al derrapar en el asfalto (0 = nada, 1 = fuerte): un ruido continuo afinado
    let chirN = null;
    ef.chirrido = function (k) {
      if (!ctx || ctx.state !== 'running') return;
      if (!chirN) {
        const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true;
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 6;
        const f2 = ctx.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = 3200; f2.gain.value = 8;
        const g = ctx.createGain(); g.gain.value = 0; s.connect(f).connect(f2).connect(g).connect(partes.efectos); s.start();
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
    ef.salida = (parte = 'efectos') => partes[parte];
    ef.maestro = () => master;
    ef.volumenes = function (ya) { if (!ctx) return; const v = (HP.ajustes && HP.ajustes.vol) || {}; for (const k in partes) { const x = v[k] == null ? 1 : v[k]; if (ya) partes[k].gain.value = x; else partes[k].gain.setTargetAtTime(x, ctx.currentTime, 0.05); } };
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
