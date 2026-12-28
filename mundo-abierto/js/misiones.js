// ============================================================
// Mundo abierto · misiones, pistas, coleccionables, inventario, mapa y guardado
// ============================================================
// Primera misión: "Huellas en el valle". Tu perro no está en su casita: hay
// que seguir sus huellas por el bosque y la granja, mirar con el catalejo del
// mirador y encontrarlo en el campamento abandonado. Además hay 12 huesos
// escondidos por el valle. El progreso se guarda en guardado.js.
(function () {
  const HP = window.HP = window.HP || {};

  HP.crearMisiones = function (escena, jugador, perro, camaraTP) {
    const M = HP.mundo, L = HP.lugares;
    const $ = (id) => document.getElementById(id);

    // ---------- objetos y pasos de la misión ----------
    const COLLAR = { x: 133, z: -33 }, PELOTA = L.granero.puerta;
    const ITEMS = {
      plato: { icono: '🥣', nombre: 'Plato del perro', texto: 'Lleno. No comió desde anoche.' },
      collar: { icono: '🔵', nombre: 'Collar del perro', texto: 'Se le enganchó en una rama del bosque.' },
      pelota: { icono: '🎾', nombre: 'Pelota mordida', texto: 'Estaba en la puerta del granero. Es la suya.' },
    };
    const PASOS = [
      { objetivo: 'Revisá la casita del perro, junto a la casa', donde: L.casitaPerro, tipo: 'usar', aviso: 'Revisar la casita',
        al: () => { dar('plato'); mensaje('La casita está vacía y el plato, lleno. Hay huellas que van hacia el bosque.'); } },
      { objetivo: 'Seguí las huellas hasta el bosque', donde: COLLAR, tipo: 'usar', aviso: 'Recoger el collar', huellas: 0,
        al: () => { dar('collar'); mensaje('¡Es su collar! Las huellas siguen hacia la granja.'); } },
      { objetivo: 'Buscá en la granja', donde: PELOTA, tipo: 'usar', aviso: 'Recoger la pelota', huellas: 1,
        al: () => { dar('pelota'); mensaje('Su pelota… Desde el mirador de la colina se ve todo el valle.'); } },
      { objetivo: 'Subí al mirador de la colina y mirá por el catalejo', donde: L.catalejo, tipo: 'usar', aviso: 'Mirar por el catalejo',
        al: () => { mirarCatalejo(); mensaje('Algo se mueve junto a una carpa, al oeste. ¡Puede ser él!'); } },
      { objetivo: 'Andá al campamento abandonado, al oeste', donde: L.campamento, tipo: 'llegar', radio: 9,
        al: () => { perro.encontrar(); estado.perro = true; setTimeout(() => final(), 1800); } },
      { objetivo: 'Explorá el valle con tu perro', donde: null },
    ];

    // ---------- estado guardado ----------
    // (vista sobre el guardado general: la misión del valle, la mochila, los huesos del valle y el perro)
    const D = HP.guardado.datos, MI = D.misiones['huellas-valle'];
    const estado = {
      get paso() { return MI.paso; }, set paso(v) { MI.paso = v; },
      items: D.inventario, huesos: D.huesos.valle,
      get perro() { return D.perro.sigue; }, set perro(v) { D.perro.sigue = v; },
      get pos() { return D.jugador; },
    };
    const guardar = () => HP.guardado.guardar();
    if (estado.perro) perro.estado = 'sigue';
    if (estado.pos && !new URLSearchParams(location.search).has('x')) {
      jugador.pos.set(estado.pos.x, M.alturaEn(estado.pos.x, estado.pos.z), estado.pos.z);
      if (estado.perro) perro.pos.set(estado.pos.x + 2, M.alturaEn(estado.pos.x + 2, estado.pos.z), estado.pos.z);
    }

    // ---------- mensajes en pantalla ----------
    let tMensaje = 0;
    function mensaje(t) { $('mensaje').textContent = t; $('mensaje').classList.add('visible'); tMensaje = 5; }
    function dar(id) { if (!estado.items.includes(id)) estado.items.push(id); pintarInventario(); HP.sonido && HP.sonido.objeto(); }

    // ---------- huellas del perro (calcomanías en el suelo) ----------
    function texturaHuella() {
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
      x.fillStyle = 'rgba(60,40,25,0.85)';
      x.beginPath(); x.ellipse(32, 40, 13, 11, 0, 0, Math.PI * 2); x.fill();
      for (const [a, b] of [[16, 22], [27, 14], [38, 14], [49, 22]]) { x.beginPath(); x.ellipse(a, b, 5.5, 7, 0, 0, Math.PI * 2); x.fill(); }
      const t = new THREE.CanvasTexture(c); return t;
    }
    const geoHuella = new THREE.PlaneGeometry(0.16, 0.16); geoHuella.rotateX(-Math.PI / 2);
    const matHuella = new THREE.MeshStandardMaterial({ map: texturaHuella(), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 });
    // tramo del camino más cercano a un punto (para que las huellas lo sigan)
    const idxCamino = (p) => { let m = 0, d = Infinity; M.CAMINO.forEach(([x, z], i) => { const e = Math.hypot(x - p.x, z - p.z); if (e < d) { d = e; m = i; } }); return m; };
    function rastro(desde, hasta) {
      const a = idxCamino(desde), b = idxCamino(hasta), pts = [[desde.x, desde.z]];
      for (let i = a; a < b ? i <= b : i >= b; i += a < b ? 1 : -1) pts.push(M.CAMINO[i]);
      pts.push([hasta.x, hasta.z]);
      const lista = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L2 = Math.hypot(x1 - x0, z1 - z0), giro = Math.atan2(x1 - x0, z1 - z0);
        for (let s = 0; s < L2; s += 0.85) {
          const t = s / L2, n = lista.length, lado = (n % 2 ? 1 : -1) * 0.11, off = Math.sin(n * 0.37) * 0.5; // zigzag de patas y algo de ruido
          const x = x0 + (x1 - x0) * t + Math.cos(giro) * (lado + off), z = z0 + (z1 - z0) * t - Math.sin(giro) * (lado + off);
          lista.push([x, z, giro]);
        }
      }
      const im = new THREE.InstancedMesh(geoHuella, matHuella, lista.length);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      lista.forEach(([x, z, g], i) => { e.set(0, g, 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, M.alturaEn(x, z) + 0.04, z), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m4); });
      im.frustumCulled = false; im.visible = false; im.renderOrder = 1; escena.add(im);
      return im;
    }
    const RASTROS = [rastro(L.casitaPerro, COLLAR), rastro(COLLAR, PELOTA)];

    // ---------- marca del objetivo: columna de luz ----------
    const columna = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 60, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    columna.renderOrder = 2; escena.add(columna);

    // ---------- huesos coleccionables ----------
    const HUESOS = [[30, 20], [-40, 30], [95, -70], [150, -20], [118, -105], [60, -200], [-20, -150], [-70, -225], [-100, -150], [-170, -60], [-120, -40], [10, -100]];
    const geoHueso = (() => {
      const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.5, emissive: 0x332a10 });
      const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 10), mat); palo.rotation.z = Math.PI / 2; g.add(palo);
      for (const [x, y] of [[-0.25, 0.07], [-0.25, -0.07], [0.25, 0.07], [0.25, -0.07]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat); b.position.set(x, y, 0); g.add(b); }
      g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      return g;
    })();
    const huesos = HUESOS.map(([x, z], i) => {
      // si cayó sobre un obstáculo, se corre un poco
      const p = new THREE.Vector3(x, 0, z); M.colisiones.resolver(p, 0.6, null);
      const h = geoHueso.clone(); h.position.set(p.x, M.alturaEn(p.x, p.z) + 0.6, p.z); escena.add(h);
      h.visible = !estado.huesos.includes(i);
      return { h, i, x: p.x, z: p.z };
    });

    // ---------- interacción (E o botón ✋) ----------
    let cercaDe = null;
    function usar() {
      if (!cercaDe) return;
      const p = PASOS[estado.paso];
      if (p && p.tipo === 'usar') { p.al(); avanzar(); }
    }
    // E / ✋: manejando, baja del vehículo; si no, primero la misión y después subir a un vehículo
    function accion() {
      const V = HP.vehiculos;
      if (V && V.conduciendo) return V.usar();
      if (cercaDe) return usar();
      if (V) V.usar();
    }
    addEventListener('keydown', (e) => {
      if (e.code === 'KeyE') accion();
      if (e.code === 'KeyM') alternar('panel-mapa');
      if (e.code === 'KeyI' || e.code === 'Tab') { alternar('panel-inv'); e.preventDefault(); }
      if (e.code === 'Escape') { $('panel-mapa').hidden = $('panel-inv').hidden = true; }
    });
    $('b-accion').addEventListener('click', accion);
    $('b-mapa').addEventListener('click', () => alternar('panel-mapa'));
    $('b-inv').addEventListener('click', () => alternar('panel-inv'));
    for (const b of document.querySelectorAll('.cerrar-panel')) b.addEventListener('click', () => { b.closest('.panel').hidden = true; });
    $('b-reiniciar').addEventListener('click', () => { if (confirm('¿Borrar la partida y empezar de nuevo?')) HP.guardado.reiniciar(); });
    function alternar(id) {
      const p = $(id), abrir = p.hidden;
      $('panel-mapa').hidden = $('panel-inv').hidden = true;
      p.hidden = !abrir;
      if (abrir && id === 'panel-mapa') pintarMapa();
      if (abrir && document.pointerLockElement) document.exitPointerLock();
    }
    function avanzar() {
      estado.paso = Math.min(PASOS.length - 1, estado.paso + 1);
      pintarObjetivo(); guardar();
    }
    function pintarObjetivo() {
      const p = PASOS[estado.paso];
      $('texto-objetivo').textContent = p.objetivo;
      RASTROS.forEach((r, i) => { r.visible = p.huellas === i; });
      columna.visible = !!p.donde;
    }

    // ---------- catalejo: la cámara mira hacia el campamento ----------
    function mirarCatalejo() {
      const c = L.campamento;
      camaraTP.mirarHacia(Math.atan2(-(c.x - jugador.pos.x), -(c.z - jugador.pos.z)), 2.5);
    }

    // ---------- final de la misión ----------
    function final() {
      $('final').hidden = false; HP.sonido && HP.sonido.final();
      $('final-huesos').textContent = estado.huesos.length + ' / ' + HUESOS.length;
      if (document.pointerLockElement) document.exitPointerLock();
      guardar();
    }
    $('b-seguir').addEventListener('click', () => { $('final').hidden = true; });

    // ---------- inventario ----------
    function pintarInventario() {
      const ul = $('lista-inv'); ul.innerHTML = '';
      for (const id of estado.items) { const it = ITEMS[id], li = document.createElement('li'); li.innerHTML = `<b>${it.icono} ${it.nombre}</b><small>${it.texto}</small>`; ul.appendChild(li); }
      if (!estado.items.length) ul.innerHTML = '<li><small>Todavía no encontraste nada.</small></li>';
      $('inv-huesos').textContent = estado.huesos.length + ' / ' + HUESOS.length;
      $('cont-huesos').textContent = '🦴 ' + estado.huesos.length + '/' + HUESOS.length;
    }

    // ---------- mapa (se dibuja una vez y después solo los marcadores) ----------
    // dos vistas: el valle de cerca y el mundo entero (valle, paso y desierto)
    const VISTAS = {
      valle: { x: M.CENTRO.x, z: M.CENTRO.z, mitad: 250, res: 300, titulo: 'Valle del Despertar' },
      mundo: { x: 400, z: -200, mitad: 640, res: 320, titulo: 'El mundo' },
    };
    let vista = null, vistaElegida = null; // null = automática (según dónde está el jugador)
    const fondos = {};
    function fondo(V) {
      const c = document.createElement('canvas'); c.width = c.height = V.res; const x = c.getContext('2d'), img = x.createImageData(V.res, V.res);
      const B = M.SECTORES[1];
      for (let j = 0; j < V.res; j++) for (let i = 0; i < V.res; i++) {
        const wx = V.x - V.mitad + (i + 0.5) / V.res * 2 * V.mitad, wz = V.z - V.mitad + (j + 0.5) / V.res * 2 * V.mitad;
        const h = M.alturaAnalitica(wx, wz), e = 2, n = { x: M.alturaAnalitica(wx - e, wz) - M.alturaAnalitica(wx + e, wz), z: M.alturaAnalitica(wx, wz - e) - M.alturaAnalitica(wx, wz + e) };
        const l = Math.hypot(n.x, 2 * e, n.z); n.x /= l; n.z /= l; n.y = 2 * e / l;
        const m = M.leerMapa(wx, wz), md = M.mascaraDesierto(wx, wz);
        let r = 92, g = 140, b = 70;
        const bosque = Math.hypot(wx - B.x, wz - B.z) < B.r * 0.9;
        if (bosque) { r = 52; g = 96; b = 50; }
        if (h > 30) { const t = Math.min(1, (h - 30) / 80); r += (140 - r) * t; g += (140 - g) * t; b += (128 - b) * t; }
        if (h > 110) { r = g = b = 235; }
        // desierto: arena; lo empinado, roca rojiza
        const des = md * HP.suave(370, 470, wx);
        if (des > 0) { const roca = n.y < 0.8 ? 1 : 0; const dr = roca ? 170 : 214, dg = roca ? 105 : 178, db = roca ? 75 : 122; r += (dr - r) * des; g += (dg - g) * des; b += (db - b) * des; }
        const luz = 0.75 + 0.5 * (n.x * -0.5 + n.z * -0.5 + n.y * 0.6);
        r *= luz; g *= luz; b *= luz;
        if (m[1] > 0.3) { r = 150; g = 115; b = 75; }
        if (m[0] > 0.3) { r = 215; g = 190; b = 140; if (des > 0.5) { r = 150; g = 110; b = 80; } }
        const k = (j * V.res + i) * 4; img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = b; img.data[k + 3] = 255;
      }
      x.putImageData(img, 0, 0);
      return c;
    }
    function aMapa(wx, wz, W) { const V = vista; return [(wx - V.x + V.mitad) / (2 * V.mitad) * W, (wz - V.z + V.mitad) / (2 * V.mitad) * W]; }
    // tocar el mapa cambia de vista
    $('lienzo-mapa').addEventListener('click', () => { vistaElegida = vista === VISTAS.valle ? 'mundo' : 'valle'; pintarMapa(); });
    function pintarMapa() {
      const enValle = Math.hypot(jugador.pos.x - M.CENTRO.x, jugador.pos.z - M.CENTRO.z) < M.LIMITE + 10;
      vista = VISTAS[vistaElegida || (enValle ? 'valle' : 'mundo')];
      const clave = vista === VISTAS.valle ? 'valle' : 'mundo';
      if (!fondos[clave]) fondos[clave] = fondo(vista);
      $('titulo-mapa').textContent = vista.titulo;
      const c = $('lienzo-mapa'), x = c.getContext('2d'), W = c.width;
      x.drawImage(fondos[clave], 0, 0, W, W);
      const desc0 = HP.guardado.datos.regiones.descubiertas;
      // en la vista del mundo, lo no descubierto queda tapado por niebla
      if (vista === VISTAS.mundo) for (const r of (HP.REGIONES || [])) if (!desc0.includes(r.id)) {
        const [u, v] = aMapa(r.x, r.z, W), rad = r.r / (2 * vista.mitad) * W;
        const gr = x.createRadialGradient(u, v, rad * 0.3, u, v, rad * 1.1);
        gr.addColorStop(0, 'rgba(40,44,52,.92)'); gr.addColorStop(1, 'rgba(40,44,52,0)');
        x.fillStyle = gr; x.beginPath(); x.arc(u, v, rad * 1.1, 0, 7); x.fill();
      }
      x.font = '600 13px system-ui, sans-serif'; x.textAlign = 'center';
      const etiquetas = vista === VISTAS.valle ? M.SECTORES : (HP.REGIONES || []).filter((r) => desc0.includes(r.id));
      for (const s of etiquetas) { const [u, v] = aMapa(s.x, s.z, W); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillText(s.nombre, u + 1, v + 1); x.fillStyle = '#fff'; x.fillText(s.nombre, u, v); }
      // regiones sin descubrir: una flecha en el borde, hacia donde quedan
      const R = HP.REGIONES || [], desc = HP.guardado.datos.regiones.descubiertas;
      for (const r of R.filter((q) => !desc.includes(q.id)).slice(0, 1)) { // solo la próxima por descubrir
        let [u, v] = aMapa(r.x, r.z, W); const cx = W / 2, cy = W / 2;
        const ang = Math.atan2(v - cy, u - cx), dentro = u > 20 && u < W - 20 && v > 20 && v < W - 20;
        if (!dentro) { const k = (W / 2 - 26) / Math.max(Math.abs(Math.cos(ang)), Math.abs(Math.sin(ang))); u = cx + Math.cos(ang) * k; v = cy + Math.sin(ang) * k; }
        x.save(); x.translate(u, v); x.rotate(ang); x.fillStyle = 'rgba(255,211,107,.9)';
        x.beginPath(); x.moveTo(12, 0); x.lineTo(-6, -8); x.lineTo(-6, 8); x.closePath(); x.fill(); x.restore();
        x.font = '600 12px system-ui, sans-serif'; x.textAlign = u > W * 0.7 ? 'right' : 'center';
        const ty = v + (v > W * 0.5 ? -14 : 22), tx = u - (u > W * 0.7 ? 14 : 0);
        x.fillStyle = 'rgba(0,0,0,.6)'; x.fillText('??? · sin descubrir', tx + 1, ty + 1); x.fillStyle = '#ffd36b'; x.fillText('??? · sin descubrir', tx, ty);
        x.textAlign = 'center';
      }
      const reg = HP.REGIONES ? HP.REGIONES.filter((r) => desc.includes(r.id)).length : 1;
      $('cuenta-regiones').textContent = 'Regiones: ' + reg + ' de ' + (HP.REGIONES ? HP.REGIONES.length : 1) + ' · tocá el mapa para ' + (vista === VISTAS.valle ? 'ver el mundo' : 'ver el valle');
      for (const hu of huesos) if (hu.h.visible) { const [u, v] = aMapa(hu.x, hu.z, W); x.fillStyle = '#f4ecd8'; x.beginPath(); x.arc(u, v, 2.5, 0, 7); x.fill(); }
      const p = PASOS[estado.paso];
      if (p.donde) { const [u, v] = aMapa(p.donde.x, p.donde.z, W); x.font = '20px system-ui'; x.fillText('⭐', u, v + 7); }
      if (HP.vehiculos) for (const ve of HP.vehiculos.lista) if (ve !== HP.vehiculos.conduciendo) { const [u, v] = aMapa(ve.x, ve.z, W); x.font = '16px system-ui'; x.fillText(ve.tipo === 'buggy' ? '🏎️' : '🛻', u, v + 6); }
      if (estado.perro || perro.estado !== 'perdido') { const [u, v] = aMapa(perro.pos.x, perro.pos.z, W); x.font = '16px system-ui'; x.fillText('🐕', u, v + 6); }
      const [u, v] = aMapa(jugador.pos.x, jugador.pos.z, W);
      x.save(); x.translate(u, v); x.rotate(-jugador.rumbo + Math.PI); x.fillStyle = '#ff4a3d'; x.strokeStyle = '#fff'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(0, -9); x.lineTo(6, 7); x.lineTo(0, 3); x.lineTo(-6, 7); x.closePath(); x.fill(); x.stroke(); x.restore();
    }

    pintarObjetivo(); pintarInventario();
    if (estado.paso === 0) setTimeout(() => mensaje('Tu perro no volvió anoche. Empezá por su casita, al lado de la casa.'), 5200);

    // ---------- cada cuadro ----------
    let tGuardar = 5;
    function actualizar(dt, t) {
      const p = PASOS[estado.paso];
      // huesos: giran y se juntan al pasar cerca
      for (const hu of huesos) {
        if (!hu.h.visible) continue;
        hu.h.rotation.y = t * 1.6 + hu.i; hu.h.position.y = M.alturaEn(hu.x, hu.z) + 0.6 + Math.sin(t * 2 + hu.i) * 0.12;
        if (Math.hypot(jugador.pos.x - hu.x, jugador.pos.z - hu.z) < 1.3 && Math.abs(jugador.pos.y + 0.6 - hu.h.position.y) < 1.6) {
          hu.h.visible = false; estado.huesos.push(hu.i); pintarInventario(); guardar(); HP.sonido && HP.sonido.hueso();
          mensaje(estado.huesos.length === HUESOS.length ? '¡Encontraste los 12 huesos del valle!' : 'Hueso ' + estado.huesos.length + ' de ' + HUESOS.length);
        }
      }
      // objetivo: columna de luz, flecha y distancia
      cercaDe = null;
      if (p.donde) {
        columna.position.set(p.donde.x, M.alturaEn(p.donde.x, p.donde.z) + 30, p.donde.z);
        columna.material.opacity = 0.16 + Math.sin(t * 3) * 0.06;
        const dx = p.donde.x - jugador.pos.x, dz = p.donde.z - jugador.pos.z, d = Math.hypot(dx, dz);
        // dirección del objetivo vista desde la cámara (0 = adelante, positivo = a la derecha)
        const cy = Math.cos(camaraTP.yaw), sy = Math.sin(camaraTP.yaw);
        $('flecha').style.transform = `rotate(${Math.atan2(dx * cy - dz * sy, -dx * sy - dz * cy)}rad)`;
        $('objetivo').querySelector('em').textContent = Math.round(d) + ' m';
        if (p.tipo === 'usar' && d < 2.6) cercaDe = p;
        if (p.tipo === 'llegar' && d < (p.radio || 5)) { p.al(); avanzar(); }
      } else $('objetivo').querySelector('em').textContent = '';
      $('flecha').hidden = !p.donde;
      $('aviso').hidden = !cercaDe; $('b-accion').hidden = !cercaDe;
      if (cercaDe) $('aviso').textContent = (HP.esTactil ? '✋ ' : 'E · ') + cercaDe.aviso;
      if (tMensaje > 0 && (tMensaje -= dt) <= 0) $('mensaje').classList.remove('visible');
      if (!$('panel-mapa').hidden && (Math.floor(t * 4) % 2 === 0)) pintarMapa();
      if ((tGuardar -= dt) <= 0) { tGuardar = 5; guardar(); }
    }
    return { actualizar, estado, PASOS, usar, guardar };
  };
})();
