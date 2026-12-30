// ============================================================
// Mundo abierto · escenas de película (plan de realismo, fase 7)
// ============================================================
// Escenas cortas al empezar y terminar las misiones: barras negras arriba y abajo,
// la cámara se mueve sola entre tomas y abajo aparecen los subtítulos con quién habla.
// Duran pocos segundos y se saltean con E, Espacio, Enter o tocando la pantalla.
// Mientras dura, el personaje no se mueve y el resto de la pantalla se esconde.
(function () {
  const HP = (window.HP = window.HP || {});

  HP.crearCine = function (camara) {
    const css = document.createElement('style');
    css.textContent = `
      .barra-cine{position:fixed;left:0;right:0;height:0;background:#000;z-index:20;transition:height .45s ease;pointer-events:none}
      #cine-arriba{top:0} #cine-abajo{bottom:0}
      body.en-cine .barra-cine{height:11vh}
      #cine-sub{position:fixed;left:50%;bottom:calc(11vh + 14px);transform:translateX(-50%);max-width:min(680px,90vw);text-align:center;color:#fff;
        font-size:18px;line-height:1.4;text-shadow:0 2px 6px #000,0 0 2px #000;z-index:21;opacity:0;transition:opacity .25s;pointer-events:none}
      #cine-sub b{display:block;color:#ffd36b;font-size:13px;letter-spacing:.05em;text-transform:uppercase}
      #cine-sub.visible{opacity:1}
      #cine-saltar{position:fixed;right:16px;bottom:calc(11vh - 34px);z-index:22;color:rgba(255,255,255,.75);font-size:12px;opacity:0;transition:opacity .3s;pointer-events:none}
      body.en-cine #cine-saltar{opacity:1}
      body.en-cine .hud, body.en-cine .b-hud, body.en-cine #dialogo, body.en-cine #secundaria, body.en-cine #mision-hud,
      body.en-cine #tactil, body.en-cine #botones-pelea, body.en-cine #velocimetro, body.en-cine #tel-aviso{opacity:0!important;pointer-events:none!important}
      @media (prefers-reduced-motion: reduce){.barra-cine{transition:none}}`;
    document.head.appendChild(css);
    for (const id of ['cine-arriba', 'cine-abajo']) { const d = document.createElement('div'); d.id = id; d.className = 'barra-cine'; document.body.appendChild(d); }
    const sub = document.createElement('div'); sub.id = 'cine-sub'; sub.innerHTML = '<b></b><span></span>'; document.body.appendChild(sub);
    const saltar = document.createElement('div'); saltar.id = 'cine-saltar'; saltar.textContent = ('ontouchstart' in window ? 'Tocá' : 'E / Espacio') + ' para saltear ⏭'; document.body.appendChild(saltar);

    let actual = null; // { tomas, lineas, t, total, alTerminar }
    const v = new THREE.Vector3(), m = new THREE.Vector3(), a3 = (p) => new THREE.Vector3(p[0], p[1], p[2]);
    const suave = (t) => t * t * (3 - 2 * t);

    function reproducir(guion) {
      if (actual) terminar();
      const tomas = guion.tomas.map((t) => ({ de: a3(t.de), a: a3(t.a || t.de), mira: a3(t.mira), mira2: a3(t.mira2 || t.mira), seg: t.seg || 3 }));
      const total = tomas.reduce((s, t) => s + t.seg, 0);
      // los subtítulos se reparten en el tiempo de la escena si no dicen cuánto duran
      let t0 = 0; const lineas = (guion.lineas || []).map(([quien, texto, seg]) => { const l = { quien, texto, desde: t0, hasta: t0 + (seg || Math.max(2.2, texto.length / 16)) }; t0 = l.hasta; return l; });
      actual = { tomas, lineas, t: 0, total: Math.max(total, t0), alTerminar: guion.alTerminar, sonido: guion.sonido };
      document.body.classList.add('en-cine');
      if (document.pointerLockElement) document.exitPointerLock();
      if (HP.sonido && HP.sonido.cine) HP.sonido.cine();
    }
    // saltada: true si la persona la salteó (no terminó sola)
    function terminar(saltada) {
      if (!actual) return;
      const fin = actual.alTerminar; actual = null;
      document.body.classList.remove('en-cine'); sub.classList.remove('visible');
      camara.up.set(0, 1, 0);
      if (fin) fin(!!saltada);
    }
    // saltear (sin que la misma tecla haga otra cosa en el juego)
    const quiereSaltar = (e) => actual && actual.t > 0.4 && (e.type !== 'keydown' || ['KeyE', 'Space', 'Enter', 'Escape'].includes(e.code));
    addEventListener('keydown', (e) => { if (quiereSaltar(e)) { e.stopImmediatePropagation(); e.preventDefault(); terminar(true); } }, true);
    addEventListener('pointerdown', (e) => { if (quiereSaltar(e)) { e.stopImmediatePropagation(); terminar(true); } }, true);

    // cada cuadro, después de la cámara del juego: la escena la reemplaza
    function actualizar(dt) {
      if (!actual) return false;
      actual.t += dt;
      if (actual.t >= actual.total) { terminar(); return false; }
      let t = actual.t, toma = actual.tomas[actual.tomas.length - 1], f = 1;
      for (const k of actual.tomas) { if (t < k.seg) { toma = k; f = t / k.seg; break; } t -= k.seg; }
      f = suave(Math.min(1, f));
      v.lerpVectors(toma.de, toma.a, f); m.lerpVectors(toma.mira, toma.mira2, f);
      camara.position.copy(v); camara.up.set(0, 1, 0); camara.lookAt(m);
      const l = actual.lineas.find((q) => actual.t >= q.desde && actual.t < q.hasta);
      if (l) { if (sub.querySelector('span').textContent !== l.texto) { sub.querySelector('b').textContent = l.quien; sub.querySelector('span').textContent = l.texto; } sub.classList.add('visible'); }
      else sub.classList.remove('visible');
      return true;
    }
    const api = { reproducir, terminar, actualizar, get activa() { return !!actual; }, get tiempo() { return actual ? actual.t : 0; } };
    HP.cine = api;
    return api;
  };
})();
