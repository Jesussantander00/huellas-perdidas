// ============================================================
// Mundo abierto · sonido de mundo real (plan de realismo, fase 6)
// ============================================================
// · Pasos grabados según el suelo (cemento en el pueblo, pasto, madera adentro, tierra, arena),
//   choques de metal y vidrio y puertas: grabaciones de Kenney (CC0) en vez de ruido sintetizado.
// · Ambiente por zona, que se mezcla al moverte:
//     campo y bosque: pájaros de día (grabación «Forest Ambience», CC0) y grillos de noche;
//     pueblo: rumor de tránsito, murmullo de gente y, cada tanto, un perro o una puerta a lo lejos;
//     desierto: viento fuerte y nada más.
// · Los autos del tráfico suenan: motor y gomas según la velocidad, del lado de donde vienen.
// · Eco: habitación chica adentro de los locales (y lo de afuera se escucha apagado), un
//   rebote corto entre las casas del pueblo y un eco largo en el cañón.
(function () {
  const HP = (window.HP = window.HP || {});

  HP.crearAudioMundo = function (jugador, pueblo, vehiculos, trafico) {
    const M = HP.mundo, S = HP.sonido;
    let ctx = null, armado = false, buf = {}, amb = null, capas = {}, eco = {}, motores = [];
    const BOSQUE = { x: 118, z: -40, r: 62 };
    const aBuffer = (url) => { const b = atob(url.split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };

    function ruidoBuf(seg, marron) {
      const b = ctx.createBuffer(1, ctx.sampleRate * seg, ctx.sampleRate), d = b.getChannelData(0); let ult = 0;
      for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (marron) { ult = (ult + 0.02 * w) / 1.02; d[i] = ult * 3.5; } else d[i] = w; }
      return b;
    }
    // respuesta de una sala: ruido que se apaga, con rebotes (eco) opcionales
    function sala(seg, caida, rebotes = []) {
      const n = Math.floor(ctx.sampleRate * seg), b = ctx.createBuffer(2, n, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = b.getChannelData(c);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, caida) * 0.5;
        for (const [t, g] of rebotes) { const i0 = Math.floor(t * ctx.sampleRate); for (let k = 0; k < 900 && i0 + k < n; k++) d[i0 + k] += (Math.random() * 2 - 1) * g * (1 - k / 900); }
      }
      return b;
    }
    function armar() {
      armado = true;
      // grabaciones (llegan en segundo plano)
      for (const [k, lista] of Object.entries(HP.SONIDOS || {})) buf[k] = [];
      for (const [k, lista] of Object.entries(HP.SONIDOS || {})) for (const url of lista) ctx.decodeAudioData(aBuffer(url)).then((b) => buf[k].push(b)).catch(() => {});
      // el ambiente pasa por un filtro que se cierra adentro de los locales
      amb = { filtro: ctx.createBiquadFilter(), gan: ctx.createGain() };
      amb.filtro.type = 'lowpass'; amb.filtro.frequency.value = 18000; amb.gan.gain.value = 1;
      amb.gan.connect(amb.filtro).connect(S.salida('ambiente'));
      const capa = (nombre, fuente) => { const g = ctx.createGain(); g.gain.value = 0; fuente.connect(g).connect(amb.gan); capas[nombre] = g; return g; };
      // pájaros: la grabación del bosque, en bucle
      const pajaros = ctx.createGain(); capa('pajaros', pajaros);
      const cargarPajaros = (ab) => ctx.decodeAudioData(ab).then((b) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(pajaros); s.start(); }).catch(() => {});
      const glob = HP.global && HP.global('AMBIENTE_SND');
      if (glob && glob.campo) cargarPajaros(aBuffer('data:;base64,' + glob.campo));
      else fetch('../sonidos-ambiente/campo.mp3').then((r) => r.arrayBuffer()).then(cargarPajaros).catch(() => {});
      // pueblo: rumor grave de tránsito y murmullo de gente (ruido con forma de voces lejanas)
      { const s = ctx.createBufferSource(); s.buffer = ruidoBuf(4, true); s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220; s.connect(f); s.start(); capa('rumor', f); }
      { const s = ctx.createBufferSource(); s.buffer = ruidoBuf(4); s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 1.1; const f2 = ctx.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = 1100; f2.gain.value = 6; const mod = ctx.createGain(); mod.gain.value = 0.5; s.connect(f).connect(f2).connect(mod); s.start(); capa('murmullo', mod); capas.murmulloMod = mod; }
      // desierto: viento fuerte (silbido grave que sube y baja)
      { const s = ctx.createBufferSource(); s.buffer = ruidoBuf(4); s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 380; f.Q.value = 0.7; s.connect(f); s.start(); capa('viento', f); capas.vientoF = f; }
      // grillos: se programan de a ráfagas (ver abajo)
      capa('grillos', ctx.createGain());
      // eco: tres salas; el sonido sale seco por un lado y por la sala que toque por el otro
      for (const [k, b] of [['local', sala(0.7, 2.6)], ['calle', sala(0.45, 3.5, [[0.09, 0.25], [0.17, 0.12]])], ['canon', sala(2.4, 1.6, [[0.32, 0.5], [0.66, 0.3], [1.0, 0.16]])]]) {
        const c = ctx.createConvolver(); c.buffer = b; const g = ctx.createGain(); g.gain.value = 0; S.maestro().connect(c); c.connect(g).connect(ctx.destination); eco[k] = g;
      }
      // motores de los tres autos más cercanos del tráfico
      for (let i = 0; i < 3; i++) {
        const s1 = ctx.createBufferSource(), s2 = ctx.createBufferSource(); s1.buffer = S.explosiones(false); s2.buffer = S.explosiones(true); s1.loop = s2.loop = true;
        const g1 = ctx.createGain(), g2 = ctx.createGain(); g2.gain.value = 0; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
        const gomas = ctx.createBufferSource(); gomas.buffer = ruidoBuf(2); gomas.loop = true; const fg = ctx.createBiquadFilter(); fg.type = 'bandpass'; fg.frequency.value = 900; const gg = ctx.createGain(); gg.gain.value = 0;
        const g = ctx.createGain(); g.gain.value = 0; const p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
        s1.connect(g1).connect(f); s2.connect(g2).connect(f); f.connect(g); gomas.connect(fg).connect(gg).connect(p); g.connect(p); p.connect(S.salida('motores'));
        s1.start(); s2.start(0, 0.2); gomas.start();
        motores.push({ s1, s2, g1, g2, f, g, gg, p });
      }
    }
    function preparar() {
      if (!S || !S.contexto) return false;
      ctx = S.contexto(); if (!ctx || ctx.state !== 'running') return false;
      if (!armado) armar();
      return true;
    }
    // ---- tocar una grabación (variando un poco el tono para que no suene repetido) ----
    function tocar(nombre, vol = 1, tasa = 1, pan = 0, filtro = 0) {
      if (!preparar()) return false;
      const l = buf[nombre]; if (!l || !l.length) return false;
      const s = ctx.createBufferSource(); s.buffer = l[Math.floor(Math.random() * l.length)]; s.playbackRate.value = tasa * (0.93 + Math.random() * 0.14);
      const g = ctx.createGain(); g.gain.value = vol; let n = s;
      if (filtro) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtro; n.connect(f); n = f; }
      if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; n.connect(g).connect(p).connect(S.salida()); } else n.connect(g).connect(S.salida());
      s.start(); return true;
    }
    // ---- los pasos, choques y puertas pasan a ser grabaciones (si no cargaron, queda el sonido de antes) ----
    const pasoViejo = S.paso.bind(S), golpeViejo = S.golpe, puertaVieja = S.puerta;
    S.paso = function (sup, fuerza = 1) {
      const v = 0.55 * fuerza;
      const ok = sup === 'cemento' ? tocar('paso_cemento', v) : sup === 'pasto' ? tocar('paso_pasto', v * 1.1) : sup === 'madera' ? tocar('paso_madera', v) : sup === 'arena' ? tocar('paso_arena', v * 0.9, 0.85) :
        sup === 'tierra' ? tocar('paso_cemento', v * 0.9, 0.72, 0, 1700) : false;
      if (sup === 'charco') { pasoViejo('charco', fuerza); tocar('paso_cemento', v * 0.5, 0.9); return; }
      if (!ok) pasoViejo(sup === 'cemento' || sup === 'arena' ? 'tierra' : sup, fuerza);
    };
    S.golpe = function (fuerza = 0.5) { if (!tocar(fuerza > 0.45 ? 'choque' : 'choque_leve', 0.35 + fuerza * 0.65, 0.95 - fuerza * 0.15)) golpeViejo(fuerza); };
    S.puerta = function () { if (!tocar('puerta_auto', 0.7)) puertaVieja(); };
    S.vidrio = function () { tocar('vidrio', 0.8); };

    // ---- cada cuadro ----
    const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    let localAntes = null, tEvento = 6, sigGrillo = 0, tMurmullo = 0;
    const objetivos = {}; // lo que debería sonar (para las pruebas)
    function actualizar(dt) {
      if (!preparar()) return;
      const p = jugador.pos, t = ctx.currentTime, dn = HP.diaNoche, dia = dn ? dn.dia : 1, noche = 1 - dia;
      const llueve = HP.clima ? HP.clima.actual.lluvia : 0;
      // en qué zona estás (cada una pesa de 0 a 1)
      const P = M.PUEBLO, wPueblo = P ? Math.max(M.pesoPueblo(p.x, p.z), 1 - suave(55, 120, Math.hypot(p.x - P.x, p.z - P.z))) : 0;
      const wDesierto = M.mascaraDesierto ? M.mascaraDesierto(p.x, p.z) : 0;
      const wBosque = 1 - suave(BOSQUE.r * 0.6, BOSQUE.r * 1.2, Math.hypot(p.x - BOSQUE.x, p.z - BOSQUE.z));
      const wCampo = Math.max(0, 1 - wPueblo - wDesierto);
      const local = pueblo && pueblo.interiorEn(p.x, p.z, p.y + 1);
      const q = M.carretera ? M.carretera(p.x, p.z) : null, wCanon = q && q.canon > 0.3 ? q.canon * (1 - suave(20, 60, q.d)) : 0;
      Object.assign(objetivos, {
        pajaros: (wCampo * 0.5 + wBosque * 0.45 + wPueblo * 0.1) * dia * (1 - llueve) * 0.9,
        grillos: (wCampo * 0.8 + wBosque * 0.5 + wPueblo * 0.25) * suave(0.35, 0.8, noche) * (1 - llueve),
        rumor: wPueblo * (0.12 + 0.14 * dia),
        murmullo: wPueblo * dia * 0.11,
        viento: wDesierto * (0.14 + 0.1 * Math.max(0, Math.sin(t * 0.21))),
        local: local ? 0.42 : 0, calle: local ? 0 : wPueblo * 0.16, canon: local ? 0 : wCanon * 0.45,
      });
      for (const k of ['pajaros', 'grillos', 'rumor', 'murmullo', 'viento']) capas[k].gain.setTargetAtTime(objetivos[k], t, 0.8);
      for (const k of ['local', 'calle', 'canon']) eco[k].gain.setTargetAtTime(objetivos[k], t, 0.4);
      capas.vientoF.frequency.setTargetAtTime(300 + Math.sin(t * 0.37) * 120 + Math.sin(t * 0.13) * 60, t, 0.3);
      // el murmullo sube y baja como voces
      if ((tMurmullo -= dt) <= 0) { tMurmullo = 0.12 + Math.random() * 0.18; capas.murmulloMod.gain.setTargetAtTime(0.25 + Math.random() * 0.75, t, 0.05); }
      // adentro de un local: lo de afuera se escucha apagado; al entrar o salir, la puerta y una campanita
      amb.filtro.frequency.setTargetAtTime(local ? 650 : 18000, t, 0.15); amb.gan.gain.setTargetAtTime(local ? 0.55 : 1, t, 0.2);
      if (!!local !== !!localAntes) { tocar(local ? 'puerta_abre' : 'puerta_cierra', 0.6); if (local && S.hueso) setTimeout(() => S.hueso(), 120); }
      localAntes = local;
      // grillos: ráfagas cortas de chirridos, de un lado y del otro
      if (objetivos.grillos > 0.02) {
        if (sigGrillo < t) sigGrillo = t + 0.05;
        while (sigGrillo < t + 0.3) {
          const pan = Math.random() * 2 - 1, f = 4100 + Math.random() * 600;
          for (let k = 0; k < 3; k++) { const o = ctx.createOscillator(), g = ctx.createGain(), pn = ctx.createStereoPanner ? ctx.createStereoPanner() : null; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, sigGrillo + k * 0.045); g.gain.linearRampToValueAtTime(0.05, sigGrillo + k * 0.045 + 0.008); g.gain.linearRampToValueAtTime(0, sigGrillo + k * 0.045 + 0.03); if (pn) { pn.pan.value = pan; o.connect(g).connect(pn).connect(capas.grillos); } else o.connect(g).connect(capas.grillos); o.start(sigGrillo + k * 0.045); o.stop(sigGrillo + k * 0.045 + 0.04); }
          sigGrillo += 0.25 + Math.random() * 0.45;
        }
      }
      // cosas que pasan a lo lejos en el pueblo: un perro, una puerta
      if (wPueblo > 0.5 && (tEvento -= dt) <= 0) {
        tEvento = 9 + Math.random() * 14;
        if (Math.random() < 0.5 && S.ladrido) S.ladrido(1 + Math.floor(Math.random() * 2), 55 + Math.random() * 30);
        else tocar('puerta_cierra', 0.12, 0.95, Math.random() * 1.6 - 0.8, 2500);
      }
      // motores del tráfico: los tres autos más cercanos
      const lista = (trafico ? trafico.autos : []).concat((HP.motosRivales || []).filter((m) => m.v > 0.5)).map((a) => [a, Math.hypot(a.x - p.x, a.z - p.z)]).filter(([, d]) => d < 55).sort((a, b) => a[1] - b[1]).slice(0, 3);
      const yaw = HP.camaraTP ? HP.camaraTP.yaw : 0;
      motores.forEach((m, i) => {
        const e = lista[i];
        if (!e) { m.g.gain.setTargetAtTime(0, t, 0.3); m.gg.gain.setTargetAtTime(0, t, 0.3); return; }
        const [a, d] = e, cerca = Math.pow(1 - d / 55, 2), vel = Math.abs(a.v || 0);
        // los autos pasan graves; las motos de Los Cuervos, secas y agudas
        const moto = !!a.moto; m.s1.playbackRate.setTargetAtTime((34 + vel * 4.6) / 50, t, 0.1); m.s2.playbackRate.setTargetAtTime((26 + vel * 3.6) / 50, t, 0.1);
        m.g1.gain.setTargetAtTime(moto ? 0 : 1, t, 0.05); m.g2.gain.setTargetAtTime(moto ? 1 : 0, t, 0.05);
        m.f.frequency.setTargetAtTime((moto ? 1200 + vel * 130 : 340 + vel * 60) * (0.35 + cerca * 0.65), t, 0.1);
        m.g.gain.setTargetAtTime(cerca * (0.13 + vel * 0.006), t, 0.15); m.gg.gain.setTargetAtTime(cerca * vel * 0.004, t, 0.15);
        if (m.p.pan) { const ang = Math.atan2(a.x - p.x, a.z - p.z) - (yaw + Math.PI); m.p.pan.setTargetAtTime(Math.max(-0.9, Math.min(0.9, -Math.sin(ang))), t, 0.1); }
      });
    }
    const api = { actualizar, objetivos, tocar, get listo() { return armado; }, get cargadas() { return Object.fromEntries(Object.entries(buf).map(([k, l]) => [k, l.length])); } };
    HP.audioMundo = api;
    return api;
  };
})();
