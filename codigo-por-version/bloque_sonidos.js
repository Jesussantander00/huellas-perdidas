
  // ============================================================
  // v39 · Sonidos reales grabados (Kenney, licencia CC0)
  // ============================================================
  // Vienen en window.SONIDOS_KENNEY (ogg en base64). Pasos según el suelo
  // (pasto, nieve, madera, piedra), aterrizajes, tela al saltar, corte de la
  // espada, golpes, y melodías al ganar. Si un sonido no se puede decodificar
  // en ese navegador, suena el efecto sintetizado de antes.
  const SND = { buf: {}, grupos: {} };
  (function cargarSonidos39() {
    const lista = window.SONIDOS_KENNEY || {};
    for (const [k, b64] of Object.entries(lista)) {
      try {
        const bin = atob(b64), u = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        contextoAudio.decodeAudioData(u.buffer, (b) => {
          SND.buf[k] = b; const g = k.replace(/\d+$/, '');
          (SND.grupos[g] = SND.grupos[g] || []).push(k);
        }, () => {});
      } catch (e) {}
    }
  })();
  // reproduce uno al azar del grupo, con un poco de variación de tono (para que no suene repetido)
  function sonar39(grupo, vol = 1, varia = 0.07) {
    const ks = SND.grupos[grupo]; if (!ks || !ks.length) return false;
    if (!audioActivado) return true;
    const s = contextoAudio.createBufferSource(); s.buffer = SND.buf[ks[Math.floor(Math.random() * ks.length)]];
    s.playbackRate.value = 1 + (Math.random() * 2 - 1) * varia;
    const g = contextoAudio.createGain(); g.gain.value = vol;
    s.connect(g); g.connect(contextoAudio.destination); s.start();
    return true;
  }
  window.sonar39 = sonar39;
  // ¿sobre qué está pisando?
  function suelo39() {
    if (typeof bioActual !== 'undefined' && bioActual === 'nieve') return 'nieve';
    if (typeof bioActual !== 'undefined' && bioActual === 'cueva') return 'cemento';
    if (temaActual === 'ciudad') return 'cemento';
    const px = personaje.position.x, pies = personaje.position.y - 0.5;
    const p = plataformas.find((q) => Math.abs(px - q.x) <= q.ancho / 2 + 0.1 && Math.abs(pies - (q.y + q.alto / 2)) < 0.2);
    if (p && p.alto < 1) return 'madera';
    return 'pasto';
  }
  const sonidoPasoBase39 = sonidoPaso, sonidoAterrizajeBase39 = sonidoAterrizaje, sonidoClangBase39 = sonidoClang;
  sonidoPaso = () => { if (!sonar39(suelo39(), 0.45, 0.1)) sonidoPasoBase39(); };
  sonidoAterrizaje = () => { const ok = sonar39('caida', 0.6); sonar39(suelo39(), 0.5); if (!ok) sonidoAterrizajeBase39(); };
  sonidoClang = () => { if (!sonar39('golpeFuerte', 0.8)) sonidoClangBase39(); };
  const saltoBase39 = reproducirSonidoSalto;
  reproducirSonidoSalto = function () {
    if (!SND.grupos.tela) return saltoBase39();
    if (typeof saltoExtra === 'function') saltoExtra();
    if (!audioActivado) return;
    sonar39('tela', 0.55, 0.12); tono('sine', 380, 620, 0.1, 0.05); // roce de la ropa + un toque suave
  };
  // melodía al terminar un nivel
  const metaBase39 = revisarSiLlegoALaMeta;
  revisarSiLlegoALaMeta = function () { const antes = nivelCompletado; metaBase39(); if (!antes && nivelCompletado) setTimeout(() => sonar39('victoria', 0.55, 0), 250); };

