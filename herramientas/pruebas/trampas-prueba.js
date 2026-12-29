// Cada trampa tiene que avisar y pegar, dejarse pasar, y cada torre de saltos tiene que poder subirse.
(async () => {
  const W = __mundo, K = W.combate, J = W.jugador, G = W.grietas, T = W.trampas, M = HP.mundo, R = { errores: [], zonas: [] };
  const av = (s) => __juego.avanzar(s, false), p = J.pos;
  const ir = (ang, corre, salta) => { const y = W.camaraTP.yawMov, s = Math.sin(y), c = Math.cos(y), dx = Math.sin(ang), dz = Math.cos(ang); __juego.entrada({ x: dx * c - dz * s, y: -(dx * s + dz * c), correr: !!corre, saltar: !!salta }); };
  const quieto = () => __juego.entrada({ x: 0, y: 0 }), limpiar = () => { for (const e of [...K.enemigos]) K.quitar(e); };
  try {
    av(1); HP.guardado.datos.grietas.cofres = [-1, -1, -1, -1];
    for (let i = 0; i < 4; i++) {
      const Z = M.ZONAS[i], r = { zona: Z.nombre, trampas: {} }; R.zonas.push(r); G.entrar(i, true); av(0.3);
      G.estado.fase = 'libre'; // sin monstruos: acá se prueban las trampas
      for (const q of T.zonas[i].lista) {
        // quedarse parado encima 12 s: ¿cuántas veces lastima?
        T.golpes = {}; let n = 0, alto = 0; for (let t = 0; t < 12; t += 0.2) { limpiar(); K.J.vida = 12; K.J.muerto = false; if (Math.hypot(p.x - q.x, p.z - q.z) > (q.tipo === 'giro' ? 3 : 1)) J.teletransportar(q.x + (q.tipo === 'giro' ? 2 : 0), q.z, 0); av(0.2); alto = Math.max(alto, p.y - q.y); if (q.tipo === 'gas' && K.EF.venenoTicks > 0) { T.golpes.gas = (T.golpes.gas || 0) + 1; K.EF.venenoTicks = 0; } }
        n = T.golpes[q.tipo] || 0; const o = (r.trampas[q.tipo] = r.trampas[q.tipo] || { parado: [], cruzando: 0, veces: 0 }); o.parado.push(n); if (q.tipo === 'chorro') o.alto = +alto.toFixed(1);
        // cruzarla corriendo sin mirar, 6 veces
        for (let k = 0; k < 6; k++) { T.golpes = {}; K.EF.venenoTicks = 0; K.J.inv = 0; J.teletransportar(q.x - q.dx * 6, q.z - q.dz * 6, 0); av(k * 0.31); for (let t = 0; t < 1.6; t += 0.1) { limpiar(); K.J.vida = 12; ir(Math.atan2(q.dx, q.dz), true); av(0.1); } quieto(); if (q.tipo === 'gas' && K.EF.venenoTicks > 0) T.golpes.gas = 1; o.veces++; if (T.golpes[q.tipo]) o.cruzando++; }
      }
      // un monstruo parado en la primera trampa
      { const q = T.zonas[i].lista[0]; J.teletransportar(q.x + q.dx * 14, q.z + q.dz * 14, 0); limpiar(); T.golpes = {}; const e = K.crearEnemigo('parasito', q.x, q.z, { T: { detecta: 0.1 } }); for (let t = 0; t < 9; t += 0.3) { av(0.3); K.J.vida = 12; } r.pegoAlMonstruo = T.golpes.monstruos || (e.vida < e.vidaMax ? 'zona' : 0); limpiar(); }
      // subir la torre saltando de verdad
      const L = T.zonas[i].torre, pl = L.pl; let caidas = 0, k = 0, t = 0; const g0 = K.gemas;
      J.teletransportar(pl[0].x0 + (pl[0].x0 - L.x) * 0.35, pl[0].z0 + (pl[0].z0 - L.z) * 0.35, 0); av(0.2);
      while (k < pl.length && t < 150) {
        const o = pl[k], ant = pl[k - 1]; limpiar(); K.J.vida = Math.max(K.J.vida, 6);
        const enO = J.enSuelo && Math.abs(p.y - o.top) < 0.3 && Math.abs(p.x - o.x) < o.h + 0.2 && Math.abs(p.z - o.z) < o.h + 0.2;
        if (enO) { k++; quieto(); av(0.05); t += 0.05; continue; }
        if (J.enSuelo && ant && p.y < ant.top - 1.2) { caidas++; r.cayoEn = (r.cayoEn || []).concat(k); k = 0; J.teletransportar(pl[0].x0 + (pl[0].x0 - L.x) * 0.35, pl[0].z0 + (pl[0].z0 - L.z) * 0.35, 0); av(0.2); if (caidas > 6) break; continue; }
        const d = Math.hypot(o.x - p.x, o.z - p.z), a = Math.atan2(o.x - p.x, o.z - p.z);
        const borde = !ant || !J.enSuelo ? d < 3.4 : Math.max(Math.abs(p.x + Math.sin(a) * 0.25 - ant.x), Math.abs(p.z + Math.cos(a) * 0.25 - ant.z)) > ant.h;
        if (d < 0.5) quieto(); else ir(a, !J.enSuelo || !!ant, J.enSuelo && borde && o.top - p.y < 1.1 && o.activa); av(0.034); t += 0.034;
      }
      quieto(); const o = pl[pl.length - 1]; for (let q = 0; q < 40 && T.lleno(i); q++) { ir(Math.atan2(L.x - p.x, L.z - p.z)); av(0.05); } quieto();
      r.torre = { llego: k, de: pl.length, caidas, seg: +t.toFixed(0), cofre: !T.lleno(i), gemas: K.gemas - g0, alto: +(o.top - M.alturaEn(L.x, L.z)).toFixed(1) };
      G.volver(true); av(0.3);
    }
  } catch (e) { R.errores.push(String((e && e.stack) || e).slice(0, 500)); }
  return JSON.stringify(R);
})()
