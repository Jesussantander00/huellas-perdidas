// ============================================================
// Mundo abierto · el teléfono y el GPS (plan de realismo, fase 7)
// ============================================================
// · Teléfono (📱 o tecla T) con tres pantallas:
//     💬 Mensajes de Tomás, Don Ramón, Don Pepe y el Dr. Martín (llegan con un aviso arriba);
//     📋 Misiones: la historia, el pedido de Tomás y las misiones del pueblo; tocás una y el GPS la sigue;
//     🗺️ GPS: el mapa del pueblo con la ruta marcada.
// · GPS: arma la ruta por las calles del pueblo (no atraviesa manzanas) y la dibuja en el piso con
//   flechas que brillan, y también en el mapa (M). Fuera del pueblo va derecho al objetivo.
(function () {
  const HP = (window.HP = window.HP || {});

  HP.crearTelefono = function (escena, jugador, misiones) {
    const M = HP.mundo, P = M.PUEBLO, D = HP.guardado.datos;
    const T = (D.telefono = D.telefono || { mensajes: [], vistos: 0, sigue: 'auto' });
    const $ = (id) => document.getElementById(id);

    // ---------------- interfaz ----------------
    const css = document.createElement('style');
    css.textContent = `
      #b-tel{top:268px;left:12px;font-size:20px} body.tactil #b-tel{top:100px;left:auto;right:12px;width:48px;height:48px} /* arriba a la derecha: abajo a la izquierda está la palanca */
      #b-tel .globo{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;border-radius:9px;background:#e53935;color:#fff;font:700 11px/18px system-ui;text-align:center;padding:0 4px}
      #b-tel .globo[hidden]{display:none}
      #panel-tel{width:min(340px,92vw);height:min(600px,86vh);padding:0;border-radius:30px;background:#0f1418;border:3px solid #2a3138;box-shadow:0 20px 60px rgba(0,0,0,.6);display:flex;flex-direction:column;overflow:hidden}
      #panel-tel[hidden]{display:none}
      #tel-barra{display:flex;justify-content:space-between;padding:12px 22px 6px;font:600 13px system-ui;color:#dfe6ea}
      #tel-titulo{padding:2px 18px 10px;font:400 24px Georgia,serif;color:#fff}
      #tel-cont{flex:1;overflow:auto;padding:0 12px 12px}
      #tel-tabs{display:flex;border-top:1px solid #253038}
      #tel-tabs button{flex:1;background:none;border:0;color:#9fb0ba;padding:10px 0 12px;font:600 11px system-ui;cursor:pointer;min-width:0}
      #tel-tabs button.activo{color:#5fd0ff}
      #tel-tabs button span{display:block;font-size:20px}
      .tel-msj{background:#1c252c;border-radius:14px;padding:9px 12px;margin:8px 0;color:#eef3f5;font-size:14px;line-height:1.35}
      .tel-msj b{display:block;color:#5fd0ff;font-size:12px} .tel-msj small{float:right;color:#7d8d97}
      .tel-msj.nuevo{border-left:3px solid #5fd0ff}
      .tel-mis{display:block;width:100%;text-align:left;background:#1c252c;border:2px solid transparent;border-radius:14px;padding:10px 12px;margin:8px 0;color:#eef3f5;font-size:14px;cursor:pointer}
      .tel-mis.sigue{border-color:#5fd0ff} .tel-mis b{display:block} .tel-mis small{color:#9fb0ba}
      .tel-mis.hecha{opacity:.55}
      #tel-gps{width:100%;aspect-ratio:1;border-radius:14px;background:#24303a}
      #tel-aviso{position:fixed;top:12px;right:12px;z-index:9;max-width:300px;background:rgba(15,20,24,.92);color:#fff;border-radius:14px;padding:9px 13px;font-size:14px;
        line-height:1.3;transform:translateY(-130%);transition:transform .35s;pointer-events:none;box-shadow:0 6px 20px rgba(0,0,0,.4)}
      #tel-aviso.visible{transform:none} #tel-aviso b{color:#5fd0ff;display:block;font-size:12px}
      #mision-hud{position:fixed;top:112px;left:50%;transform:translateX(-50%);padding:5px 14px;border-radius:14px;background:rgba(10,30,45,.6);color:#fff;font-size:14px;z-index:5;white-space:nowrap;text-align:center}
      #mision-hud[hidden]{display:none} #mision-hud em{font-style:normal;color:#5fd0ff;margin-left:6px}
      #mision-hud .alerta{color:#ff8a65}
      body:has(#mision-hud:not([hidden])) #mensaje{top:150px}
      @media (max-height:450px){#mision-hud{top:92px;font-size:13px} body:has(#mision-hud:not([hidden])) #mensaje{top:122px} #panel-tel{height:92vh}}`;
    document.head.appendChild(css);
    const boton = document.createElement('button'); boton.id = 'b-tel'; boton.className = 'b-hud'; boton.title = boton.ariaLabel = 'Teléfono (T)';
    boton.innerHTML = '📱<span class="globo" hidden></span>'; document.body.appendChild(boton);
    const panel = document.createElement('div'); panel.id = 'panel-tel'; panel.className = 'panel'; panel.hidden = true;
    panel.innerHTML = '<div id="tel-barra"><span id="tel-hora"></span><span>📶 🔋</span></div><div id="tel-titulo"></div><div id="tel-cont"></div>' +
      '<div id="tel-tabs"><button data-p="mensajes"><span>💬</span>Mensajes</button><button data-p="misiones"><span>📋</span>Misiones</button><button data-p="niveles"><span>⭐</span>Niveles</button><button data-p="grietas"><span>🌀</span>Grietas</button><button data-p="gps"><span>🗺️</span>GPS</button><button data-p="cerrar"><span>✕</span>Cerrar</button></div>';
    document.body.appendChild(panel);
    const aviso = document.createElement('div'); aviso.id = 'tel-aviso'; aviso.innerHTML = '<b></b><span></span>'; document.body.appendChild(aviso);
    const hud = document.createElement('div'); hud.id = 'mision-hud'; hud.hidden = true; document.body.appendChild(hud);

    let pantalla = 'mensajes';
    const horaTexto = () => { const h = HP.diaNoche ? HP.diaNoche.hora : 12; return String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0'); };
    function abrir(p) {
      for (const id of ['panel-mapa', 'panel-inv', 'panel-ajustes']) if ($(id)) $(id).hidden = true;
      panel.hidden = false; mostrar(p || pantalla);
      if (document.pointerLockElement) document.exitPointerLock();
    }
    function cerrar() { panel.hidden = true; }
    function mostrar(p) {
      pantalla = p; $('tel-hora').textContent = horaTexto();
      for (const b of panel.querySelectorAll('#tel-tabs button')) b.classList.toggle('activo', b.dataset.p === p);
      const c = $('tel-cont');
      if (p === 'mensajes') {
        $('tel-titulo').textContent = 'Mensajes';
        c.innerHTML = T.mensajes.length ? T.mensajes.slice().reverse().map((m, i) => `<div class="tel-msj${i < T.mensajes.length - T.vistos ? ' nuevo' : ''}"><b>${m.de}<small>${m.hora}</small></b>${m.texto}</div>`).join('') : '<p style="color:#9fb0ba">Sin mensajes.</p>';
        T.vistos = T.mensajes.length; globo();
      } else if (p === 'misiones') {
        $('tel-titulo').textContent = 'Misiones';
        const lista = listaMisiones();
        c.innerHTML = lista.map((m) => `<button class="tel-mis${m.id === seguida() ? ' sigue' : ''}${m.hecha ? ' hecha' : ''}" data-id="${m.id}"><b>${m.icono} ${m.nombre}</b><small>${m.hecha ? '✔ Terminada' + (m.extra ? ' · ' + m.extra : '') : m.objetivo}</small></button>`).join('') +
          '<p style="color:#7d8d97;font-size:12px">Tocá una misión para que el GPS la siga.</p>';
        for (const b of c.querySelectorAll('.tel-mis')) b.addEventListener('click', () => { T.sigue = b.dataset.id; HP.guardado.guardar(); mostrar('misiones'); recalcular(true); });
      } else if (p === 'niveles') {
        $('tel-titulo').textContent = 'Niveles';
        const A = HP.actos.parte2, l = A.listaNiveles();
        c.innerHTML = (A.repite ? '<button class="tel-mis sigue" id="tel-dejar"><b>↩ Dejar de repetir</b><small>Volvés a donde ibas en la historia.</small></button>' : '') +
          l.map((q) => `<button class="tel-mis${q.ahora ? ' sigue' : ''}" data-n="${q.n}"${q.hecho && !q.ahora ? '' : ' disabled'}><b>${q.hecho || q.ahora ? q.n + '. ' + q.nombre : '🔒 Nivel ' + q.n}</b><small>${q.ahora ? 'Estás acá' : q.hecho ? (q.estrellas || '☆☆☆') + (q.t ? ' · mejor tiempo ' + q.t : '') + ' · tocá para jugarlo otra vez' : 'Todavía no llegaste'}</small></button>`).join('') +
          '<p style="color:#7d8d97;font-size:12px">Tres estrellas: sin caerte ninguna vez. Repetir un nivel no cambia tu historia.</p>';
        const dejar = c.querySelector('#tel-dejar'); if (dejar) dejar.addEventListener('click', () => { cerrar(); A.dejar(); });
        for (const b of c.querySelectorAll('[data-n]')) b.addEventListener('click', () => { cerrar(); A.repetir(+b.dataset.n); });
      } else if (p === 'grietas') {
        $('tel-titulo').textContent = 'Grietas'; const y = c.scrollTop; HP.sinFin.pagina(c, () => mostrar('grietas')); c.scrollTop = y;
      } else if (p === 'gps') {
        $('tel-titulo').textContent = 'GPS';
        const o = objetivo();
        c.innerHTML = '<canvas id="tel-gps" width="320" height="320"></canvas><p style="color:#dfe6ea;font-size:14px">' + (o ? '📍 ' + o.nombre + ' · ' + Math.round(Math.hypot(o.x - jugador.pos.x, o.z - jugador.pos.z)) + ' m' : 'Sin destino.') + '</p>';
        pintarGPS($('tel-gps'));
      }
    }
    boton.addEventListener('click', () => (panel.hidden ? abrir() : cerrar()));
    for (const b of panel.querySelectorAll('#tel-tabs button')) b.addEventListener('click', () => (b.dataset.p === 'cerrar' ? cerrar() : mostrar(b.dataset.p)));
    addEventListener('keydown', (e) => {
      if (e.code === 'KeyT' && !e.repeat && !(HP.cine && HP.cine.activa)) panel.hidden ? abrir() : cerrar();
      if (e.code === 'Escape') cerrar();
    });

    // ---------------- mensajes ----------------
    function globo() { const n = T.mensajes.length - T.vistos, g = boton.querySelector('.globo'); g.hidden = n <= 0; g.textContent = n; }
    let tAviso = 0;
    function recibir(de, texto, id) {
      if (id && T.mensajes.some((m) => m.id === id)) return false; // cada mensaje llega una sola vez
      T.mensajes.push({ de, texto, hora: horaTexto(), id }); if (T.mensajes.length > 40) { T.mensajes.shift(); T.vistos = Math.max(0, T.vistos - 1); }
      aviso.querySelector('b').textContent = '📱 ' + de; aviso.querySelector('span').textContent = texto.length > 90 ? texto.slice(0, 88) + '…' : texto;
      aviso.classList.add('visible'); tAviso = 5; globo(); HP.guardado.guardar();
      if (HP.sonido && HP.sonido.mensaje) HP.sonido.mensaje();
      if (!panel.hidden && pantalla === 'mensajes') mostrar('mensajes');
      return true;
    }
    globo();

    // ---------------- misiones que el teléfono conoce ----------------
    // cada fuente da { id, icono, nombre, objetivo, x, z, hecha, activa }
    const fuentes = [];
    function listaMisiones() {
      const p = misiones.PASOS[misiones.estado.paso], fin = misiones.estado.paso >= misiones.FIN;
      const l = [{ id: 'historia', icono: '🐯', nombre: 'Rugido del valle' + (api.nivel ? ' · ' + api.nivel() : ''), objetivo: p.objetivo, extra: 'mirá tus estrellas en Niveles', hecha: fin, x: p.donde ? p.donde.x : null, z: p.donde ? p.donde.z : null }];
      for (const f of fuentes) l.push(...f());
      return l;
    }
    // la que sigue el GPS: la elegida en el teléfono, o si no, la misión del pueblo en curso, o la historia
    function seguida() {
      const l = listaMisiones(), elegida = l.find((m) => m.id === T.sigue && !m.hecha && m.x != null);
      if (elegida) return elegida.id;
      const enCurso = l.find((m) => m.activa && m.x != null);
      return enCurso ? enCurso.id : 'historia';
    }
    function objetivo() {
      const m = listaMisiones().find((q) => q.id === seguida());
      return m && m.x != null && !m.hecha ? { x: m.x, z: m.z, nombre: m.objetivo, id: m.id } : null;
    }

    // ---------------- GPS: grafo de las calles del pueblo ----------------
    // el eje de cada calle y las rutas que salen; los nodos son los cruces y las puntas
    const tramos = [];
    if (P) {
      const ejeX = (P.calles[0].r[1] + P.calles[0].r[3]) / 2;
      const verticales = P.calles.filter((c) => c.eje === 'z').map((c) => (c.r[0] + c.r[2]) / 2);
      const cortes = [P.calles[0].r[0], ...verticales, P.calles[0].r[2]].sort((a, b) => a - b);
      for (let i = 0; i < cortes.length - 1; i++) tramos.push([[cortes[i], ejeX], [cortes[i + 1], ejeX]]);
      for (const c of P.calles.filter((q) => q.eje === 'z')) { const x = (c.r[0] + c.r[2]) / 2; tramos.push([[x, c.r[1]], [x, ejeX]], [[x, ejeX], [x, c.r[3]]]); }
      for (const ruta of P.rutas) for (let i = 0; i < ruta.length - 1; i++) tramos.push([ruta[i], ruta[i + 1]]);
      // la plaza también se cruza caminando: une la avenida con su centro
      const pz = P.plaza; tramos.push([[(pz[0] + pz[2]) / 2, ejeX], [(pz[0] + pz[2]) / 2, (pz[1] + pz[3]) / 2]]);
    }
    const clave = (p) => Math.round(p[0] * 2) / 2 + ',' + Math.round(p[1] * 2) / 2;
    const NODOS = new Map(), ARISTAS = [];
    for (const [a, b] of tramos) { for (const p of [a, b]) if (!NODOS.has(clave(p))) NODOS.set(clave(p), p); ARISTAS.push([clave(a), clave(b)]); }
    // ojo: los tramos que se tocan en la mitad (rutas que empiezan en la punta de una calle) comparten nodo por la clave
    function proyectar(x, z) {
      let mejor = null;
      for (const [ka, kb] of ARISTAS) {
        const a = NODOS.get(ka), b = NODOS.get(kb), dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)), px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(x - px, z - pz);
        if (!mejor || d < mejor.d) mejor = { d, p: [px, pz], ka, kb };
      }
      return mejor;
    }
    function rutaPorCalles(x0, z0, x1, z1) {
      const A = proyectar(x0, z0), B = proyectar(x1, z1);
      // lejos del pueblo, o cerca del objetivo: derecho
      if (!A || !B || A.d > 40 || Math.hypot(x1 - x0, z1 - z0) < 22 || (A.d > 25 && B.d > 25)) return [[x0, z0], [x1, z1]];
      const vec = new Map(); const unir = (k1, k2) => { const a = k1 === 'A' ? A.p : k1 === 'B' ? B.p : NODOS.get(k1), b = k2 === 'A' ? A.p : k2 === 'B' ? B.p : NODOS.get(k2), d = Math.hypot(a[0] - b[0], a[1] - b[1]); (vec.get(k1) || vec.set(k1, []).get(k1)).push([k2, d]); (vec.get(k2) || vec.set(k2, []).get(k2)).push([k1, d]); };
      for (const [ka, kb] of ARISTAS) {
        const enA = A.ka === ka && A.kb === kb, enB = B.ka === ka && B.kb === kb;
        if (enA && enB) { unir(ka, 'A'); unir('A', 'B'); unir('B', kb); unir(ka, 'B'); unir('A', kb); }
        else if (enA) { unir(ka, 'A'); unir('A', kb); }
        else if (enB) { unir(ka, 'B'); unir('B', kb); }
        else unir(ka, kb);
      }
      // Dijkstra (el grafo tiene unos 20 nodos)
      const dist = new Map([['A', 0]]), prev = new Map(), hecho = new Set();
      while (true) {
        let u = null, du = Infinity; for (const [k, d] of dist) if (!hecho.has(k) && d < du) { du = d; u = k; }
        if (u === null || u === 'B') break; hecho.add(u);
        for (const [w, d] of vec.get(u) || []) if (du + d < (dist.has(w) ? dist.get(w) : Infinity)) { dist.set(w, du + d); prev.set(w, u); }
      }
      if (!dist.has('B')) return [[x0, z0], [x1, z1]];
      const camino = []; for (let k = 'B'; k; k = prev.get(k)) camino.unshift(k === 'A' ? A.p : k === 'B' ? B.p : NODOS.get(k));
      return [[x0, z0], ...camino, [x1, z1]];
    }

    // ---------------- GPS: flechas en el piso ----------------
    const lz = document.createElement('canvas'); lz.width = lz.height = 64;
    { const x = lz.getContext('2d'); x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(10, 46); x.lineTo(32, 16); x.lineTo(54, 46);
      x.strokeStyle = 'rgba(0,40,70,.55)'; x.lineWidth = 17; x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 11; x.stroke(); } // borde oscuro: se ve sobre asfalto claro
    const geoF = new THREE.PlaneGeometry(1.7, 1.7); geoF.rotateX(-Math.PI / 2);
    const matF = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lz), color: 0x35c2ff, transparent: true, opacity: 0.95, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -6 });
    const MAXF = 60, flechas = new THREE.InstancedMesh(geoF, matF, MAXF); flechas.count = 0; flechas.frustumCulled = false; flechas.renderOrder = 4; escena.add(flechas);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), vp = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1);
    const api = { ruta: [], activo: true, recibir, abrir, cerrar, registrar: (f) => fuentes.push(f), objetivo, seguida, listaMisiones, rutaPorCalles, hud,
      get mensajes() { return T.mensajes; }, get abierto() { return !panel.hidden; } };
    let tRuta = 0;
    function recalcular(ya) {
      const o = objetivo();
      api.ruta = o ? rutaPorCalles(jugador.pos.x, jugador.pos.z, o.x, o.z) : [];
      if (ya) tRuta = 0.5;
    }
    function dibujarFlechas(t) {
      const r = api.ruta, o = objetivo(), cercaPueblo = P && Math.hypot(jugador.pos.x - P.x, jugador.pos.z - P.z) < 110;
      const mostrar = api.activo && r.length > 1 && o && (o.id !== 'historia' || cercaPueblo) && !(HP.cine && HP.cine.activa);
      flechas.visible = !!mostrar; if (!mostrar) return;
      let n = 0, rec = 0;
      const desfase = (t * 2.2) % 3; // las flechas avanzan
      for (let i = 0; i < r.length - 1 && n < MAXF && rec < 110; i++) {
        const [x0, z0] = r[i], [x1, z1] = r[i + 1], L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.01) continue;
        const g = Math.atan2(-(x1 - x0), -(z1 - z0));
        for (let s = (i === 0 ? 3 + desfase : desfase); s < L && n < MAXF; s += 3) {
          const x = x0 + (x1 - x0) * s / L, z = z0 + (z1 - z0) * s / L;
          if (Math.hypot(x - x1, z - z1) < 1 && i === r.length - 2) break;
          e.set(0, g, 0); q.setFromEuler(e);
          const y = M.alturaEn(x, z) + (M.enManzana && M.enManzana(x, z) ? 0.2 : 0.07);
          m4.compose(vp.set(x, y, z), q, s1); flechas.setMatrixAt(n++, m4);
        }
        rec += L;
      }
      flechas.count = n; flechas.instanceMatrix.needsUpdate = true;
      matF.opacity = 0.8 + 0.15 * Math.sin(t * 4);
    }

    // ---------------- GPS en el teléfono: el pueblo de cerca con la ruta ----------------
    function pintarGPS(c) {
      if (!c) return; const x = c.getContext('2d'), W = c.width, o = objetivo();
      const cx = jugador.pos.x, cz = jugador.pos.z, esc = W / 160; // 160 m de lado, centrado en vos
      const aP = (wx, wz) => [(wx - cx) * esc + W / 2, (wz - cz) * esc + W / 2];
      x.fillStyle = '#2b3a33'; x.fillRect(0, 0, W, W);
      if (P) {
        const rect = (r, col) => { const [a, b] = aP(r[0], r[1]), [c2, d] = aP(r[2], r[3]); x.fillStyle = col; x.fillRect(a, b, c2 - a, d - b); };
        x.strokeStyle = '#59626b'; x.lineWidth = P.anchoRuta * esc; x.lineCap = 'round';
        for (const ruta of P.rutas) { x.beginPath(); ruta.forEach(([wx, wz], i) => { const [u, v] = aP(wx, wz); i ? x.lineTo(u, v) : x.moveTo(u, v); }); x.stroke(); }
        for (const m of P.manzanas) rect(m, '#a9a59b');
        for (const k of P.calles) rect(k.r, '#59626b');
        rect(P.plaza, '#9b6a4c');
        if (HP.pueblo) for (const ed of HP.pueblo.edificios) rect([ed.x0, ed.z0, ed.x1, ed.z1], ed.interior ? '#b8593a' : '#6f625a');
      }
      if (api.ruta.length > 1) { x.strokeStyle = '#4cc8ff'; x.lineWidth = 5; x.lineJoin = 'round'; x.beginPath(); api.ruta.forEach(([wx, wz], i) => { const [u, v] = aP(wx, wz); i ? x.lineTo(u, v) : x.moveTo(u, v); }); x.stroke(); }
      if (o) { const [u, v] = aP(o.x, o.z); x.font = '22px system-ui'; x.textAlign = 'center'; x.fillText('📍', Math.max(12, Math.min(W - 12, u)), Math.max(22, Math.min(W - 4, v))); }
      x.save(); x.translate(W / 2, W / 2); x.rotate(-jugador.rumbo + Math.PI); x.fillStyle = '#ff4a3d'; x.strokeStyle = '#fff'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(0, -9); x.lineTo(6, 7); x.lineTo(0, 3); x.lineTo(-6, 7); x.closePath(); x.fill(); x.stroke(); x.restore();
    }

    // ---------------- cada cuadro ----------------
    let tPanel = 0;
    function actualizar(dt, t) {
      if ((tRuta -= dt) <= 0) { tRuta = 0.5; recalcular(); }
      dibujarFlechas(t);
      if (tAviso > 0 && (tAviso -= dt) <= 0) aviso.classList.remove('visible');
      if (!panel.hidden && (tPanel -= dt) <= 0) { tPanel = 0.5; $('tel-hora').textContent = horaTexto(); if (pantalla === 'gps') mostrar('gps'); }
    }
    api.actualizar = actualizar;
    HP.telefono = api; HP.gps = api;
    return api;
  };
})();
