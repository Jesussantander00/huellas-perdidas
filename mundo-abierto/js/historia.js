// ============================================================
// Mundo abierto · la historia: prólogo y acto 1 (los actos 2, 3 y 4 están en historia-2.js)
// ============================================================
// Los pasos (PASOS) y la pantalla están en misiones.js; acá está lo que pasa en cada uno:
// · Nivel 0, la tormenta: el rayo, las ruinas, Brasa atrapado, Don Ramón y los primeros golpes.
// · Nivel 1, la moto del abuelo: la leyenda, las cuatro piezas, el taller y Los Cuervos (cuervos.js).
// · Nivel 2, Cañón de las Trampas I: los tres focos, con trampas tranquilas.
// · Nivel 3, Cañón de las Trampas II: el templo cambia, tres sellos, El Bruto y el Rugido.
// Cada nivel anota tiempo y caídas (3 estrellas sin caerte) y queda la mejor vez. Se guarda en D.misiones.rugido.
(function () {
  const HP = (window.HP = window.HP || {});

  HP.crearHistoria = function (escena, jugador, { misiones, combate, tigre, grietas, vivo, telefono, cine, clima, cuervos, camaraTP, vehiculos }) {
    const M = HP.mundo, L = HP.lugares, D = HP.guardado.datos, R = D.misiones.rugido, H = HP.historia, P = misiones.PASOS, V3 = THREE.Vector3;
    const id = () => P[R.paso].id, tactil = HP.esTactil, p = jugador.pos, J = combate.J;
    const RU = L.ruinas, CACHORRO = { x: RU.x, z: RU.z }, TAJO = { x: RU.x - 7, z: RU.z - 5 }, FAROL = { x: RU.x + 0.5, z: RU.z + 5.5 };
    const yEn = (x, z) => M.alturaEn(x, z), son = (n, ...a) => HP.sonido && HP.sonido[n] && HP.sonido[n](...a);
    const decir = (q, t, s = 6) => vivo.decir(q, t, s);
    // quien ya jugaba antes de esta historia no pierde el rugido
    if (tigre.datos.rugido === undefined) tigre.datos.rugido = R.paso === 0 && !!(D.combate && D.combate.derrotados) || H.desde('carrera');

    // cosas que pasan un rato después (con el reloj del juego)
    const cola = []; const luego = (s, fn) => cola.push({ s, fn });

    // ---------- el rayo ----------
    const rayo = new THREE.Group(); rayo.visible = false; escena.add(rayo);
    {
      const mat = new THREE.MeshBasicMaterial({ color: 0xe6deff, fog: false }), geo = new THREE.CylinderGeometry(1, 1, 1, 5), arriba = new V3(0, 1, 0);
      let a = new V3(0, 0, 0);
      for (let i = 1; i <= 13; i++) {
        const b = new V3(Math.sin(i * 2.7) * (3 + i * 0.5), i * 10, Math.cos(i * 1.9) * (3 + i * 0.4)), m = new THREE.Mesh(geo, mat), d = b.clone().sub(a), l = d.length();
        m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(arriba, d.divideScalar(l)); m.scale.set(0.34, l * 1.02, 0.34); m.frustumCulled = false; rayo.add(m); a = b;
      }
    }
    let tRayo = 0;
    function caerRayo(x, z) { rayo.position.set(x, yEn(x, z), z); tRayo = 0.7; clima.rayo(); }

    // ---------- lo que hay en las ruinas ----------
    const tajo = HP.rajaduras.crear(0x9a6bff, 5.5); tajo.g.position.set(TAJO.x, yEn(TAJO.x, TAJO.z), TAJO.z); tajo.g.visible = false; escena.add(tajo.g);
    let kTajo = 0;
    const matP = HP.vestirPiedra(new THREE.MeshStandardMaterial({ flatShading: true }), { tono: 0x8b8274, musgo: 0.5, grano: 0.6, relieve: 1.2, movil: 1 }), geoP = new THREE.DodecahedronGeometry(0.55, 0);
    const piedras = [[0.5, 0.05, 0.74], [-0.42, 0.42, 0.7], [0.32, 0.72, 0.56]].map(([dx, dz, t], i) => {
      const m = new THREE.Mesh(geoP, matP); m.scale.set(t, t * 0.8, t); m.rotation.set(i, i * 2, i); m.castShadow = m.receiveShadow = true; m.visible = false;
      m.userData = { x: CACHORRO.x + dx, z: CACHORRO.z + dz, dx, dz, t: -1 }; m.position.set(m.userData.x, yEn(m.userData.x, m.userData.z) + 0.2, m.userData.z); escena.add(m); return m;
    });
    // el farol de Don Ramón y el sueño de Brasa
    const texLuz = combate.texBrillo, farol = new THREE.Group();
    {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.26, 8), new THREE.MeshBasicMaterial({ color: 0xffd98a })), t = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 8), new THREE.MeshStandardMaterial({ color: 0x2c2a28, roughness: 0.6 }));
      t.position.y = 0.19; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texLuz, color: 0xffb050, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.45 })); s.scale.set(2, 2, 1);
      farol.add(f, t, s); farol.position.set(0.42, 0.85, 0.25); farol.visible = false; vivo.ramon.g.add(farol);
    }
    const zzz = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.font = '46px system-ui'; x.textAlign = 'center'; x.fillText('💤', 32, 48); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); s.scale.set(0.5, 0.5, 1); s.visible = false; escena.add(s); return s; })();
    let duerme = false;

    // ---------- escenas de charla ----------
    function charla(a, lineas, alTerminar) {
      const y = yEn(a.x, a.z), dx = a.x - p.x, dz = a.z - p.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, sx = -uz, sz = ux;
      const total = lineas.reduce((s, q) => s + (q[2] || Math.max(2.2, q[1].length / 16)), 0);
      cine.reproducir({ tomas: [
        { de: [p.x - ux * 2.3 + sx * 1.5, p.y + 1.85, p.z - uz * 2.3 + sz * 1.5], a: [p.x - ux * 1.9 + sx * 1.3, p.y + 1.75, p.z - uz * 1.9 + sz * 1.3], mira: [(a.x * 2 + p.x) / 3, y + 1.3, (a.z * 2 + p.z) / 3], seg: total * 0.55 },
        { de: [a.x + ux * 0.9 - sx * 1.6, y + 1.75, a.z + uz * 0.9 - sz * 1.6], a: [a.x + ux * 0.6 - sx * 1.4, y + 1.65, a.z + uz * 0.6 - sz * 1.4], mira: [(p.x * 2 + a.x) / 3, p.y + 1.2, (p.z * 2 + a.z) / 3], seg: total * 0.45 },
      ], lineas, alTerminar });
      if (jugador.gesto) jugador.gesto('asentir', 1.8);
    }

    // ---------- monstruos de la historia ----------
    let lista = [];
    const vencidos = () => lista.length > 0 && lista.every((e) => e.quitado && e.vida <= 0);
    const seFueron = () => !lista.length || lista.every((e) => e.quitado);
    function salenDe(x, z, tipos, op = {}, hacia = p) {
      const d = Math.hypot(hacia.x - x, hacia.z - z) || 1, ux = (hacia.x - x) / d, uz = (hacia.z - z) / d;
      return tipos.map((tipo, i) => {
        const k = (i - (tipos.length - 1) / 2) * 1.9, e = combate.crearEnemigo(tipo, x + ux * 3 - uz * k, z + uz * 3 + ux * k, { oleada: true, T: Object.assign({ detecta: 40 }, op) });
        HP.rajaduras.salir(e, x, z, 0.3 + i * 0.6); return e;
      });
    }
    function limpiar() { for (const e of lista) if (!e.quitado) combate.quitar(e); lista = []; }

    // =====================================================================
    // nivel 1: las cuatro piezas de la moto
    // =====================================================================
    const libreCerca = (x, z) => { const v = new V3(x, 0, z); M.colisiones.resolver(v, 0.9, null); return { x: v.x, z: v.z }; };
    const PIEZAS = [
      { id: 'bujia', nombre: 'la bujía', donde: 'junto al granero', guardias: null, ...libreCerca(L.granero.puerta.x, L.granero.puerta.z) },
      { id: 'cadena', nombre: 'la cadena', donde: 'en el bosque', guardias: ['parasito', 'zombi'], ...libreCerca(133, -40) },
      { id: 'faro', nombre: 'el faro', donde: 'al pie del mirador', guardias: null, ...libreCerca(L.catalejo.x + 6, L.catalejo.z + 5) },
      { id: 'rueda', nombre: 'la rueda', donde: 'en el campamento del oeste', guardias: ['zombi', 'zombi'], ...libreCerca(L.campamento.x + 6, L.campamento.z + 5) },
    ];
    const cromo = new THREE.MeshStandardMaterial({ color: 0xc4c9ce, roughness: 0.3, metalness: 0.7 }), goma = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.9 }), loza = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.4 }), vidrio = new THREE.MeshStandardMaterial({ color: 0xfff2c4, emissive: 0xffd98a, emissiveIntensity: 0.6, roughness: 0.2 });
    const FORMA = {
      bujia(g) { pon(g, new THREE.CylinderGeometry(0.08, 0.08, 0.3, 10), loza, 0, 0.2); pon(g, new THREE.CylinderGeometry(0.13, 0.13, 0.12, 6), cromo, 0, 0); pon(g, new THREE.CylinderGeometry(0.06, 0.06, 0.2, 8), cromo, 0, -0.14); },
      cadena(g) { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, m = pon(g, new THREE.TorusGeometry(0.07, 0.025, 5, 8), cromo, Math.cos(a) * 0.3, Math.sin(a) * 0.22); m.rotation.set(i % 2 ? 1.2 : 0, 0, a); } },
      faro(g) { const c = pon(g, new THREE.SphereGeometry(0.22, 16, 10, 0, 6.283, 0, 1.7), cromo, 0, 0); c.rotation.x = -Math.PI / 2; const v = pon(g, new THREE.CircleGeometry(0.21, 20), vidrio, 0, 0); v.position.z = 0.03; },
      rueda(g) { pon(g, new THREE.TorusGeometry(0.34, 0.08, 10, 26), goma, 0, 0); pon(g, new THREE.TorusGeometry(0.26, 0.025, 6, 24), cromo, 0, 0); for (let i = 0; i < 5; i++) { const r = pon(g, new THREE.CylinderGeometry(0.012, 0.012, 0.52, 5), cromo, 0, 0); r.rotation.z = i * 0.628; } },
    };
    function pon(g, geo, mat, x, y) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, 0); m.castShadow = true; g.add(m); return m; }
    const geoAro = new THREE.RingGeometry(0.75, 0.95, 32); geoAro.rotateX(-Math.PI / 2);
    for (const q of PIEZAS) {
      q.g = new THREE.Group(); q.y = yEn(q.x, q.z); q.g.position.set(q.x, q.y, q.z); q.forma = new THREE.Group(); FORMA[q.id](q.forma); q.forma.scale.setScalar(1.3); q.g.add(q.forma);
      q.aro = new THREE.Mesh(geoAro, new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide })); q.aro.position.y = 0.06; q.g.add(q.aro);
      q.g.visible = false; escena.add(q.g); q.lista = [];
    }
    const faltan = () => PIEZAS.filter((q) => !R.piezas.includes(q.id));
    H.pieza = () => faltan().reduce((a, b) => (!a || Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a), null);
    H.textoPiezas = () => { const q = H.pieza(); return 'Buscá las piezas de la moto · ' + R.piezas.length + '/4' + (q ? ' · ' + q.nombre + ', ' + q.donde : ''); };
    function actualizarPiezas(dt, t) {
      for (const q of PIEZAS) {
        const falta = !R.piezas.includes(q.id); q.g.visible = falta; if (!falta) continue;
        q.forma.position.y = 0.85 + Math.sin(t * 2 + q.x) * 0.1; q.forma.rotation.y = t * 1.2; q.aro.material.opacity = 0.45 + Math.sin(t * 3) * 0.2;
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (q.guardias && !q.listo) {
          if (!q.lista.length && d < 17 && !J.muerto && !vehiculos.conduciendo) {
            const a = Math.atan2(q.x - p.x, q.z - p.z); q.lista = salenDe(q.x + Math.sin(a) * 3, q.z + Math.cos(a) * 3, q.guardias); son('grieta', 0.8);
            misiones.mensaje('¡Una grieta! Derrotalos para llevarte ' + q.nombre + '.');
          } else if (q.lista.length && q.lista.every((e) => e.quitado)) { if (q.lista.every((e) => e.vida <= 0)) q.listo = true; q.lista = []; }
          else if (q.lista.length && d > 70) { q.lista.forEach((e) => combate.quitar(e)); q.lista = []; }
          continue;
        }
        if (d < 1.8 && !vehiculos.conduciendo && !J.muerto) {
          R.piezas.push(q.id); misiones.dar(q.id); combate.particulas(12, 'estrella', q.x, q.y + 1, q.z, 4); jugador.gesto && jugador.gesto('agachado', 1);
          if (faltan().length) { misiones.mensaje('¡Encontraste ' + q.nombre + '! Piezas: ' + R.piezas.length + ' de 4.'); misiones.guardar(); }
          else { misiones.mensaje('¡Tenés las cuatro piezas! Llevalas al taller Ruedas, en el pueblo.'); misiones.avanzar(); }
        }
      }
    }
    const moto = () => vehiculos.porId('moto');
    function motoRota(si) { const m = moto(); if (m && m.ruedas && m.ruedas[0]) { const r = m.ruedas[0].gira || m.ruedas[0]; r.visible = !si; } }

    // =====================================================================
    // las trampas de cada mitad del cañón (15 lugares: 3 en la entrada y 2 en cada sendero)
    // =====================================================================
    const SUAVES = ['pinchos', 'pendulos', 'roca', 'charco', 'gas'], BRAVAS = ['prensa', 'giro', 'lava', 'puente', 'pendulos', 'roca', 'caen'];
    const receta = (l) => Array.from({ length: 15 }, (_, i) => l[(i + Math.floor(i / l.length)) % l.length]);
    const RECETAS = { canon1: { tipos: receta(SUAVES), vel: 0.85 }, canon2: { tipos: receta(BRAVAS), vel: 1.12 } }; RECETAS.portal = RECETAS.canon1;

    // =====================================================================
    // qué se ve y quién está en cada paso (se llama al empezar cada paso y al cargar la partida)
    // =====================================================================
    let tPausa = 0, nGolpe = 0, tut = null, tuerto = false, avisoPaso = -1;
    const NIVELES = ['La tormenta', 'La moto del abuelo', 'Cañón de las Trampas I', 'Cañón de las Trampas II', 'La carrera de Mica', 'La mina abandonada I', 'La mina abandonada II', 'El rescate de Brasa', 'Las ruinas de la isla I', 'Las ruinas de la isla II', 'La noche de San Huellas', 'El cráter', 'El Dragón de la Hondonada'];
    const puntos = (q) => (q.caidas ? (q.caidas < 3 ? 2 : 1) : 3), mejor = (a, b) => !b || puntos(a) > puntos(b) || (puntos(a) === puntos(b) && a.t < b.t);
    // el nivel en curso se cuenta aparte; al terminarlo se guarda si es la mejor vez
    function cerrarNivel() {
      const n = P[R.paso].nivel; if (R.cur && R.cur.n === n) return;
      if (R.cur && mejor(R.cur, R.niveles[R.cur.n])) R.niveles[R.cur.n] = { t: R.cur.t, caidas: R.cur.caidas };
      R.cur = n == null ? null : { n, t: 0, caidas: 0 };
    }
    if (!R.cur && P[R.paso].nivel != null && R.niveles[P[R.paso].nivel]) { const n = P[R.paso].nivel; R.cur = Object.assign({ n }, R.niveles[n]); delete R.niveles[n]; } // partidas de antes
    function preparar() {
      cerrarNivel(); parte2.repeticion();
      const k = id(), en = (...l) => l.includes(k), prologo = !H.desde('leyenda');
      clima.forzar(prologo ? 'tormenta' : null);
      HP.sinPalo = !H.desde('golpe'); document.body.classList.toggle('sin-palo', HP.sinPalo);
      piedras.forEach((m) => { m.visible = en('rayo', 'piedras'); });
      tajo.g.visible = en('piedras', 'golpe', 'esquive', 'oleada');
      vivo.ramon.lugar = en('golpe', 'esquive', 'oleada') ? { x: FAROL.x, z: FAROL.z, h: Math.atan2(CACHORRO.x - FAROL.x, CACHORRO.z - FAROL.z) } : null; farol.visible = !!vivo.ramon.lugar;
      const quieto = { ver: true, x: CACHORRO.x, z: CACHORRO.z, h: 0.9 };
      tigre.escena = k === 'rayo' ? { ver: false } : k === 'piedras' ? Object.assign(quieto, { anim: 'Idle_2_HeadLow' }) : en('golpe', 'esquive') ? Object.assign(quieto, { x: FAROL.x + 1.6, z: FAROL.z - 1, h: -2, anim: 'Idle' }) : null;
      for (const q of PIEZAS) q.g.visible = k === 'piezas' && !R.piezas.includes(q.id);
      motoRota(!H.desde('cuervos'));
      if (!H.desde('cuervos') && moto()) vehiculos.poner(moto(), 26.5, -50.6, 1.2); // esperando en la vereda del taller
      const negro = vehiculos.porId('negro'); if (negro) vehiculos.ocultar(negro, true); // el de verdad lo maneja historia-2.js
      M.ZONAS.forEach((Z, i) => { Z.receta = H.parte(i) ? RECETAS[k] || null : null; });
      parte2.preparar(k);
      vivo.refrescarPortales(); tut = null; nGolpe = 0;
      if (R.nivelVisto !== P[R.paso].nivel && P[R.paso].nivel != null && k !== 'rayo') { R.nivelVisto = P[R.paso].nivel; luego(1.2, cartelNivel); }
    }
    function cartelNivel() { const n = R.nivelVisto; if (HP.mostrarCartel) HP.mostrarCartel({ nombre: NIVELES[n], aviso: 'Nivel ' + n }); }
    H.alEntrar = preparar;
    const estrellas = (n) => { const q = R.niveles[n]; return q ? '★★★'.slice(0, puntos(q)).padEnd(3, '☆') : ''; }, reloj = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    H.resumen = (a = 0, b = 3) => NIVELES.map((nombre, n) => n + '. ' + nombre + ' · ' + estrellas(n) + ' · ' + reloj((R.niveles[n] || { t: 0 }).t)).slice(a, b + 1);

    // =====================================================================
    // lo que se hace en cada paso (devuelve false si todavía no se avanza)
    // =====================================================================
    function empezar() {
      R.empezo = true; R.nivelVisto = 0; const y = p.y, dx = RU.x - p.x, dz = RU.z - p.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, yR = yEn(RU.x, RU.z);
      luego(1.6, () => caerRayo(TAJO.x, TAJO.z)); luego(4.6, () => { tajo.g.visible = true; caerRayo(TAJO.x, TAJO.z); son('grieta', 1); });
      cine.reproducir({ tomas: [
        { de: [p.x - ux * 4 - uz * 1.6, y + 1.9, p.z - uz * 4 + ux * 1.6], a: [p.x - ux * 3.2 - uz * 1.4, y + 1.8, p.z - uz * 3.2 + ux * 1.4], mira: [p.x + ux * 20, y + 5, p.z + uz * 20], seg: 4 },
        { de: [RU.x + 15, yR + 5, RU.z + 13], a: [RU.x + 11, yR + 3.2, RU.z + 10], mira: [TAJO.x, yR + 3.5, TAJO.z], mira2: [TAJO.x + 2, yR + 1.8, TAJO.z + 1], seg: 5 },
      ], lineas: [['', 'Valle del Despertar. Una noche de tormenta…', 1.8], ['Vos', '¿Qué fue eso? ¡Cayó en las ruinas del cerro!', 2.6], ['Vos', 'El aire… se rajó. Y algo está llorando ahí.', 4]],
        alTerminar: () => { cartelNivel(); camaraTP.mirarHacia(Math.atan2(-ux, -uz), 0.6); luego(5, () => misiones.mensaje(tactil ? 'Mové la palanca y tocá » para correr hacia las ruinas.' : 'Corré hacia las ruinas: WASD y Shift. La flecha te guía.')); } });
    }
    const AL = {
      rayo() {
        const y = yEn(CACHORRO.x, CACHORRO.z); tajo.g.visible = true;
        cine.reproducir({ tomas: [
          { de: [CACHORRO.x + 4.5, y + 1.7, CACHORRO.z + 4], a: [CACHORRO.x + 1.3, y + 1.35, CACHORRO.z + 1.9], mira: [CACHORRO.x, y + 0.4, CACHORRO.z], seg: 5.6 },
        ], lineas: [['Vos', '¡Es un cachorro… de tigre! Está atrapado entre las piedras.', 3], ['Vos', 'Tranquilo, chiquito. Ya te saco.', 2.6]] });
      },
      piedras() {
        const m = piedras[nGolpe++]; m.userData.t = 0; son('golpe', 0.5); jugador.gesto && jugador.gesto('agachado', 0.9);
        if (nGolpe < 3) { misiones.mensaje(nGolpe === 1 ? '¡Una menos! Faltan dos piedras.' : '¡Casi! Falta una.'); return false; }
        tPausa = 1.2; luego(0.5, () => {
          charla(FAROL, [['Vos', '¡Ya está! Estás libre.', 1.8], ['Don Ramón', '¡Pibe! Vi caer el rayo y vine con el farol. ¡Cuidado, algo sale de esa grieta!', 4.2], ['Don Ramón', 'Tomá esta espada de madera. Era de mi abuelo. Yo te enseño a usarlo.', 3.4]], () => misiones.dar('palo'));
        });
      },
      leyenda() {
        charla(vivo.RAMON, [['Don Ramón', 'Hace cien años, los Guardianes del Rugido vivían unidos a sus tigres.', 4.2], ['Don Ramón', 'Ellos cerraron la grieta a la Hondonada con cuatro sellos. Mi abuelo fue el último.', 4.6], ['Vos', 'Entonces Brasa…', 1.6], ['Don Ramón', 'Brasa es el último tigre. Y los sellos se están rompiendo.', 3.4], ['Don Ramón', 'Vas a necesitar la moto de mi abuelo. Está en el taller Ruedas, pero le faltan cuatro piezas.', 4.6]],
          () => { misiones.mensaje('Las piezas están marcadas con 🔧 en el mapa. Don Ramón te presta la camioneta: está acá al lado.'); telefono.recibir('Don Ramón', 'Las llaves están puestas en la camioneta. Bujía, cadena, faro y rueda: están desparramadas por el valle. ¡Cuidámela!', 'ramon-camioneta'); });
      },
      taller() {
        const m = moto(), y = yEn(m.x, m.z); motoRota(false); jugador.gesto && jugador.gesto('agachado', 3.5);
        for (let i = 0; i < 5; i++) luego(0.6 + i * 0.7, () => { combate.particulas(7, 'estrella', m.x, y + 0.5, m.z, 3); son('golpe', 0.35); });
        cine.reproducir({ tomas: [{ de: [m.x + 3.4, y + 1.5, m.z + 3.2], a: [m.x + 2.2, y + 0.9, m.z + 3], mira: [m.x, y + 0.6, m.z], seg: 4.2 }, { de: [m.x - 2.4, y + 0.7, m.z + 3], a: [m.x - 3.2, y + 1.3, m.z + 3.6], mira: [m.x, y + 0.7, m.z], seg: 4 }],
          lineas: [['Vos', 'La bujía, la cadena… la rueda, y el faro.', 3], ['Vos', '¡Arrancó! La moto del abuelo vuelve a andar.', 3]],
          alTerminar: () => { son('exito'); misiones.mensaje('¡La moto es tuya! Acercate y subite (' + (tactil ? '✋' : 'E') + ').'); telefono.recibir('Tomás', 'Hay tres motoqueros de campera negra en la avenida. Andan preguntando por un tigre… ¡Cuidalo a Brasa!', 'tomas-cuervos'); } });
      },
    };
    H.al = (k) => (AL[k] ? AL[k]() : parte2.AL[k] ? parte2.AL[k]() : undefined);

    // ---------- el final del prólogo ----------
    function finPrologo() {
      const y = yEn(CACHORRO.x, CACHORRO.z); limpiar(); tut = { fin: true };
      jugador.teletransportar(CACHORRO.x + 1.5, CACHORRO.z + 0.4, -1.3); jugador.gesto && jugador.gesto('agachado', 14);
      vivo.ramon.lugar = { x: CACHORRO.x + 2.6, z: CACHORRO.z + 2.4, h: -2.4 };
      tigre.escena = { ver: true, x: CACHORRO.x, z: CACHORRO.z, h: 0.5, anim: 'Death' }; duerme = true;
      cine.reproducir({ tomas: [
        { de: [TAJO.x + 7, y + 2.2, TAJO.z + 7], a: [TAJO.x + 8, y + 2.6, TAJO.z + 8], mira: [TAJO.x, y + 2.4, TAJO.z], seg: 3.2 },
        { de: [CACHORRO.x - 2.6, y + 1.5, CACHORRO.z + 3.4], a: [CACHORRO.x - 1.7, y + 1.0, CACHORRO.z + 2.4], mira: [CACHORRO.x + 0.9, y + 0.6, CACHORRO.z + 0.5], seg: 9.4 },
      ], lineas: [['Vos', '¡Se está cerrando!', 3], ['Vos', 'Se durmió… Está calentito, como una brasa. Te vas a llamar Brasa.', 4.2], ['Don Ramón', 'El rugido volvió al valle.', 3.2], ['Don Ramón', 'Mañana vení a la granja. Hay algo que tenés que saber.', 2.8]],
        alTerminar: () => {
          duerme = false; HP.diaNoche.hora = 8.2; misiones.avanzar(); // a la mañana siguiente, en tu casa
          jugador.teletransportar(-4, 66, Math.PI); camaraTP.mirarHacia(0, 0.6); J.vida = J.vidaMax;
          luego(6, () => id() === 'leyenda' && misiones.mensaje('A la mañana siguiente… Don Ramón te espera en la granja.'));
        } });
    }

    // =====================================================================
    // el cañón (lo llama grietas.js)
    // =====================================================================
    // cerraste los tres focos: en la historia el templo cambia de forma antes del jefe
    H.trasFocos = (est) => {
      if (est.i !== 0 || id() !== 'canon1') return parte2.trasFocos(est);
      R.sellos = []; misiones.avanzar(); if (parte2.termino) return true; J.sacudon = 0.5; son('grieta', 1); J.inv = 4;
      const f = grietas.grupos[0].refugio, y = yEn(M.ZONAS[0].x, M.ZONAS[0].z), Z = M.ZONAS[0];
      cine.reproducir({ tomas: [{ de: [Z.x + 26, y + 15, Z.z + 26], a: [Z.x + 20, y + 11, Z.z + 30], mira: [Z.x, y + 2, Z.z], seg: 6.4 }],
        lineas: [['Vos', '¡El templo se mueve! Las trampas cambiaron de lugar.', 3.2], ['Vos', 'Hay tres sellos de los guardianes. Los necesito para abrir el centro.', 3.2]],
        alTerminar: () => { jugador.teletransportar(f.x + 1.8, f.z + 1.8, 0); J.refugio = f.id; J.vida = J.vidaMax; J.inv = 2; misiones.mensaje('Estás en el refugio 🔥. Buscá los tres sellos ✴️ en las puntas de los senderos.'); } });
      return true;
    };
    H.sellosListos = () => misiones.guardar();
    // ¿la historia está en esta zona? 1: los focos · 2: la segunda visita, con el jefe · 0: juego libre
    const PARTES = [['portal', 'canon1', 'canon2'], ['mina0', 'mina1', 'mina2'], ['islas0', 'islas1', 'islas2'], ['crater0', 'crater1', 'dragon']];
    H.parte = (i) => { const n = PARTES[i].indexOf(id()); return n < 0 ? 0 : n === 2 ? 2 : 1; };
    H.alSellar = (i) => {
      if (i !== 0 || id() !== 'canon2') return parte2.alSellar(i);
      luego(2.6, () => {
        const B = tigre.B, y = yEn(B.x, B.z), d = Math.hypot(p.x - B.x, p.z - B.z) || 1, h = Math.atan2(p.x - B.x, p.z - B.z);
        tigre.escena = { ver: true, x: B.x, z: B.z, h, anim: 'Idle' };
        luego(3.6, () => { if (!tigre.escena) return; tigre.escena.anim = 'Attack'; tigre.sonar(1); tigre.onda(9); J.sacudon = 0.35; combate.particulas(20, 'estrella', B.x, y + 1, B.z, 7); });
        cine.reproducir({ tomas: [{ de: [B.x + Math.sin(h + 0.7) * 3.4, y + 1.0, B.z + Math.cos(h + 0.7) * 3.4], a: [B.x + Math.sin(h + 0.4) * 2.5, y + 0.6, B.z + Math.cos(h + 0.4) * 2.5], mira: [B.x, y + 0.5, B.z], seg: 9 }],
          lineas: [['Vos', '¡Lo logramos! El primer sello está cerrado.', 3], ['Brasa', '¡¡GROAAAR!!', 2.4], ['Vos', '¡Brasa aprendió a rugir!', 2.8]],
          alTerminar: () => { tigre.escena = null; tigre.datos.rugido = true; misiones.avanzar(); parte2.acto(1); telefono.recibir('Mica', 'Me contaron que cerraste el portal del cañón. Los Cuervos están furiosos. Si querés saber dónde se esconden, primero ganame una carrera.', 'mica-acto1'); } });
        void d;
      });
      return true;
    };

    // =====================================================================
    // cada cuadro
    // =====================================================================
    const hud = (html) => { telefono.hud.innerHTML = html; telefono.hud.hidden = false; };
    let tEntrada = 0.6;
    const parte2 = HP.crearHistoria2({ escena, jugador, misiones, combate, tigre, grietas, vivo, telefono, cine, clima, cuervos, camaraTP, vehiculos, id, luego, charla, salenDe, hud, receta, RECETAS, estrellas, reloj, NIVELES, cartelNivel, empezar() { tEntrada = 0.6; } });
    preparar();
    function actualizar(dt, t) {
      const k = id(), nv = P[R.paso].nivel;
      for (let i = cola.length - 1; i >= 0; i--) if ((cola[i].s -= dt) <= 0) cola.splice(i, 1)[0].fn();
      if (R.cur && !cine.activa) { R.cur.t += dt; if (J.muerto && !tuerto) R.cur.caidas++; } tuerto = J.muerto;
      // el rayo titila; la grieta de las ruinas se abre y se cierra
      if (tRayo > 0) { tRayo -= dt; rayo.visible = tRayo > 0 && Math.sin(tRayo * 60) > -0.4; }
      if (tajo.g.visible) { kTajo += ((tut && tut.fin ? 0 : 1) - kTajo) * Math.min(1, dt * (tut && tut.fin ? 1.4 : 0.9)); tajo.poner(kTajo * (0.95 + Math.sin(t * 2.4) * 0.05)); tajo.g.rotation.y = cine.activa ? Math.atan2(RU.x + 8 - TAJO.x, RU.z + 8 - TAJO.z) : camaraTP.yaw; }
      for (const m of piedras) { const u = m.userData; if (u.t < 0) continue; u.t += dt; m.position.x = u.x + u.dx * u.t * 2.2; m.position.z = u.z + u.dz * u.t * 2.2; m.position.y = Math.max(yEn(m.position.x, m.position.z) + 0.3, yEn(u.x, u.z) + 0.2 + 3 * u.t - 7 * u.t * u.t); if (u.t < 0.9) m.rotation.x += dt * 5; else u.t = 0.9; }
      zzz.visible = duerme; if (duerme) zzz.position.set(CACHORRO.x + 0.3, yEn(CACHORRO.x, CACHORRO.z) + 0.9 + (t % 2) * 0.25, CACHORRO.z);
      if (!H.desde('leyenda')) HP.diaNoche.hora = 21.4;
      if (k === 'rayo' && !R.empezo && (tEntrada -= dt) <= 0) empezar();
      parte2.siempre(dt, t);
      if (cine.activa) { J.inv = Math.max(J.inv, 0.6); return; } // en las escenas nadie te lastima
      if ((tPausa -= dt) > 0) return;
      if (k === 'golpe') {
        if (vencidos()) { lista = []; misiones.avanzar(); return; }
        if (seFueron() && !J.muerto) lista = salenDe(TAJO.x, TAJO.z, ['parasito'], { vida: 3 });
        hud(tactil ? '⚔️ Pegale al monstruo con el botón ⚔️' : '⚔️ Pegale al monstruo: <em>clic</em> o <em>J</em> (tres seguidos hacen un combo)');
      } else if (k === 'esquive') {
        tut = tut || { esq: false, blo: 0 };
        if (J.accion && J.accion.tipo === 'esquive') tut.esq = true; if (J.bloqueando) tut.blo += dt;
        if (seFueron() && !J.muerto) lista = salenDe(TAJO.x, TAJO.z, ['parasito'], { vida: 5 });
        const b = tut.blo > 0.15; hud((tut.esq ? '✅' : '⬜') + ' Esquivá: <em>' + (tactil ? '↪' : 'K') + '</em> &nbsp; ' + (b ? '✅' : '⬜') + ' Bloqueá: <em>' + (tactil ? '🛡️' : 'L o clic derecho') + '</em>');
        if (tut.esq && b) { misiones.avanzar(); decir('Don Ramón', '¡Muy bien! Ahora vienen más. ¡Mirá, el cachorro te quiere ayudar!'); }
      } else if (k === 'oleada') {
        if (tut && tut.fin) return;
        tut = tut || { n: 0 };
        if (vencidos()) { lista = []; if (++tut.n >= 2) { finPrologo(); return; } }
        if (seFueron() && !J.muerto) { lista = salenDe(TAJO.x, TAJO.z, tut.n ? ['parasito', 'parasito', 'parasito'] : ['parasito', 'parasito']); son('grieta', 0.7); }
        hud('👾 Monstruos: <em>' + lista.filter((e) => !e.quitado).length + '</em> · grupo ' + (tut.n + 1) + ' de 2');
      } else if (k === 'piezas') actualizarPiezas(dt, t);
      else if (k === 'cuervos') { if (cuervos.estado.cuervos === 2) { misiones.avanzar(); luego(7, () => telefono.recibir('Don Ramón', 'Ese cristal gris sale de la Hondonada. El primer sello está cerca de tu casa, en el portal de piedra. Descansá en las fogatas y llevá a Brasa.', 'ramon-portal')); } }
      else if (k === 'portal') { if (HP.zonaActual && HP.zonaActual.i === 0) misiones.avanzar(); }
      else parte2.actualizar(k, dt, t);
      void avisoPaso, nv;
    }

    const antes = HP.marcasMapa || (() => []);
    HP.marcasMapa = () => (id() === 'piezas' && !HP.zonaActual ? antes().concat(faltan().map((q) => ({ x: q.x, z: q.z, icono: '🔧' }))) : antes());
    telefono.nivel = () => { const n = P[R.paso].nivel; return n == null ? 'Historia terminada' : (R.rep ? '↻ ' : '') + 'Nivel ' + n + ': ' + NIVELES[n]; };

    H.charlaDe = parte2.charlaDe;
    const api = { actualizar, parte2, limpiar, PIEZAS, RECETAS, estrellas, preparar, NIVELES, CACHORRO, TAJO, get lista() { return lista; } };
    HP.actos = api;
    return api;
  };
})();
