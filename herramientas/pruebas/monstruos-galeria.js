(() => {
  // Los 9 monstruos en fila frente a la cámara, para mirarlos en fotos (quietos: no detectan).
  const W = __mundo, K = W.combate, J = W.jugador;
  W.diaNoche.hora = 11; J.teletransportar(K.CLARO.x, K.CLARO.z - 6, 0); __juego.avanzar(0.5, false);
  window.GAL = Object.keys(K.FAMILIAS).map((f, i) => { const e = K.crearEnemigo(f, K.CLARO.x + (i - 4) * 2.1, K.CLARO.z + 2); e.T = Object.assign({}, e.T, { detecta: 0.01 }); e.h = Math.PI; return e; });
  // cámara fija para la foto: x, alto, z y a dónde mira (metros desde el centro del claro)
  window.mirar = (x, y, z, tx, ty, tz) => { const c = W.camara, o = K.CLARO, a = W.terreno && HP.mundo.alturaEn(o.x, o.z) || 0; c.position.set(o.x + x, a + y, o.z + z); c.lookAt(o.x + tx, a + ty, o.z + tz); c.updateMatrixWorld(); };
  // avanza sin dibujar, acomoda la cámara y dibuja
  window.cuadro = (seg, ...cam) => { if (seg > 0) __juego.avanzar(seg, false); mirar(...cam); __juego.dibujar(); return 'ok'; };
  window.animar = (rol, t) => { for (const e of GAL) { const n = e.anim[rol] || rol, a = e.acc[n]; if (!a) return 'falta ' + n; e.mixer.stopAllAction(); a.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play(); a.time = t; e.mixer.update(0); } return 'ok'; };
  __juego.detener(); document.querySelectorAll('body > *:not(canvas)').forEach((n) => { if (!n.contains(document.querySelector('canvas'))) n.style.visibility = 'hidden'; }); // sin carteles y con el reloj quieto
  return JSON.stringify(GAL.length);
})()
