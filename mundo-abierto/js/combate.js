// ============================================================
// Mundo abierto · pelear (plan del juego, fase 1)
// ============================================================
// · Vos: 6 corazones (se pierden de a medio), aguante que se recupera solo.
//   Golpe (clic / J / ⚔️): combo de 3. Mantener: golpe fuerte (rompe la guardia, gasta aguante).
//   Esquivar (K o Ctrl / ↪): voltereta; si la hacés justo cuando te pegan, todo se pone lento un momento.
//   Bloquear (clic derecho / L / 🛡️): si bloqueás justo, contraataque (el enemigo queda aturdido y le pegás doble).
//   Fijar (Q / 🎯): la cámara sigue al enemigo y los golpes van hacia él. Honda (F / 🪨): piedras de lejos.
// · Los golpes, la voltereta y el bloqueo mueven los huesos del chico encima de su animación.
// · Monstruos (9 familias, personajes de Mixamo): te ven, se acercan, AVISAN antes de atacar (levantan los
//   brazos y brillan rojo), pegan y quedan quietos un momento (ahí es cuando pegarles).
// · Fogatas: curan y son donde reaparecés si perdés. Claro de práctica: oleadas cada vez más grandes.
// · Gemas: las sueltan los monstruos (para mejorar armas más adelante).
(function () {
  const HP = (window.HP = window.HP || {});

  HP.crearCombate = function (escena, camara, jugador, camaraTP, cine) {
    const M = HP.mundo, D = HP.guardado.datos;
    const C = (D.combate = D.combate || { gemas: 0, fogata: null, oleadaMax: 0 });
    const tactil = !!HP.esTactil;
    const V3 = THREE.Vector3;
    const IMP = HP.crearImpacto(escena, camara); // estela, chispas, polvo y temblor (impacto.js)

    // =====================================================================
    // sonidos (hechos con código)
    // =====================================================================
    const S = HP.sonido;
    const ctxA = () => { const c = S && S.contexto && S.contexto(); return c && c.state === 'running' ? c : null; };
    let bufRuido = null;
    function ruido(dur, f0, f1, q, vol, tipo = 'bandpass', t0 = 0) {
      const c = ctxA(); if (!c) return;
      if (!bufRuido) { bufRuido = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = bufRuido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const t = c.currentTime + t0, src = c.createBufferSource(); src.buffer = bufRuido;
      const f = c.createBiquadFilter(); f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      g.gain.value = 0; src.connect(f).connect(g); salir(c, g); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
    }
    function tono(f0, f1, dur, vol, tipo = 'sine', t0 = 0) {
      const c = ctxA(); if (!c) return;
      const t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain(); o.type = tipo;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); salir(c, g); o.start(t); o.stop(t + dur + 0.05);
    }
    // de dónde viene: más bajo y más apagado cuanto más lejos, y del lado que corresponde
    let lado = 0, fuerza = 1;
    function salir(c, n) {
      if (fuerza < 0.98) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700 + 15000 * fuerza * fuerza; const g = c.createGain(); g.gain.value = fuerza; n.connect(f).connect(g); n = g; }
      if (lado && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = lado; n.connect(p); n = p; }
      n.connect(S.salida());
    }
    // la garganta de un monstruo: dos cuerdas desafinadas que vibran (raspa) y pasan por la forma de la boca,
    // más el aire. k: qué tan aguda (jefes 0,6 · brujas 1,8)
    const BOCA = { zombi: [430, 900, 17], parasito: [900, 2300, 46], esqueleto: [1200, 2900, 34], calabaza: [380, 760, 21], mutante: [560, 1250, 38], nightshade: [1000, 2600, 24], vampiro: [700, 1700, 30], warrok: [340, 780, 26], maw: [260, 620, 19] };
    function garganta(k, dur, vol, tipo, sube = 1.15, baja = 0.55) {
      const c = ctxA(); if (!c) return;
      const t = c.currentTime, [b1, b2, rasp] = BOCA[tipo] || BOCA.mutante, f0 = 105 * k * (0.93 + Math.random() * 0.14), sal = c.createGain();
      sal.gain.setValueAtTime(0.0001, t); sal.gain.linearRampToValueAtTime(vol, t + dur * 0.18); sal.gain.setValueAtTime(vol, t + dur * 0.45); sal.gain.exponentialRampToValueAtTime(0.001, t + dur);
      const trem = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); trem.gain.value = 0.6; lfo.type = 'triangle'; lfo.frequency.setValueAtTime(rasp * 1.15, t); lfo.frequency.linearRampToValueAtTime(rasp * 0.7, t + dur); lg.gain.value = 0.42; lfo.connect(lg).connect(trem.gain);
      const boca = [[b1, 3.2, 1], [b2, 4.5, 0.55]].map(([f, q, g]) => { const n = c.createBiquadFilter(), gg = c.createGain(); n.type = 'bandpass'; n.Q.value = q; n.frequency.setValueAtTime(f * 0.75, t); n.frequency.linearRampToValueAtTime(f * 1.15, t + dur * 0.3); n.frequency.linearRampToValueAtTime(f * 0.65, t + dur); gg.gain.value = g * 3.6; n.connect(gg).connect(trem); return n; });
      const pecho = c.createBiquadFilter(), pg = c.createGain(); pecho.type = 'lowpass'; pecho.frequency.value = 230; pg.gain.value = 0.55; pecho.connect(pg).connect(trem);
      for (const [d, g] of [[1, 0.5], [1.013, 0.45], [0.5, 0.35]]) { const o = c.createOscillator(), og = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * d, t); o.frequency.linearRampToValueAtTime(f0 * d * sube, t + dur * 0.25); o.frequency.exponentialRampToValueAtTime(Math.max(28, f0 * d * baja), t + dur); og.gain.value = g; o.connect(og); og.connect(pecho); for (const b of boca) og.connect(b); o.start(t); o.stop(t + dur + 0.05); }
      ruido(0.001, 500, 500, 1, 0.0001); const aire = c.createBufferSource(), ag = c.createGain(); aire.buffer = bufRuido; aire.loop = true; ag.gain.value = 0.3; aire.connect(ag); for (const b of boca) ag.connect(b); aire.start(t); aire.stop(t + dur + 0.05);
      trem.connect(sal); salir(c, sal); lfo.start(t); lfo.stop(t + dur + 0.05);
    }
    const SON = {
      zumbido: (k = 1) => ruido(0.2, 700 * k, 2400 * k, 1.1, 0.13),
      // el palo contra el cuerpo: chasquido de madera, golpe sordo y un grave que crece con el daño; duro: suena a hueso y coraza
      golpe: (dano = 1, duro = false) => {
        const p = Math.min(1, 0.45 + dano * 0.16), v = 0.92 + Math.random() * 0.16;
        ruido(0.025, 4200 * v, 1800, 0.7, 0.3 * p); tono(620 * v, 240, 0.05, 0.16 * p, 'triangle'); ruido(0.13, 900 * v, 160, 0.7, 0.42 * p, 'lowpass'); tono(150 * v, 42, 0.2, 0.42 * p);
        if (duro) { tono(1150 * v, 880, 0.06, 0.09, 'square'); ruido(0.09, 2600, 1100, 3, 0.16); }
        if (dano >= 3) { tono(85, 32, 0.34, 0.38); ruido(0.28, 420, 90, 0.8, 0.26, 'lowpass', 0.02); }
      },
      grunido: (k = 1, tipo) => garganta(k, 0.55, 0.2, tipo),
      ataque: (k = 1, tipo) => garganta(k * 1.2, 0.38, 0.26, tipo, 1.35, 0.7),
      quejido: (k = 1, tipo) => garganta(k * 1.3, 0.24, 0.17, tipo, 0.95, 0.7),
      muere: (k = 1, tipo) => { garganta(k, 0.95, 0.26, tipo, 1.05, 0.35); tono(90, 34, 0.28, 0.3, 'sine', 0.55); ruido(0.2, 500, 110, 0.7, 0.22, 'lowpass', 0.55); },
      rugido: (k = 1, tipo) => { garganta(k, 1.5, 0.42, tipo, 1.4, 0.5); garganta(k * 0.52, 1.6, 0.3, 'maw', 1.2, 0.6); tono(62, 30, 1.3, 0.22); ruido(1.2, 1100 * k, 160, 0.6, 0.16, 'lowpass'); },
      pisada: () => { tono(72, 30, 0.2, 0.3); ruido(0.12, 260, 80, 0.8, 0.2, 'lowpass'); },
      humo: () => ruido(0.45, 300, 2200, 1.2, 0.16),
      duele: (dano = 1) => { ruido(0.12, 700, 180, 0.8, 0.3, 'lowpass'); tono(135, 50, 0.16, 0.3); tono(390 + Math.random() * 40, 250, 0.17, 0.09, 'triangle', 0.03); if (dano >= 3) tono(60, 30, 0.35, 0.3); },
      bloqueo: () => { tono(740, 520, 0.09, 0.2, 'triangle'); tono(1190, 900, 0.06, 0.1, 'triangle'); ruido(0.03, 3600, 1800, 1, 0.25); tono(150, 70, 0.12, 0.2); },
      contra: () => { tono(1320, 1320, 0.28, 0.1); tono(1980, 1980, 0.34, 0.07, 'sine', 0.05); },
      esquive: () => ruido(0.24, 450, 1500, 0.9, 0.11),
      perfecto: () => { tono(220, 110, 0.7, 0.1); ruido(0.5, 3000, 400, 0.7, 0.05); },
      puf: () => { ruido(0.32, 1300, 180, 0.7, 0.14, 'lowpass'); tono(660, 990, 0.12, 0.07, 'triangle', 0.08); },
      gema: () => [1047, 1319, 1568].forEach((f, i) => tono(f, f, 0.12, 0.07, 'triangle', i * 0.06)),
      aviso: (k = 1) => { tono(240, 330, 0.28, 0.05, 'triangle'); ruido(0.3, 500 * k, 1300 * k, 2, 0.08); },
      honda: () => ruido(0.16, 1500, 3800, 1.5, 0.09),
      fogata: () => { ruido(0.6, 600, 300, 0.5, 0.06, 'lowpass'); [523, 659, 784].forEach((f, i) => tono(f, f, 0.3, 0.05, 'sine', i * 0.1)); },
      desmayo: () => { tono(392, 196, 0.9, 0.12, 'triangle'); tono(294, 147, 1.1, 0.1, 'triangle', 0.25); },
      oleada: () => [392, 523, 659, 784].forEach((f, i) => tono(f, f, 0.22, 0.07, 'square', i * 0.09)),
    };
    // SON.en(monstruo).golpe(…): lo mismo, pero sonando desde donde está
    const lejano = {}; let deDonde = null;
    for (const n of Object.keys(SON)) lejano[n] = (...a) => {
      const dx = deDonde.x - jugador.pos.x, dz = deDonde.z - jugador.pos.z, d = Math.hypot(dx, dz), ang = Math.atan2(dx, dz) - (camaraTP.yaw + Math.PI);
      fuerza = 1 / (1 + Math.max(0, d - 2.5) * 0.11); lado = d < 0.6 ? 0 : -Math.sin(ang) * Math.min(0.75, d * 0.14);
      try { SON[n](...a); } finally { fuerza = 1; lado = 0; }
    };
    SON.en = (e) => { deDonde = e; return lejano; };
    HP.sonidosPelea = SON;

    // =====================================================================
    // pantalla: corazones, aguante, gemas, avisos y botones del celular
    // =====================================================================
    const css = document.createElement('style');
    css.textContent = `
      #hud-pelea{position:fixed;top:14px;left:118px;z-index:6;display:flex;flex-direction:column;gap:4px;pointer-events:none;transition:opacity .4s}
      #corazones{display:flex;gap:2px;font-size:22px;line-height:1;text-shadow:0 1px 3px rgba(0,0,0,.5)}
      #corazones b{color:#e53935} #corazones b.medio{background:linear-gradient(90deg,#e53935 50%,rgba(40,40,40,.65) 50%);-webkit-background-clip:text;background-clip:text;color:transparent}
      #corazones b.vacio{color:rgba(40,40,40,.65)}
      #aguante{width:132px;height:7px;border-radius:4px;background:rgba(0,0,0,.4);overflow:hidden} #aguante i{display:block;height:100%;width:100%;background:#7bd389;transition:background .2s}
      #aguante.bajo i{background:#ffb74d} #gemas-hud{color:#bff3ff;font:700 13px system-ui;text-shadow:0 1px 3px #000}
      body.tactil #hud-pelea{left:112px;top:12px} body.tactil #corazones{font-size:19px}
      #dolor{position:fixed;inset:0;pointer-events:none;z-index:7;opacity:0;transition:opacity .25s;box-shadow:inset 0 0 120px 30px rgba(200,0,0,.65)}
      #desmayo{position:fixed;inset:0;z-index:15;background:#000;opacity:0;pointer-events:none;transition:opacity .8s;display:flex;align-items:center;justify-content:center;color:#fff;font:400 30px Georgia,serif}
      #pelea-msj{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%) scale(.8);z-index:8;color:#fff;font:800 30px system-ui;text-shadow:0 3px 10px #000;opacity:0;transition:opacity .2s,transform .2s;pointer-events:none;white-space:nowrap}
      #pelea-msj.visible{opacity:1;transform:translate(-50%,-50%) scale(1)}
      #botones-pelea{display:none} body.tactil.en-pelea #botones-pelea{display:block}
      #botones-pelea button{position:fixed;z-index:6;border-radius:50%;border:2px solid rgba(255,255,255,.55);background:rgba(20,24,20,.45);color:#fff;font-size:22px;touch-action:none;user-select:none;-webkit-user-select:none}
      #botones-pelea button.activo{background:rgba(255,211,107,.55)}
      #bp-golpe{right:104px;bottom:118px;width:74px;height:74px;font-size:30px!important} #bp-esquivar{right:24px;bottom:120px;width:58px;height:58px}
      #bp-bloquear{right:192px;bottom:104px;width:54px;height:54px} #bp-fijar{right:30px;bottom:196px;width:46px;height:46px;font-size:18px!important}
      #bp-honda{right:118px;bottom:206px;width:46px;height:46px;font-size:18px!important}
      #ayuda-pelea{position:fixed;left:50%;bottom:54px;transform:translateX(-50%);z-index:5;color:#fff;font-size:13px;background:rgba(20,24,20,.55);padding:4px 12px;border-radius:12px;display:none;white-space:nowrap}
      body.en-pelea:not(.tactil) #ayuda-pelea{display:block}`;
    document.head.appendChild(css);
    const hud = document.createElement('div'); hud.id = 'hud-pelea'; hud.className = 'hud';
    hud.innerHTML = '<div id="corazones"></div><div id="aguante"><i></i></div><div id="gemas-hud"></div><div id="efectos-hud"></div>'; document.body.appendChild(hud);
    const dolor = document.createElement('div'); dolor.id = 'dolor'; document.body.appendChild(dolor);
    const desmayo = document.createElement('div'); desmayo.id = 'desmayo'; desmayo.textContent = 'Te desmayaste…'; document.body.appendChild(desmayo);
    const msj = document.createElement('div'); msj.id = 'pelea-msj'; document.body.appendChild(msj);
    const ayuda = document.createElement('div'); ayuda.id = 'ayuda-pelea'; ayuda.textContent = 'Clic/J: golpe (mantener: fuerte) · K: esquivar · clic der./L: bloquear · Q: fijar · F: honda'; document.body.appendChild(ayuda);
    let tMsj = 0;
    function mensaje(t, seg = 1.1, color = '#fff') { msj.textContent = t; msj.style.color = color; msj.classList.add('visible'); tMsj = seg; }

    // =====================================================================
    // estado del jugador
    // =====================================================================
    // ¿hay un monstruo encima? (la espada se saca, y la cámara no da la vuelta al retroceder)
    HP.enPeleaCerca = () => enemigos.some((e) => e.estado !== 'muere' && e.estado !== 'quieto' && e.estado !== 'vuelve' && Math.hypot(e.x - jugador.pos.x, e.z - jugador.pos.z) < 11);
    const J = { vidaMax: 12, vida: 12, aguante: 100, tAguante: 0, inv: 0, accion: null, combo: 0, tCombo: 0, cola: false,
      bloqueando: false, tBloqueo: 0, cargando: -1, fijado: null, muerto: false, tMuerto: 0, contra: 0, hitstop: 0, pausa: 0, lento: 0, sacudon: 0, tHonda: 0 };
    let ultimoPintado = '';
    function pintarHud() {
      const k = J.vida + '|' + Math.round(J.aguante) + '|' + C.gemas;
      if (k === ultimoPintado) return; ultimoPintado = k;
      let h = ''; for (let i = 0; i < J.vidaMax / 2; i++) { const v = J.vida - i * 2; h += '<b class="' + (v >= 2 ? '' : v === 1 ? 'medio' : 'vacio') + '">♥</b>'; }
      document.getElementById('corazones').innerHTML = h;
      const ag = document.getElementById('aguante'); ag.firstChild.style.width = Math.max(0, J.aguante) + '%'; ag.classList.toggle('bajo', J.aguante < 30);
      document.getElementById('gemas-hud').textContent = C.gemas ? '💎 ' + C.gemas : '';
    }
    // el HUD de vida se ve cuando importa: con enemigos cerca, herido, o recién curado
    let tHudVisible = 0;

    // =====================================================================
    // ataques y poses
    // =====================================================================
    // activo: cuándo la hoja cruza por delante (ahí pega) · toque: el momento en que la hoja está sobre el monstruo (ahí se frena todo) · corta: el tramo que deja estela · sigue: desde qué parte se puede encadenar
    const ATAQUES = {
      g1: { dur: 0.46, activo: [0.165, 0.27], toque: 0.186, corta: [0.24, 0.54], sigue: 0.74, dano: 1, alcance: 2.0, angulo: 1.3, empuje: 3.6, avance: 2.7, aguante: 6, sig: 'g2' },
      g2: { dur: 0.46, activo: [0.165, 0.27], toque: 0.186, corta: [0.24, 0.54], sigue: 0.74, dano: 1, alcance: 2.0, angulo: 1.3, empuje: 3.6, avance: 2.7, aguante: 6, sig: 'g3' },
      g3: { dur: 0.64, activo: [0.285, 0.39], toque: 0.315, corta: [0.32, 0.6], sigue: 0.85, dano: 1.5, alcance: 2.2, angulo: 1.0, empuje: 7.5, avance: 3.0, aguante: 8, sig: 'g1' },
      fuerte: { dur: 0.74, activo: [0.205, 0.33], toque: 0.235, corta: [0.16, 0.48], sigue: 1, dano: 2.5, alcance: 2.4, angulo: 1.5, empuje: 11, avance: 3.2, aguante: 28, sig: null, rompe: true },
    };
    const U = new V3(0, 1, 0), F = new V3(), R = new V3(), qW = new THREE.Quaternion(), qP = new THREE.Quaternion(), qR = new THREE.Quaternion();
    // gira un hueso alrededor de un eje del mundo (así sirve sin conocer los ejes de cada hueso)
    function rotW(b, eje, ang) {
      if (!b || !b.parent || !ang) return;
      b.getWorldQuaternion(qW); b.parent.getWorldQuaternion(qP); qR.setFromAxisAngle(eje, ang);
      qW.premultiply(qR); b.quaternion.copy(qP.invert().multiply(qW)); b.updateMatrixWorld(true);
    }
    // curva por puntos [p, valor]
    const curva = (p, ks) => { if (p <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (p <= ks[i][0]) { const [a, va] = ks[i - 1], [b, vb] = ks[i]; const t = (p - a) / (b - a), s = t * t * (3 - 2 * t); return va + (vb - va) * s; } return ks[ks.length - 1][1]; };
    // cada pose, con todo el cuerpo. Ángulos en radianes, distancias en metros:
    //   cad: gira la cadera · baja: flexiona las piernas · av: la cadera va hacia adelante · tGiro / tIncl / tLado: torso
    //   brazoA (levantar) y brazoB (barrer) del brazo de la espada, codo y muneca · izqA, izqB, izqC: el otro brazo
    //   pD y pI: a cuánto adelante del cuerpo va cada pie (null: se queda clavado donde estaba) · alza: cuánto levanta el pie que da el paso
    const POSES = {
      // de derecha a izquierda, entrando con la derecha
      g1: (p) => ({ cad: curva(p, [[0, 0], [0.24, -0.42], [0.46, 0.38], [0.7, 0.32], [1, 0]]), baja: curva(p, [[0, 0], [0.24, 0.05], [0.44, 0.1], [0.7, 0.07], [1, 0]]), av: curva(p, [[0, 0], [0.24, -0.05], [0.46, 0.1], [1, 0]]),
        tGiro: curva(p, [[0, 0], [0.24, -0.62], [0.48, 0.72], [0.68, 0.62], [1, 0]]), tIncl: curva(p, [[0, 0], [0.24, 0.06], [0.48, -0.2], [1, 0]]), tLado: curva(p, [[0, 0], [0.24, 0.1], [0.48, -0.12], [1, 0]]),
        brazoA: curva(p, [[0, 0], [0.24, 1.75], [0.36, 1.45], [0.52, 0.95], [0.7, 0.8], [1, 0]]), brazoB: curva(p, [[0, 0], [0.24, -1.25], [0.52, 0.95], [0.7, 0.9], [1, 0]]), codo: curva(p, [[0, 0], [0.22, 0.9], [0.36, 0.1], [0.7, 0.25], [1, 0]]), muneca: curva(p, [[0, 0], [0.24, -0.5], [0.36, -0.3], [0.52, 0.45], [1, 0]]),
        izqA: curva(p, [[0, 0], [0.24, 0.9], [0.5, -0.5], [1, 0]]), izqC: curva(p, [[0, 0], [0.24, 0.9], [0.5, 0.7], [1, 0]]), pD: 0.36, paso: [0.06, 0.36], alza: 0.09 }),
      // de vuelta, de izquierda a derecha, entrando con la izquierda
      g2: (p) => ({ cad: curva(p, [[0, 0], [0.24, 0.45], [0.46, -0.4], [0.7, -0.34], [1, 0]]), baja: curva(p, [[0, 0], [0.24, 0.07], [0.44, 0.1], [0.7, 0.07], [1, 0]]), av: curva(p, [[0, 0], [0.24, -0.04], [0.46, 0.1], [1, 0]]),
        tGiro: curva(p, [[0, 0], [0.24, 0.72], [0.48, -0.75], [0.68, -0.66], [1, 0]]), tIncl: curva(p, [[0, 0], [0.24, -0.16], [0.48, 0.02], [1, 0]]), tLado: curva(p, [[0, 0], [0.24, -0.1], [0.48, 0.12], [1, 0]]),
        brazoA: curva(p, [[0, 0], [0.24, 1.0], [0.36, 1.3], [0.52, 1.75], [0.7, 1.8], [1, 0]]), brazoB: curva(p, [[0, 0], [0.24, 1.05], [0.52, -1.15], [0.7, -1.2], [1, 0]]), codo: curva(p, [[0, 0], [0.22, 0.7], [0.36, 0.08], [0.7, 0.2], [1, 0]]), muneca: curva(p, [[0, 0], [0.24, 0.5], [0.36, 0.3], [0.52, -0.45], [1, 0]]),
        izqA: curva(p, [[0, 0], [0.24, 0.3], [0.5, 0.85], [1, 0]]), izqB: curva(p, [[0, 0], [0.24, 0], [0.5, 0.5], [1, 0]]), izqC: curva(p, [[0, 0], [0.24, 1.0], [0.5, 0.5], [1, 0]]), pI: 0.36, paso: [0.06, 0.36], alza: 0.09 }),
      // el del final: toma impulso con un saltito y baja con las dos manos
      g3: (p) => ({ cad: curva(p, [[0, 0], [0.32, -0.22], [0.52, 0.16], [1, 0]]), baja: curva(p, [[0, 0], [0.14, 0.12], [0.32, -0.04], [0.52, 0.2], [0.74, 0.16], [1, 0]]), av: curva(p, [[0, 0], [0.32, -0.04], [0.52, 0.14], [0.74, 0.1], [1, 0]]),
        tGiro: curva(p, [[0, 0], [0.32, -0.2], [0.52, 0.16], [1, 0]]), tIncl: curva(p, [[0, 0], [0.32, 0.34], [0.52, -0.62], [0.74, -0.52], [1, 0]]),
        brazoA: curva(p, [[0, 0], [0.32, 2.95], [0.42, 1.9], [0.54, 0.75], [0.76, 0.7], [1, 0]]), codo: curva(p, [[0, 0], [0.32, 0.95], [0.44, 0.1], [1, 0]]), muneca: curva(p, [[0, 0], [1, 0]]),
        izqA: curva(p, [[0, 0], [0.32, 2.75], [0.42, 1.8], [0.54, 0.75], [0.76, 0.7], [1, 0]]), izqB: curva(p, [[0, 0], [0.32, -0.35], [0.54, -0.45], [0.76, -0.4], [1, 0]]), izqC: curva(p, [[0, 0], [0.32, 0.9], [0.44, 0.15], [1, 0]]),
        salto: curva(p, [[0, 0], [0.16, 0], [0.34, 0.14], [0.48, 0], [1, 0]]), pD: 0.4, paso: [0.14, 0.48], alza: 0.2 }),
      fuerte: (p) => ({ cad: curva(p, [[0, -0.5], [0.16, -0.55], [0.36, 0.4], [0.62, 0.34], [1, 0]]), baja: curva(p, [[0, 0.1], [0.16, 0.08], [0.36, 0.24], [0.66, 0.2], [1, 0]]), av: curva(p, [[0, -0.09], [0.16, -0.1], [0.36, 0.18], [0.66, 0.14], [1, 0]]),
        tGiro: curva(p, [[0, -0.45], [0.16, -0.5], [0.38, 0.4], [0.66, 0.3], [1, 0]]), tIncl: curva(p, [[0, 0.24], [0.16, 0.32], [0.38, -0.7], [0.66, -0.58], [1, 0]]),
        brazoA: curva(p, [[0, 2.8], [0.16, 2.95], [0.27, 1.8], [0.38, 0.6], [0.66, 0.55], [1, 0]]), brazoB: curva(p, [[0, -0.2], [0.16, -0.25], [0.38, 0.3], [0.66, 0.25], [1, 0]]), codo: curva(p, [[0, 0.9], [0.16, 1.0], [0.27, 0.1], [1, 0]]),
        izqA: curva(p, [[0, 2.6], [0.16, 2.75], [0.27, 1.7], [0.38, 0.7], [0.66, 0.6], [1, 0]]), izqB: curva(p, [[0, -0.35], [0.38, -0.5], [0.66, -0.4], [1, 0]]), izqC: curva(p, [[0, 0.8], [0.16, 0.9], [0.27, 0.15], [1, 0]]), pD: 0.5, paso: [0.04, 0.3], alza: 0.14 }),
      carga: (p) => ({ cad: -0.5, baja: 0.1 + Math.sin(p * 38) * 0.004, av: -0.09, tGiro: -0.45, tIncl: 0.24, brazoA: 2.8, brazoB: -0.2, codo: 0.9 + Math.sin(p * 41) * 0.02, izqA: 2.6, izqB: -0.35, izqC: 0.8 }),
      honda: (p) => ({ cad: curva(p, [[0, 0], [0.3, -0.35], [0.6, 0.3], [1, 0]]), baja: curva(p, [[0, 0], [0.3, 0.05], [0.6, 0.07], [1, 0]]), tGiro: curva(p, [[0, 0], [0.3, -0.5], [0.6, 0.4], [1, 0]]), tIncl: curva(p, [[0, 0], [0.3, 0.15], [0.6, -0.2], [1, 0]]), brazoA: curva(p, [[0, 0], [0.3, 2.6], [0.6, 1.1], [1, 0]]), codo: curva(p, [[0, 0], [0.3, 1.1], [0.55, 0], [1, 0]]), izqA: curva(p, [[0, 0], [0.3, 1.2], [0.6, 0.1], [1, 0]]) }),
      // le pegaron: el cuerpo se dobla y retrocede un paso, según de dónde vino
      golpeado: (p) => ({ baja: curva(p, [[0, 0], [0.22, 0.1], [1, 0]]), av: curva(p, [[0, 0], [0.22, -0.1], [1, 0]]), tIncl: curva(p, [[0, 0], [0.16, 0.42], [0.45, 0.2], [1, 0]]), tGiro: curva(p, [[0, 0], [0.18, 0.4], [1, 0]]), izqA: curva(p, [[0, 0], [0.2, 1.1], [1, 0]]), izqC: curva(p, [[0, 0], [0.2, 1.0], [1, 0]]), brazoA: curva(p, [[0, 0], [0.2, 0.7], [1, 0]]), codo: curva(p, [[0, 0], [0.2, 0.9], [1, 0]]) }),
      bloqueo: () => ({ cad: -0.25, baja: 0.09, tIncl: -0.08, brazoA: 1.25, brazoB: 0.5, codo: 0.75, muneca: 1.25, izqA: 1.2, izqB: -0.45, izqC: 0.95 }),
    };
    const CAMPOS = ['cad', 'baja', 'av', 'tGiro', 'tIncl', 'tLado', 'brazoA', 'brazoB', 'codo', 'muneca', 'izqA', 'izqB', 'izqC', 'salto'];
    const PF = {}, P0 = {}; for (const c of CAMPOS) PF[c] = P0[c] = 0; // la pose que se ve y la que había al cambiar de acción (se funden: nunca salta)
    let quePose = null, tFunde = 1, muerdo = 0; const FUNDE = 0.075;
    // los pies: al empezar un golpe quedan clavados en el piso; el que da el paso va hasta su lugar
    const pies = { peso: 0, L: new V3(), R: new V3(), L0: new V3(), R0: new V3(), act: null };
    const pv = new V3(), pw = new V3(), hc = new V3();
    const pisoEn = (x, z) => (HP.piso || M.alturaEn)(x, z);
    let rodando = false;
    let tCuadro = 0.016;
    function poner(N, dt, rumbo) {
      if (!N || !N.huesos) return;
      tCuadro = dt;
      const H = N.huesos;
      F.set(Math.sin(rumbo), 0, Math.cos(rumbo)); R.set(-Math.cos(rumbo), 0, Math.sin(rumbo)); // R: el lado derecho del chico
      const a = J.accion; let nombre = null, pose = null, p = 0;
      if (a && a.tipo === 'ataque') { nombre = a.nombre; p = a.t / ATAQUES[a.nombre].dur; }
      else if (a && a.tipo === 'honda') { nombre = 'honda'; p = a.t / a.dur; }
      else if (a && a.tipo === 'golpeado') { nombre = 'golpeado'; p = a.t / a.dur; }
      else if (!a && J.bloqueando) nombre = 'bloqueo';
      else if (!a && J.cargando >= 0.25) { nombre = 'carga'; p = J.cargando; }
      if (nombre) pose = POSES[nombre](Math.min(1, p) || p);
      const clave = a && nombre ? a : nombre;
      if (clave !== quePose) { quePose = clave; tFunde = 0; for (const c of CAMPOS) P0[c] = PF[c]; }
      tFunde += dt; const f = Math.min(1, tFunde / FUNDE), fs = f * f * (3 - 2 * f);
      for (const c of CAMPOS) { const v = (pose && pose[c]) || 0; PF[c] = P0[c] + (v - P0[c]) * fs; }
      // voltereta: todo el cuerpo gira hacia adelante alrededor de la cintura, hecho una bolita, y sale agachado
      if (a && a.tipo === 'esquive') {
        const q = Math.min(1, a.t / a.dur), ang = curva(q, [[0, 0], [0.1, 0.25], [0.82, Math.PI * 2], [1, Math.PI * 2]]), piv = 0.45, bola = curva(q, [[0, 0.25], [0.2, 1], [0.7, 1], [1, 0.3]]);
        N.modelo.rotation.x = ang; N.modelo.position.y += piv - piv * Math.cos(ang) - 0.1 * bola; N.modelo.position.z = (N.baseZ || 0) - piv * Math.sin(ang) * 0.6;
        rotW(H.Spine, R, -0.5 * bola); rotW(H.Spine1, R, -0.4 * bola); rotW(H.Neck, R, -0.5 * bola); rotW(H.LeftUpLeg, R, 1.7 * bola); rotW(H.RightUpLeg, R, 1.5 * bola); rotW(H.LeftLeg, R, -2.0 * bola); rotW(H.RightLeg, R, -1.8 * bola);
        rotW(H.LeftArm, R, 1.1 * bola); rotW(H.RightArm, R, 1.1 * bola); rotW(H.LeftForeArm, R, 0.9 * bola); rotW(H.RightForeArm, R, 0.9 * bola);
        rodando = true; pies.peso = 0; pies.act = null;
      } else if (rodando) { N.modelo.position.z = N.baseZ || 0; rodando = false; }
      else apoyarCuerpo(N, H, a, pose, p, dt, rumbo);
      const at = a && a.tipo === 'ataque' ? ATAQUES[a.nombre] : null; if (at) entreCuadros(H, a, at, dt);
      blandir(H, PF);
      // la cabeza sigue mirando al frente aunque el cuerpo gire
      const gira = PF.tGiro + PF.cad; if (Math.abs(gira) > 0.01) rotW(H.Neck, U, -gira * 0.75); if (PF.tIncl) rotW(H.Neck, R, -PF.tIncl * 0.6);
      if (PF.izqA) rotW(H.LeftArm, R, PF.izqA);
      if (PF.izqB) rotW(H.LeftArm, U, PF.izqB);
      if (PF.izqC) rotW(H.LeftForeArm, R, PF.izqC);
      ubicarPalo(H);
    }
    // el torso y el brazo de la espada
    function blandir(H, P) {
      if (P.tGiro) rotW(H.Spine1, U, P.tGiro);
      if (P.tIncl) { rotW(H.Spine, R, P.tIncl * 0.45); rotW(H.Spine1, R, P.tIncl * 0.55); }
      if (P.tLado) rotW(H.Spine, F, P.tLado);
      if (P.brazoA) rotW(H.RightArm, R, P.brazoA);
      if (P.brazoB) rotW(H.RightArm, U, P.brazoB);
      if (P.codo) rotW(H.RightForeArm, R, P.codo);
    }
    // la espada va tan rápido que de un cuadro al otro recorre medio círculo: la estela se arma también con los momentos del medio
    const PM = {}, guarda = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()]; let tEst = 0, aEst = null;
    function entreCuadros(H, a, A, dt) {
      if (aEst !== a) { aEst = a; tEst = a.t; }
      const t0 = Math.max(tEst, A.corta[0] * A.dur), t1 = Math.min(a.t, A.corta[1] * A.dur), n = Math.min(6, Math.ceil((t1 - t0) / 0.007)); tEst = a.t;
      if (n < 1) return;
      const hs = [H.Spine, H.Spine1, H.RightArm, H.RightForeArm]; hs.forEach((h, i) => guarda[i].copy(h.quaternion));
      for (let i = 1; i < n; i++) {
        const q = POSES[a.nombre]((t0 + (t1 - t0) * i / n) / A.dur); for (const c of CAMPOS) PM[c] = q[c] || 0;
        blandir(H, PM); hojaEnMano(H, PM.muneca); IMP.pasar(hojaB, hojaP, (t1 - t0) * (1 - i / n));
        hs.forEach((h, k) => h.quaternion.copy(guarda[k])); H.Spine.updateMatrixWorld(true);
      }
    }
    // cadera y piernas de los golpes: el peso pasa de una pierna a la otra y los pies pisan de verdad
    function apoyarCuerpo(N, H, a, pose, p, dt, rumbo) {
      const golpea = !!(a && a.tipo === 'ataque' && pose), hay = golpea || PF.baja > 0.004 || PF.baja < -0.004 || Math.abs(PF.cad) > 0.01;
      if (!hay && pies.peso <= 0) { pies.act = null; return; }
      if (!H.LeftFoot || !HP.ikPierna) return;
      // dónde los deja la animación
      H.LeftFoot.getWorldPosition(hc); const lx = hc.x, ly = hc.y, lz = hc.z; H.RightFoot.getWorldPosition(hc); const rx = hc.x, ry = hc.y, rz = hc.z;
      if (golpea && pies.act !== a) { pies.act = a; pies.L0.copy(pies.peso > 0.5 ? pies.L : pv.set(lx, ly, lz)); pies.R0.copy(pies.peso > 0.5 ? pies.R : pw.set(rx, ry, rz)); pies.piso = false; pies.peso = 1; }
      if (!golpea) pies.act = null;
      const suelta = golpea ? curva(p, [[0, 1], [0.78, 1], [1, 0]]) : Math.max(0, pies.peso - dt * 9); pies.peso = suelta;
      // el cuerpo: baja, va adelante y gira la cadera
      N.modelo.position.y += PF.salto - PF.baja; N.modelo.position.z += PF.av; N.modelo.updateMatrixWorld(true);
      if (PF.cad) rotW(H.Hips, U, PF.cad); H.Hips.updateMatrixWorld(true);
      const sR = Math.cos(rumbo), sF = Math.sin(rumbo), px = jugador.pos.x, pz = jugador.pos.z, tob = N.tobillo || 0.09;
      const poner1 = (lado, obj, o0, ax, ay, az, muslo, pierna, pie, s) => {
        if (golpea) {
          const va = pose[lado]; obj.copy(o0);
          if (va != null) { // da el paso
            const k = curva(p, [[pose.paso[0], 0], [pose.paso[1], 1]]), gx = px + sF * va + sR * 0.1 * s, gz = pz + Math.cos(rumbo) * va - Math.sin(rumbo) * 0.1 * s;
            obj.x += (gx - obj.x) * k; obj.z += (gz - obj.z) * k; obj.y = pisoEn(obj.x, obj.z) + tob + Math.sin(k * Math.PI) * pose.alza;
            if (k >= 1 && !pies.piso) { pies.piso = true; const fu = a.nombre === 'fuerte' || a.nombre === 'g3'; IMP.polvo(obj.x, obj.y - tob, obj.z, fu ? 7 : 3, fu ? 1.6 : 0.8, undefined, fu ? 0.42 : 0.28); }
          } else { // el de atrás, clavado; si el cuerpo se fue lejos, lo arrastra con la punta
            const dx = obj.x - px, dz = obj.z - pz, d = Math.hypot(dx, dz), m = 0.44; if (d > m) { obj.x = px + dx / d * m; obj.z = pz + dz / d * m; o0.x = obj.x; o0.z = obj.z; }
            obj.y = pisoEn(obj.x, obj.z) + tob + Math.max(0, d - 0.3) * 0.25;
          }
          if (PF.salto > 0.02) obj.y += PF.salto * 0.7;
        }
        // hacia la animación (al terminar) o el golpe
        pv.set(ax, ay, az); if (suelta > 0) { const w = suelta * suelta * (3 - 2 * suelta); pv.lerp(obj, w); if (w < 1 && golpea) pv.y += Math.sin(w * Math.PI) * 0.05; }
        HP.ikPierna(muslo, pierna, pie, pv);
      };
      poner1('pI', pies.L, pies.L0, lx, ly, lz, H.LeftUpLeg, H.LeftLeg, H.LeftFoot, 1);
      poner1('pD', pies.R, pies.R0, rx, ry, rz, H.RightUpLeg, H.RightLeg, H.RightFoot, -1);
    }
    // la espada de madera (la que talló Don Ramón): cruzada en la espalda, y en la mano al pelear.
    // Origen en el puño, la hoja sube por +Y
    const palo = (() => {
      const g = new THREE.Group(), lin = (c) => new THREE.Color(c).convertSRGBToLinear();
      const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); // vetas de la madera
      x.fillStyle = '#c99a5f'; x.fillRect(0, 0, 64, 256);
      for (let i = 0; i < 70; i++) { x.strokeStyle = 'rgba(' + (i % 3 ? '110,70,35' : '235,195,140') + ',' + (0.1 + Math.random() * 0.25) + ')'; x.lineWidth = 0.6 + Math.random() * 1.6; const a = Math.random() * 64, b = (Math.random() - 0.5) * 8; x.beginPath(); x.moveTo(a, 0); x.bezierCurveTo(a + b, 80, a - b, 170, a + b * 0.5, 256); x.stroke(); }
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 1.4);
      const madera = new THREE.MeshStandardMaterial({ map: t, roughness: 0.62, envMapIntensity: 0.8 });
      const oscura = new THREE.MeshStandardMaterial({ color: lin(0x6b4226), roughness: 0.7 }), cuero = new THREE.MeshStandardMaterial({ color: lin(0x8c2f22), roughness: 0.85 });
      const s = new THREE.Shape(); s.moveTo(-0.036, 0); s.lineTo(-0.032, 0.56); s.quadraticCurveTo(-0.028, 0.66, 0, 0.72); s.quadraticCurveTo(0.028, 0.66, 0.032, 0.56); s.lineTo(0.036, 0); s.closePath();
      const hoja = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.011, bevelSegments: 2, curveSegments: 6 }), madera); hoja.position.set(0, 0.09, -0.004);
      const guarda = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.034, 0.05), oscura); guarda.position.y = 0.085;
      const puntaA = new THREE.Mesh(new THREE.SphereGeometry(0.027, 8, 6), oscura); puntaA.position.set(0.1, 0.085, 0); const puntaB = puntaA.clone(); puntaB.position.x = -0.1;
      const puno = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.17, 8), cuero); puno.position.y = -0.01;
      const pomo = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), oscura); pomo.position.y = -0.11;
      for (const m of [hoja, guarda, puntaA, puntaB, puno, pomo]) { m.castShadow = true; g.add(m); }
      return g;
    })();
    palo.visible = false; escena.add(palo);
    let enMano = 0; // 0 = en la espalda, 1 = en la mano
    const pe = new V3(), ejeX = new V3(), ejeZ = new V3(), mE = new THREE.Matrix4(), qE = new THREE.Quaternion();
    const pa = new V3(), pb = new V3(), dirP = new V3(), hojaB = new V3(), hojaP = new V3(), dirM = new V3();
    const BLANCO = new THREE.Color(0.95, 0.97, 1), CALIDO = new THREE.Color(1, 0.86, 0.6), ORO = new THREE.Color(1, 0.74, 0.25);
    // hacia dónde apunta la hoja y dónde quedan su base y su punta
    function hojaEnMano(H, muneca) {
      H.RightForeArm.getWorldPosition(pa); H.RightHand.getWorldPosition(pb);
      dirP.subVectors(pb, pa); if (dirP.lengthSq() < 1e-6) return false; dirP.normalize();
      // con el brazo colgando, el palo va inclinado hacia adelante (si no, se clava en el piso)
      if (dirP.y < -0.3) dirP.addScaledVector(F, (-dirP.y - 0.3) * 1.6).normalize();
      if (muneca) dirP.applyAxisAngle(U, muneca); // la muñeca llega un poco después que el brazo: la hoja da un latigazo
      hojaB.copy(dirP).multiplyScalar(0.1).add(pb); hojaP.copy(dirP).multiplyScalar(0.86).add(pb); return true;
    }
    // subiéndose o bajándose de un vehículo: la espada va en la espalda, donde esté el cuerpo de verdad
    jugador.paloEnEspalda = (N) => {
      const H = N.huesos; if (!H.Spine2) return; const o = jugador.objeto; palo.visible = o.visible; if (!o.visible) return;
      o.updateMatrixWorld(true); o.getWorldQuaternion(qE); const f = new V3(0, 0, 1).applyQuaternion(qE), u = new V3(0, 1, 0).applyQuaternion(qE), l = new V3(-1, 0, 0).applyQuaternion(qE);
      H.Spine2.getWorldPosition(pe).addScaledVector(f, -0.27).addScaledVector(u, 0.24).addScaledVector(l, 0.2); u.multiplyScalar(-0.86).addScaledVector(l, -0.5).normalize(); f.negate(); l.crossVectors(u, f).normalize();
      palo.quaternion.setFromRotationMatrix(mE.makeBasis(l, u, f)); palo.position.copy(pe);
    };
    function ubicarPalo(H) {
      if (!H.RightHand || !H.RightForeArm) return;
      if (!hojaEnMano(H, PF.muneca)) return;
      // en la mano: el filo mira hacia adelante
      ejeX.copy(F).addScaledVector(dirP, -F.dot(dirP)); if (ejeX.lengthSq() < 0.01) ejeX.copy(U).addScaledVector(dirP, -U.dot(dirP)); ejeX.normalize(); ejeZ.crossVectors(ejeX, dirP);
      pb.addScaledVector(dirP, 0.075); palo.quaternion.setFromRotationMatrix(mE.makeBasis(ejeX, dirP, ejeZ)); palo.position.copy(pb);
      const usa = J.accion && J.accion.tipo !== 'esquive' && J.accion.tipo !== 'honda' || J.bloqueando || J.cargando >= 0 || (HP.enPeleaCerca && HP.enPeleaCerca());
      enMano = Math.max(0, Math.min(1, enMano + (usa ? 1 : -1) * tCuadro * (usa ? 9 : 4)));
      if (enMano < 1 && H.Spine2) {
        // en la espalda: cruzada sobre la mochila, el puño asoma por el hombro derecho
        H.Spine2.getWorldPosition(pe); dirM.copy(dirP); dirP.copy(U).multiplyScalar(-0.86).addScaledVector(R, -0.5).normalize();
        ejeZ.copy(F).multiplyScalar(-1); ejeX.crossVectors(dirP, ejeZ).normalize();
        pe.addScaledVector(F, -0.27).addScaledVector(U, 0.24).addScaledVector(R, 0.2);
        qE.setFromRotationMatrix(mE.makeBasis(ejeX, dirP, ejeZ));
        const k = enMano * enMano * (3 - 2 * enMano); palo.position.lerp(pe, 1 - k); palo.quaternion.slerp(qE, 1 - k); dirP.copy(dirM);
      }
      palo.visible = true;
      // la estela sale del recorrido verdadero de la hoja
      const a = J.accion, A = a && a.tipo === 'ataque' && ATAQUES[a.nombre], q = A ? a.t / A.dur : 0, corta = !!A && q >= A.corta[0] && q <= A.corta[1];
      IMP.estela(hojaB, hojaP, corta, J.pausa > 0 ? tCuadro * 0.06 : tCuadro, J.contra > 0 ? ORO : a && a.nombre === 'fuerte' ? CALIDO : BLANCO);
    }
    jugador.pose = (N, dt, rumbo) => poner(N, dt, rumbo);

    // =====================================================================
    // monstruos: 9 familias × 5 esencias (plan del juego, fase 3)
    // =====================================================================
    // ataque: 'salto' (se tira encima), 'golpe' (pega donde está), 'carga' (corre y salta de lejos),
    //         'embiste' (corre derecho y choca), 'sombra' (desaparece y sale detrás tuyo)
    // alto: altura en metros (la escala sale de los huesos); fuerte: usa el zarpazo grande; ruge: grita al verte
    const FAMILIAS = {
      parasito: { glb: 'parasito', nombre: 'Parásito', alto: 1.5, vida: 3, vel: 2.3, dano: 1, radio: 0.5, detecta: 14, aviso: 0.6, enfriar: 1.5, ataque: 'salto', alcanceAt: 1.9, salto: 3.4, gemas: 1, voz: 1.5 },
      zombi: { glb: 'zombi', nombre: 'Zombi', alto: 1.7, vida: 6, vel: 1.25, dano: 1, radio: 0.5, detecta: 12, aviso: 0.75, enfriar: 1.8, ataque: 'golpe', alcanceAt: 1.6, gemas: 2, voz: 1.1 },
      calabaza: { glb: 'calabaza', nombre: 'Calabaza podrida', alto: 1.75, vida: 6, vel: 1.8, dano: 1, radio: 0.6, detecta: 11, aviso: 0.6, enfriar: 1.6, ataque: 'golpe', alcanceAt: 1.7, gemas: 2, alMorir: 'esporas', voz: 0.9 },
      esqueleto: { glb: 'esqueleto', nombre: 'Esqueleto', alto: 1.8, vida: 7, vel: 3.0, dano: 2, radio: 0.5, detecta: 16, aviso: 0.7, enfriar: 1.7, ataque: 'golpe', alcanceAt: 2.0, gemas: 3, voz: 1.3 },
      mutante: { glb: 'mutante', nombre: 'Mutante', alto: 1.75, vida: 6, vel: 5.2, dano: 1, radio: 0.6, detecta: 20, aviso: 0.5, enfriar: 1.8, ataque: 'carga', alcanceAt: 4.5, salto: 5.5, gemas: 2, rodea: true, huye: true, fuerte: true, voz: 1 },
      nightshade: { glb: 'nightshade', nombre: 'Bruja de la noche', alto: 1.85, vida: 6, vel: 3.2, dano: 1, radio: 0.5, detecta: 16, aviso: 0.6, enfriar: 1.7, ataque: 'embiste', alcanceAt: 3.2, salto: 4, gemas: 3, voz: 1.8 },
      vampiro: { glb: 'vampiro', nombre: 'Vampiro', alto: 1.85, vida: 8, vel: 3.4, dano: 2, radio: 0.5, detecta: 18, aviso: 0.75, enfriar: 2.0, ataque: 'sombra', alcanceAt: 5, gemas: 3, voz: 1.4 },
      warrok: { glb: 'warrok', nombre: 'Warrok', alto: 2.4, vida: 14, vel: 2.0, dano: 3, radio: 0.8, detecta: 16, aviso: 0.95, enfriar: 2.2, ataque: 'golpe', alcanceAt: 2.4, gemas: 6, aguanta: true, fuerte: true, ruge: true, voz: 0.75 },
      maw: { glb: 'maw', nombre: 'Maw, el devorador', alto: 2.8, vida: 20, vel: 2.2, dano: 3, radio: 0.95, detecta: 20, aviso: 0.95, enfriar: 2.0, ataque: 'golpe', alcanceAt: 2.7, gemas: 10, aguanta: true, jefe: true, fuerte: true, ruge: true, voz: 0.6 },
    };
    // en qué segundo de la animación llega el golpe, y cuánto después del aviso pega cada forma de atacar
    const PEGA_EN = { Attack: 1.07, AttackHeavy: 1.28 }, IMPACTO = { salto: 0.2, carga: 0.26, golpe: 0.32, embiste: 0.22, sombra: 0.32 };
    const TIPOS = FAMILIAS;
    const ESENCIAS = {
      normal: { nombre: '', color: null, vida: 1, gemas: 1, icono: '' },
      fuego: { nombre: 'de fuego', color: 0xff5a1a, vida: 1.2, gemas: 2, icono: '🔥' },
      hielo: { nombre: 'de hielo', color: 0x6ad8ff, vida: 1.3, gemas: 2, icono: '❄️' },
      veneno: { nombre: 'venenoso', color: 0x8be04a, vida: 1.2, gemas: 2, icono: '☠️' },
      sombra: { nombre: 'de sombra', color: 0x8a4dff, vida: 1.4, gemas: 3, icono: '🌑' },
    };
    // cada modelo se lee una vez; cada monstruo es una copia (con su esqueleto) de ese original
    const modelos = {};
    const vB = new V3();
    function modelo(glb) {
      if (!modelos[glb]) {
        const url = HP.MONSTRUOS_GLB && HP.MONSTRUOS_GLB[glb];
        modelos[glb] = url ? HP.cargarGLB(null, url).then((gltf) => {
          // altura por los huesos (la caja de una malla con esqueleto engaña)
          const m = gltf.scene; m.updateMatrixWorld(true); let yMin = Infinity, yMax = -Infinity;
          m.traverse((n) => { if (n.isBone) { n.getWorldPosition(vB); yMin = Math.min(yMin, vB.y); yMax = Math.max(yMax, vB.y); } });
          gltf.altoHuesos = isFinite(yMax - yMin) ? (yMax - yMin) * 1.17 : 1; // (el último hueso es el de la cabeza: falta la frente)
          return gltf;
        }) : Promise.reject(new Error('sin ' + glb));
        modelos[glb].catch(() => { delete modelos[glb]; delete listos[glb]; }); // si no se pudo bajar, la próxima vez se pide de nuevo
      }
      return modelos[glb];
    }
    // copia con esqueleto propio (la copia común de three deja a todos atados a los huesos del original)
    function copiar(m) {
      const c = m.clone(), par = new Map();
      (function unir(o, n) { par.set(o, n); o.children.forEach((h, i) => unir(h, n.children[i])); })(m, c);
      m.traverse((o) => { if (o.isSkinnedMesh) { const n = par.get(o); n.bind(new THREE.Skeleton(o.skeleton.bones.map((b) => par.get(b)), o.skeleton.boneInverses), o.bindMatrix); } });
      return c;
    }
    const ROLES = { idle: 'Idle', walk: 'Walk', run: 'Run', hit: 'Hit', death: 'Death', attack: 'Attack', roar: 'Scream' };
    // brillo de aviso (rojo), de golpe (blanco) y de esencia: se suma a la luz propia del modelo (ojos, grietas)
    const uLuna = { value: 0 }; // 1 = noche cerrada: la luna marca el borde del cuerpo, así se recortan del fondo oscuro
    function conBrillo(mat) {
      const u = { value: new THREE.Color(0, 0, 0) };
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.uDest = u; sh.uniforms.uLuna = uLuna;
        sh.fragmentShader = 'uniform vec3 uDest; uniform float uLuna;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += uDest + uLuna * (vec3(0.30, 0.42, 0.62) * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6) * mix(0.28, 1.0, smoothstep(6.0, 24.0, vViewPosition.z)) + diffuseColor.rgb * vec3(0.16, 0.18, 0.22));');
      };
      mat.customProgramCacheKey = () => 'monstruo-brillo';
      return u.value;
    }
    const enemigos = [], listos = {};
    function precalentar(tipos) {
      return Promise.all([...new Set(tipos)].map((t) => FAMILIAS[t] && FAMILIAS[t].glb).filter(Boolean).map((glb) => listos[glb] || (listos[glb] = modelo(glb).then((gltf) => new Promise((ok) => {
        // una copia diminuta frente a la cámara durante dos cuadros: la placa de video ya queda con todo cargado
        const m = copiar(gltf.scene), g = new THREE.Group(); m.traverse((n) => { if (!n.isMesh) return; n.frustumCulled = false; n.castShadow = true; const v = [].concat(n.material).map((mt) => { const cm = mt.clone(); cm.metalness = 0; conBrillo(cm); if (HP.velar) HP.velar(cm); return cm; }); n.material = v.length === 1 ? v[0] : v; });
        m.scale.multiplyScalar(0.001); g.add(m); g.position.copy(camara.position).addScaledVector(camara.getWorldDirection(new V3()), 1); escena.add(g);
        let n = 0; const f = () => { if (++n < 4) return requestAnimationFrame(f); escena.remove(g); ok(); }; requestAnimationFrame(f);
      })).catch(() => {}))));
    }
    const barraCanvas = () => { const c = document.createElement('canvas'); c.width = 64; c.height = 10; return c; };
    function pintarBarra(e) {
      const x = e.barra.c.getContext('2d'); x.clearRect(0, 0, 64, 10); x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, 0, 64, 10);
      x.fillStyle = e.T.jefe ? '#ffb300' : e.vida / e.vidaMax > 0.4 ? '#e53935' : '#ff7043'; x.fillRect(2, 2, 60 * Math.max(0, e.vida) / e.vidaMax, 6); e.barra.t.needsUpdate = true;
    }
    const texAura = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    function crearEnemigo(tipo, x, z, opciones = {}) {
      const F = Object.assign({}, FAMILIAS[tipo] || FAMILIAS.parasito, opciones.T), esencia = ESENCIAS[opciones.esencia] ? opciones.esencia : 'normal', ES = ESENCIAS[esencia];
      const e = { tipo, T: F, esencia, ES, x, z, y: M.alturaEn(x, z), h: Math.random() * 6.28, vidaMax: F.vida * ES.vida, estado: 'aparece', t: 0, vx: 0, vz: 0, hop: 0,
        tAtaque: 1 + Math.random(), g: new THREE.Group(), mats: [], acc: {}, anim: {}, actual: null, base: { x, z }, flash: 0, oleada: !!opciones.oleada, noche: !!opciones.noche, zona: !!opciones.zona, pego: false,
        alto: F.alto, brillos: [], mallas: [], turno: true, rugio: false, racha: 0, tRacha: 0, vueloActual: F.vuela || 0, angRodeo: Math.random() * 6.28, tSombra: 2 + Math.random() * 3, invisible: false, cerebro: opciones.cerebro || null, blanco: opciones.blanco || null };
      e.vida = e.vidaMax; { const D = HP.dificultad(); F.enfriar *= D.enfriar; F.aviso *= D.aviso; }
      e.nombre = F.nombre + (ES.nombre ? ' ' + ES.nombre : '');
      e.g.position.set(x, e.y, z); e.g.scale.setScalar(0.01); escena.add(e.g);
      const c = barraCanvas(); e.barra = { c, t: new THREE.CanvasTexture(c) };
      e.barra.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: e.barra.t, depthTest: false, transparent: true })); e.barra.s.scale.set(F.jefe ? 1.6 : 0.9, F.jefe ? 0.2 : 0.14, 1); e.barra.s.visible = !!F.jefe; e.barra.s.renderOrder = 7; escena.add(e.barra.s);
      pintarBarra(e);
      if (ES.color) { e.aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: texAura, color: ES.color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.25 })); e.aura.scale.setScalar(e.alto * 1.6); e.aura.position.y = e.alto * 0.5; e.g.add(e.aura); }
      if (opciones.propio) { e.g.add(opciones.propio); e.g.scale.setScalar(1); enemigos.push(e); return e; } // el dragón trae su cuerpo y su cerebro (dragon.js)
      const ponerCuerpo = () => modelo(F.glb).then((gltf) => {
        if (e.quitado) return;
        const m = copiar(gltf.scene);
        m.scale.multiplyScalar(F.alto / gltf.altoHuesos);
        const tinte = ES.color ? new THREE.Color(ES.color) : null;
        m.traverse((n) => {
          if (!n.isMesh) return; n.castShadow = true; e.mallas.push(n); n.frustumCulled = false;
          n.material = (Array.isArray(n.material) ? n.material : [n.material]).map((mt) => {
            const cm = mt.clone(); cm.metalness = 0; if (cm.emissiveMap) cm.emissiveIntensity = 1.8; e.brillos.push(conBrillo(cm)); if (HP.velar) HP.velar(cm);
            if (tinte) cm.color.lerp(tinte, 0.3);
            if (esencia === 'sombra') { cm.transparent = true; cm.color.multiplyScalar(0.55); }
            e.mats.push(cm); return cm;
          });
          if (n.material.length === 1) n.material = n.material[0];
        });
        e.g.add(m); e.mixer = new THREE.AnimationMixer(m);
        for (const clip of gltf.animations) { const kk = clip.name.split('|').pop(); if (!e.acc[kk]) e.acc[kk] = e.mixer.clipAction(clip); }
        for (const [rol, n] of Object.entries(ROLES)) e.anim[rol] = rol === 'attack' && F.fuerte ? 'AttackHeavy' : n;
        for (const rol of ['death', 'attack', 'hit', 'roar']) { const a = e.acc[e.anim[rol]]; if (a) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } }
        jugar(e, 'idle'); e.acc.Idle.time = Math.random() * 4;
      }).catch((err) => { console.warn('[combate] sin modelo ' + F.glb, err); if (!e.quitado) setTimeout(() => { if (!e.quitado) ponerCuerpo(); }, 4000); });
      ponerCuerpo();
      enemigos.push(e); return e;
    }
    // vel: a qué velocidad corre la animación (para que los pies y los golpes coincidan con el juego)
    function jugar(e, rol, fundido = 0.2, desde0 = false, vel = 1) {
      const nombre = e.anim[rol] || rol;
      if (!e.mixer || !e.acc[nombre]) return;
      const nueva = e.acc[nombre];
      if (e.actual === nombre && !desde0) { nueva.setEffectiveTimeScale(vel); return; }
      nueva.reset().setEffectiveTimeScale(vel).setEffectiveWeight(1).play();
      if (e.actual && e.acc[e.actual] && e.acc[e.actual] !== nueva) nueva.crossFadeFrom(e.acc[e.actual], fundido, false);
      e.actual = nombre;
    }
    // caminar o correr según la velocidad, sin que patinen los pies (las zancadas crecen con la altura)
    function andar(e, v) { if (e.T.alto >= 2.3 && !e.sale) { const n = Math.floor((e.t * Math.max(1, v)) / 1.35); if (n !== e.nPaso) { e.nPaso = n; if (Math.hypot(e.x - jugador.pos.x, e.z - jugador.pos.z) < 22) SON.en(e).pisada(); } } const k = e.T.alto / 1.8; if (v > 1.5) jugar(e, 'run', 0.2, false, Math.min(1.9, Math.max(0.5, v / (PASO_CORRER * k)))); else jugar(e, 'walk', 0.25, false, Math.min(2.6, v / (PASO_CAMINAR * k))); }
    const PASO_CAMINAR = 0.5, PASO_CORRER = 2.1; // metros por segundo de las animaciones de Mixamo en un cuerpo de 1,80 m
    function quitarEnemigo(e) {
      e.quitado = true; escena.remove(e.g); escena.remove(e.barra.s);
      const i = enemigos.indexOf(e); if (i >= 0) enemigos.splice(i, 1);
      if (J.fijado === e) J.fijado = null;
    }
    function aturdir(e, seg) { if (e.estado === 'muere' || e.estado === 'aparece') return; e.estado = 'aturdido'; e.t = 0; e.tAturdido = seg; e.vx = e.vz = 0; e.hop = 0; jugar(e, 'hit', 0.1, true, 2 / Math.max(0.8, seg)); }
    // dano a un monstruo; rompe: el golpe fuerte y el contraataque frenan incluso a los que aguantan
    // conHoja: las chispas salen de donde toca la hoja; si no (piedras, Brasa, trampas), del costado que recibe
    const CHISPA = { esqueleto: [1, 0.93, 0.75], warrok: [1, 0.7, 0.3], maw: [1, 0.7, 0.3], calabaza: [1, 0.55, 0.15] }, ptoG = new V3(), alMover = [];
    function puntoDeGolpe(e, dx, dz) {
      let mejor = 1e9; const y0 = e.y + e.vueloActual;
      for (let i = 0; i <= 6; i++) { pe.copy(hojaB).lerp(hojaP, i / 6); const d = Math.hypot(pe.x - e.x, pe.z - e.z); if (d < mejor) { mejor = d; ptoG.copy(pe); } }
      let ux = ptoG.x - e.x, uz = ptoG.z - e.z; const l = Math.hypot(ux, uz); if (l > 1e-3) { ux /= l; uz /= l; } else { ux = -dx; uz = -dz; }
      const q = Math.min(l, e.T.radio * 0.6); ptoG.x = e.x + ux * q; ptoG.z = e.z + uz * q; ptoG.y = Math.max(y0 + e.alto * 0.25, Math.min(y0 + e.alto * 0.85, ptoG.y)); return ptoG;
    }
    function danarEnemigo(e, dano, dirX, dirZ, empuje, rompe = false, conHoja = false) {
      if (e.estado === 'muere' || e.estado === 'aparece') return;
      if (e.filtro) dano = e.filtro(dano, rompe || J.contra > 0); // el escudo de los jefes de las grietas sin fin
      if (e.estado === 'aturdido' && !dano) { pintarBarra(e); SON.en(e).golpe(1, true); return; }
      e.vida -= dano; e.flash = 0.1; pintarBarra(e); if (e.alGolpe) e.alGolpe(dano); e.barra.s.visible = true;
      const aguanta = e.T.aguanta && !rompe && !(J.contra > 0);
      // el empujón depende de la fuerza y del tamaño: a un Warrok apenas lo corre
      const peso = Math.max(0.8, Math.pow(e.alto / 1.7, 1.6)), sale = empuje / peso * (aguanta ? 0.3 : 1);
      if (empuje) { e.vx = dirX * sale; e.vz = dirZ * sale; const c = Math.cos(e.h), s = Math.sin(e.h), g = Math.min(9, 2.2 + sale * 0.75) * (aguanta ? 0.35 : 1); e.incVX = (e.incVX || 0) + (dirX * s + dirZ * c) * g; e.incVZ = (e.incVZ || 0) - (dirX * c - dirZ * s) * g; }
      const fz = Math.min(2, dano * 0.6 * (J.contra > 0 ? 1.3 : 1)), ver = () => { const punto = conHoja ? puntoDeGolpe(e, dirX, dirZ) : ptoG.set(e.x - dirX * e.T.radio * 0.6, e.y + e.vueloActual + e.alto * 0.55, e.z - dirZ * e.T.radio * 0.6);
      IMP.chispas(punto, dirX, dirZ, fz, CHISPA[e.tipo]); IMP.polvo(punto.x, punto.y - 0.1, punto.z, 2 + Math.round(fz), 0.9, 0xb8ab93, 0.24, dirX * 0.8, dirZ * 0.8); };
      if (conHoja) alMover.push(ver); else ver(); // con la espada: recién cuando la hoja está dibujada sobre el monstruo
      if (sale > 3 && !e.T.vuela) IMP.polvo(e.x, e.y, e.z, 3 + Math.round(sale * 0.4), 1.1, undefined, 0.36, dirX * 0.9, dirZ * 0.9);
      SON.en(e).golpe(dano, e.T.aguanta); if (e.vida > 0 && Math.random() < 0.6) SON.en(e).quejido(e.T.voz, e.tipo);
      const cae = e.vida <= 0; J.hitstop = Math.max(J.hitstop, Math.min(0.13, 0.04 + fz * 0.045 + (cae ? 0.03 : 0))); J.sacudon = Math.max(J.sacudon, 0.07 + fz * 0.09);
      if (e.vida <= 0) { e.estado = 'muere'; e.t = 0; e.hop = 0; jugar(e, 'death', 0.12, true, 2.3); SON.en(e).muere(e.T.voz, e.tipo); e.barra.s.visible = false; if (J.fijado === e) J.fijado = null; return; }
      const seguido = !rompe && !(J.contra > 0) && e.vidaMax >= 4 && e.estado !== 'aturdido';
      e.racha = seguido && e.tRacha > 0 ? e.racha + 1 : 1; e.tRacha = 1.4;
      if (seguido && e.racha > 2) { if (e.racha > 3) e.racha = 0; e.vx *= 0.3; e.vz *= 0.3; if (e.estado === 'golpeado') { e.estado = 'persigue'; e.t = 0; } if (e.estado === 'persigue') e.tAtaque = 0; return; }
      if (!aguanta && e.estado !== 'aturdido') { e.estado = 'golpeado'; e.t = 0; e.hop = 0; jugar(e, 'hit', 0.08, true, 2.6); }
    }
    // ¿se le puede pegar de cerca? (los que vuelan alto, solo con la honda)
    const alcanzable = (e) => e.vueloActual < 1.5 && !(e.invisible && e.estado !== 'aviso' && e.estado !== 'ataca');
    const v1 = new V3();
    const enFogata = (x, z) => fogatas.some((f) => Math.hypot(f.x - x, f.z - z) < 8);
    const aSalvo = (e, p) => !e.oleada && enFogata(p.x, p.z); // en una oleada la fogata no protege
    function actualizarEnemigo(e, dt) {
      e.t += dt; e.tAtaque -= dt; e.tRacha -= dt;
      e.flash = Math.max(0, e.flash - (J.hitstop > 0 ? tCuadro * 0.6 : dt)); if (e.cerebro) { e.cerebro(e, dt); return; }
      const B = e.blanco && e.blanco(e); // en la defensa del pueblo van por la fuente, no por vos
      const p = B || jugador.pos, dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz), T = e.T;
      let mover = 0, girarA = null, vueloObj = T.vuela || 0;
      switch (e.estado) {
        case 'aparece':
          if (e.sale) { // sale caminando de una rajadura
            const S = e.sale, k = Math.min(1, Math.max(0, e.t / S.dura));
            e.g.visible = e.t > 0; e.x = S.gx + (S.tx - S.gx) * k; e.z = S.gz + (S.tz - S.gz) * k; e.y = M.alturaEn(e.x, e.z);
            const g = Math.min(1, 0.25 + k * 1.9); e.g.scale.setScalar(g);
            if (e.t > 0) andar(e, 2.4); for (const c of e.brillos) c.setRGB(0.5 * (1 - k), 0.3 * (1 - k), 0.8 * (1 - k));
            e.vueloActual = vueloObj * k; e.g.position.set(e.x, e.y + e.vueloActual, e.z); e.g.rotation.y = e.h;
            e.barra.s.visible = false;
            if (k >= 1) { e.sale = null; e.g.visible = true; e.barra.s.visible = !!T.jefe; e.g.scale.setScalar(1); e.estado = 'quieto'; e.t = 0; }
            return;
          }
          e.g.scale.setScalar(Math.min(1, 0.01 + Math.max(0, e.t) * 2.2)); if (e.t > 0.45) { e.g.scale.setScalar(1); e.estado = 'quieto'; e.t = 0; } break;
        case 'quieto':
          jugar(e, 'idle');
          if ((B || !J.muerto) && d < T.detecta && (e.blanco || !aSalvo(e, p))) {
            e.t = 0;
            if (T.ruge && !e.rugio) { e.rugio = true; e.estado = 'ruge'; jugar(e, 'roar', 0.2, true, 1.9); SON.en(e).rugido(T.voz, e.tipo); if (d < 14) J.sacudon = Math.max(J.sacudon, 0.16); }
            else { e.estado = 'persigue'; if (d < 24) SON.en(e).grunido(T.voz, e.tipo); }
          }
          break;
        case 'ruge': girarA = Math.atan2(dx, dz); if (e.t > 1.45) { e.estado = 'persigue'; e.t = 0; } break;
        case 'persigue': {
          let tx = p.x, tz = p.z;
          // los mutantes te rodean hasta que les toca saltar
          const espera = !B && !e.turno && d < T.radio + 5;
          if ((T.rodea && e.tAtaque > 0) || espera) { e.angRodeo += dt * 0.7; tx = p.x + Math.cos(e.angRodeo) * 5.5; tz = p.z + Math.sin(e.angRodeo) * 5.5; }
          const ex = tx - e.x, ez = tz - e.z; girarA = Math.atan2(ex, ez);
          mover = T.vel;
          if (!T.rodea && !espera && d < T.radio + 1.0) mover = 0;
          if (espera) mover = Math.min(1.6, T.vel);
          if (T.rodea && Math.hypot(ex, ez) < 0.8) mover = T.vel * 0.3;
          if (mover > 0) andar(e, mover); else jugar(e, 'idle', 0.3);
          if (e.blanco ? J.muerto && !B : J.muerto || d > T.detecta * 2.2 || Math.hypot(e.x - e.base.x, e.z - e.base.z) > (e.noche ? 70 : 40) || aSalvo(e, p)) { e.estado = 'vuelve'; e.t = 0; }
          else if ((e.turno || B) && d < T.radio + T.alcanceAt && e.tAtaque <= 0) { 
            // el vampiro se hace humo y aparece detrás tuyo (el aviso empieza recién ahí: hay tiempo de darse vuelta)
            if (T.ataque === 'sombra') {
              const a = jugador.rumbo + Math.PI + (Math.random() - 0.5) * 0.8, nx = p.x + Math.sin(a) * 1.7, nz = p.z + Math.cos(a) * 1.7;
              v1.set(nx, 0, nz); M.colisiones.resolver(v1, T.radio, null);
              if (M.dentro(v1.x, v1.z) && Math.hypot(v1.x - p.x, v1.z - p.z) < 2.4) {
                particulas(10, 'humo', e.x, e.y + e.alto * 0.5, e.z, 1.6); e.x = v1.x; e.z = v1.z; e.y = M.alturaEn(e.x, e.z);
                e.h = Math.atan2(p.x - e.x, p.z - e.z); particulas(10, 'humo', e.x, e.y + e.alto * 0.5, e.z, 1.6); SON.en(e).humo();
              } else if (d > T.radio + 1.9) break;
            }
            e.estado = 'aviso'; e.t = 0; if (d < 20) SON.en(e).aviso(T.voz);
            // el ataque empieza a verse durante el aviso y llega justo cuando pega
            jugar(e, 'attack', 0.15, true, PEGA_EN[e.anim.attack] / (T.aviso + IMPACTO[T.ataque]));
          }
          break;
        }
        case 'aviso': // brilla rojo y toma impulso: ¡va a atacar!
          girarA = Math.atan2(dx, dz);
          if (e.t >= T.aviso) { e.estado = 'ataca'; e.t = 0; e.pego = false; e.dir = Math.atan2(dx, dz); if (d < 20) SON.en(e).ataque(T.voz, e.tipo); }
          break;
        case 'ataca': {
          let dur = 0.5, ventana = [0.1, 0.38], alcance = T.radio + 0.85, fin = false;
          girarA = e.dir;
          if (T.ataque === 'salto') { mover = e.t < 0.36 ? T.salto / 0.36 : 0; e.hop = Math.sin(Math.min(1, e.t / 0.36) * Math.PI) * 0.4; dur = 0.46; }
          else if (T.ataque === 'carga') { mover = e.t < 0.45 ? T.salto / 0.45 : 0; e.hop = Math.sin(Math.min(1, e.t / 0.45) * Math.PI) * 0.6; dur = 0.62; ventana = [0.1, 0.5]; alcance = T.radio + 1.0; }
          else if (T.ataque === 'golpe' || T.ataque === 'sombra') { mover = e.t < 0.2 ? 3 : 0; dur = 0.8; ventana = [0.28, 0.52]; alcance = T.radio + 1.1 + (T.alcanceAt - 1.6) * 0.6; }
          else if (T.ataque === 'embiste') { mover = e.t < 0.4 ? T.salto / 0.4 : 0; dur = 0.62; ventana = [0.1, 0.45]; }
          if (!e.pego && e.t > ventana[0] && e.t < ventana[1] && d < alcance && Math.abs(p.y - e.y) < 1.6 && e.vueloActual < 1.4) {
            let da = Math.atan2(dx, dz) - e.h; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
            if ((T.ataque !== 'golpe' && T.ataque !== 'sombra') || da < 1.3) {
              e.pego = true; const r = B ? B.golpe(T.dano, e) : recibir(T.dano, e.x, e.z, e);
              if (r === 'dano') aplicarEsencia(e);
              if (r === 'contra') { fin = true; }
            }
          }
          if (!fin && e.t >= dur) {
            if (e.esencia === 'fuego') zona('fuego', e.x + Math.sin(e.h) * 0.8, e.z + Math.cos(e.h) * 0.8, 1.2, 3);
            e.hop = 0; if (T.huye) { e.estado = 'huye'; e.t = 0; } else { e.estado = 'recupera'; e.t = 0; }
          }
          break;
        }
        case 'huye': andar(e, T.vel); girarA = Math.atan2(-dx, -dz); mover = T.vel; if (e.t > 1.0) { e.estado = 'persigue'; e.t = 0; e.tAtaque = T.enfriar + Math.random() * 0.8; } break;
        case 'recupera': jugar(e, 'idle', 0.4); if (e.t > (T.aguanta ? 1.3 : 0.75)) { e.estado = 'persigue'; e.t = 0; e.tAtaque = T.enfriar + Math.random() * 0.8; } break;
        case 'golpeado': if (e.t > 0.42) { e.estado = 'persigue'; e.t = 0; e.tAtaque = Math.max(e.tAtaque, 0.5); } break;
        case 'aturdido': vueloObj = Math.min(vueloObj, 0.9); e.hop = Math.abs(Math.sin(e.t * 9)) * 0.06; if (e.t > (e.tAturdido || 1.5)) { e.estado = 'persigue'; e.t = 0; e.hop = 0; } if (Math.random() < dt * 6) particulas(1, 'estrella', e.x, e.y + e.vueloActual + e.alto + 0.1, e.z, 0.6); break;
        case 'vuelve': {
          andar(e, T.vel * 0.8); const bx = e.base.x - e.x, bz = e.base.z - e.z, db = Math.hypot(bx, bz); girarA = Math.atan2(bx, bz); mover = T.vel * 0.8;
          e.vida = Math.min(e.vidaMax, e.vida + dt * 0.5); if (db < 1.5) { e.estado = 'quieto'; e.t = 0; e.barra.s.visible = !!T.jefe; pintarBarra(e); }
          if ((B || !J.muerto) && d < T.detecta * 0.8 && (e.blanco || !aSalvo(e, p))) { e.estado = 'persigue'; e.t = 0; }
          break;
        }
        case 'muere':
          vueloObj = 0;
          if (e.t > 1.75) {
            C.derrotados = (C.derrotados || 0) + 1;
            if (HP.tigre && HP.tigre.ganarExp) HP.tigre.ganarExp(T.jefe ? 4 : 1);
            particulas(14, 'humo', e.x, e.y + 0.4, e.z, 2.2); particulas(8, 'estrella', e.x, e.y + 0.4, e.z, 3); SON.en(e).puf();
            if (T.alMorir === 'esporas' || e.esencia === 'veneno') zona('veneno', e.x, e.z, 2.0, 3.5);
            if (e.esencia === 'fuego') zona('fuego', e.x, e.z, 1.4, 3);
            soltarGemas(e.x, e.z, Math.round(T.gemas * e.ES.gemas)); quitarEnemigo(e); return;
          }
          break;
      }
      // esencia de sombra: a ratos se vuelve casi invisible (no se lo puede fijar)
      if (e.esencia === 'sombra' && e.estado !== 'muere') {
        e.tSombra -= dt;
        if (e.tSombra <= 0) { e.invisible = !e.invisible; e.tSombra = e.invisible ? 2 : 3 + Math.random() * 2; if (e.invisible && J.fijado === e) J.fijado = null; }
        const quiere = e.invisible && e.estado !== 'aviso' && e.estado !== 'ataca' ? 0.12 : 1;
        for (const m of e.mats) m.opacity += (quiere - m.opacity) * Math.min(1, dt * 6);
      }
      // girar y moverse
      if (girarA !== null) { let dd = girarA - e.h; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); e.h += dd * Math.min(1, dt * 8); }
      const k = Math.exp(-5.2 * dt); e.vx *= k; e.vz *= k;
      let mx = e.vx + Math.sin(e.h) * mover, mz = e.vz + Math.cos(e.h) * mover;
      // no se encimen entre ellos
      for (const o of enemigos) { if (o === e) continue; const ox = e.x - o.x, oz = e.z - o.z, od = Math.hypot(ox, oz), min = e.T.radio + o.T.radio + 0.2; if (od < min && od > 1e-3) { mx += ox / od * (min - od) * 6; mz += oz / od * (min - od) * 6; } }
      // tampoco se te meten adentro
      if (e.estado !== 'muere' && !jugador.montado && Math.abs(p.y - e.y) < 1.5) { const min = T.radio + 0.4; if (d < min && d > 1e-3) { mx = mx * 0.2 - dx / d * (min - d) * 14; mz = mz * 0.2 - dz / d * (min - d) * 14; } }
      const nx = e.x + mx * dt, nz = e.z + mz * dt;
      if (M.dentro(nx, nz)) { v1.set(nx, 0, nz); if (!T.vuela) M.colisiones.resolver(v1, e.T.radio, null); e.x = v1.x; e.z = v1.z; }
      e.y = M.alturaEn(e.x, e.z);
      e.vueloActual += (vueloObj - e.vueloActual) * Math.min(1, dt * (e.estado === 'ataca' ? 12 : 3));
      const flota = T.vuela ? Math.sin(e.t * 3 + e.angRodeo) * 0.12 : 0;
      e.g.position.set(e.x, e.y + e.hop + e.vueloActual + flota, e.z); e.g.rotation.y = e.h;
      // el cuerpo se va para el lado del golpe y vuelve, como un resorte
      if (e.incVX || e.incX || e.incVZ || e.incZ) {
        const h = Math.min(dt, 0.033); e.incVX = ((e.incVX || 0) - (e.incX || 0) * 150 * h) * Math.exp(-13 * h); e.incVZ = ((e.incVZ || 0) - (e.incZ || 0) * 150 * h) * Math.exp(-13 * h);
        e.incX = Math.max(-0.5, Math.min(0.5, (e.incX || 0) + e.incVX * h)); e.incZ = Math.max(-0.5, Math.min(0.5, (e.incZ || 0) + e.incVZ * h));
        if (Math.abs(e.incX) + Math.abs(e.incZ) + Math.abs(e.incVX) + Math.abs(e.incVZ) < 0.004) e.incX = e.incZ = e.incVX = e.incVZ = 0;
        e.g.rotation.order = 'YXZ'; e.g.rotation.x = e.incX; e.g.rotation.z = e.incZ;
      }
      // aviso: brilla rojo; golpe: destello blanco
      if (e.estado !== 'aparece') e.g.scale.set(1, 1, 1);
      const rojo = e.estado === 'aviso' ? 0.5 + 0.5 * Math.sin(e.t * 30) : 0;
      const es = e.ES.color ? new THREE.Color(e.ES.color) : null;
      const oscuro = esNoche();
      for (const c of e.brillos) {
        if (e.flash > 0) c.setScalar(0.13 * e.flash / 0.1);
        else if (rojo > 0) c.setRGB(rojo * 0.24, rojo * 0.01, rojo * 0.01);
        else if (es) c.copy(es).multiplyScalar(0.05 + 0.02 * Math.sin(e.t * 4));
        else if (oscuro) c.setRGB(0.011, 0.014, 0.022); // de noche, un reflejo de luna para que se los vea venir
        else c.setRGB(0, 0, 0);
      }
      if (e.aura) e.aura.material.opacity = (e.invisible ? 0.05 : 0.2) + 0.05 * Math.sin(e.t * 5);
      // los que están lejos se animan cuadro por medio (no se nota y alivia mucho cuando son varios)
      if (e.mixer) { e.dtAnim = (e.dtAnim || 0) + dt; if (d < 9 || (e.par = !e.par)) { e.mixer.update(e.dtAnim); e.dtAnim = 0; } }
      if (e.barra.s.visible) e.barra.s.position.set(e.x, e.y + e.vueloActual + e.alto + 0.35 + e.hop, e.z);
    }

    // =====================================================================
    // efectos de las esencias en vos: frío (lento), veneno (vida de a poco), zonas de fuego y esporas
    // =====================================================================
    const EF = { frio: 0, venenoTicks: 0, tVeneno: 0 };
    function aplicarEsencia(e) {
      if (e.esencia === 'hielo') { EF.frio = 2.5; particulas(6, 'estrella', jugador.pos.x, jugador.pos.y + 1, jugador.pos.z, 1.5); mensaje('¡Congelado! Más lento', 0.9, '#9ee6ff'); }
      if (e.esencia === 'veneno') { EF.venenoTicks = 3; EF.tVeneno = 1.2; mensaje('¡Envenenado!', 0.9, '#a5e86a'); }
      if (e.esencia === 'fuego') zona('fuego', jugador.pos.x, jugador.pos.z, 1.0, 2.2);
    }
    const zonas = [];
    const matZona = { fuego: new THREE.MeshBasicMaterial({ map: texAura, color: 0xff6a1a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }), veneno: new THREE.MeshBasicMaterial({ map: texAura, color: 0x8be04a, depthWrite: false, transparent: true, opacity: 0.6 }) };
    function zona(tipo, x, z, r, seg) {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), matZona[tipo].clone()); m.rotation.x = -Math.PI / 2; m.position.set(x, M.alturaEn(x, z) + 0.06, z); m.renderOrder = 2; escena.add(m);
      zonas.push({ tipo, x, z, r, t: seg, total: seg, m, tDano: 0 });
    }
    function actualizarEfectos(dt) {
      EF.frio = Math.max(0, EF.frio - dt);
      if (EF.venenoTicks > 0 && (EF.tVeneno -= dt) <= 0) { EF.venenoTicks--; EF.tVeneno = 1.2; if (!J.muerto && J.vida > 1) { J.vida--; tHudVisible = 3; dolor.style.opacity = '0.5'; setTimeout(() => { dolor.style.opacity = '0'; }, 120); } }
      for (let i = zonas.length - 1; i >= 0; i--) {
        const q = zonas[i]; q.t -= dt; q.tDano -= dt;
        q.m.material.opacity = Math.min(1, q.t / 0.6) * (q.tipo === 'fuego' ? 0.75 + 0.25 * Math.sin(q.t * 20) : 0.55);
        if (q.tipo === 'fuego' && Math.random() < dt * 8) particulas(1, 'humo', q.x + (Math.random() - 0.5) * q.r, M.alturaEn(q.x, q.z) + 0.2, q.z + (Math.random() - 0.5) * q.r, 0.4);
        if (q.tDano <= 0 && !J.muerto && Math.hypot(jugador.pos.x - q.x, jugador.pos.z - q.z) < q.r && jugador.pos.y - M.alturaEn(q.x, q.z) < 0.6) {
          q.tDano = 1;
          if (q.tipo === 'fuego') recibir(1, q.x + 0.01, q.z, null);
          else if (EF.venenoTicks < 2) { EF.venenoTicks = 2; EF.tVeneno = 1.2; mensaje('¡Esporas venenosas!', 0.8, '#a5e86a'); }
        }
        if (q.t <= 0) { escena.remove(q.m); q.m.material.dispose(); q.m.geometry.dispose(); zonas.splice(i, 1); }
      }
      const ic = (EF.frio > 0 ? '❄️' : '') + (EF.venenoTicks > 0 ? '☠️' : '');
      const el = document.getElementById('efectos-hud'); if (el && el.textContent !== ic) el.textContent = ic;
    }

    // =====================================================================
    // monstruos de noche en el valle (más variados a medida que derrotás más)
    // =====================================================================
    const DESBLOQUEO = { parasito: 0, zombi: 0, calabaza: 5, esqueleto: 10, mutante: 16, nightshade: 22, vampiro: 28, warrok: 36, maw: 60 };
    const ESENCIA_DESDE = { fuego: 10, hielo: 20, veneno: 30, sombra: 45 };
    const maxNoche = () => (HP.esTactil ? 4 : 6);
    let tSpawn = 3;
    function esNoche() { return HP.diaNoche ? HP.diaNoche.dia < 0.35 : false; }
    function elegirEsencia(der) {
      const ok = Object.entries(ESENCIA_DESDE).filter(([, n]) => der >= n).map(([k]) => k);
      if (!ok.length || Math.random() > Math.min(0.6, der / 100)) return 'normal';
      return ok[Math.floor(Math.random() * ok.length)];
    }
    function lugarSpawn() {
      const p = jugador.pos, yc = camaraTP.yaw;
      for (let i = 0; i < 14; i++) {
        const a = yc + Math.PI + (Math.random() - 0.5) * Math.PI * (i < 8 ? 0.8 : 1.6), r = 20 + Math.random() * 14; // adelante, para ver abrirse la grieta
        const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
        if (!M.dentro(x, z) || (M.PUEBLO && M.pesoPueblo(x, z) > 0.05) || (M.agua && M.agua(x, z) > 0) || M.normalEn(x, z).y < 0.8 || enFogata(x, z)) continue;
        v1.set(x, 0, z); M.colisiones.resolver(v1, 0.8, null); if (Math.hypot(v1.x - x, v1.z - z) > 0.05) continue;
        return [x, z];
      }
      return null;
    }
    function spawnNoche(dt) {
      const noche = esNoche(), maneja = HP.vehiculos && HP.vehiculos.conduciendo, p = jugador.pos;
      const enPueblo = M.PUEBLO && M.pesoPueblo(p.x, p.z) > 0.1;
      // al amanecer, los de la noche se van (si no están peleando)
      for (const e of [...enemigos]) if (e.noche && (e.estado === 'quieto' || e.estado === 'vuelve') && (!noche || Math.hypot(e.x - p.x, e.z - p.z) > 80)) { if (!noche) { particulas(8, 'humo', e.x, e.y + 0.4, e.z, 1.5); } quitarEnemigo(e); }
      if (!noche || maneja || (HP.historia && !HP.historia.desde('leyenda')) || enPueblo || oleada || HP.sinNoche || J.muerto || (cine && cine.activa)) return;
      if (!C.avisoNoche) { C.avisoNoche = true; HP.guardado.guardar(); if (HP.telefono && HP.telefono.recibir) HP.telefono.recibir('Don Ramón', 'Es de noche: salen monstruos de la grieta. Las fogatas son lugares seguros, ahí no se acercan.', 'ramon-noche'); }
      if ((tSpawn -= dt) > 0) return;
      tSpawn = 4 + Math.random() * 4;
      if (enemigos.filter((e) => e.noche).length >= maxNoche()) return;
      const der = C.derrotados || 0, B = M.SECTORES && M.SECTORES[1], enBosque = B && Math.hypot(p.x - B.x, p.z - B.z) < B.r;
      let pool = Object.entries(DESBLOQUEO).filter(([k, n]) => der >= n && !(k === 'warrok' && Math.random() > 0.35) && !(k === 'maw' && Math.random() > 0.06)).map(([k]) => k);
      if (enBosque) pool = pool.concat(pool.filter((k) => k === 'mutante' || k === 'calabaza'));
      const tipo = pool[Math.floor(Math.random() * pool.length)];
      if (!listos[FAMILIAS[tipo].glb]) { precalentar([tipo]); return; } // uno nuevo: primero se prepara y sale en la próxima vuelta
      const lugar = lugarSpawn(); if (!lugar) return;
      const grupo = tipo === 'mutante' || tipo === 'zombi' ? 2 : 1;
      const salen = [], [gx, gz] = lugar, dl = Math.hypot(p.x - gx, p.z - gz) || 1, ux = (p.x - gx) / dl, uz = (p.z - gz) / dl; // caminan hacia tu lado
      for (let i = 0; i < grupo; i++) {
        const l = (i - (grupo - 1) / 2) * 2.2, x = gx + ux * 2.8 - uz * l, z = gz + uz * 2.8 + ux * l;
        const e = crearEnemigo(tipo, x, z, { noche: true, esencia: elegirEsencia(der) });
        salen.push(e);
      }
      HP.rajaduras.sacar(salen, gx, gz, 0x9a6bff); if (HP.sonido && HP.sonido.grieta) HP.sonido.grieta(0.6);
    }

    // =====================================================================
    // golpear, esquivar, bloquear, honda
    // =====================================================================
    const enSuelo = () => jugador.enSuelo;
    const puede = () => !J.muerto && !HP.sinPalo && !jugador.montado && !(HP.vehiculos && HP.vehiculos.conduciendo) && !(cine && cine.activa);
    function dirEntrada() {
      const E = HP.entrada, l = Math.hypot(E.mx, E.mz); if (l < 0.2) return null;
      const y = camaraTP.yaw, s = Math.sin(y), c = Math.cos(y);
      return Math.atan2(E.mx * c + E.mz * s, -E.mx * s + E.mz * c);
    }
    // a quién apuntar: el fijado, o el más cercano adelante (ayuda a apuntar), o hacia donde empujás
    function apuntar(alcance = 4) {
      if (J.fijado && !J.fijado.quitado) return Math.atan2(J.fijado.x - jugador.pos.x, J.fijado.z - jugador.pos.z);
      const base = dirEntrada() ?? jugador.rumbo; let mejor = null, dm = Infinity;
      for (const e of enemigos) { if (e.estado === 'muere') continue; const dx = e.x - jugador.pos.x, dz = e.z - jugador.pos.z, d = Math.hypot(dx, dz); if (d > alcance) continue; let da = Math.atan2(dx, dz) - base; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))); if (da < 1.8 && d + da * 1.5 < dm) { dm = d + da * 1.5; mejor = Math.atan2(dx, dz); } }
      return mejor ?? base;
    }
    function atacar(nombre) {
      if (!puede() || !enSuelo()) return false;
      const A = ATAQUES[nombre]; if (J.aguante < A.aguante * 0.5) { mensaje('Sin aguante', 0.7, '#ffb74d'); return false; }
      J.accion = { tipo: 'ataque', nombre, t: 0, dir: apuntar(), golpeados: new Set() };
      J.aguante -= A.aguante; J.tAguante = 0.7; jugador.fijarRumbo(J.accion.dir);
      SON.zumbido(nombre === 'fuerte' ? 0.7 : nombre === 'g3' ? 0.85 : 1);
      return true;
    }
    function pedirGolpe() {
      if (!puede()) return;
      const a = J.accion;
      if (a && a.tipo === 'ataque') { if (a.t > ATAQUES[a.nombre].activo[0] * 0.5) J.cola = true; return; } // se anota y sale al terminar este
      if (a) return;
      J.combo = J.tCombo > 0 && ATAQUES[J.ultimo] && ATAQUES[J.ultimo].sig ? ATAQUES[J.ultimo].sig : 'g1';
      if (atacar(J.combo)) J.ultimo = J.combo;
    }
    function golpeFuerte() {
      if (!puede()) return;
      if (J.accion && J.accion.tipo === 'ataque') { J.cola = 'fuerte'; return; } // sale al terminar el golpe en curso
      if (J.accion) return;
      if (atacar('fuerte')) J.ultimo = 'fuerte';
    }
    function esquivar() {
      if (!puede() || !enSuelo()) return;
      if (J.accion && J.accion.tipo !== 'ataque') return;
      if (J.accion && J.accion.tipo === 'ataque' && J.accion.t < ATAQUES[J.accion.nombre].activo[1]) return; // no se cancela un golpe que ya sale
      if (J.aguante < 15) { mensaje('Sin aguante', 0.7, '#ffb74d'); return; }
      const dir = dirEntrada() ?? (jugador.rumbo + Math.PI);
      J.accion = { tipo: 'esquive', t: 0, dur: 0.5, dir }; J.aguante -= 22; J.tAguante = 0.7; J.bloqueando = false; J.cargando = -1;
      const justo = enemigos.some((e) => Math.hypot(e.x - jugador.pos.x, e.z - jugador.pos.z) < e.T.radio + 2.6 && ((e.estado === 'aviso' && e.t > e.T.aviso - 0.22) || (e.estado === 'ataca' && e.t < 0.25)));
      if (justo) { J.accion.perfecto = true; J.lento = 0.9; mensaje('¡Esquive perfecto!', 1, '#9ee6ff'); SON.perfecto(); if (HP.sinFin) HP.sinFin.alPerfecto(); }
      jugador.fijarRumbo(dir); SON.esquive();
    }
    function honda() {
      if (!puede() || J.accion || J.tHonda > 0) return;
      J.tHonda = 0.45;
      // a quién: el fijado o el más cercano adelante de la cámara, hasta 28 m
      let blanco = J.fijado && !J.fijado.quitado ? J.fijado : null;
      if (!blanco) { const yc = camaraTP.yaw + Math.PI; let dm = Infinity; for (const e of enemigos) { if (e.estado === 'muere') continue; const dx = e.x - jugador.pos.x, dz = e.z - jugador.pos.z, d = Math.hypot(dx, dz); let da = Math.atan2(dx, dz) - yc; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))); if (d < 28 && da < 0.6 && d < dm) { dm = d; blanco = e; } } }
      const dir = blanco ? Math.atan2(blanco.x - jugador.pos.x, blanco.z - jugador.pos.z) : camaraTP.yaw + Math.PI;
      J.accion = { tipo: 'honda', t: 0, dur: 0.32, dir, tirada: false, blanco }; jugador.fijarRumbo(dir);
    }
    const piedras = [];
    const geoPiedra = new THREE.IcosahedronGeometry(0.08, 0), matPiedra = new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 0.9 });
    function tirarPiedra(a) {
      const o = new V3(jugador.pos.x + Math.sin(a.dir) * 0.5, jugador.pos.y + 1.4, jugador.pos.z + Math.cos(a.dir) * 0.5);
      let vx = Math.sin(a.dir) * 24, vz = Math.cos(a.dir) * 24, vy = 2.2;
      if (a.blanco) { const b = a.blanco, dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz), t = d / 24; vx = dx / t; vz = dz / t; vy = ((b.y + b.vueloActual + b.alto * 0.45) - o.y) / t + 4.9 * t; }
      const m = new THREE.Mesh(geoPiedra, matPiedra); m.position.copy(o); escena.add(m);
      piedras.push({ m, v: new V3(vx, vy, vz), vida: 2 }); SON.honda();
    }
    function actualizarPiedras(dt) {
      for (let i = piedras.length - 1; i >= 0; i--) {
        const pd = piedras[i]; pd.vida -= dt; pd.v.y -= 9.8 * dt; pd.m.position.addScaledVector(pd.v, dt); pd.m.rotation.x += dt * 12;
        let fin = pd.vida <= 0 || pd.m.position.y < M.alturaEn(pd.m.position.x, pd.m.position.z);
        for (const e of enemigos) { if (fin) break; if (e.estado === 'muere') continue; const dx = pd.m.position.x - e.x, dz = pd.m.position.z - e.z, dy = pd.m.position.y - (e.y + e.vueloActual + e.alto * 0.45); if (dx * dx + dz * dz < (e.T.radio + 0.35) ** 2 && Math.abs(dy) < Math.max(0.9, e.alto * 0.6)) { const l = Math.hypot(pd.v.x, pd.v.z) || 1; danarEnemigo(e, 0.75, pd.v.x / l, pd.v.z / l, 1.5); fin = true; } }
        if (fin) { escena.remove(pd.m); piedras.splice(i, 1); }
      }
    }
    function fijar() {
      if (J.fijado) { J.fijado = null; return; }
      let mejor = null, dm = Infinity; const yc = camaraTP.yaw + Math.PI;
      for (const e of enemigos) { if (e.estado === 'muere' || e.invisible) continue; const dx = e.x - jugador.pos.x, dz = e.z - jugador.pos.z, d = Math.hypot(dx, dz); if (d > 16) continue; let da = Math.atan2(dx, dz) - yc; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))); const s = d + da * 6; if (s < dm) { dm = s; mejor = e; } }
      J.fijado = mejor; if (!mejor) mensaje('Nadie cerca', 0.6);
    }
    // recibir un golpe: esquive, bloqueo, contraataque o daño
    function recibir(dano, ox, oz, atacante) {
      if (J.muerto) return 'nada';
      if (atacante && jugador.pos.y - M.alturaEn(atacante.x, atacante.z) > 3) return 'nada'; // arriba de una torre de saltos no llegan
      const a = J.accion;
      if (a && a.tipo === 'esquive' && a.t > 0.02 && a.t < 0.4) {
        if (a.t < 0.22 && !a.perfecto) { a.perfecto = true; J.lento = 0.9; mensaje('¡Esquive perfecto!', 1, '#9ee6ff'); SON.perfecto(); if (HP.sinFin) HP.sinFin.alPerfecto(); }
        return 'esquivado';
      }
      if (J.inv > 0) return 'nada';
      const haciaEl = Math.atan2(ox - jugador.pos.x, oz - jugador.pos.z); let da = haciaEl - jugador.rumbo; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
      if (J.bloqueando && da < 1.3) {
        if (J.tBloqueo < 0.28 && atacante) { aturdir(atacante, 1.6); J.contra = 1.6; mensaje('¡Contraataque!', 1, '#ffd36b'); SON.contra(); J.sacudon = 0.16; J.hitstop = J.pausa = 0.09; IMP.chispas(ptoG.copy(hojaB).lerp(hojaP, 0.5), Math.sin(haciaEl), Math.cos(haciaEl), 2, [1, 0.8, 0.3]); return 'contra'; }
        J.aguante -= 16; J.tAguante = 0.9; SON.bloqueo(); J.sacudon = 0.1; J.pausa = 0.04; IMP.chispas(ptoG.copy(hojaB).lerp(hojaP, 0.5), -Math.sin(haciaEl), -Math.cos(haciaEl), 0.5);
        jugador.empuje.set(-Math.sin(haciaEl) * 3, 0, -Math.cos(haciaEl) * 3);
        if (J.aguante <= 0) { J.aguante = 0; J.bloqueando = false; mensaje('¡Guardia rota!', 1, '#ff8a65'); J.accion = { tipo: 'golpeado', t: 0, dur: 0.7 }; }
        return 'bloqueado';
      }
      const D = HP.dificultad(); if (dano > 0) dano = Math.max(1, D.dano > 1 ? Math.ceil(dano * D.dano) : Math.round(dano * D.dano)); // (siempre medio corazón o más)
      J.vida = Math.max(0, J.vida - dano); J.inv = 0.9 * D.inv; J.cargando = -1; J.bloqueando = false;
      J.accion = { tipo: 'golpeado', t: 0, dur: 0.32 };
      jugador.empuje.set(-Math.sin(haciaEl) * 6, 0, -Math.cos(haciaEl) * 6);
      SON.duele(dano); J.sacudon = 0.25; J.pausa = 0.05; IMP.patada(-Math.sin(haciaEl), -Math.cos(haciaEl), 1.1); if (atacante) IMP.chispas(ptoG.set(jugador.pos.x + Math.sin(haciaEl) * 0.25, jugador.pos.y + 0.95, jugador.pos.z + Math.cos(haciaEl) * 0.25), -Math.sin(haciaEl), -Math.cos(haciaEl), 0.6, [1, 0.5, 0.3]); dolor.style.opacity = '1'; setTimeout(() => { dolor.style.opacity = '0'; }, 160);
      tHudVisible = 6;
      if (J.vida <= 0 && !(HP.sinFin && HP.sinFin.revivir())) morir();
      return 'dano';
    }

    // =====================================================================
    // perder y reaparecer en una fogata
    // =====================================================================
    const caidas = [];
    function morir() {
      J.muerto = true; J.tMuerto = 0; J.accion = null; J.fijado = null; J.bloqueando = false;
      desmayo.style.opacity = '1'; desmayo.style.pointerEvents = 'auto'; SON.desmayo();
      caidas.push(performance.now()); if (caidas.length > 3) caidas.shift(); // tres caídas en ocho minutos: se ofrece la ayuda, sin cambiar nada solo
      if (caidas.length === 3 && caidas[2] - caidas[0] < 480000 && HP.ajustes.dificultad !== 'facil') { caidas.length = 0; setTimeout(() => mensaje('¿Muy bravo? En ⚙️ Ajustes podés poner Fácil', 5, '#ffd36b'), 4200); }
      if (document.pointerLockElement) document.exitPointerLock();
    }
    function reaparecer() {
      // del otro lado de un portal: en el refugio, si descansaste ahí; si no, en la fogata de la entrada
      const Z = M.zonaEn(jugador.pos.x, jugador.pos.z, 30);
      const f = fogatas.find((q) => q.id === (Z ? J.refugio || 'zona-' + Z.id : C.fogata)) || fogatas.reduce((a, b) => (Math.hypot(b.x - jugador.pos.x, b.z - jugador.pos.z) < Math.hypot(a.x - jugador.pos.x, a.z - jugador.pos.z) ? b : a));
      // los monstruos de cerca vuelven a su lugar; la oleada se termina
      terminarOleada(false);
      for (const e of [...enemigos]) if (!e.cerebro && Math.hypot(e.x - jugador.pos.x, e.z - jugador.pos.z) < 40) { e.estado = 'vuelve'; e.t = 0; }
      jugador.teletransportar(f.x + 1.6, f.z + 1.6, 0);
      J.vida = J.vidaMax; J.aguante = 100; J.muerto = false; J.inv = 2; jugador.empuje.set(0, 0, 0);
      desmayo.style.opacity = '0'; desmayo.style.pointerEvents = 'none';
      mensaje('Reapareciste en ' + f.nombre, 2);
    }

    // =====================================================================
    // fogatas
    // =====================================================================
    const CLARO = { x: -25, z: 114 };
    const lzFuego = document.createElement('canvas'); lzFuego.width = lzFuego.height = 64;
    { const x = lzFuego.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,230,150,1)'); g.addColorStop(0.4, 'rgba(255,140,40,.7)'); g.addColorStop(1, 'rgba(255,80,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
    const matBrillo = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(lzFuego), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    const geoLuzPiso = new THREE.CircleGeometry(4.2, 28), ARRIBA = new THREE.Vector3(0, 1, 0); geoLuzPiso.rotateX(-Math.PI / 2);
    const matLuzPiso = new THREE.MeshBasicMaterial({ map: matBrillo.map, color: 0xff9a4a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4 });
    const matLlama = new THREE.MeshBasicMaterial({ color: 0xff7a1c, transparent: true, opacity: 0.9 }), matLlama2 = new THREE.MeshBasicMaterial({ color: 0xffc24a, transparent: true, opacity: 0.85 });
    const matPiedraF = new THREE.MeshStandardMaterial({ color: 0x77736c, roughness: 1 }), matLena = new THREE.MeshStandardMaterial({ color: 0x5a3b22, roughness: 1 });
    const libre = (x, z, r) => { v1.set(x, 0, z); M.colisiones.resolver(v1, r, null); return Math.hypot(v1.x - x, v1.z - z) < 0.01; };
    function lugarLibre(x, z) { for (let r = 0; r < 12; r += 1.5) for (let a = 0; a < 8; a++) { const px = x + Math.cos(a / 8 * 6.283) * r, pz = z + Math.sin(a / 8 * 6.283) * r; if (libre(px, pz, 1.4) && M.dentro(px, pz)) return [px, pz]; } return [x, z]; }
    const fogatas = [];
    function crearFogata(id, nombre, x0, z0) {
      const [x, z] = lugarLibre(x0, z0), y = M.alturaEn(x, z), g = new THREE.Group(); g.position.set(x, y, z);
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17, 0), matPiedraF); p.position.set(Math.cos(a) * 0.55, 0.08, Math.sin(a) * 0.55); p.rotation.set(a, a * 2, 0); g.add(p); }
      for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.8, 6), matLena); l.rotation.set(Math.PI / 2 - 0.25, i / 3 * 6.283, 0); l.position.y = 0.16; g.add(l); }
      if (HP.fusionar) HP.fusionar(g);
      const llama = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.7, 7), matLlama); llama.position.y = 0.45; g.add(llama);
      const llama2 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 6), matLlama2); llama2.position.y = 0.38; g.add(llama2);
      const brillo = new THREE.Sprite(matBrillo); brillo.scale.set(1.9, 1.9, 1); brillo.position.y = 0.55; g.add(brillo);
      const luzPiso = new THREE.Mesh(geoLuzPiso, matLuzPiso); luzPiso.position.y = 0.07; luzPiso.quaternion.setFromUnitVectors(ARRIBA, M.normalEn(x, z)); luzPiso.renderOrder = 2; g.add(luzPiso); // el fuego alumbra el piso alrededor
      escena.add(g);
      const f = { id, nombre, x, z, y, g, llama, llama2, brillo, col: M.colisiones.circulo(x, z, 0.55, 1) };
      fogatas.push(f);
      f.punto = { extra: true, x, z, r: 2.4, aviso: 'Descansar en la fogata 🔥', al: () => descansar(f) }; HP.puntos.push(f.punto);
      return f;
    }
    function mudarFogata(f, x, z) { M.colisiones.quitar(f.col); f.col = M.colisiones.circulo(x, z, 0.55, 1); f.x = f.punto.x = x; f.z = f.punto.z = z; f.y = M.alturaEn(x, z); f.g.position.set(x, f.y, z); }
    function descansar(f) {
      J.vida = J.vidaMax; J.aguante = 100; if (M.zonaEn(f.x, f.z)) J.refugio = f.id; else C.fogata = f.id; HP.guardado.guardar(); tHudVisible = 4;
      SON.fogata(); mensaje('Descansaste · ' + f.nombre, 1.6, '#ffd36b');
      if (jugador.gesto) jugador.gesto('agachado', 1.2);
    }
    crearFogata('claro', 'el Claro de práctica', CLARO.x - 6, CLARO.z - 6);
    crearFogata('casa', 'tu casa', -8, 62);
    crearFogata('pueblo', 'San Huellas', -60, -20);
    for (const Z of M.ZONAS) crearFogata('zona-' + Z.id, 'la entrada · ' + Z.nombre, Z.entrada.x - 6, Z.entrada.z - 5);

    // =====================================================================
    // claro de práctica: oleadas de monstruos
    // =====================================================================
    let oleada = null; // { n, quedan }
    const cartel = (() => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
      x.fillStyle = '#6b4a2e'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#f2e6c8'; x.font = 'bold 30px Georgia'; x.textAlign = 'center'; x.fillText('Claro de', 128, 50); x.fillText('práctica', 128, 88);
      const g = new THREE.Group(), [px, pz] = lugarLibre(CLARO.x + 4, CLARO.z - 8), y = M.alturaEn(px, pz);
      const tabla = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 0.06), [matLena, matLena, matLena, matLena, new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c) }), matLena]); tabla.position.y = 1.35; g.add(tabla);
      const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.4, 6), matLena); poste.position.y = 0.7; g.add(poste);
      g.position.set(px, y, pz); g.rotation.y = Math.atan2(CLARO.x - px, CLARO.z - pz) + Math.PI; escena.add(g);
      return { x: px, z: pz };
    })();
    HP.puntos.push({ extra: true, x: cartel.x, z: cartel.z, r: 2.6, aviso: () => (oleada ? 'Oleada ' + oleada.n + ' en curso' : 'Llamar monstruos · oleada ' + (C.oleadaMax + 1)), activo: () => !J.muerto, al: () => { if (!oleada) empezarOleada(C.oleadaMax + 1); } });
    function empezarOleada(n) {
      const cuantos = Math.min(HP.esTactil ? 5 : 7, 2 + n);
      const fam = ['parasito', ...(n >= 2 ? ['zombi'] : []), ...(n >= 3 ? ['calabaza'] : []), ...(n >= 4 ? ['esqueleto'] : []), ...(n >= 5 ? ['mutante'] : []), ...(n >= 6 ? ['nightshade'] : []), ...(n >= 7 ? ['vampiro'] : []), ...(n >= 8 ? ['warrok'] : [])];
      const ess = [...(n >= 4 ? ['fuego'] : []), ...(n >= 6 ? ['hielo'] : []), ...(n >= 8 ? ['veneno'] : []), ...(n >= 10 ? ['sombra'] : [])];
      oleada = { n, lista: [] };
      const G = Math.min(3, cuantos), a0 = Math.random() * 6.283, porGrieta = Array.from({ length: G }, () => []);
      for (let i = 0; i < cuantos; i++) {
        const g = i % G, a = a0 + g / G * 6.283 + (Math.floor(i / G) % 2 ? 0.22 : -0.22), r = 7.2, x = CLARO.x + Math.cos(a) * r, z = CLARO.z + Math.sin(a) * r;
        const tipo = n % 5 === 0 && i === 0 ? 'maw' : fam[Math.floor(Math.random() * fam.length)];
        const esencia = ess.length && Math.random() < 0.25 + (n - 4) * 0.07 ? ess[Math.floor(Math.random() * ess.length)] : 'normal';
        const e = crearEnemigo(tipo, x, z, { oleada: true, esencia });
        e.base = { x: CLARO.x, z: CLARO.z }; oleada.lista.push(e); porGrieta[g].push(e);
      }
      porGrieta.forEach((l, g) => { const a = a0 + g / G * 6.283; HP.rajaduras.sacar(l, CLARO.x + Math.cos(a) * 10, CLARO.z + Math.sin(a) * 10, 0x9a6bff); });
      SON.oleada(); mensaje('Oleada ' + n + (n % 5 === 0 ? ' · ¡Maw, el devorador!' : ''), 1.4, '#ffd36b'); tHudVisible = 5;
    }
    function terminarOleada(ganada) {
      if (!oleada) return;
      if (ganada) { C.oleadaMax = Math.max(C.oleadaMax, oleada.n); C.gemas += oleada.n; HP.guardado.guardar(); mensaje('¡Oleada ' + oleada.n + ' superada! +' + oleada.n + ' 💎', 2.2, '#9ee6ff'); SON.oleada(); }
      else for (const e of oleada.lista) if (!e.quitado) { particulas(5, 'humo', e.x, e.y + 0.3, e.z, 1.2); quitarEnemigo(e); }
      oleada = null;
    }

    // =====================================================================
    // gemas y partículas
    // =====================================================================
    const gemas = [], geoGema = new THREE.OctahedronGeometry(0.13, 0), matGema = new THREE.MeshStandardMaterial({ color: 0x5fe0ff, emissive: 0x1a8cb0, emissiveIntensity: 0.8, roughness: 0.2, metalness: 0.3 });
    function soltarGemas(x, z, n) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geoGema, matGema); m.position.set(x, M.alturaEn(x, z) + 0.4, z); escena.add(m); gemas.push({ m, vx: (Math.random() - 0.5) * 3, vz: (Math.random() - 0.5) * 3, vy: 3, t: 0 }); } }
    function actualizarGemas(dt) {
      for (let i = gemas.length - 1; i >= 0; i--) {
        const g = gemas[i]; g.t += dt; const p = g.m.position, suelo = M.alturaEn(p.x, p.z) + 0.3;
        const dx = jugador.pos.x - p.x, dz = jugador.pos.z - p.z, d = Math.hypot(dx, dz);
        if (g.t > 0.5 && d < 3.5) { g.vx = dx / d * 9; g.vz = dz / d * 9; } // imán
        g.vx *= Math.exp(-2 * dt); g.vz *= Math.exp(-2 * dt); g.vy -= 12 * dt;
        p.x += g.vx * dt; p.z += g.vz * dt; p.y = Math.max(suelo + Math.sin(g.t * 4) * 0.05, p.y + g.vy * dt); if (p.y <= suelo + 0.06) g.vy = Math.max(0, g.vy);
        g.m.rotation.y += dt * 3;
        if (d < 0.8 && g.t > 0.4) { escena.remove(g.m); gemas.splice(i, 1); C.gemas++; SON.gema(); tHudVisible = 3; }
        else if (g.t > 40) { escena.remove(g.m); gemas.splice(i, 1); }
      }
    }
    const texPart = {};
    for (const [k, dibujo] of Object.entries({
      humo: (x) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(235,235,235,.9)'); g.addColorStop(1, 'rgba(235,235,235,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); },
      estrella: (x) => { x.fillStyle = '#ffe36b'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 28, a = i / 10 * 6.283 - Math.PI / 2; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.fill(); },
    })) { const c = document.createElement('canvas'); c.width = c.height = 64; dibujo(c.getContext('2d')); texPart[k] = new THREE.CanvasTexture(c); }
    const parts = [];
    function particulas(n, tipo, x, y, z, vel) {
      for (let i = 0; i < n && parts.length < 90; i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texPart[tipo], transparent: true, depthWrite: false }));
        s.position.set(x, y, z); const tam = tipo === 'humo' ? 0.5 : 0.22; s.scale.set(tam, tam, 1); escena.add(s);
        parts.push({ s, v: new V3((Math.random() - 0.5) * vel, Math.random() * vel * 0.8 + (tipo === 'humo' ? 0.6 : 1.5), (Math.random() - 0.5) * vel), vida: tipo === 'humo' ? 0.9 : 0.6, t: 0, tipo, tam });
      }
    }
    function actualizarParticulas(dt) {
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.t += dt; const q = p.t / p.vida;
        if (q >= 1) { escena.remove(p.s); p.s.material.dispose(); parts.splice(i, 1); continue; }
        p.s.position.addScaledVector(p.v, dt); p.v.y -= (p.tipo === 'humo' ? -0.5 : 6) * dt; p.v.multiplyScalar(Math.exp(-2 * dt));
        p.s.material.opacity = 1 - q; const k = p.tipo === 'humo' ? p.tam * (1 + q * 1.8) : p.tam; p.s.scale.set(k, k, 1); p.s.material.rotation += dt * 4;
      }
    }

    // marca del enemigo fijado
    const lzMarca = document.createElement('canvas'); lzMarca.width = lzMarca.height = 64;
    { const x = lzMarca.getContext('2d'); x.strokeStyle = '#ff5a4a'; x.lineWidth = 6; x.beginPath(); x.arc(32, 32, 22, 0, 6.283); x.stroke(); x.fillStyle = '#ff5a4a'; x.beginPath(); x.moveTo(32, 2); x.lineTo(24, 14); x.lineTo(40, 14); x.fill(); }
    const marca = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(lzMarca), depthTest: false, transparent: true })); marca.scale.set(0.7, 0.7, 1); marca.renderOrder = 8; marca.visible = false; escena.add(marca);

    // =====================================================================
    // entradas: teclado, mouse y botones del celular
    // =====================================================================
    const lienzo = () => document.querySelector('canvas');
    let tPress = -1; // cuándo se apretó el golpe (para distinguir golpe / golpe fuerte)
    const ahora = () => performance.now() / 1000;
    function apretarGolpe() { if (HP.tigre && HP.tigre.montado) { HP.tigre.zarpazo(); return; } if (!puede()) return; tPress = ahora(); }
    function soltarGolpe() {
      if (tPress < 0) return; const dur = ahora() - tPress; tPress = -1;
      if (J.cargando >= 0.25 || dur >= 0.3) golpeFuerte(); else pedirGolpe();
      J.cargando = -1;
    }
    function apretarBloqueo(si) { if (si && !puede()) return; if (si && !J.bloqueando) J.tBloqueo = 0; J.bloqueando = !!si && !J.accion; J.quiereBloquear = !!si; }
    const enMenu = () => document.querySelector('.panel:not([hidden])') && !document.querySelector('#panel-fluidez[hidden]');
    addEventListener('keydown', (e) => {
      if (e.repeat || (cine && cine.activa)) return;
      if (e.code === 'KeyJ') apretarGolpe();
      else if (e.code === 'KeyK' || e.code === 'ControlLeft') esquivar();
      else if (e.code === 'KeyL') apretarBloqueo(true);
      else if (e.code === 'KeyQ') fijar();
      else if (e.code === 'KeyF') honda();
    });
    addEventListener('keyup', (e) => { if (e.code === 'KeyJ') soltarGolpe(); else if (e.code === 'KeyL') apretarBloqueo(false); });
    addEventListener('mousedown', (e) => {
      if (e.target !== lienzo() || !document.pointerLockElement) return; // el primer clic es para mirar con el mouse
      if (e.button === 0) apretarGolpe(); else if (e.button === 2) apretarBloqueo(true);
    });
    addEventListener('mouseup', (e) => { if (e.button === 0) soltarGolpe(); else if (e.button === 2) apretarBloqueo(false); });
    addEventListener('contextmenu', (e) => { if (document.pointerLockElement || e.target === lienzo()) e.preventDefault(); });
    // celular
    const botones = document.createElement('div'); botones.id = 'botones-pelea';
    botones.innerHTML = '<button id="bp-golpe" aria-label="Golpe">⚔️</button><button id="bp-esquivar" aria-label="Esquivar">↪</button><button id="bp-bloquear" aria-label="Bloquear">🛡️</button><button id="bp-fijar" aria-label="Fijar">🎯</button><button id="bp-honda" aria-label="Honda">🪨</button>';
    document.body.appendChild(botones);
    const tocar = (id, abajo, arriba) => { const b = botones.querySelector(id); b.addEventListener('touchstart', (e) => { e.preventDefault(); b.classList.add('activo'); abajo(); }, { passive: false }); b.addEventListener('touchend', (e) => { e.preventDefault(); b.classList.remove('activo'); if (arriba) arriba(); }, { passive: false }); b.addEventListener('touchcancel', () => { b.classList.remove('activo'); if (arriba) arriba(); }); };
    tocar('#bp-golpe', apretarGolpe, soltarGolpe); tocar('#bp-esquivar', esquivar); tocar('#bp-bloquear', () => apretarBloqueo(true), () => apretarBloqueo(false)); tocar('#bp-fijar', fijar); tocar('#bp-honda', honda);
    void enMenu;

    // =====================================================================
    // antes de mover al jugador: frena el movimiento mientras pega, bloquea o rueda
    // =====================================================================
    function antes(E, dt) {
      if (HP.vehiculos && HP.vehiculos.subirse && HP.vehiculos.subirse.activo) { const Cp = Object.assign({}, E, { mx: 0, mz: 0, correr: false, saltar: false }); E.saltar = false; return Cp; }
      if (J.muerto) { const Cp = Object.assign({}, E, { mx: 0, mz: 0, correr: false, saltar: false }); E.saltar = false; return Cp; }
      const a = J.accion; let f = 1;
      if (a && (a.tipo === 'ataque' || a.tipo === 'honda')) f = 0.12;
      else if (a && (a.tipo === 'esquive' || a.tipo === 'golpeado')) f = 0;
      else if (J.bloqueando || J.cargando >= 0.25) f = 0.35;
      if (EF.frio > 0) f *= 0.55;
      if (f === 1) return E;
      const sinSalto = f < 0.5 || (a && a.tipo !== 'golpeado' && f !== 0.55);
      const Cp = Object.assign({}, E, { mx: E.mx * f, mz: E.mz * f, correr: EF.frio > 0 && !a ? E.correr : false, saltar: sinSalto ? false : E.saltar }); E.saltar = false; return Cp;
      void dt;
    }

    // =====================================================================
    // cada cuadro
    // =====================================================================
    let tRevisarPelea = 0, enPelea = false;
    function actualizar(dtReal) {
      // cámara lenta (esquive perfecto) y pausa corta al pegar (se siente el golpe)
      J.lento = Math.max(0, J.lento - dtReal); J.hitstop = Math.max(0, J.hitstop - dtReal); J.pausa = Math.max(0, J.pausa - dtReal);
      while (alMover.length) alMover.pop()();
      const escalaEnemigos = J.hitstop > 0 ? 0.05 : J.lento > 0 ? 0.3 : 1;
      const dt = dtReal, dtA = J.pausa > 0 ? dt * 0.06 : dt; jugador.ritmo = J.pausa > 0 ? 0.06 : 1; // al pegar, Nico también se frena un instante
      if (J.muerto) { J.tMuerto += dt; if (J.tMuerto > 2.4) reaparecer(); }
      // aguante: se recupera cuando no lo usás
      J.tAguante -= dt; if (J.tAguante <= 0 && !J.bloqueando) J.aguante = Math.min(100, J.aguante + 34 * (J.recupera || 1) * dt);
      J.inv = Math.max(0, J.inv - dt); J.tCombo -= dt; J.contra = Math.max(0, J.contra - dt); J.tHonda -= dt;
      if (J.quiereBloquear && !J.accion && !J.bloqueando && puede()) { J.bloqueando = true; J.tBloqueo = 0; }
      if (J.bloqueando) { J.tBloqueo += dt; if (J.accion || !puede()) J.bloqueando = false; }
      if (tPress >= 0) J.cargando = ahora() - tPress; else J.cargando = -1;
      // la acción en curso
      const a = J.accion, r = jugador.rumbo;
      if (a) {
        a.t += dtA;
        if (a.tipo === 'ataque') {
          const A = ATAQUES[a.nombre];
          const av = a.t < A.activo[1] ? A.avance * (1 - a.t / A.activo[1]) * (dtA / dt) : 0; jugador.empuje.set(Math.sin(a.dir) * av, 0, Math.cos(a.dir) * av);
          let dd = a.dir - r; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); jugador.fijarRumbo(r + dd * Math.min(1, dt * 20));
          if (a.t >= A.activo[0] && a.t <= A.activo[1]) {
            for (const e of enemigos) {
              if (a.golpeados.has(e) || e.estado === 'muere' || !alcanzable(e)) continue;
              const dx = e.x - jugador.pos.x, dz = e.z - jugador.pos.z, d = Math.hypot(dx, dz);
              let da = Math.atan2(dx, dz) - a.dir; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
              if (d < A.alcance + e.T.radio && (da < A.angulo || d < 0.9)) { a.golpeados.add(e); danarEnemigo(e, A.dano * (J.fuerza || 1) * (J.contra > 0 ? 2 : 1), dx / (d || 1), dz / (d || 1), A.empuje, !!A.rompe, true); a.t = Math.max(a.t, A.toque); J.pausa = J.hitstop; IMP.patada(Math.sin(a.dir), Math.cos(a.dir), 0.35 + A.dano * 0.42); }
            }
          }
          if (a.t >= A.dur || (J.cola && a.t >= A.dur * A.sigue)) { J.accion = null; J.tCombo = 0.45; if (J.cola) { const c = J.cola; J.cola = false; if (c === 'fuerte') golpeFuerte(); else pedirGolpe(); } }
        } else if (a.tipo === 'esquive') {
          const p = a.t / a.dur, v = p < 0.75 ? 9.5 * (1 - p * 0.6) : 2; jugador.empuje.set(Math.sin(a.dir) * v, 0, Math.cos(a.dir) * v);
          if (a.t >= a.dur) J.accion = null;
        } else if (a.tipo === 'honda') {
          if (!a.tirada && a.t > a.dur * 0.55) { a.tirada = true; tirarPiedra(a); }
          if (a.t >= a.dur) J.accion = null;
        } else if (a.tipo === 'golpeado') { if (a.t >= a.dur) J.accion = null; }
      }
      if (!J.accion || J.accion.tipo === 'golpeado') jugador.empuje.multiplyScalar(Math.exp(-9 * dt));
      // fijado: mirar al enemigo y que la cámara lo siga
      if (J.fijado && (J.fijado.quitado || J.fijado.estado === 'muere' || Math.hypot(J.fijado.x - jugador.pos.x, J.fijado.z - jugador.pos.z) > 22)) J.fijado = null;
      jugador.rumboFijo = !!(J.accion && J.accion.tipo !== 'golpeado') || !!J.fijado || J.bloqueando;
      if (J.fijado && !J.accion) {
        const f = J.fijado, haciaF = Math.atan2(f.x - jugador.pos.x, f.z - jugador.pos.z); let dd = haciaF - r; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); jugador.fijarRumbo(r + dd * Math.min(1, dt * 10));
        // (la cámara de pelea lo sigue sola: camara-3d.js)
      } else if (J.bloqueando && !J.accion) {
        let cerca = null, dm = 5; for (const e of enemigos) { if (e.estado === 'muere') continue; const d = Math.hypot(e.x - jugador.pos.x, e.z - jugador.pos.z); if (d < dm) { dm = d; cerca = e; } }
        if (cerca) { const h = Math.atan2(cerca.x - jugador.pos.x, cerca.z - jugador.pos.z); let dd = h - r; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); jugador.fijarRumbo(r + dd * Math.min(1, dt * 14)); }
      }
      marca.visible = !!J.fijado; if (J.fijado) marca.position.set(J.fijado.x, J.fijado.y + J.fijado.vueloActual + J.fijado.alto + 0.6 + J.fijado.hop, J.fijado.z);
      // monstruos, piedras, gemas, partículas
      for (const e of [...enemigos]) actualizarEnemigo(e, dt * escalaEnemigos);
      actualizarPiedras(dt * escalaEnemigos); IMP.actualizar(dt); actualizarGemas(dt); actualizarParticulas(dt); actualizarEfectos(dt); spawnNoche(dt);
      if (oleada && oleada.lista.every((e) => e.quitado)) terminarOleada(true);
      if (oleada && Math.hypot(jugador.pos.x - CLARO.x, jugador.pos.z - CLARO.z) > 45) { mensaje('Te alejaste: se terminó la oleada', 1.6); terminarOleada(false); }
      // fogatas que titilan
      const t = performance.now() / 1000;
      matLuzPiso.opacity = (HP.diaNoche ? 1 - HP.diaNoche.dia : 0) * (0.42 + Math.sin(t * 11) * 0.03 + Math.sin(t * 6.1) * 0.04);
      for (const f of fogatas) { const k = 1 + Math.sin(t * 13 + f.x) * 0.08 + Math.sin(t * 7.3) * 0.06; f.llama.scale.set(1, k, 1); f.llama2.scale.set(1, 2 - k, 1); f.brillo.material.opacity = (0.36 + Math.sin(t * 11) * 0.06) * (HP.diaNoche ? 1 - 0.85 * HP.diaNoche.dia : 1); }
      // ¿hay pelea? (muestra los botones del celular y la vida)
      if ((tRevisarPelea -= dt) <= 0) {
        tRevisarPelea = 0.3;
        // sombra solo para los 3 más cercanos; atacan de a 3 (los demás esperan su turno alrededor)
        const orden = enemigos.map((e) => [Math.hypot(e.x - jugador.pos.x, e.z - jugador.pos.z), e]).sort((p, q) => p[0] - q[0]);
        let turnos = 0; for (const [, e] of orden) e.turno = e.estado !== 'muere' && turnos++ < 3;
        orden.forEach(([, e], i) => { for (const n of e.mallas) n.castShadow = i < 3; });
        const cerca = enemigos.some((e) => e.estado !== 'muere' && Math.hypot(e.x - jugador.pos.x, e.z - jugador.pos.z) < 22);
        const quiere = cerca && (puede() || !!(HP.tigre && HP.tigre.montado));
        if (quiere !== enPelea) { enPelea = quiere; document.body.classList.toggle('en-pelea', enPelea); }
      }
      tHudVisible = Math.max(enPelea || J.vida < J.vidaMax ? 0.5 : 0, tHudVisible - dt);
      hud.style.opacity = tHudVisible > 0 && !(HP.vehiculos && HP.vehiculos.conduciendo) ? '1' : '0';
      palo.visible = palo.visible && !HP.sinPalo && !jugador.montado && !(HP.vehiculos && HP.vehiculos.conduciendo);
      if (tMsj > 0 && (tMsj -= dt) <= 0) msj.classList.remove('visible');
      pintarHud();
    }
    // después de la cámara: el sacudón de los golpes
    function despuesCamara(dt) {
      { const W = window.__mundo, dn = W && W.diaNoche; uLuna.value = dn && dn.dia != null ? Math.max(0, 1 - dn.dia * 1.6) : esNoche() ? 1 : 0; }
      IMP.temblor(J.sacudon, dt); if (J.sacudon > 0) J.sacudon = Math.max(0, J.sacudon - dt * 1.4);
    }

    const api = {
      actualizar, antes, despuesCamara, recibir, crearEnemigo, enemigos, fogatas, crearFogata, mudarFogata, CLARO, TIPOS, FAMILIAS, ESENCIAS, ATAQUES, palo, danar: danarEnemigo, aturdir, pintarBarra, particulas, zonas, EF, spawnNoche, alcanzable, modelo, precalentar, posibles: () => Object.keys(DESBLOQUEO).filter((k) => (C.derrotados || 0) >= DESBLOQUEO[k]), elegirEsencia, quitar: quitarEnemigo, soltarGemas, zona, sonidoGema: SON.gema, mensaje, texBrillo: texAura,
      golpe: pedirGolpe, fuerte: golpeFuerte, esquivar, bloquear: apretarBloqueo, fijar, honda, empezarOleada, terminarOleada, descansar,
      get J() { return J; }, get oleada() { return oleada; }, get gemas() { return C.gemas; }, get enPelea() { return enPelea; },
    };
    HP.combate = api;
    return api;
  };
})();
