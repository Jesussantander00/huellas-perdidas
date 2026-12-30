// ============================================================
// Mundo abierto · misiones, pistas, coleccionables, inventario, mapa y guardado
// ============================================================
// La historia: "Huellas en el valle". Tu perro no está en su casita: seguís
// sus huellas por el bosque y la granja y con el catalejo ves un auto negro en
// el campamento. Llegás tarde: se lo llevó. Con la camioneta de la granja
// cruzás el Paso de la Montaña, lo alcanzás en el Cañón del desierto y lo
// rescatás de la jaula. Después, exploración libre (y el buggy). Además hay 12
// huesos escondidos por el valle. El progreso se guarda en guardado.js.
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
      marcas: { icono: '🛞', nombre: 'Marcas de ruedas', texto: 'De un auto negro que salió del campamento hacia el este.' },
      huevos: { icono: '🥚', nombre: 'Huevos de Don Ramón', texto: 'Una docena, por devolverle las gallinas al gallinero.' },
      perro: { icono: '🐕', nombre: 'Tu perro', texto: 'Rescatado de la jaula del auto negro. Ahora te acompaña a todos lados.' },
      medalla: { icono: '🏅', nombre: 'Medalla del buen vecino', texto: 'Te la dio Tomás por encontrarle tres cosas perdidas.' },
      chapita: { icono: '🏷️', nombre: 'Chapita con tu teléfono', texto: 'Te la dio el Dr. Martín por pegar los carteles. Va en el collar de tu perro.' },
      propina: { icono: '🪙', nombre: 'Propina de Don Pepe', texto: 'Por hacer los tres repartos del almacén a tiempo.' },
      patente: { icono: '🔖', nombre: 'Patente del auto negro', texto: 'HP 482 SH. Lo seguiste hasta el Taller Mecánico Ruedas.' },
      cristal: { icono: '💎', nombre: 'Cristal gris', texto: 'Lo llevaban Los Cuervos. Está frío y atrae a los monstruos.' },
      guantes: { icono: '🧤', nombre: 'Guantes de Mica', texto: 'Te los dio por ganarle la carrera del paso.' },
      nota: { icono: '📝', nombre: 'Nota de Don Ramón', texto: 'Te presta la camioneta: el auto negro fue hacia el paso.' },
    };
    // la camioneta de la granja (para la nota del parabrisas): un punto junto a la puerta del conductor
    const V = () => HP.vehiculos, cam = () => V() && V().porId('camioneta'), negro = () => V() && V().porId('negro');
    const junto = (fv, lado = 2) => ({ get x() { const v = fv(); return v ? v.x + Math.cos(v.h) * lado : 0; }, get z() { const v = fv(); return v ? v.z - Math.sin(v.h) * lado : 0; } });
    const PASO_MONTANA = { x: 330, z: -176 }, ENTRADA_CANON = { x: 575, z: -221 };
    const PASOS = [
      { objetivo: 'Revisá la casita del perro, junto a la casa', donde: L.casitaPerro, tipo: 'usar', aviso: 'Revisar la casita',
        al: () => { dar('plato'); mensaje('La casita está vacía y el plato, lleno. Hay huellas que van hacia el bosque.'); } },
      { objetivo: 'Seguí las huellas hasta el bosque', donde: COLLAR, tipo: 'usar', aviso: 'Recoger el collar', huellas: 0,
        al: () => { dar('collar'); mensaje('¡Es su collar! Las huellas siguen hacia la granja.'); } },
      { objetivo: 'Buscá en la granja', donde: PELOTA, tipo: 'usar', aviso: 'Recoger la pelota', huellas: 1,
        al: () => { dar('pelota'); mensaje('Su pelota… Desde el mirador de la colina se ve todo el valle.'); } },
      { objetivo: 'Subí al mirador de la colina y mirá por el catalejo', donde: L.catalejo, tipo: 'usar', aviso: 'Mirar por el catalejo',
        al: () => { mirarCatalejo(); mensaje('Junto a la carpa del oeste hay un auto negro… y se oye ladrar. ¡Es él!'); } },
      { objetivo: 'Corré al campamento abandonado, al oeste', donde: L.campamento, tipo: 'llegar', radio: 9,
        al: () => { dar('marcas'); mensaje('Llegaste tarde: el auto negro se lo llevó. Las marcas de las ruedas van hacia el este, por la granja.'); } },
      { objetivo: 'Volvé a la granja: hay una nota en la camioneta', donde: junto(cam), tipo: 'usar', aviso: 'Leer la nota del parabrisas', neumaticos: true,
        al: () => { dar('nota'); mensaje('«Vi pasar un auto negro hacia el paso de la montaña. Llevate la camioneta, las llaves están puestas. — Don Ramón»'); } },
      { objetivo: 'Subí a la camioneta', donde: junto(cam, 1.4), tipo: 'evento', neumaticos: true },
      { objetivo: 'Seguí las marcas por la carretera hasta el Paso de la Montaña', donde: PASO_MONTANA, tipo: 'llegar', radio: 22, neumaticos: true,
        al: () => mensaje('Desde el paso se ve el desierto. Las marcas bajan hacia el cañón.') },
      { objetivo: 'Bajá al Cañón del desierto', donde: ENTRADA_CANON, tipo: 'llegar', radio: 30, neumaticos: true,
        al: () => empezarPersecucion() },
      { objetivo: '¡Alcanzá al auto negro!', donde: junto(negro, 0), tipo: 'evento', persecucion: true },
      { objetivo: 'Rescatá a tu perro de la jaula', donde: { get x() { const v = negro(); return v ? v.x - Math.sin(v.h) * 3 : 0; }, get z() { const v = negro(); return v ? v.z - Math.cos(v.h) * 3 : 0; } }, tipo: 'usar', aviso: 'Abrir la jaula',
        al: () => rescatar() },
      { objetivo: 'Explorá el mundo con tu perro', donde: null },
    ];
    const FIN = PASOS.length - 1;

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
    // partidas de antes de la historia larga: si el perro ya te seguía, la historia está terminada
    if (estado.perro && estado.paso < FIN) estado.paso = FIN;
    if (estado.perro) perro.estado = 'sigue';
    if (estado.pos && !new URLSearchParams(location.search).has('x')) {
      jugador.pos.set(estado.pos.x, M.alturaEn(estado.pos.x, estado.pos.z), estado.pos.z);
      if (estado.perro) perro.pos.set(estado.pos.x + 2, M.alturaEn(estado.pos.x + 2, estado.pos.z), estado.pos.z);
    }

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

    // ---------- marcas de ruedas del auto negro: por la carretera, de la granja al cañón ----------
    const MARCAS = (() => {
      const c = document.createElement('canvas'); c.width = 16; c.height = 64; const x = c.getContext('2d');
      x.fillStyle = 'rgba(45,35,28,0.55)'; for (let k = 0; k < 64; k += 8) x.fillRect(2, k, 12, 5); // dibujo de los tacos
      const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping;
      const geo = new THREE.PlaneGeometry(0.32, 1.6); geo.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 });
      const C = M.CARRETERA, pts = [];
      for (let i = 0; i < C.length - 1; i++) {
        const a = C[i], b = C[i + 1], L2 = Math.hypot(b.x - a.x, b.z - a.z), g = Math.atan2(b.x - a.x, b.z - a.z);
        for (let s = 0; s < L2; s += 1.6) for (const lado of [-0.8, 0.8]) {
          const t2 = s / L2, x = a.x + (b.x - a.x) * t2 + Math.cos(g) * (lado + 1.2), z = a.z + (b.z - a.z) * t2 - Math.sin(g) * (lado + 1.2);
          pts.push([x, z, g]);
        }
      }
      const im = new THREE.InstancedMesh(geo, mat, pts.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      pts.forEach(([x, z, g], i) => { e.set(0, g, 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, M.alturaEn(x, z) + 0.05, z), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m4); });
      im.frustumCulled = false; im.visible = false; im.renderOrder = 1; escena.add(im);
      return im;
    })();

    // ---------- la historia con el auto negro ----------
    // pasos 0-2: escondido. Pasos 3-4: estacionado en el campamento, con el perro en la jaula; al acercarte se va.
    // pasos 5-8: escondido. Paso 9: persecución en el cañón. Paso 10: parado, se abre la jaula.
    const CAMINO_P = M.CAMINO.map(([x, z]) => ({ x, z }));
    let historiaLista = false, huida = null, huidaHecha = false, alcance = 0;
    function prepararHistoria() {
      const N = negro(); if (!N) return;
      historiaLista = true;
      const p = estado.paso;
      if (p <= 2 || (p >= 5 && p <= 8)) V().ocultar(N, true);
      else if (p <= 4) V().poner(N, -136, -103, 2.68);
      else if (p === 9) empezarPersecucion(true);
      // historia terminada: el auto negro queda donde lo alcanzaste (en partidas viejas, ni aparece)
      else if (p >= 10 && (!D.vehiculos || !D.vehiculos.negro || D.vehiculos.negro.oculto)) V().ocultar(N, p >= FIN);
      // el perro: en la jaula del auto negro hasta que lo rescatás
      if (!estado.perro) perro.montar(N.cuerpo, N.asientos.perro.pos, 'Idle_2_HeadLow');
    }
    function actualizarHistoria(dt) {
      if (!historiaLista) prepararHistoria();
      const N = negro(); if (!N) return;
      const p = estado.paso;
      // el auto negro aparece en el campamento recién cuando toca mirar por el catalejo
      if ((p === 3 || p === 4) && N.oculto && !huidaHecha) { V().ocultar(N, false); V().poner(N, -136, -103, 2.68); }
      // huida del campamento: arranca cuando te acercás y desaparece cuando se alejó
      if ((p === 3 || p === 4) && !huida && !N.oculto && Math.hypot(jugador.pos.x - N.x, jugador.pos.z - N.z) < (p === 4 ? 60 : 35)) {
        huidaHecha = true;
        huida = { t: 0 };
        const desde = CAMINO_P.length - 1, ruta = CAMINO_P.slice(0, desde + 1).reverse();
        V().manejarPor(N, ruta, 17);
        mensaje(p === 4 ? '¡El auto negro arranca! ¡Se lleva a tu perro!' : 'Un auto negro arranca a toda velocidad…');
        HP.sonido && HP.sonido.ladrido(3, 30);
      }
      if (huida) {
        huida.t += dt;
        if (huida.t > 14 || Math.hypot(jugador.pos.x - N.x, jugador.pos.z - N.z) > 140) { V().ocultar(N, true); huida = null; }
      }
      // persecución: se escapa por el cañón, pero no tanto como para perderlo
      if (p === 9 && N.ai) {
        const qN = M.carretera(N.x, N.z), qJ = M.carretera(jugador.pos.x, jugador.pos.z);
        const gap = qN && qJ ? qN.s - qJ.s : 50, d = Math.hypot(jugador.pos.x - N.x, jugador.pos.z - N.z);
        const enAuto = !!V().conduciendo;
        N.ai.vObj = !enAuto ? (gap > 50 ? 0 : 14) : gap > 110 ? 6 : gap > 70 ? 14 : gap > 35 ? 20 : 24;
        if (d < 16) alcance += dt / 4; else alcance = Math.max(0, alcance - dt / 10);
        if (alcance >= 1 || N.ai.llego) {
          const atrapado = alcance >= 1;
          N.ai = null; alcance = 1;
          mensaje(atrapado ? '¡Lo alcanzaste! El auto negro frena y el conductor sale corriendo por el cañón.' : 'El auto negro se quedó sin camino. ¡Ahora!');
          avanzar();
        }
      }
    }
    function empezarPersecucion(alCargar) {
      const N = negro(), C = M.CARRETERA;
      const q = M.carretera(jugador.pos.x, jugador.pos.z), s0 = (q ? q.s : C.find((c) => c.x > 575).s) + 70;
      let k = C.findIndex((c) => c.s >= s0); if (k < 0) k = C.length - 20;
      const a = C[k], b = C[Math.min(C.length - 1, k + 1)];
      V().ocultar(N, false); V().poner(N, a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z));
      V().manejarPor(N, C, 18); N.v = 15; alcance = 0;
      if (!alCargar) { mensaje('¡Ahí está el auto negro! Tu perro va en la jaula. ¡Alcanzalo!'); HP.sonido && HP.sonido.ladrido(3, 40); }
    }
    function rescatar() {
      const N = negro();
      const x = N.x - Math.sin(N.h) * 3.5, z = N.z - Math.cos(N.h) * 3.5;
      perro.bajar(x, z); perro.encontrar(); estado.perro = true;
      dar('perro'); mensaje('¡Lo rescataste! Tu perro salta de la jaula y te llena de lengüetazos.');
      if (HP.cine) {
        const y = M.alturaEn(x, z), dx = jugador.pos.x - x, dz = jugador.pos.z - z, L = Math.hypot(dx, dz) || 1, sx = -dz / L, sz = dx / L;
        HP.cine.reproducir({ tomas: [
          { de: [x + sx * 3.2, y + 0.9, z + sz * 3.2], a: [x + sx * 2.4 + dx / L * 0.8, y + 1.2, z + sz * 2.4 + dz / L * 0.8], mira: [x, y + 0.5, z], mira2: [(x + jugador.pos.x) / 2, y + 0.8, (z + jugador.pos.z) / 2], seg: 3.6 },
        ], lineas: [['Vos', '¡Ahí estás! Ya está, ya pasó… nos vamos a casa.', 3.4]], alTerminar: () => final() });
      } else setTimeout(() => final(), 2200);
    }
    // lo que los vehículos le preguntan a la historia
    HP.historia = {
      disponible(id) { return id === 'camioneta' ? estado.paso >= 6 : id === 'buggy' ? estado.paso >= FIN : id !== 'negro'; },
      motivo(id) {
        if (id === 'camioneta') return 'Es la camioneta de Don Ramón, el granjero. No es tuya… por ahora.';
        if (id === 'buggy') return 'Un buggy de carreras con candado. Quizás cuando encuentres a tu perro…';
        return 'Es el auto del que se llevó a tu perro.';
      },
      alSubir(v) { if (v.id === 'camioneta' && estado.paso === 6) avanzar(); },
      get paso() { return estado.paso; },
    };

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
      if (p && p.tipo === 'usar') { p.al(); avanzar(); }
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
      pintarObjetivo(); guardar();
    }
    function pintarObjetivo() {
      const p = PASOS[estado.paso];
      $('texto-objetivo').textContent = p.objetivo;
      RASTROS.forEach((r, i) => { r.visible = p.huellas === i; });
      MARCAS.visible = !!p.neumaticos;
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
      if (estado.perro || perro.estado !== 'perdido') { const [u, v] = aMapa(perro.pos.x, perro.pos.z, W); x.font = '16px system-ui'; x.fillText('🐕', u, v + 6); }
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
    let tInicio = estado.paso === 0 ? 1.5 : -1; // segundos de juego antes del primer aviso

    // ---------- cada cuadro ----------
    let tGuardar = 5;
    function actualizar(dt, t) {
      const p = PASOS[estado.paso];
      if (tInicio > 0 && (tInicio -= dt) <= 0) mensaje('Tu perro no volvió anoche. Empezá por su casita, al lado de la casa. Tomás, el vecino, quizás vio algo.');
      // huesos: giran y se juntan al pasar cerca
      for (const hu of huesos) {
        if (!hu.h.visible) continue;
        hu.h.rotation.y = t * 1.6 + hu.i; hu.h.position.y = M.alturaEn(hu.x, hu.z) + 0.6 + Math.sin(t * 2 + hu.i) * 0.12;
        if (Math.hypot(jugador.pos.x - hu.x, jugador.pos.z - hu.z) < 1.3 && Math.abs(jugador.pos.y + 0.6 - hu.h.position.y) < 1.6) {
          hu.h.visible = false; estado.huesos.push(hu.i); pintarInventario(); guardar(); HP.sonido && HP.sonido.hueso();
          mensaje(estado.huesos.length === HUESOS.length ? '¡Encontraste los 12 huesos del valle!' : 'Hueso ' + estado.huesos.length + ' de ' + HUESOS.length);
        }
      }
      actualizarHistoria(dt);
      // objetivo: columna de luz, flecha y distancia
      cercaDe = null;
      if (p.donde) {
        columna.position.set(p.donde.x, M.alturaEn(p.donde.x, p.donde.z) + 30, p.donde.z);
        columna.material.opacity = 0.16 + Math.sin(t * 3) * 0.06;
        const dx = p.donde.x - jugador.pos.x, dz = p.donde.z - jugador.pos.z, d = Math.hypot(dx, dz);
        // dirección del objetivo vista desde la cámara (0 = adelante, positivo = a la derecha)
        const cy = Math.cos(camaraTP.yaw), sy = Math.sin(camaraTP.yaw);
        $('flecha').style.transform = `rotate(${Math.atan2(dx * cy - dz * sy, -dx * sy - dz * cy)}rad)`;
        $('objetivo').querySelector('em').textContent = Math.round(d) + ' m' + (p.persecucion ? ' · alcance ' + Math.round(alcance * 100) + ' %' : '');
        if (p.tipo === 'usar' && d < 2.6) cercaDe = p;
        if (p.tipo === 'llegar' && d < (p.radio || 5)) { p.al(); avanzar(); }
      } else $('objetivo').querySelector('em').textContent = '';
      $('flecha').hidden = !p.donde;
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
    return { actualizar, estado, PASOS, FIN, usar, guardar, mensaje, dar, get terminada() { return estado.paso >= FIN; } };
  };
})();
