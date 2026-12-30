// ============================================================
// Mundo abierto · misiones, pistas, coleccionables, inventario, mapa y guardado
// ============================================================
// La historia: prólogo y cuatro actos (12 niveles), de la noche de la tormenta al Dragón. Acá están la
// lista de pasos y la pantalla; lo que pasa en cada paso está en historia.js (prólogo y acto 1) y en
// historia-2.js (actos 2, 3 y 4, y volver a jugar un nivel). Además hay 12 huesos
// escondidos por el valle. El progreso se guarda en guardado.js.
(function () {
  const HP = window.HP = window.HP || {};

  HP.crearMisiones = function (escena, jugador, perro, camaraTP) {
    const M = HP.mundo, L = HP.lugares;
    const $ = (id) => document.getElementById(id);

    // ---------- objetos y pasos de la misión ----------
    const ITEMS = {
      palo: { icono: '🗡️', nombre: 'La espada de madera', texto: 'Era del abuelo de Don Ramón, el último guardián.' },
      bujia: { icono: '🔌', nombre: 'Bujía', texto: 'Para la moto del abuelo.' },
      cadena: { icono: '⛓️', nombre: 'Cadena', texto: 'Para la moto del abuelo.' },
      faro: { icono: '🔦', nombre: 'Faro', texto: 'Para la moto del abuelo.' },
      rueda: { icono: '🛞', nombre: 'Rueda', texto: 'Para la moto del abuelo.' },
      huevos: { icono: '🥚', nombre: 'Huevos de Don Ramón', texto: 'Una docena, por devolverle las gallinas al gallinero.' },
      medalla: { icono: '🏅', nombre: 'Medalla del buen vecino', texto: 'Te la dio Tomás por encontrarle tres cosas perdidas.' },
      chapita: { icono: '🏷️', nombre: 'Chapita con tu teléfono', texto: 'Te la dio el Dr. Martín por pegar los carteles. Va en el collar de Brasa.' },
      propina: { icono: '🪙', nombre: 'Propina de Don Pepe', texto: 'Por hacer los tres repartos del almacén a tiempo.' },
      patente: { icono: '🔖', nombre: 'Patente del auto negro', texto: 'HP 482 SH. Lo seguiste hasta el Taller Mecánico Ruedas.' },
      cristal: { icono: '💎', nombre: 'Cristal gris', texto: 'Lo llevaban Los Cuervos. Está frío y atrae a los monstruos.' },
      diario: { icono: '📖', nombre: 'Diario del Coleccionista', texto: 'De chico fue guardián. Una noche la Hondonada se llevó a su tigre, Trueno.' },
      collar: { icono: '📿', nombre: 'Collar de Trueno', texto: 'Era del tigre perdido del Coleccionista. Te lo regaló para Brasa.' },
      guantes: { icono: '🧤', nombre: 'Guantes de Mica', texto: 'Te los dio por ganarle la carrera del paso.' },
    };
    const V = () => HP.vehiculos, portal1 = { x: 14, z: 26 };
    const enZona = (i) => !!(HP.zonaActual && HP.zonaActual.i === i), enCanon = () => enZona(0);
    const portal = (i) => { const q = HP.vivo && HP.vivo.portales && HP.vivo.portales[i]; return q ? { x: q.x, z: q.z } : [portal1, { x: 134, z: -28 }, { x: -128, z: -66 }, { x: -28, z: -186 }][i]; };
    const PLAZA = M.PUEBLO ? { x: (M.PUEBLO.plaza[0] + M.PUEBLO.plaza[2]) / 2, z: (M.PUEBLO.plaza[1] + M.PUEBLO.plaza[3]) / 2 } : { x: -20, z: -24 };
    const afuera = (i) => (enZona(i) ? null : portal(i));
    // tipo: usar (E) · llegar (acercarse) · evento (lo decide historia.js). nivel: a cuál pertenece
    const PASOS = [
      { id: 'rayo', nivel: 0, objetivo: 'Corré a las ruinas del cerro, donde cayó el rayo', donde: L.ruinas, tipo: 'llegar', radio: 8 },
      { id: 'piedras', nivel: 0, objetivo: 'Sacá las piedras para liberar al cachorro', donde: L.ruinas, tipo: 'usar', aviso: 'Levantar una piedra' },
      { id: 'golpe', nivel: 0, objetivo: 'Aprendé a pegar con Don Ramón', donde: L.ruinas, tipo: 'evento' },
      { id: 'esquive', nivel: 0, objetivo: 'Aprendé a esquivar y a bloquear', donde: L.ruinas, tipo: 'evento' },
      { id: 'oleada', nivel: 0, objetivo: 'Defendé al cachorro', donde: L.ruinas, tipo: 'evento' },
      { id: 'leyenda', nivel: 1, objetivo: 'Hablá con Don Ramón en la granja', get donde() { return HP.vivo ? HP.vivo.RAMON : { x: 84, z: -146 }; }, tipo: 'usar', aviso: 'Hablar con Don Ramón' },
      { id: 'piezas', nivel: 1, get objetivo() { return HP.historia.textoPiezas ? HP.historia.textoPiezas() : 'Buscá las piezas de la moto'; }, get donde() { return HP.historia.pieza ? HP.historia.pieza() : null; }, tipo: 'evento' },
      { id: 'taller', nivel: 1, objetivo: 'Llevá las piezas al taller Ruedas, en el pueblo', donde: { get x() { const m = V() && V().porId('moto'); return m ? m.x + 0.2 : 26.7; }, get z() { const m = V() && V().porId('moto'); return m ? m.z + 1.3 : -49.3; } }, tipo: 'usar', aviso: 'Arreglar la moto 🔧' },
      { id: 'cuervos', nivel: 1, objetivo: 'Averiguá qué quieren los motoqueros de la avenida', donde: { get x() { const c = HP.cuervos && HP.cuervos.caza && HP.cuervos.banda && HP.cuervos.banda.find((n) => n.estado !== 'caido'); return c ? c.x : -25; }, get z() { const c = HP.cuervos && HP.cuervos.caza && HP.cuervos.banda && HP.cuervos.banda.find((n) => n.estado !== 'caido'); return c ? c.z : -39.4; } }, tipo: 'evento' },
      { id: 'portal', nivel: 2, objetivo: 'Cruzá el portal 1, cerca de tu casa', donde: portal1, tipo: 'evento' },
      { id: 'canon1', nivel: 2, objetivo: 'Volvé al portal 1 y cerrá los tres focos', get donde() { return enCanon() ? null : portal1; }, tipo: 'evento' },
      { id: 'canon2', nivel: 3, objetivo: 'Volvé al portal 1 y vencé a El Bruto', get donde() { return enCanon() ? null : portal1; }, tipo: 'evento' },
      // ---------- acto 2: Los Cuervos ----------
      { id: 'carrera', nivel: 4, objetivo: 'Ganale la carrera a Mica, en la salida de la granja', get donde() { const c = HP.cuervos; return !c || !c.sEspera ? null : c.carrera ? c.PISTA.en(c.META) : { x: c.sEspera.x, z: c.sEspera.z }; }, tipo: 'evento' },
      { id: 'mina0', nivel: 5, objetivo: 'Cruzá el portal 2, en el bosque', get donde() { return portal(1); }, tipo: 'evento' },
      { id: 'mina1', nivel: 5, objetivo: 'Volvé al portal 2 y cerrá los tres focos', get donde() { return afuera(1); }, tipo: 'evento' },
      { id: 'mina2', nivel: 6, objetivo: 'Volvé al portal 2 y vencé al Rey Hongo', get donde() { return afuera(1); }, tipo: 'evento' },
      // ---------- acto 3: el santuario de los tigres ----------
      { id: 'rapto', nivel: 7, objetivo: 'Contale a Don Ramón lo de los cristales', get donde() { return HP.vivo ? HP.vivo.RAMON : { x: 84, z: -146 }; }, tipo: 'usar', aviso: 'Hablar con Don Ramón' },
      { id: 'rescate', nivel: 7, objetivo: '¡Rescatá a Brasa! Alcanzá al auto negro', get donde() { return HP.historia.rescate ? HP.historia.rescate() : null; }, tipo: 'evento' },
      { id: 'islas0', nivel: 8, objetivo: 'Cruzá el portal 3, al oeste', get donde() { return portal(2); }, tipo: 'evento' },
      { id: 'islas1', nivel: 8, objetivo: 'Volvé al portal 3 y cerrá los tres focos', get donde() { return afuera(2); }, tipo: 'evento' },
      { id: 'islas2', nivel: 9, objetivo: 'Volvé al portal 3 y vencé al Yeti del lago', get donde() { return afuera(2); }, tipo: 'evento' },
      // ---------- acto 4: la grieta grande ----------
      { id: 'noche0', nivel: 10, objetivo: 'Corré a la plaza de San Huellas', donde: { x: PLAZA.x, z: PLAZA.z - 7 }, tipo: 'llegar', radio: 9 },
      { id: 'noche', nivel: 10, objetivo: 'Defendé la fuente de la plaza', get donde() { return Math.hypot(jugador.pos.x - PLAZA.x, jugador.pos.z - PLAZA.z) > 32 ? PLAZA : null; }, tipo: 'evento' },
      { id: 'crater0', nivel: 11, objetivo: 'Cruzá el portal 4, montando a Brasa', get donde() { return portal(3); }, tipo: 'evento' },
      { id: 'crater1', nivel: 11, objetivo: 'Volvé al portal 4 y cerrá los tres focos', get donde() { return afuera(3); }, tipo: 'evento' },
      { id: 'dragon', nivel: 12, objetivo: 'Volvé al portal 4 y enfrentá al Dragón', get donde() { return afuera(3); }, tipo: 'evento' },
      { id: 'fin', nivel: null, objetivo: 'El rugido volvió al valle · explorá con Brasa', donde: null },
    ];
    const FIN = PASOS.length - 1, idx = (id) => PASOS.findIndex((p) => p.id === id);

    // ---------- estado guardado ----------
    const D = HP.guardado.datos, R = D.misiones.rugido;
    R.piezas = R.piezas || []; R.sellos = R.sellos || []; R.niveles = R.niveles || {};
    { const q = new URLSearchParams(location.search).get('paso'); if (q && idx(q) >= 0) { R.paso = idx(q); delete R.rep; delete R.cur; } } // ?paso=piezas empieza ahí (para probar)
    for (let i = D.inventario.length - 1; i >= 0; i--) if (!ITEMS[D.inventario[i]]) D.inventario.splice(i, 1); // cosas de la búsqueda del perro
    const estado = {
      get paso() { return R.paso; }, set paso(v) { R.paso = v; },
      items: D.inventario, huesos: D.huesos.valle,
      get pos() { return D.jugador; },
    };
    const guardar = () => HP.guardado.guardar();
    if (estado.pos && R.paso > 0 && !new URLSearchParams(location.search).has('x')) jugador.pos.set(estado.pos.x, M.alturaEn(estado.pos.x, estado.pos.z), estado.pos.z);
    // lo que el resto del juego le pregunta a la historia (historia.js le suma lo que pasa en cada paso)
    HP.historia = {
      desde: (id) => R.paso >= idx(id),
      disponible(id) { const h = HP.historia; return id === 'negro' ? false : id === 'camioneta' ? h.desde('piezas') : id === 'buggy' ? h.desde('carrera') : id === 'moto' ? h.desde('cuervos') : h.desde('leyenda'); },
      motivo(id) {
        if (id === 'camioneta') return 'Es la camioneta de Don Ramón. Primero hablá con él.';
        if (id === 'buggy') return 'Un buggy de carreras con candado. Quizás cuando cierres el primer sello…';
        if (id === 'moto') return 'La moto del abuelo de Don Ramón. Le faltan piezas: ' + R.piezas.length + ' de 4.';
        return 'Ahora no: hay algo más urgente.';
      },
      get paso() { return R.paso; }, get id() { return PASOS[R.paso].id; },
    };

    // ---------- mensajes en pantalla ----------
    let tMensaje = 0;
    // si está el cartel grande de una región, el mensaje espera a que se vaya (si no, se enciman)
    let pendiente = null;
    const hayCartel = () => { const c = $('cartel'); return c && c.classList.contains('visible'); };
    function mensaje(t) {
      if (hayCartel()) { pendiente = t; return; }
      pendiente = null; $('mensaje').textContent = t; $('mensaje').classList.add('visible'); tMensaje = 5;
    }
    function dar(id) { if (!estado.items.includes(id)) estado.items.push(id); pintarInventario(); HP.sonido && HP.sonido.objeto(); }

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
    if (HP.fusionar) HP.fusionar(geoHueso);
    const huesos = HUESOS.map(([x, z], i) => {
      // si cayó sobre un obstáculo, se corre un poco
      const p = new THREE.Vector3(x, 0, z); M.colisiones.resolver(p, 0.6, null);
      const h = geoHueso.clone(); h.position.set(p.x, M.alturaEn(p.x, p.z) + 0.6, p.z); escena.add(h);
      h.visible = !estado.huesos.includes(i);
      return { h, i, x: p.x, z: p.z };
    });

    // ---------- interacción (E o botón ✋) ----------
    let cercaDe = null;
    HP.puntos = HP.puntos || []; // { x, z, r, aviso, al(), activo(), extra: true }
    function usar() {
      if (!cercaDe) return;
      if (cercaDe.extra) return cercaDe.al();     // personajes, desafíos, misiones secundarias
      const p = PASOS[estado.paso];
      if (p && p.tipo === 'usar' && !(HP.cine && HP.cine.activa) && HP.historia.al(p.id) !== false) avanzar();
    }
    // E / ✋: manejando, baja del vehículo; si no, primero la misión y después subir a un vehículo
    function accion() {
      const V = HP.vehiculos;
      if (V && V.conduciendo) return cercaDe && cercaDe.manejando ? usar() : V.usar();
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
      if (HP.historia.alEntrar) HP.historia.alEntrar(); // (si estabas repitiendo un nivel y terminó, acá se vuelve a donde ibas)
      pintarObjetivo(); guardar();
    }
    function irA(id) { estado.paso = idx(id) - 1; avanzar(); } // para las pruebas
    function pintarObjetivo() {
      const p = PASOS[estado.paso];
      $('texto-objetivo').textContent = p.objetivo;
      columna.visible = !!p.donde;
    }

    // ---------- final de la misión ----------
    function final(niveles = [], titulo = 'Fin del acto 1 🐯', texto = '', nota = '') {
      $('final-titulo').textContent = titulo; $('final-texto').textContent = texto; $('final-nota').textContent = nota;
      $('final-niveles').innerHTML = niveles.map((t) => '<li>' + t + '</li>').join('');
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
      const B = M.SECTORES[1], Zm = V.zona;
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
        if (Zm) { const c = n.y < 0.85 ? Zm.roca : Zm.suelo; r = c >> 16; g = (c >> 8) & 255; b = c & 255; if (!M.dentro(wx, wz)) { r *= 0.45; g *= 0.45; b *= 0.45; } }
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
      // del otro lado de un portal, el mapa es el de esa zona
      const Za = M.zonaEn(jugador.pos.x, jugador.pos.z, 20);
      if (Za && !VISTAS[Za.id]) VISTAS[Za.id] = { x: Za.x, z: Za.z, mitad: 155, res: 220, titulo: Za.nombre, zona: Za };
      const clave = Za ? Za.id : vistaElegida || (enValle ? 'valle' : 'mundo');
      vista = VISTAS[clave];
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
      // lagos
      for (const L of M.LAGOS || []) { const [u, v] = aMapa(L.x, L.z, W), [u2] = aMapa(L.x + L.r * 0.92, L.z, W); x.fillStyle = 'rgba(70,140,190,.9)'; x.beginPath(); x.arc(u, v, Math.max(2, u2 - u), 0, 7); x.fill(); }
      // el pueblo: rutas, calles (gris oscuro), manzanas (gris claro) y edificios
      if (M.PUEBLO) {
        const rect = (r, c) => { const [a, b] = aMapa(r[0], r[1], W), [c2, d] = aMapa(r[2], r[3], W); x.fillStyle = c; x.fillRect(a, b, c2 - a, d - b); };
        x.strokeStyle = 'rgba(70,72,78,.95)'; x.lineCap = 'round'; x.lineWidth = Math.max(2, M.PUEBLO.anchoRuta / (2 * vista.mitad) * W);
        for (const ruta of M.PUEBLO.rutas) { x.beginPath(); ruta.forEach(([wx, wz], i) => { const [u, v] = aMapa(wx, wz, W); i ? x.lineTo(u, v) : x.moveTo(u, v); }); x.stroke(); }
        for (const m of M.PUEBLO.manzanas) rect(m, 'rgba(200,196,186,.9)');
        for (const c of M.PUEBLO.calles) rect(c.r, 'rgba(70,72,78,.95)');
        rect(M.PUEBLO.plaza, 'rgba(176,103,63,.85)');
        if (HP.pueblo) for (const e of HP.pueblo.edificios) rect([e.x0, e.z0, e.x1, e.z1], e.interior ? 'rgba(150,70,40,.95)' : 'rgba(95,80,70,.95)');
      }
            // regiones sin descubrir: una flecha en el borde, hacia donde quedan
      const R = HP.REGIONES || [], desc = HP.guardado.datos.regiones.descubiertas;
      for (const r of vista.zona ? [] : R.filter((q) => !desc.includes(q.id)).slice(0, 1)) { // solo la próxima por descubrir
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
      $('cuenta-regiones').textContent = vista.zona ? '🌀 grieta abierta · 🚪 portal de vuelta' : 'Regiones: ' + reg + ' de ' + (HP.REGIONES ? HP.REGIONES.length : 1) + ' · tocá el mapa para ' + (vista === VISTAS.valle ? 'ver el mundo' : 'ver el valle');
      for (const hu of huesos) if (hu.h.visible) { const [u, v] = aMapa(hu.x, hu.z, W); x.fillStyle = '#f4ecd8'; x.beginPath(); x.arc(u, v, 2.5, 0, 7); x.fill(); }
      const p = PASOS[estado.paso];
      if (p.donde) { const [u, v] = aMapa(p.donde.x, p.donde.z, W); x.font = '20px system-ui'; x.fillText('⭐', u, v + 7); }
      if (HP.vehiculos) for (const ve of HP.vehiculos.lista) if (ve !== HP.vehiculos.conduciendo) { const [u, v] = aMapa(ve.x, ve.z, W); x.font = '16px system-ui'; if (!ve.casa) x.fillText(ve.moto ? '🏍️' : ve.tipo === 'buggy' ? '🏎️' : '🛻', u, v + 6); }
      if (HP.marcasMapa) for (const mk of HP.marcasMapa()) { const [u, v] = aMapa(mk.x, mk.z, W); x.font = '15px system-ui'; x.fillText(mk.icono, u, v + 5); }
      x.font = '600 13px system-ui, sans-serif'; x.textAlign = 'center';
      // nombres de zona: arriba del punto y con fondo, así no tapan la estrella, la flecha ni los íconos
      for (const s of etiquetas) {
        const [u, v0] = aMapa(s.x, s.z, W), v = v0 - 18, w = x.measureText(s.nombre).width + 10;
        x.fillStyle = 'rgba(20,24,30,.5)'; x.beginPath(); if (x.roundRect) x.roundRect(u - w / 2, v - 12, w, 17, 8); else x.rect(u - w / 2, v - 12, w, 17); x.fill();
        x.fillStyle = '#fff'; x.fillText(s.nombre, u, v);
      }
      if (HP.gps && HP.gps.ruta && HP.gps.ruta.length > 1) { x.strokeStyle = 'rgba(76,200,255,.95)'; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath(); HP.gps.ruta.forEach(([wx, wz], i) => { const [a, b] = aMapa(wx, wz, W); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke(); }
      const [u, v] = aMapa(jugador.pos.x, jugador.pos.z, W);
      x.save(); x.translate(u, v); x.rotate(-jugador.rumbo + Math.PI); x.fillStyle = '#ff4a3d'; x.strokeStyle = '#fff'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(0, -9); x.lineTo(6, 7); x.lineTo(0, 3); x.lineTo(-6, 7); x.closePath(); x.fill(); x.stroke(); x.restore();
    }

    pintarObjetivo(); pintarInventario();
    const LIBRE = idx('carrera'); // desde acá se abren los pedidos y desafíos del valle
    let textoAntes = '';

    // ---------- cada cuadro ----------
    let tGuardar = 5;
    function actualizar(dt, t) {
      const p = PASOS[estado.paso], donde = p.donde, txt = p.objetivo;
      if (txt !== textoAntes) { textoAntes = txt; $('texto-objetivo').textContent = txt; } columna.visible = !!donde && !(HP.cine && HP.cine.activa);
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
      if (donde) {
        columna.position.set(donde.x, M.alturaEn(donde.x, donde.z) + 30, donde.z);
        columna.material.opacity = (0.16 + Math.sin(t * 3) * 0.06) * Math.max(0, Math.min(1, (Math.hypot(donde.x - jugador.pos.x, donde.z - jugador.pos.z) - 9) / 14)); // de cerca se apaga: encandilaba
        const dx = donde.x - jugador.pos.x, dz = donde.z - jugador.pos.z, d = Math.hypot(dx, dz);
        // dirección del objetivo vista desde la cámara (0 = adelante, positivo = a la derecha)
        const cy = Math.cos(camaraTP.yaw), sy = Math.sin(camaraTP.yaw);
        $('flecha').style.transform = `rotate(${Math.atan2(dx * cy - dz * sy, -dx * sy - dz * cy)}rad)`;
        $('objetivo').querySelector('em').textContent = Math.round(d) + ' m';
        if (p.tipo === 'usar' && d < 2.6) cercaDe = p;
        if (p.tipo === 'llegar' && d < (p.radio || 5) && HP.historia.al(p.id) !== false) avanzar();
      } else $('objetivo').querySelector('em').textContent = '';
      $('flecha').hidden = !donde;
      // otros puntos para usar (Don Ramón, desafíos, misiones secundarias): el de la historia va primero
      const alVolante = HP.vehiculos && HP.vehiculos.conduciendo; // manejando solo sirven los puntos pensados para eso, y despacio
      if (!cercaDe && !(alVolante && Math.abs(alVolante.v) > 3)) {
        let dMin = Infinity;
        for (const q of HP.puntos) {
          if (alVolante && !q.manejando) continue;
          if (q.activo && !q.activo()) continue;
          const d = Math.hypot(jugador.pos.x - q.x, jugador.pos.z - q.z);
          if (d < (q.r || 2.6) && d < dMin) { dMin = d; cercaDe = q; }
        }
      }
      $('aviso').hidden = !cercaDe; $('b-accion').hidden = !cercaDe;
      if (cercaDe) $('aviso').textContent = (HP.esTactil ? '✋ ' : 'E · ') + (typeof cercaDe.aviso === 'function' ? cercaDe.aviso() : cercaDe.aviso);
      if (tMensaje > 0 && (tMensaje -= dt) <= 0) $('mensaje').classList.remove('visible');
      if (pendiente && !hayCartel()) mensaje(pendiente);
      if (hayCartel() && $('mensaje').classList.contains('visible') && tMensaje > 0) { pendiente = $('mensaje').textContent; tMensaje = 0; $('mensaje').classList.remove('visible'); }
      if (!$('panel-mapa').hidden && (Math.floor(t * 4) % 2 === 0)) pintarMapa();
      if ((tGuardar -= dt) <= 0) { tGuardar = 5; guardar(); }
    }
    return { actualizar, estado, PASOS, FIN, LIBRE, PLAZA, idx, pintarObjetivo, usar, guardar, mensaje, dar, avanzar, irA, final, get terminada() { return estado.paso >= LIBRE; }, get completa() { return estado.paso >= FIN; } };
  };
})();
