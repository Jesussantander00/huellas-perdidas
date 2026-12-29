(() => {
  // Fotos en plena pelea: cuadros de una secuencia de ataque, la noche, y una oleada con jefe.
  const W = __mundo, K = W.combate, J = W.jugador, M = HP.mundo;
  __juego.detener(); document.querySelectorAll('body > *:not(canvas)').forEach((n) => { if (!n.contains(document.querySelector('canvas'))) n.style.visibility = 'hidden'; });
  K.danar = () => {};
  const av = (s) => __juego.avanzar(s, false), O = { x: K.CLARO.x, z: K.CLARO.z + 8 };
  const ver = (e, lado = 3.6, alto = 1.5) => { const c = W.camara, p = J.pos, mx = (p.x + e.x) / 2, mz = (p.z + e.z) / 2, dx = e.x - p.x, dz = e.z - p.z, l = Math.hypot(dx, dz) || 1, y = M.alturaEn(mx, mz); c.position.set(mx - dz / l * lado - dx / l * 0.6, y + alto, mz + dx / l * lado - dz / l * 0.6); c.lookAt(mx, y + 0.95, mz); c.updateMatrixWorld(); __juego.dibujar(); };
  // hasta que el monstruo esté por pegar (cuando = segundos después de empezar el ataque)
  window.ataque = (f, es, cuando) => { for (const e of [...K.enemigos]) { e.vida = 0; e.estado = 'muere'; e.t = 9; } av(0.2); K.J.vida = 12; W.diaNoche.hora = 17; J.teletransportar(O.x, O.z, 0); av(0.3); window.EE = K.crearEnemigo(f, O.x, O.z + 5, { esencia: es }); return f; };
  window.pegar = (cuando) => { let n = 0; while (n++ < 900) { av(1 / 30); if (cuando < 0 ? EE.estado === 'aviso' && EE.t > EE.T.aviso + cuando : EE.estado === 'ataca' && EE.t >= cuando) break; } ver(EE, 3.2 + EE.alto * 0.5, 1.2 + EE.alto * 0.25); return EE.estado + ' ' + EE.t.toFixed(2) + ' d' + Math.hypot(EE.x - J.pos.x, EE.z - J.pos.z).toFixed(2); };
  window.noche = () => { for (const e of [...K.enemigos]) { e.vida = 0; e.estado = 'muere'; e.t = 9; } W.diaNoche.hora = 22.5; J.teletransportar(O.x, O.z, 0); K.J.vida = 12; av(0.5); window.NN = [['mutante', 'normal', -2.4, 5], ['nightshade', 'normal', 0.2, 6], ['esqueleto', 'fuego', 2.6, 5], ['maw', 'normal', -0.8, 9.5], ['vampiro', 'hielo', 4.6, 7]].map(([f, s, x, z]) => K.crearEnemigo(f, O.x + x, O.z + z, { esencia: s })); return 'ok'; };
  window.fotoNoche = () => { av(0.8); const c = W.camara, y = M.alturaEn(O.x, O.z); c.position.set(O.x + 0.9, y + 1.9, O.z - 3.4); c.lookAt(O.x, y + 1.1, O.z + 5); c.updateMatrixWorld(); __juego.dibujar(); return NN.map((e) => e.estado).join(); };
  return 'listo';
})()
