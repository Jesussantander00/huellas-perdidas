// imágenes por segundo en el valle y en cada grieta, sin monstruos y peleando un foco
(async () => {
  const W = __mundo, K = W.combate, G = W.grietas, J = W.jugador, I = W.renderizador.info, out = [HP.calidad.nombre];
  setInterval(() => { K.J.vida = 12; K.J.muerto = false; }, 50);
  const esp = (ms) => new Promise((o) => setTimeout(o, ms));
  const medir = (n) => new Promise((ok) => { let c = 0; I.autoReset = false; I.reset(); const t0 = performance.now(); const f = () => { c++; W.camaraTP.yawMov += 0.012; if (performance.now() - t0 < 4000) requestAnimationFrame(f); else { out.push(n + ': ' + (c / 4).toFixed(0) + ' fps, ' + Math.round(I.render.calls / c) + ' dibujos, ' + Math.round(I.render.triangles / c / 1000) + ' mil tri, monstruos ' + K.enemigos.length); I.autoReset = true; ok(); } }; f(); });
  J.teletransportar(K.CLARO.x, K.CLARO.z + 3, 0); await esp(2500); await medir('valle');
  for (let i = 0; i < 4; i++) {
    G.entrar(i, true); await esp(3000); await medir(HP.mundo.ZONAS[i].nombre);
    const f = G.estado.focos[0].f; J.teletransportar(f.x + 6, f.z, 0); await esp(4000); await medir('   en el foco');
  }
  J.teletransportar(K.CLARO.x, K.CLARO.z + 3, 0); await esp(2500); await medir('valle otra vez');
  return out.join('\n');
})()
