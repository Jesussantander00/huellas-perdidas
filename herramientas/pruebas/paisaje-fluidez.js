// imágenes por segundo del paisaje en varios lugares, quieto y corriendo (con el pasto y sin él)
(async () => {
  const W = __mundo, J = W.jugador, I = W.renderizador.info, out = [HP.calidad.nombre + ' post ' + (W.post && W.post.nivel)];
  const esp = (ms) => new Promise((o) => setTimeout(o, ms)); HP.diaNoche.hora = 11;
  const medir = (n) => new Promise((ok) => { let c = 0, peor = 0, ant = performance.now(); I.autoReset = false; I.reset(); const t0 = ant; const f = () => { const t = performance.now(); peor = Math.max(peor, t - ant); ant = t; c++; if (t - t0 < 4000) requestAnimationFrame(f); else { out.push(n + ': ' + (c * 1000 / (t - t0)).toFixed(0) + ' fps · peor cuadro ' + peor.toFixed(0) + ' ms · ' + Math.round(I.render.calls / c) + ' dibujos · ' + Math.round(I.render.triangles / c / 1000) + 'k tri'); I.autoReset = true; ok(); } }; requestAnimationFrame(f); });
  for (const [n, x, z, c] of [['pradera', 14, 40, Math.PI], ['bosque', 118, -40, 2], ['pueblo', -60, -30, 0], ['colina', 40, 120, 0.6]]) {
    J.teletransportar(x, z, 0); W.camaraTP.mirarHacia(c, 1); await esp(3500); await medir(n);
    __juego.entrada({ x: 0, y: 1, correr: true }); await medir('   corriendo'); __juego.entrada(null);
  }
  J.teletransportar(14, 40, 0); W.camaraTP.mirarHacia(Math.PI, 1); await esp(2500); for (const t of W.pasto.trozos.values()) t.im.visible = false; const r = W.pasto.recortar; W.pasto.recortar = null; for (const t of W.pasto.trozos.values()) t.im.visible = false; await medir('pradera sin pasto'); W.pasto.recortar = r;
  return out.join('\n');
})()
