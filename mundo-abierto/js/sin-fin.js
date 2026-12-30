// ============================================================
// Mundo abierto · las grietas sin fin (lo que sigue después de la historia)
// ============================================================
// Al terminar la historia, cada semana del juego (3 días, unos 40 minutos) se abre una grieta en un
// lugar distinto del valle. Lleva a una de las cuatro zonas de la Hondonada, armada de otra forma:
// · RANGO: sube uno cada vez que cerrás una. Más vida, más daño, monstruos más bravos, más esencias.
// · CAMBIO de la semana: luna roja, tormenta, niebla, eclipse o lluvia de gemas.
// · JEFE armado al azar: una base, una esencia y dos rasgos (uno solo en el rango 1).
// · PREMIOS: gemas, piezas, pieles para Brasa y poderes. Las mejoras se compran en el teléfono (🌀 Grietas).
// Todo sale de una semilla: la misma grieta se arma siempre igual. grietas.js pregunta acá (para, vestirJefe, cerrar).
(function () {
  const HP = (window.HP = window.HP || {});
  const SEMANA = 3 * 770; // segundos: un día del juego dura unos 13 minutos

  const LUGARES = [
    ['en la pradera', 40, 78, 30], ['en el bosque', 118, -40, 48], ['en la granja', 88, -155, 46], ['al pie de la colina', -58, -150, 34],
    ['cerca del campamento', -140, -90, 42], ['en las afueras del pueblo', -70, 30, 36], ['en el desierto', 0, 0, 0],
  ];
  // de a poco aparecen los más bravos
  const TANDAS = [[1, ['parasito', 'zombi', 'calabaza']], [2, ['esqueleto', 'mutante']], [4, ['nightshade', 'vampiro']], [7, ['warrok']]];
  const ESENCIAS = [[1, 'veneno'], [2, 'hielo'], [3, 'fuego'], [5, 'sombra']];
  const DE = { normal: '', veneno: ' de Veneno', hielo: ' de Hielo', fuego: ' de Fuego', sombra: ' de Sombra' };
  const JEFES = [
    { tipo: 'warrok', nombre: 'El Orco Bruto', T: { vida: 50 } },
    { tipo: 'calabaza', nombre: 'El Rey Hongo', T: { alto: 2.7, vida: 50, dano: 2, radio: 0.9, alcanceAt: 2.5, voz: 0.6 } },
    { tipo: 'mutante', nombre: 'El Yeti', T: { alto: 2.6, vida: 54, dano: 2, radio: 0.95, huye: false, voz: 0.6 } },
    { tipo: 'esqueleto', nombre: 'El Rey de Huesos', T: { alto: 2.6, vida: 50, dano: 2, radio: 0.8, alcanceAt: 2.5, voz: 0.8 } },
    { tipo: 'vampiro', nombre: 'El Conde', desde: 3, T: { alto: 2.4, vida: 50, radio: 0.7, voz: 0.9 } },
    { tipo: 'nightshade', nombre: 'La Bruja Mayor', fem: true, desde: 3, T: { alto: 2.4, vida: 48, dano: 2, radio: 0.7, voz: 1.2 } },
    { tipo: 'maw', nombre: 'El Devorador', desde: 5, T: { vida: 58 } },
  ];
  const RASGOS = {
    furioso: { m: 'furioso', f: 'furiosa', ayuda: 'con media vida ataca más rápido' },
    escudo: { m: 'blindado', f: 'blindada', ayuda: 'rompele el escudo con golpes fuertes' },
    invoca: { m: 'invocador', f: 'invocadora', ayuda: 'llama ayudantes' },
    divide: { m: 'doble', f: 'doble', ayuda: 'al caer se parte en dos' },
    gigante: { m: 'gigante', f: 'gigante', ayuda: 'más grande y más lento' },
    rapido: { m: 'veloz', f: 'veloz', ayuda: 'corre mucho' },
    cura: { m: 'sanador', f: 'sanadora', ayuda: 'se cura si lo dejás tranquilo' },
  };
  const CAMBIOS = {
    nada: { icono: '🌀', nombre: 'Grieta en calma', texto: 'Sin cambios esta semana.' },
    luna: { icono: '🌕', nombre: 'Luna roja', texto: 'Hay dos jefes.', hora: 17.6, cielo: 0xa8342c, bruma: 0xc4705e, niebla: 1.5 },
    tormenta: { icono: '⛈️', nombre: 'Tormenta', texto: 'Los monstruos son más rápidos.', hora: 9, cielo: 0x5a6c84, bruma: 0x93a3b4, niebla: 2 },
    niebla: { icono: '🌫️', nombre: 'Niebla', texto: 'Se ve menos: escuchá los avisos.', hora: 9.5, cielo: 0xaeb6b8, bruma: 0xc4cac8, niebla: 5.5 },
    eclipse: { icono: '🌑', nombre: 'Eclipse', texto: 'Más monstruos con esencia.', hora: 18.7, cielo: 0x3c3568, bruma: 0x6d6390, niebla: 1.7 },
    gemas: { icono: '💎', nombre: 'Lluvia de gemas', texto: 'El premio en gemas vale el doble.' },
  };
  const PIELES = {
    naranja: { nombre: 'Naranja', rango: 0, pelo: 0xb8622a, raya: [0.06, 0.045, 0.035], panza: [0.88, 0.8, 0.64], muestra: '#c8702f' },
    blanco: { nombre: 'Tigre blanco', rango: 2, pelo: 0xcfc4ae, raya: [0.2, 0.16, 0.13], panza: [0.9, 0.87, 0.8], muestra: '#e6e3da' },
    negro: { nombre: 'Pantera', rango: 4, pelo: 0x2a2a30, raya: [0.008, 0.008, 0.01], panza: [0.1, 0.1, 0.115], muestra: '#2a2a30' },
    dorado: { nombre: 'Dorado', rango: 7, pelo: 0xd9a02c, raya: [0.32, 0.13, 0.02], panza: [0.98, 0.86, 0.5], muestra: '#e0ab3a' },
    hielo: { nombre: 'De hielo', rango: 10, pelo: 0x7fb8d8, raya: [0.05, 0.13, 0.28], panza: [0.85, 0.95, 1], muestra: '#8cc6e6' },
    sombra: { nombre: 'De sombra', rango: 14, pelo: 0x4b3578, raya: [0.55, 0.3, 0.95], panza: [0.2, 0.15, 0.34], muestra: '#5c4292' },
  };
  const PODERES = [
    { id: 'colmillo', rango: 3, icono: '🔥', nombre: 'Colmillo de fuego', texto: 'Brasa muerde mucho más fuerte.' },
    { id: 'aliento', rango: 6, icono: '💛', nombre: 'Segundo aliento', texto: 'Una vez por grieta, si caés, te levantás con media vida.' },
    { id: 'corazon', rango: 9, icono: '💚', nombre: 'Corazón del valle', texto: 'Cada esquive perfecto te cura medio corazón.' },
  ];
  // gemas en la herrería, piezas en el taller
  const MEJORAS = {
    espada: { icono: '⚔️', nombre: 'Espada', con: '💎', costo: [25, 60, 110, 180, 270, 380, 500], texto: '+15% de daño por nivel' },
    corazon: { icono: '❤️', nombre: 'Corazón', con: '💎', costo: [30, 80, 150, 250, 380], texto: '+1 corazón por nivel' },
    aguante: { icono: '💨', nombre: 'Aguante', con: '💎', costo: [20, 60, 120], texto: 'se recupera más rápido' },
    garras: { icono: '🐾', nombre: 'Garras de Brasa', con: '💎', costo: [25, 70, 140, 230, 350], texto: '+20% de daño de Brasa' },
    motor: { icono: '🔧', nombre: 'Motor', con: '⚙️', costo: [2, 5, 9, 14], texto: 'moto, camioneta y buggy más rápidos' },
  };

  HP.crearSinFin = function (escena, jugador, { combate, grietas, trampas, tigre, telefono, misiones, vehiculos, vivo, camaraTP }) {
    const M = HP.mundo, D = HP.guardado.datos, C = D.combate, J = combate.J, p = jugador.pos;
    const B = (D.sinFin = Object.assign({ rango: 1, reloj: 0, ultima: -1, abierta: null, dentro: false, piezas: 0, pieles: ['naranja'], piel: 'naranja', poderes: [], mejoras: {}, record: 0, cerradas: 0, mejores: {}, n: 0 }, D.sinFin));
    const reloj = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    const semana = () => Math.floor(B.reloj / SEMANA), libre = () => misiones.completa && !D.misiones.rugido.rep;
    const nivel = (k) => B.mejoras[k] || 0, tiene = (id) => B.poderes.includes(id);

    // =====================================================================
    // armar la grieta: todo sale de la semilla y del rango
    // =====================================================================
    function lugar(r) {
      for (let k = 0; k < 200; k++) {
        const L = LUGARES[Math.floor(r() * LUGARES.length)], des = !L[3], cx = des ? M.DESIERTO.x : L[1], cz = des ? M.DESIERTO.z : L[2], a = r() * 6.283, d = Math.sqrt(r()) * (des ? M.DESIERTO.r * 0.55 : L[3]);
        const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
        if (!M.dentro(x, z) || M.normalEn(x, z).y < 0.94 || !M.libre(x, z, 4) || M.enManzana(x, z) || M.enCalle(x, z) || M.agua(x, z) > 0) continue;
        const v = new THREE.Vector3(x, 0, z); M.colisiones.resolver(v, 2.2, null); if (Math.hypot(v.x - x, v.z - z) > 0.05) continue;
        if (vivo.portales.some((q) => Math.hypot(q.x - x, q.z - z) < 14) || Math.hypot(x - p.x, z - p.z) < 25) continue;
        return { nombre: L[0], x: +x.toFixed(1), z: +z.toFixed(1) };
      }
      return { nombre: 'en la pradera', x: 26, z: 70 };
    }
    // datos completos de una grieta (no se guardan: se vuelven a sacar de la semilla)
    let armada = null;
    function armar(A) {
      if (armada && armada.semilla === A.semilla && armada.rango === A.rango) return armada;
      const r = HP.dados(A.semilla + 5), R = A.rango, uno = (l) => l[Math.floor(r() * l.length)], C1 = CAMBIOS[A.cambio] || CAMBIOS.nada;
      const tipos = TANDAS.filter((t) => t[0] <= R).flatMap((t) => t[1]), bravos = tipos.slice(-4), esencias = ESENCIAS.filter((e) => e[0] <= R).map((e) => e[1]);
      const cuantos = Math.min(4, 2 + Math.floor((R + 1) / 3));
      const guardias = [0, 1, 2].map((k) => Array.from({ length: cuantos + (k === 2 && R > 1 && cuantos < 4 ? 1 : 0) }, (_, i) => (i === 0 ? uno(bravos) : uno(tipos))));
      const hacerJefe = (no, conRasgos) => {
        const J0 = uno(JEFES.filter((q) => (q.desde || 1) <= R && q.tipo !== no)), es = R === 1 ? 'normal' : uno(esencias), ra = conRasgos ? r.mezclar(Object.keys(RASGOS)).filter((k, i, l) => !(k === 'rapido' && l.includes('gigante') && l.indexOf('gigante') < i) && !(k === 'gigante' && l.indexOf('rapido') < i)).slice(0, R === 1 ? 1 : 2) : [];
        const pal = ra.map((k) => RASGOS[k][J0.fem ? 'f' : 'm']), T = Object.assign({ jefe: true, aguanta: true, ruge: true, gemas: 10 + Math.min(20, R) }, J0.T);
        if (ra.includes('gigante')) { T.alto = (T.alto || combate.FAMILIAS[J0.tipo].alto) * 1.35; T.vida *= 1.25; T.radio = (T.radio || combate.FAMILIAS[J0.tipo].radio) * 1.25; T.alcanceAt = (T.alcanceAt || combate.FAMILIAS[J0.tipo].alcanceAt) * 1.2; T.vel = combate.FAMILIAS[J0.tipo].vel * 0.85; }
        if (ra.includes('rapido')) { T.vel = (T.vel || combate.FAMILIAS[J0.tipo].vel) * 1.45; T.enfriar = combate.FAMILIAS[J0.tipo].enfriar * 0.7; }
        return { tipo: J0.tipo, esencia: es, rasgos: ra, T, nombre: J0.nombre + DE[es] + (pal.length ? ', ' + pal.join(' y ').replace(' y in', ' e in') : '') };
      };
      const jefe = hacerJefe(null, true), otro = A.cambio === 'luna' ? hacerJefe(jefe.tipo, false) : null; if (otro) otro.T.vida *= 0.55;
      // las trampas: de todas las clases, sin repetir dos seguidas
      const piezas = []; let bolsa = []; for (const _ of M.ZONAS[A.zona].casillas) { if (!bolsa.length) bolsa = r.mezclar(trampas.TODAS); let k = bolsa.findIndex((t) => t !== piezas[piezas.length - 1]); if (k < 0) k = 0; piezas.push(bolsa.splice(k, 1)[0]); }
      return (armada = Object.assign({}, A, {
        datos: { guardias, sueltos: tipos.slice(-5), esencias, jefe }, otro, vista: C1.hora ? C1 : null, info: C1,
        chanceEsencia: Math.min(0.75, (R === 1 ? 0 : 0.12 + R * 0.05) + (A.cambio === 'eclipse' ? 0.3 : 0)),
        vida: 1 + 0.2 * Math.min(9, R - 1) + 0.12 * Math.max(0, R - 10), dano: Math.min(3, Math.floor((R + 1) / 5)),
        vel: Math.min(1.35, 1 + (R - 1) * 0.015) * (A.cambio === 'tormenta' ? 1.2 : 1), receta: { tipos: piezas, vel: Math.min(1.3, 0.95 + R * 0.03) },
      }));
    }
    function abrir(rango = B.rango) {
      B.n++; const semilla = Math.floor(Math.random() * 1e6) + B.n * 13, r = HP.dados(semilla), l = lugar(r), antes = B.zonaAntes;
      const zonas = [0, 1, 2, 3].filter((i) => i !== antes), claves = Object.keys(CAMBIOS).slice(1);
      B.abierta = { semilla, rango, zona: zonas[Math.floor(r() * zonas.length)], cambio: rango === 1 ? 'nada' : claves[Math.floor(r() * claves.length)], x: l.x, z: l.z, lugar: l.nombre, t: 0, caidas: 0, aliento: false, torre: false, chicos: 0 };
      B.zonaAntes = B.abierta.zona; B.ultima = semana(); B.dentro = false; poner(); HP.guardado.guardar();
      const c = CAMBIOS[B.abierta.cambio]; telefono.recibir('Mica', '🌀 Se abrió una grieta ' + l.nombre + '. Rango ' + rango + '. ' + (rango === 1 ? 'Te la marqué en el GPS.' : c.icono + ' ' + c.nombre + ': ' + c.texto));
      return B.abierta;
    }

    // =====================================================================
    // la grieta en el valle: un tajo grande con su columna de luz
    // =====================================================================
    const COLOR = 0x9a6bff, raja = HP.rajaduras.crear(COLOR, 5.2), sitio = new THREE.Group(); sitio.visible = false; escena.add(sitio); sitio.add(raja.g);
    const geoHaz = new THREE.CylinderGeometry(0.6, 1, 1, 14, 1, true); geoHaz.translate(0, 0.5, 0);
    const haz = new THREE.Mesh(geoHaz, new THREE.MeshBasicMaterial({ color: COLOR, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); haz.scale.set(1.6, 90, 1.6); sitio.add(haz);
    let abre = 0, bloqueo = 0;
    function poner() { const A = B.abierta; if (!A) return; sitio.position.set(A.x, M.alturaEn(A.x, A.z) - 0.05, A.z); raja.color(M.ZONAS[A.zona].brillo); haz.material.color.set(M.ZONAS[A.zona].brillo); abre = 0.05; }
    poner();
    function entrar(inmediato = false) {
      const A = B.abierta; if (!A || !libre() || grietas.viajando || J.muerto) return false;
      B.dentro = true; bloqueo = 3; const ok = grietas.entrar(A.zona, inmediato); if (!ok) B.dentro = false; return ok;
    }
    HP.puntos.push({ extra: true, get x() { return B.abierta ? B.abierta.x : 1e9; }, get z() { return B.abierta ? B.abierta.z : 1e9; }, r: 3.4, activo: () => libre() && sitio.visible, aviso: () => 'Entrar a la grieta · rango ' + B.abierta.rango + ' ' + CAMBIOS[B.abierta.cambio].icono, al: () => entrar() });

    // =====================================================================
    // lo que pregunta grietas.js
    // =====================================================================
    const para = (i) => (B.dentro && B.abierta && B.abierta.zona === i && libre() ? armar(B.abierta) : null);
    const salida = (S) => { bloqueo = 2; return { x: S.x + 3.4, z: S.z, r: Math.PI / 2 }; };
    function salio() { if (!grietas.viajando || !HP.zonaActual) B.dentro = false; }
    // los números de cada monstruo según el rango
    function ajuste(S, T, vida) { return { vida: vida * S.vida, dano: T.dano + S.dano, vel: T.vel * S.vel, enfriar: T.enfriar * (S.cambio === 'tormenta' ? 0.85 : 1) }; }

    // ---------- los rasgos del jefe ----------
    const geoEsfera = new THREE.SphereGeometry(1, 20, 14);
    const vivos = (l) => l.filter((e) => e.vida > 0 && !e.quitado);
    function vestirJefe(e, q) {
      const s = (e.sf = { rasgos: q.rasgos, tInvoca: 7, tGolpe: 0, escudo: 0, tEscudo: 0, furia: false, partido: false }), ra = (k) => q.rasgos.includes(k);
      e.nombre = q.nombre;
      if (ra('escudo')) {
        s.max = e.vidaMax * 0.22; s.escudo = s.max;
        s.esfera = new THREE.Mesh(geoEsfera, new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false })); s.esfera.scale.set(e.alto * 0.55, e.alto * 0.62, e.alto * 0.55); s.esfera.position.y = e.alto * 0.5; e.g.add(s.esfera);
      }
      e.filtro = (dano, rompe) => {
        s.tGolpe = 0; if (s.escudo <= 0) return dano;
        s.escudo -= dano * (rompe ? 3 : 1); if (s.escudo > 0) { combate.mensaje(rompe ? '¡El escudo se raja!' : 'Tiene escudo: golpe fuerte', 1, '#9ee6ff'); return 0; }
        s.escudo = 0; s.tEscudo = 14; s.esfera.visible = false; combate.aturdir(e, 2.6); combate.mensaje('¡Escudo roto!', 1.4, '#ffd36b'); combate.particulas(18, 'estrella', e.x, e.y + e.alto * 0.5, e.z, 6); return 0;
      };
    }
    function rasgos(est, dt) {
      const e = est.jefe; if (!e || !e.sf) return; const s = e.sf, tiene2 = (k) => s.rasgos.includes(k), pelea = !['muere', 'aparece', 'quieto', 'vuelve'].includes(e.estado);
      s.tGolpe += dt;
      if (tiene2('furioso') && !s.furia && e.vida > 0 && e.vida < e.vidaMax * 0.5) { s.furia = true; e.T.vel *= 1.35; e.T.enfriar *= 0.5; combate.mensaje('¡Se enfureció!', 1.6, '#ff8a65'); J.sacudon = 0.25; for (const m of e.mats) m.color.lerp(new THREE.Color(0xff3a1a), 0.35); }
      if (tiene2('escudo') && s.escudo <= 0 && pelea && (s.tEscudo -= dt) <= 0) { s.escudo = s.max; s.esfera.visible = true; }
      if (s.esfera && s.esfera.visible) s.esfera.material.opacity = 0.1 + 0.14 * s.escudo / s.max + Math.sin(performance.now() / 220) * 0.03;
      if (e.vida <= 0 && s.esfera) s.esfera.visible = false;
      if (tiene2('invoca') && pelea && (s.tInvoca -= dt) <= 0) {
        s.tInvoca = 15; if (vivos(est.ayudantes).length < 2) { const x = e.x + Math.sin(e.h + 2) * 4, z = e.z + Math.cos(e.h + 2) * 4, l = [0, 1].map((k) => est.crear(est.rango > 4 ? 'esqueleto' : 'parasito', x + (k ? 1.4 : -1.4), z + 1.6, { esencia: 'normal', T: { detecta: 40, gemas: 0 } })); est.ayudantes.push(...l); HP.rajaduras.sacar(l, x, z, est.Z.brillo); combate.mensaje('¡Llamó ayudantes!', 1.3, '#ffb300'); }
      }
      if (tiene2('cura') && e.vida > 0 && pelea && s.tGolpe > 4 && e.vida < e.vidaMax) { e.vida = Math.min(e.vidaMax, e.vida + e.vidaMax * 0.02 * dt); combate.pintarBarra(e); if (!s.aviso) { s.aviso = true; combate.mensaje('¡Se está curando! No le des respiro', 1.8, '#8be04a'); } if (Math.random() < dt * 5) combate.particulas(1, 'estrella', e.x, e.y + e.alto, e.z, 1); }
      if (tiene2('divide') && e.vida <= 0 && !s.partido) {
        s.partido = true; const q = est.datos.jefe; combate.mensaje('¡Se partió en dos!', 1.6, '#ffb300');
        for (const k of [-1, 1]) { const h = est.crear(q.tipo, e.x + k * 1.8, e.z + 0.6, { esencia: q.esencia, T: Object.assign({}, q.T, { alto: e.alto * 0.62, radio: e.T.radio * 0.7, vida: q.T.vida * 0.24, jefe: false, ruge: false, gemas: 3, detecta: 40 }) }); h.nombre = 'su mitad'; est.extra.push(h); }
      }
    }
    // el segundo jefe de la luna roja
    function acompanante(est) {
      const S = est.sf, q = S.otro; if (!q) return; const Z = est.Z, e = est.crear(q.tipo, Z.x - 3.5, Z.z - 3.5, { esencia: q.esencia, T: Object.assign({}, q.T, { detecta: 34 }) }); e.nombre = q.nombre; est.extra.push(HP.rajaduras.salir(e, Z.x, Z.z, 1.6)); combate.mensaje(est.jefe.nombre + ' · ' + q.nombre, 3, '#ffb300');
    }

    // ---------- cerrar: premios, rango y récord ----------
    function cerrar(est) {
      const S = est.sf, A = B.abierta, R = S.rango, t = A.t, gemas = Math.round((14 + R * 5) * (S.cambio === 'gemas' ? 2 : 1)), piezas = 1 + Math.floor(R / 3), nuevas = [];
      C.gemas += gemas; B.piezas += piezas; B.cerradas++;
      const antes = B.mejores[R], record = R > B.record; B.record = Math.max(B.record, R); if (!antes || t < antes) B.mejores[R] = +t.toFixed(1);
      for (const [id, q] of Object.entries(PIELES)) if (q.rango <= R && !B.pieles.includes(id)) { B.pieles.push(id); nuevas.push('🐯 Piel nueva para Brasa: ' + q.nombre); }
      for (const q of PODERES) if (q.rango <= R && !tiene(q.id)) { B.poderes.push(q.id); nuevas.push(q.icono + ' Poder nuevo: ' + q.nombre + '. ' + q.texto); }
      B.rango = Math.max(B.rango, R + 1); B.abierta = null; B.dentro = false; aplicar(); HP.guardado.guardar();
      misiones.final(['Rango ' + R + ' · ' + reloj(t) + (antes && t < antes ? ' · ¡tu mejor tiempo!' : ''), '💎 +' + gemas + '  ⚙️ +' + piezas + (piezas > 1 ? ' piezas' : ' pieza'), ...nuevas], '¡Grieta cerrada! 🌀', ('Venciste a ' + S.datos.jefe.nombre).replace('a El ', 'al ').replace('a La ', 'a la ') + '.' + (record ? ' Es tu rango más alto.' : ''), 'En el teléfono, 🌀 Grietas: gastá las gemas en mejoras o buscá la próxima.');
      return { gemas, piezas, nuevas };
    }

    // =====================================================================
    // mejoras, poderes y pieles
    // =====================================================================
    const VIDA0 = J.vidaMax;
    function aplicar() {
      J.fuerza = 1 + 0.15 * nivel('espada'); J.recupera = 1 + 0.35 * nivel('aguante');
      const max = VIDA0 + 2 * nivel('corazon'); if (max !== J.vidaMax) { J.vida += Math.max(0, max - J.vidaMax); J.vidaMax = max; J.vida = Math.min(J.vida, max); }
      HP.fuerzaBrasa = (1 + 0.2 * nivel('garras')) * (tiene('colmillo') ? 1.5 : 1);
      for (const v of vehiculos.lista) if (['moto', 'camioneta', 'buggy'].includes(v.id)) { if (!v.serie) v.serie = [v.vmax, v.acel]; v.vmax = v.serie[0] * (1 + 0.06 * nivel('motor')); v.acel = v.serie[1] * (1 + 0.08 * nivel('motor')); }
      if (tigre.ponerPiel) tigre.ponerPiel(PIELES[B.piel] || PIELES.naranja);
    }
    const costo = (k) => MEJORAS[k].costo[nivel(k)], alcanza = (k) => costo(k) != null && (MEJORAS[k].con === '💎' ? C.gemas : B.piezas) >= costo(k);
    function comprar(k) {
      if (!alcanza(k)) return false;
      if (MEJORAS[k].con === '💎') C.gemas -= costo(k); else B.piezas -= costo(k);
      B.mejoras[k] = nivel(k) + 1; aplicar(); combate.sonidoGema(); HP.guardado.guardar(); return true;
    }
    function vestir(id) { if (!B.pieles.includes(id)) return false; B.piel = id; aplicar(); HP.guardado.guardar(); return true; }
    const BUSCAR = 10;
    function buscar() { if (B.abierta || !libre() || C.gemas < BUSCAR) return false; C.gemas -= BUSCAR; abrir(); return true; }
    function revivir() {
      const A = B.abierta; if (!A || !HP.zonaActual || !para(HP.zonaActual.i)) return false;
      if (tiene('aliento') && !A.aliento) { A.aliento = true; J.vida = Math.ceil(J.vidaMax / 2); J.inv = 3; combate.mensaje('¡Segundo aliento!', 2, '#ffd36b'); combate.particulas(20, 'estrella', p.x, p.y + 1, p.z, 5); return true; }
      A.caidas++; return false;
    }
    function alPerfecto() { if (tiene('corazon')) J.vida = Math.min(J.vidaMax, J.vida + 1); }

    // =====================================================================
    // la página del teléfono
    // =====================================================================
    const css = document.createElement('style');
    css.textContent = `.sf-caja{background:#1c252c;border-radius:14px;padding:10px 12px;margin:8px 0;color:#eef3f5;font-size:14px;line-height:1.4} .sf-caja small{color:#9fb0ba}
      .sf-h{margin:14px 4px 4px;color:#5fd0ff;font:700 13px system-ui} .sf-fila{display:flex;align-items:center;gap:8px;background:#1c252c;border-radius:12px;padding:8px 10px;margin:6px 0;color:#eef3f5;font-size:14px} .sf-fila span{flex:1} .sf-fila small{display:block;color:#9fb0ba}
      .sf-b{min-width:74px;min-height:40px;border:0;border-radius:10px;background:#2f7fb0;color:#fff;font:700 13px system-ui;cursor:pointer} .sf-b:disabled{background:#2a343c;color:#9fb0ba;cursor:default}
      .sf-pieles{display:grid;grid-template-columns:repeat(3,1fr);gap:6px} .sf-piel{border:2px solid transparent;border-radius:12px;background:#1c252c;color:#eef3f5;font:600 12px system-ui;padding:8px 4px;cursor:pointer} .sf-piel i{display:block;width:30px;height:30px;border-radius:50%;margin:0 auto 5px;border:1px solid #55636d} .sf-piel.sigue{border-color:#5fd0ff} .sf-piel:disabled{opacity:.5;cursor:default}`;
    document.head.appendChild(css);
    function pagina(c, refrescar) {
      if (!misiones.completa) { c.innerHTML = '<div class="sf-caja">🔒 Cuando termines la historia, cada semana del juego se va a abrir una grieta nueva en el valle, cada vez más difícil.</div>'; return; }
      const A = B.abierta, S = A && armar(A), falta = Math.max(0, (semana() + 1) * SEMANA - B.reloj);
      let h = '<div class="sf-caja">💎 <b>' + C.gemas + '</b> gemas · ⚙️ <b>' + B.piezas + '</b> piezas</div>';
      if (A) h += '<div class="sf-caja"><b>' + S.info.icono + ' Grieta de rango ' + A.rango + '</b><br>' + S.info.nombre + '. ' + S.info.texto + '<br><small>Está ' + A.lugar + ' y lleva a: ' + M.ZONAS[A.zona].nombre + '.<br>Jefe: ' + S.datos.jefe.nombre + ' (' + S.datos.jefe.rasgos.map((k) => RASGOS[k].ayuda).join('; ') + ').' + (S.otro ? '<br>Y también: ' + S.otro.nombre + '.' : '') + '</small></div>';
      else h += '<div class="sf-caja">No hay ninguna grieta abierta. La próxima es de rango <b>' + B.rango + '</b> y se abre sola en unos ' + Math.max(1, Math.ceil(falta / 60)) + ' minutos.<br><br><button class="sf-b" id="sf-buscar" style="width:100%"' + (C.gemas < BUSCAR ? ' disabled' : '') + '>🐾 Que Brasa busque otra ahora · ' + BUSCAR + ' 💎</button></div>';
      h += '<div class="sf-h">Mejoras</div>' + Object.entries(MEJORAS).map(([k, q]) => '<div class="sf-fila"><span>' + q.icono + ' ' + q.nombre + ' ' + '●'.repeat(nivel(k)) + '○'.repeat(q.costo.length - nivel(k)) + '<small>' + q.texto + '</small></span><button class="sf-b" data-mejora="' + k + '"' + (alcanza(k) ? '' : ' disabled') + '>' + (costo(k) == null ? 'Al máximo' : costo(k) + ' ' + q.con) + '</button></div>').join('');
      h += '<div class="sf-h">Pieles de Brasa</div><div class="sf-pieles">' + Object.entries(PIELES).map(([k, q]) => { const ok = B.pieles.includes(k); return '<button class="sf-piel' + (B.piel === k ? ' sigue' : '') + '" data-piel="' + k + '"' + (ok ? '' : ' disabled') + '><i style="background:' + q.muestra + '"></i>' + (ok ? q.nombre : '🔒 Rango ' + q.rango) + '</button>'; }).join('') + '</div>';
      h += '<div class="sf-h">Poderes</div>' + PODERES.map((q) => '<div class="sf-fila"><span>' + (tiene(q.id) ? q.icono + ' ' + q.nombre + '<small>' + q.texto + '</small>' : '🔒 ' + q.nombre + '<small>Cerrá una grieta de rango ' + q.rango + '</small>') + '</span></div>').join('');
      const m = Object.keys(B.mejores).map(Number).sort((a, b) => b - a).slice(0, 5);
      h += '<div class="sf-h">Récords</div><div class="sf-caja">' + (B.cerradas ? 'Rango más alto: <b>' + B.record + '</b> · grietas cerradas: <b>' + B.cerradas + '</b>' + m.map((r) => '<br><small>Rango ' + r + ' · mejor tiempo ' + reloj(B.mejores[r]) + '</small>').join('') : 'Todavía no cerraste ninguna.') + '</div>';
      c.innerHTML = h;
      const b = c.querySelector('#sf-buscar'); if (b) b.addEventListener('click', () => { buscar(); refrescar(); });
      for (const q of c.querySelectorAll('[data-mejora]')) q.addEventListener('click', () => { comprar(q.dataset.mejora); refrescar(); });
      for (const q of c.querySelectorAll('[data-piel]')) q.addEventListener('click', () => { vestir(q.dataset.piel); refrescar(); });
    }
    telefono.registrar(() => (libre() ? [{ id: 'sinfin', icono: '🌀', nombre: 'Las grietas sin fin', objetivo: B.abierta ? (HP.zonaActual ? 'Cerrá la grieta' : 'Grieta de rango ' + B.abierta.rango + ', ' + B.abierta.lugar) : 'Esperá la próxima o buscala en 🌀 Grietas', hecha: false, activa: !!B.abierta, extra: '', x: B.abierta && !HP.zonaActual ? B.abierta.x : null, z: B.abierta && !HP.zonaActual ? B.abierta.z : null }] : []));
    // en el taller mecánico también se mejora
    HP.puntos.push({ extra: true, x: 21, z: -50.4, r: 2.4, aviso: 'Mejorar armas y motores 🔧', activo: () => misiones.completa, al: () => telefono.abrir('grietas') });
    const marcas = HP.marcasMapa || (() => []);
    HP.marcasMapa = () => (B.abierta && libre() && !HP.zonaActual ? marcas().concat([{ x: B.abierta.x, z: B.abierta.z, icono: '🌀' }]) : marcas());

    // =====================================================================
    // cada cuadro
    // =====================================================================
    function actualizar(dt, t) {
      if (!libre()) { sitio.visible = false; return; }
      if (!(HP.cine && HP.cine.activa)) B.reloj += dt;
      const est = grietas.estado, A = B.abierta; bloqueo = Math.max(0, bloqueo - dt);
      if (est && est.sf) { if (A && B.dentro) { if (!J.muerto) A.t += dt; if (est.fase === 'jefe') rasgos(est, dt); } sitio.visible = false; return; }
      if (HP.zonaActual) { sitio.visible = false; return; }
      if (!grietas.viajando) B.dentro = false;
      const cartel = document.getElementById('final');
      if ((!A || semana() > B.ultima) && semana() > B.ultima && cartel.hidden && !(HP.cine && HP.cine.activa)) { abrir(); return; } // la que no cerraste cambia de lugar y de forma
      if (!A) { sitio.visible = false; return; }
      sitio.visible = true; abre = Math.min(1, abre + dt * 0.6);
      raja.poner(abre * (0.94 + Math.sin(t * 2.2) * 0.06)); raja.g.rotation.y = camaraTP.yaw; haz.material.opacity = (0.1 + Math.sin(t * 1.6) * 0.03) * Math.max(0.12, Math.min(1, (Math.hypot(p.x - A.x, p.z - A.z) - 8) / 40)); // de cerca casi no se ve: encandilaba
      if (!bloqueo && !vehiculos.conduciendo && !grietas.viajando && !J.muerto && Math.hypot(p.x - A.x, p.z - A.z) < 0.9) entrar();
    }
    aplicar();
    const api = { datos: B, para, salio, salida, ajuste, vestirJefe, acompanante, cerrar, actualizar, abrir, entrar, buscar, comprar, vestir, aplicar, revivir, alPerfecto, pagina, armar, PIELES, PODERES, MEJORAS, RASGOS, CAMBIOS, SEMANA, get activa() { const Z = HP.zonaActual; return Z ? para(Z.i) && B.abierta : null; } };
    HP.sinFin = api;
    return api;
  };
})();
