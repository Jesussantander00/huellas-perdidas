(() => {
  const W = __mundo, K = W.combate, J = W.jugador, R = { errores: [] };
  const av = (s) => __juego.avanzar(s, false);
  // esperar a que el slime esté por saltar (fin del aviso) y reaccionar
  const esperarAviso = (e, margen) => { let n = 0; while (n++ < 400) { av(0.02); if (e.estado === 'aviso' && e.t >= e.T.aviso - margen) return true; } return false; };
  try {
    av(1.5);
    J.teletransportar(K.CLARO.x, K.CLARO.z + 8, 0); av(0.4); K.danar = () => {}; // lejos de la fogata y sin la ayuda de Brasa
    const e = K.crearEnemigo('parasito', K.CLARO.x, K.CLARO.z + 9.8); e.vida = 50; e.T = Object.assign({}, e.T, { vida: 50 }); av(0.8);
    // 1) bloqueo justo → contraataque
    R.avisoVisto = esperarAviso(e, 0.15);
    const vida0 = K.J.vida; K.bloquear(true); av(0.5); K.bloquear(false);
    R.bloqueoJusto = { contra: K.J.contra > 0, slimeAturdido: e.estado === 'aturdido', vidaPerdida: vida0 - K.J.vida };
    // pegarle aturdido: el golpe hace doble
    const v0 = e.vida; K.golpe(); av(0.5); R.golpeConContra = +(v0 - e.vida).toFixed(2);
    av(2.5);
    // 2) bloqueo tarde (mantenido de antes) → bloquea sin contraataque, gasta aguante
    esperarAviso(e, 0.7); K.bloquear(true); const ag0 = K.J.aguante; av(1.0); K.bloquear(false);
    R.bloqueoTemprano = { contra: K.J.contra > 0.9, aguanteGastado: Math.round(ag0 - K.J.aguante), vidaPerdida: vida0 - K.J.vida };
    av(2);
    // 3) esquive perfecto (justo cuando salta)
    J.teletransportar(e.x, e.z - 2.2, 0); av(0.2);
    esperarAviso(e, 0.04); const v1 = K.J.vida; K.esquivar(); av(0.15);
    R.esquivePerfecto = { lento: K.J.lento > 0, vidaPerdida: v1 - K.J.vida };
    av(2);
    // 4) sin defenderse: duele
    J.teletransportar(e.x, e.z - 2.0, 0); av(0.2);
    const v2 = K.J.vida; esperarAviso(e, 0); av(0.8);
    R.sinDefensa = { vidaPerdida: v2 - K.J.vida };
  } catch (err) { R.errores.push(String(err && err.stack || err).slice(0, 400)); }
  return JSON.stringify(R);
})()
