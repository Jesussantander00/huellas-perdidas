// ============================================================
// Mundo abierto · controles (teclado, mouse y pantalla táctil)
// ============================================================
// Teclado: WASD o flechas para moverse, Shift para correr, Espacio para saltar.
// Mouse: clic en el juego para mirar con el mouse (Esc lo suelta), rueda = zoom.
// Celular: palanca a la izquierda, arrastrar a la derecha mueve la cámara,
// botones de saltar, correr y usar; dos dedos a la derecha hacen zoom.
(function () {
  const HP = window.HP = window.HP || {};
  const E = HP.entrada = { mx: 0, mz: 0, correr: false, saltar: false, camDx: 0, camDy: 0, zoom: 0, tactil: false };
  const teclas = new Set();
  const lienzo = () => document.querySelector('canvas');

  addEventListener('keydown', (e) => {
    if (e.repeat && e.code === 'Space') return;
    teclas.add(e.code);
    if (e.code === 'Space') { E.saltar = true; e.preventDefault(); }
    if (e.code.startsWith('Arrow')) e.preventDefault();
  });
  addEventListener('keyup', (e) => teclas.delete(e.code));
  addEventListener('blur', () => teclas.clear());

  // mouse: con el puntero bloqueado se mira libremente; si no, arrastrando
  let arrastre = null;
  addEventListener('mousedown', (e) => {
    if (e.target !== lienzo()) return;
    arrastre = { x: e.clientX, y: e.clientY };
    if (!HP.esTactil && lienzo().requestPointerLock) lienzo().requestPointerLock();
  });
  addEventListener('mouseup', () => { arrastre = null; });
  addEventListener('mousemove', (e) => {
    if (document.pointerLockElement) { E.camDx += e.movementX; E.camDy += e.movementY; return; }
    if (!arrastre) return;
    E.camDx += e.clientX - arrastre.x; E.camDy += e.clientY - arrastre.y;
    arrastre = { x: e.clientX, y: e.clientY };
  });
  addEventListener('wheel', (e) => { E.zoom += Math.sign(e.deltaY); }, { passive: true });

  // ---- táctil ----
  function prepararTactil() {
    const zona = document.getElementById('tactil'); if (!zona) return;
    zona.hidden = false; E.tactil = true; document.body.classList.add('tactil');
    const base = document.getElementById('palanca'), perilla = base.querySelector('i');
    let dedoPalanca = null, dedoCamara = null, origen = null, ultimo = null;
    const RADIO = 52;
    let pinza = null; // dos dedos en la mitad derecha = zoom
    addEventListener('touchstart', (e) => {
      for (const t of e.changedTouches) {
        if (t.target.closest && (t.target.closest('button') || t.target.closest('.panel'))) continue;
        if (t.clientX < innerWidth * 0.45 && dedoPalanca === null) {
          dedoPalanca = t.identifier; origen = { x: t.clientX, y: t.clientY };
          base.style.left = (t.clientX - 60) + 'px'; base.style.top = (t.clientY - 60) + 'px'; base.classList.add('activa');
        } else if (dedoCamara === null) { dedoCamara = t.identifier; ultimo = { x: t.clientX, y: t.clientY }; }
        else if (pinza === null) { const otro = [...e.touches].find((u) => u.identifier === dedoCamara); if (otro) pinza = { a: dedoCamara, b: t.identifier, d: Math.hypot(t.clientX - otro.clientX, t.clientY - otro.clientY) }; }
      }
    }, { passive: true });
    addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === dedoPalanca) {
          let dx = t.clientX - origen.x, dy = t.clientY - origen.y; const l = Math.hypot(dx, dy);
          if (l > RADIO) { dx *= RADIO / l; dy *= RADIO / l; }
          perilla.style.transform = `translate(${dx}px, ${dy}px)`;
          E.mx = dx / RADIO; E.mz = dy / RADIO;
        } else if (pinza && (t.identifier === pinza.a || t.identifier === pinza.b)) {
          const A = [...e.touches].find((u) => u.identifier === pinza.a), B = [...e.touches].find((u) => u.identifier === pinza.b);
          if (A && B) { const d = Math.hypot(A.clientX - B.clientX, A.clientY - B.clientY); if (Math.abs(d - pinza.d) > 18) { E.zoom += d < pinza.d ? 1 : -1; pinza.d = d; } }
          if (t.identifier === dedoCamara) ultimo = { x: t.clientX, y: t.clientY };
        } else if (t.identifier === dedoCamara) {
          E.camDx += (t.clientX - ultimo.x) * 1.6; E.camDy += (t.clientY - ultimo.y) * 1.6; ultimo = { x: t.clientX, y: t.clientY };
        }
      }
      if (!(e.target.closest && e.target.closest('.panel'))) e.preventDefault();
    }, { passive: false });
    const soltar = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === dedoPalanca) { dedoPalanca = null; E.mx = E.mz = 0; perilla.style.transform = ''; base.classList.remove('activa'); base.style.left = base.style.top = ''; }
        if (t.identifier === dedoCamara) dedoCamara = null;
        if (pinza && (t.identifier === pinza.a || t.identifier === pinza.b)) pinza = null;
      }
    };
    addEventListener('touchend', soltar); addEventListener('touchcancel', soltar);
    document.getElementById('b-saltar').addEventListener('touchstart', (e) => { E.saltar = true; e.preventDefault(); }, { passive: false });
    const bc = document.getElementById('b-correr');
    bc.addEventListener('touchstart', (e) => { E.correrTactil = !E.correrTactil; bc.classList.toggle('activo', E.correrTactil); e.preventDefault(); }, { passive: false });
  }
  if (HP.esTactil) addEventListener('DOMContentLoaded', prepararTactil);

  // se llama una vez por cuadro, antes de mover al jugador
  HP.leerEntrada = function () {
    if (!E.tactil) {
      const t = (c) => teclas.has(c);
      E.mx = (t('KeyD') || t('ArrowRight') ? 1 : 0) - (t('KeyA') || t('ArrowLeft') ? 1 : 0);
      E.mz = (t('KeyS') || t('ArrowDown') ? 1 : 0) - (t('KeyW') || t('ArrowUp') ? 1 : 0);
      const l = Math.hypot(E.mx, E.mz); if (l > 1) { E.mx /= l; E.mz /= l; }
      E.correr = t('ShiftLeft') || t('ShiftRight');
      E.frenoMano = t('Space');
    } else E.correr = !!E.correrTactil;
    return E;
  };
})();
