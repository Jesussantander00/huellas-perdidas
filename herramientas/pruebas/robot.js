// Robot que juega el mundo abierto con el reloj simulado (lo usa herramientas/pruebas/armar.mjs)
(() => {
  const W = __mundo, K = W.combate, J = W.jugador, G = W.grietas, V = W.vehiculos, M = HP.mundo, C = W.cine, H = W.historia, Mi = W.misiones, R = HP.guardado.datos.misiones.rugido;
  const lim = (v, a, b) => Math.max(a, Math.min(b, v)), av = (s) => __juego.avanzar(s, false), $ = (i) => document.getElementById(i);
  const ir = (ang) => { const y = W.camaraTP.yawMov, s = Math.sin(y), c = Math.cos(y), dx = Math.sin(ang), dz = Math.cos(ang); __juego.entrada({ x: dx * c - dz * s, y: -(dx * s + dz * c), correr: true }); };
  const quieto = () => __juego.entrada({ x: 0, y: 0 }), dist = (o) => Math.hypot(o.x - J.pos.x, o.z - J.pos.z);
  const B = { muertes: 0, curas: 0, saltos: [] };
  function caminar(o, cerca, max = 80) {
    let t = 0, x0 = J.pos.x, z0 = J.pos.z, desvio = 0, trabas = 0;
    while (dist(o) > cerca && t < max) {
      ir(Math.atan2(o.x - J.pos.x, o.z - J.pos.z) + desvio); av(0.3); t += 0.3; if (K.J.muerto) { B.muertes++; av(4); }
      if (Math.hypot(J.pos.x - x0, J.pos.z - z0) < 0.4) { desvio = desvio ? -desvio : 1.2; trabas++; } else if (Math.random() < 0.3) desvio = 0;
      x0 = J.pos.x; z0 = J.pos.z;
    }
    quieto(); return { ok: dist(o) <= cerca, t: Math.round(t), trabas };
  }
  function pelear(lista, max = 150, corte = () => false) {
    let t = 0, n = 0;
    while (lista().length && t < max && !K.J.muerto && !corte()) {
      if (K.J.vida < 5 && !B.sinCura) { K.J.vida = K.J.vidaMax; B.curas++; } // acá se prueba que se pueda terminar, no la dificultad
      const v = K.enemigos.filter((e) => e.estado !== 'muere' && e.estado !== 'aparece'); if (!v.length) { av(0.2); t += 0.2; continue; }
      const l = lista().filter((e) => e.estado !== 'aparece'), c = v.reduce((a, b) => (dist(b) < dist(a) ? b : a)), e = dist(c) < 4 || !l.length ? c : l.reduce((a, b) => (dist(b) < dist(a) ? b : a));
      const am = v.find((q) => q.estado === 'aviso' && dist(q) < 3.5 && q.t > q.T.aviso - 0.2);
      if (am && !K.J.accion) { quieto(); if (n++ % 2) { K.bloquear(true); av(0.45); K.bloquear(false); } else { ir(Math.atan2(J.pos.x - am.x, J.pos.z - am.z)); K.esquivar(); av(0.5); quieto(); } t += 0.5; continue; }
      if (dist(e) > 1.4 + e.T.radio) { ir(Math.atan2(e.x - J.pos.x, e.z - J.pos.z)); av(0.15); t += 0.15; continue; }
      quieto(); K.J.fijado = e; J.fijarRumbo && J.fijarRumbo(Math.atan2(e.x - J.pos.x, e.z - J.pos.z)); K.golpe(); av(0.3); t += 0.3;
    }
    quieto(); return Math.round(t);
  }
  const escena = (max = 60) => { let t = 0; while (C.activa && t < max) { av(0.3); t += 0.3; } return +t.toFixed(1); };
  const est = () => ({ id: HP.historia.id, obj: $('texto-objetivo').textContent, msg: $('mensaje').textContent, x: Math.round(J.pos.x), z: Math.round(J.pos.z), vida: K.J.vida, hora: +HP.diaNoche.hora.toFixed(1), brasa: W.tigre.B.g.visible, etapa: W.tigre.datos.etapa, rastreo: W.tigre.datos.rastreo, sel: G.estado && G.datos ? undefined : HP.guardado.datos.grietas.selladas, final: !$('final').hidden && $('final-titulo').textContent + ' | ' + $('final-niveles').textContent, muertes: B.muertes, curas: B.curas, err: window.__errores });
  const real = async (seg) => { __juego.seguir(); await new Promise((r) => setTimeout(r, seg * 1000)); __juego.detener(); };
  const cargar = async (...l) => { for (const t of new Set(l)) await K.modelo(t); };
  // cruza el portal i caminando
  async function portal(i) {
    const p = W.vivo.portales[i]; if (V.conduciendo) { V.conduciendo.v = 0; V.bajar(); } J.teletransportar(p.x + p.nx * 5, p.z + p.nz * 5, 0); av(0.5);
    let k = 0; while (!G.viajando && k < 60) { ir(Math.atan2(p.x - p.nx * 2 - J.pos.x, p.z - p.nz * 2 - J.pos.z)); av(0.1); k++; } quieto(); const v = !!G.viajando; await real(6); return [v, HP.zonaActual && HP.zonaActual.i];
  }
  function focos() { const r = []; for (const q of G.estado.focos.slice()) { const c = caminar(q.f, 9, 140); if (!c.ok) { J.teletransportar(q.f.x + 7, q.f.z, 0); av(0.5); } const t = pelear(() => q.lista.filter((e) => !e.quitado && e.vida > 0)); av(1); r.push([c.ok, c.t, t, q.cerrado]); if (C.activa) break; av(1); } r.push(escena()); av(1); return r; }
  function cosas() { const r = []; for (let i = 0; i < 3; i++) { const l = G.estado.sellos.filter((s) => !R.sellos.includes(s.i)); if (!l.length) break; const s = l.reduce((a, b) => (dist(b) < dist(a) ? b : a)), c = caminar(s, 8, 140); if (!c.ok) { J.teletransportar(s.x + 6, s.z, 0); av(0.5); } av(3); const t = pelear(() => s.lista.filter((e) => !e.quitado && e.vida > 0)); av(1.5); const c2 = caminar(s, 1.6, 40); av(0.4); r.push([c.ok, c.t, t, c2.ok]); } return r; }
  function jefe(i) { const c = caminar(M.ZONAS[i], 12, 140); av(2.5); const t = pelear(() => (G.estado.jefe && G.estado.jefe.vida > 0 ? [G.estado.jefe] : []), 240); av(4); return [c.ok, G.estado.jefe && G.estado.jefe.nombre, t]; }
  // en moto
  const irMoto = (o, vmax) => { const v = V.conduciendo; if (!v) return; let a = Math.atan2(o.x - v.x, o.z - v.z) - v.h; a = Math.atan2(Math.sin(a), Math.cos(a)); __juego.entrada({ x: lim(-a * 2.6, -1, 1), y: v.v > vmax + 1.5 ? -0.8 : v.v < vmax ? 1 : 0 }); };
  const seguir = (Q, s, lat, tope) => { const v = V.conduciendo, p = Q.en(s + 6 + v.v * 0.5); irMoto({ x: p.x - p.tz * lat, z: p.z + p.tx * lat }, Math.min(tope, Math.sqrt(6 / Math.max(0.004, ...[4, 10, 16, 24, 34].map((u) => Math.abs(Q.en(s + u).k)))))); };
  const cerca = (Q, v) => { let s = 0, b = 1e9; for (let u = 0; u < Q.L; u += 2) { const p = Q.P[u], e = Math.hypot(p.x - v.x, p.z - v.z); if (e < b) { b = e; s = u; } } return s; };
  window.__b = { W, K, J, G, V, M, C, H, Mi, R, B, $, av, ir, quieto, dist, caminar, pelear, escena, est, real, cargar, portal, focos, cosas, jefe, irMoto, seguir, cerca, lim, P2: H.parte2 };
  window.__errores = window.__errores || []; addEventListener('error', (e) => __errores.push(e.message));
  __juego.detener(); return 1;
})()
