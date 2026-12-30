// ============================================================
// Mundo abierto · la historia: actos 2, 3 y 4 (plan del juego, fase 7)
// ============================================================
// Sigue a historia.js, que la crea y le pasa sus ayudantes. Los pasos están en misiones.js.
// · Acto 2: la carrera de Mica (nivel 4) y la mina abandonada (5 y 6). Premio: el Rastreo.
// · Acto 3: el Coleccionista se lleva a Brasa y hay que perseguir el auto negro (7), y las ruinas de la
//   isla con su diario (8 y 9). Premio: Brasa ya es grande y se la puede montar.
// · Acto 4: la noche del pueblo (10), el cráter (11), el Dragón (12, dragon.js) y el final.
// También: volver a jugar un nivel desde el teléfono. Se guarda dónde ibas (R.rep), el nivel arranca de
// cero y, al terminarlo o dejarlo, todo vuelve a como estaba; queda anotada la mejor vez.
(function () {
  const HP = (window.HP = window.HP || {});
  const V3 = THREE.Vector3, lim = (v, a, b) => Math.max(a, Math.min(b, v));

  HP.crearHistoria2 = function (ctx) {
    const { escena, jugador, misiones, combate, tigre, grietas, vivo, telefono, cine, clima, cuervos, camaraTP, vehiculos: V, id, luego, charla, hud, receta, RECETAS, estrellas, reloj, NIVELES } = ctx;
    const M = HP.mundo, D = HP.guardado.datos, R = D.misiones.rugido, H = HP.historia, P = misiones.PASOS, J = combate.J, p = jugador.pos, tactil = HP.esTactil, PZ = misiones.PLAZA;
    const T = tigre.datos, son = (n, ...a) => HP.sonido && HP.sonido[n] && HP.sonido[n](...a), decir = (q, t, s = 7) => vivo.decir(q, t, s);
    const piso = (x, z) => (HP.piso || M.alturaEn)(x, z), yEn = (x, z) => M.alturaEn(x, z), E = cuervos.estado, moto = () => V.porId('moto'), USAR = tactil ? '✋' : 'E';
    if (T.rastreo === undefined) T.rastreo = T.etapa >= 2 || H.desde('rapto');

    // qué piezas tiene cada mitad de la mina, las islas y el cráter
    Object.assign(RECETAS, {
      mina1: { tipos: receta(['vagoneta', 'puente', 'giro', 'pinchos']), vel: 0.95 }, mina2: { tipos: receta(['gas', 'caen', 'vagoneta', 'prensa']), vel: 1.05 },
      islas1: { tipos: receta(['charco', 'caen', 'chorro', 'puente']), vel: 0.95 }, islas2: { tipos: receta(['chorro', 'giro', 'charco', 'pendulos']), vel: 1.1 },
      crater1: { tipos: receta(['lava', 'caen', 'roca', 'chorro']), vel: 1.1 }, dragon: { tipos: receta(['lava', 'roca', 'caen']), vel: 1 },
    });
    RECETAS.mina0 = RECETAS.mina1; RECETAS.islas0 = RECETAS.islas1; RECETAS.crater0 = RECETAS.crater1;

    // =====================================================================
    // el Coleccionista: sobretodo oscuro y sombrero
    // =====================================================================
    const colec = { g: new THREE.Group(), mixer: null, acc: {}, actual: null, visible: false, quiere: 'Idle', mira: null };
    colec.g.visible = false; escena.add(colec.g);
    function vestirColec() {
      if (colec.pedido) return; colec.pedido = true;
      HP.cargarGLB('GRANJERO_GLB', '../modelos/granjero.glb').then((gltf) => {
        const m = gltf.scene, h = {}, ropa = { Red: [0.018, 0.02, 0.028], LightBlue: [0.02, 0.02, 0.026], Beige: [0.014, 0.013, 0.014], Brown: [0.05, 0.05, 0.055], Brown2: [0.012, 0.01, 0.01] };
        m.traverse((o) => { if (o.isBone) h[o.name] = o; if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false; const l = [].concat(o.material).map((mt) => { const c = mt.clone(); c.metalness = 0; c.roughness = 0.8; if (ropa[mt.name]) c.color.setRGB(...ropa[mt.name]); return c; }); o.material = l.length === 1 ? l[0] : l; });
        HP.juntarPersona(m); m.scale.setScalar(1.06); colec.g.add(m); colec.g.updateMatrixWorld(true);
        const tela = new THREE.MeshStandardMaterial({ color: 0x0a0b0e, roughness: 1, envMapIntensity: 0.12, side: THREE.DoubleSide }), s = new V3();
        const pegar = (hueso, geo, y, z = 0) => { if (!hueso) return; hueso.getWorldScale(s); const o = new THREE.Mesh(geo, tela); o.scale.setScalar(1 / s.x); o.position.set(0, y / s.x, z / s.x); o.castShadow = true; hueso.add(o); };
        // el sobretodo: faldón abierto adelante, pecho, cuello levantado y mangas largas
        const faldon = new THREE.CylinderGeometry(0.2, 0.3, 0.74, 18, 3, true, 0.3, 5.68); faldon.scale(1, 1, 0.82); pegar(h.Hips, faldon, -0.27);
        const pecho = new THREE.CylinderGeometry(0.225, 0.2, 0.42, 18, 1, true, 0.34, 5.6); pecho.scale(1, 1, 0.8); pegar(h.Torso, pecho, 0.06);
        const cuello = new THREE.CylinderGeometry(0.135, 0.1, 0.12, 14, 1, true, 0.6, 5.08); pegar(h.Neck, cuello, 0.02, -0.01);
        const manga = (de, a, r0, r1) => { if (!de || !a) return; de.getWorldScale(s); const l = a.position.length(), g = new THREE.CylinderGeometry(r1 / s.x, r0 / s.x, l * 1.08, 12, 1); const o = new THREE.Mesh(g, tela); o.position.copy(a.position).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), a.position.clone().normalize()); o.castShadow = true; de.add(o); };
        for (const q of ['L', 'R']) { manga(h['UpperArm' + q], h['LowerArm' + q], 0.085, 0.07); manga(h['LowerArm' + q], h['Wrist' + q], 0.07, 0.075); }
        colec.mixer = new THREE.AnimationMixer(m); for (const c of gltf.animations) colec.acc[c.name] = colec.mixer.clipAction(c);
      }).catch(() => console.warn('[historia] sin el Coleccionista'));
    }
    function ponerColec(x, z, h, anim = 'Idle') { vestirColec(); colec.visible = true; colec.quiere = anim; colec.g.position.set(x, piso(x, z), z); colec.g.rotation.y = h; colec.camina = null; }
    const sacarColec = () => { colec.visible = false; };
    function moverColec(dt) {
      colec.g.visible = colec.visible; if (!colec.visible || !colec.mixer) return;
      if (colec.actual !== colec.quiere && colec.acc[colec.quiere]) { const a = colec.acc[colec.quiere]; a.reset().play(); if (colec.actual) a.crossFadeFrom(colec.acc[colec.actual], 0.25, false); colec.actual = colec.quiere; }
      const q = colec.g.position; if (colec.camina) { const c = colec.camina; q.x += Math.sin(c.h) * c.v * dt; q.z += Math.cos(c.h) * c.v * dt; q.y = piso(q.x, q.z); colec.g.rotation.y = c.h; }
      if (Math.hypot(q.x - p.x, q.z - p.z) < 90 || cine.activa) colec.mixer.update(dt);
    }

    // =====================================================================
    // el auto negro
    // =====================================================================
    let negro = null;
    function traerNegro() { if (!negro) { negro = HP.trafico.crearAuto('furgon', 0x0d0e10); negro.x = negro.z = 0; escena.add(negro.g); } negro.g.visible = true; return negro; }
    function quitarNegro() { if (negro) { escena.remove(negro.g); negro = null; } }
    function ponerNegro(x, z, h, v = 0, dt = 0) {
      const a = negro, tx = Math.sin(h), tz = Math.cos(h), l = a.T.largo * 0.32, f = piso(x + tx * l, z + tz * l), b = piso(x - tx * l, z - tz * l);
      Object.assign(a, { x, z, tx, tz, h, v }); a.g.position.set(x, (f + b) / 2, z); a.g.rotation.set(0, h + Math.PI, 0); a.g.rotateX(Math.atan2(f - b, 2 * l)); for (const w of a.ruedas) w.rotation.x -= v * dt / (a.radio || 0.35);
    }

    // ---------- escenas con cosas que pasan en el medio: si la salteás, lo que faltaba no pasa después ----------
    let enCurso = null;
    function contar(guion, marcas = []) {
      const e = { l: marcas.map(([s, fn]) => ({ s, fn })) }, fin = guion.alTerminar;
      guion.alTerminar = (x) => { if (enCurso === e) enCurso = null; fin(x); };
      cine.reproducir(guion); enCurso = e;
    }
    function moverEscena() { if (!enCurso || !cine.activa) return; const e = enCurso; for (const m of e.l) if (!m.hecho && cine.tiempo >= m.s) { m.hecho = true; m.fn(); } }

    // ---------- llevar al jugador a otro lado (bajándolo de lo que tenga abajo) ----------
    function llevarA(x, z, r = 0, cam) {
      if (V.conduciendo) { V.conduciendo.v = 0; V.conduciendo.vy = 0; V.bajar(); }
      grietas.llevar(x, z, r, cam == null ? r + Math.PI : cam);
    }
    const claro = (x, z, r = 1.2) => { const v = new V3(x, 0, z); M.colisiones.resolver(v, r, null); return { x: v.x, z: v.z, libre: Math.hypot(v.x - x, v.z - z) < 0.02 }; };
    // un lugar despejado y parejo alrededor de un punto
    function lugarPara(cx, cz, r, d0, d1, a0 = 0) {
      let mejor = null;
      for (let d = d0; d <= d1; d += 1.5) for (let k = 0; k < 16; k++) { const a = a0 + k * 0.3927, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; if (!claro(x, z, r).libre || !M.dentro(x, z)) continue; const n = M.normalEn(x, z).y; if (n > 0.985) return { x, z }; if (!mejor || n > mejor.n) mejor = { x, z, n }; }
      return mejor || { x: cx + d0, z: cz };
    }

    // =====================================================================
    // carteles de fin de acto y repetir niveles
    // =====================================================================
    let repTermino = false;
    const ACTOS = {
      1: [0, 3, 'Fin del acto 1 🐯', 'Encontraste a Brasa, arreglaste la moto del abuelo y cerraste el primer sello. Quedan tres… y Los Cuervos ya saben quién sos.', 'Brasa ya sabe rugir (R o 🐯). También podés usar el buggy. Mica te espera para correr.'],
      2: [4, 6, 'Fin del acto 2 🏍️', 'Le ganaste a Mica, venciste al Rey Hongo y descubriste para qué quieren los cristales grises.', 'Brasa aprendió a rastrear: H o 🐾 te muestra las huellas de lo que buscás.'],
      3: [7, 9, 'Fin del acto 3 📖', 'Rescataste a Brasa y encontraste el diario: el Coleccionista fue guardián, y perdió a su tigre en la Hondonada.', 'Brasa ya es grande: acercate y montala (' + USAR + '). Corre casi como la moto y salta muy alto.'],
      4: [10, 12, 'El rugido volvió al valle 🐯', 'Defendiste San Huellas, venciste al Dragón y sellaste la grieta grande. Gracias por jugar.', 'Podés seguir: hay monstruos de noche, carreras, pedidos de los vecinos, y en el teléfono (⭐ Niveles) podés repetir cualquier nivel.'],
    };
    function acto(n) { if (repTermino) return; const [a, b, t, x, nota] = ACTOS[n]; misiones.final(H.resumen(a, b), t, x, nota); }
    const INICIO = ['rayo', 'leyenda', 'canon1', 'canon2', 'carrera', 'mina1', 'mina2', 'rapto', 'islas1', 'islas2', 'noche0', 'crater1', 'dragon'], ZONA = { 2: 0, 3: 0, 5: 1, 6: 1, 8: 2, 9: 2, 11: 3, 12: 3 };
    const llego = () => (R.rep ? R.rep.paso : R.paso), ultimo = (n) => P.reduce((m, q, i) => (q.nivel === n ? i : m), -1);
    function listaNiveles() { const ahora = P[R.paso].nivel; return NIVELES.map((nombre, n) => ({ n, nombre, hecho: ultimo(n) < llego(), ahora: n === ahora, estrellas: estrellas(n), t: R.niveles[n] ? reloj(R.niveles[n].t) : '' })); }
    function limpiarTodo() {
      soltarPersecucion(); limpiarNoche(); if (HP.dragon) HP.dragon.quitar(); cuervos.soltarCarrera(); cuervos.terminarBanda(); sacarColec(); quitarNegro(); HP.actos && HP.actos.limpiar && HP.actos.limpiar();
      if (combate.oleada) combate.terminarOleada(false); J.vida = J.vidaMax; J.inv = 3;
    }
    function repetir(n) {
      if (cine.activa || grietas.viajando || J.muerto || !(ultimo(n) < llego())) return false;
      if (R.rep) volverAtras();
      const enMoto = V.conduciendo; if (enMoto) { enMoto.v = 0; V.bajar(); }
      R.rep = { n, paso: R.paso, piezas: R.piezas.slice(), sellos: R.sellos.slice(), cuervos: E.cuervos, cur: R.cur, hora: HP.diaNoche.hora, x: p.x, z: p.z, r: jugador.rumbo, ganadas: E.carrera.ganadas, dragonVisto: R.dragonVisto, etapa: T.etapa, exp: T.exp };
      limpiarTodo(); R.cur = null; R.nivelVisto = null; R.sellos = []; if (n === 1) { R.piezas = []; E.cuervos = 0; }
      HP.diaNoche.hora = 10; R.paso = misiones.idx(INICIO[n]); if (n === 0) { R.empezo = false; ctx.empezar(); } if (n === 12) R.dragonVisto = false;
      tigre.etapa = Math.min(T.etapa, n < 7 ? 1 : n < 10 ? 2 : 3); // Brasa, del tamaño que tenía
      HP.actos.preparar(); misiones.pintarObjetivo();
      const z = ZONA[n], Ra = vivo.RAMON;
      if (z != null) { const Z = M.ZONAS[z]; llevarA(Z.entrada.x, Z.entrada.z, Math.PI, 0); grietas.rehacer(); }
      else if (n === 0) llevarA(-4, 66, Math.PI, 0);
      else if (n === 4) { const q = cuervos.lugar(cuervos.SALIDA - 5, 1.8); V.poner(moto(), q.x, q.z, q.h); llevarA(q.x - q.tz * 2, q.z + q.tx * 2, q.h); }
      else if (n === 10) { V.poner(moto(), 4, -43, 0); llevarA(PZ.x + 22, PZ.z - 20, -1.2); }
      else { const q = lugarPara(Ra.x, Ra.z, 1, 5, 9); llevarA(q.x, q.z, Math.atan2(Ra.x - q.x, Ra.z - q.z)); }
      misiones.guardar(); luego(1, () => misiones.mensaje('↻ Repitiendo el nivel ' + n + '. Para dejarlo: teléfono → Niveles.')); return true;
    }
    // vuelve a poner la historia como estaba
    function volverAtras() {
      const q = R.rep; if (!q) return null; delete R.rep;
      R.paso = q.paso; R.piezas = q.piezas; R.sellos = q.sellos; R.cur = q.cur; E.cuervos = q.cuervos; R.empezo = true; R.dragonVisto = q.dragonVisto; HP.diaNoche.hora = q.hora; R.nivelVisto = P[R.paso].nivel; if (q.etapa) { if (T.etapa !== q.etapa) tigre.etapa = q.etapa; T.exp = q.exp; } return q;
    }
    function dejar() {
      if (!R.rep || cine.activa) return false;
      const q = volverAtras(); limpiarTodo(); HP.actos.preparar(); misiones.pintarObjetivo(); llevarA(q.x, q.z, q.r); if (HP.zonaActual) grietas.rehacer(); misiones.guardar(); misiones.mensaje('Volviste a donde ibas en la historia.'); return true;
    }
    // lo llama preparar() en cada paso nuevo: si terminaste el nivel que repetías, se vuelve
    function repeticion() {
      if (!R.rep || P[R.paso].nivel === R.rep.n) return;
      const n = R.rep.n, q = volverAtras(); repTermino = true;
      luego(0.4, () => {
        repTermino = false; limpiarTodo(); HP.actos.preparar(); misiones.pintarObjetivo(); llevarA(q.x, q.z, q.r); if (HP.zonaActual) grietas.rehacer(); misiones.guardar();
        misiones.final([n + '. ' + NIVELES[n] + ' · ' + estrellas(n) + ' · ' + reloj(R.niveles[n].t)], '¡Nivel ' + n + ' superado otra vez!', 'Acá está tu mejor vez. Volvés a donde ibas en la historia.', '');
      });
    }

    // =====================================================================
    // qué se ve en cada paso
    // =====================================================================
    let CH = null, NO = null; // la persecución y la noche
    const TALLER = { x: 29.6, z: -50.2 };
    function preparar(k) {
      HP.topeTigre = H.desde('noche0') ? 3 : H.desde('carrera') ? 2 : 1;
      if (H.desde('rapto')) { T.rastreo = true; if (T.etapa < 2) tigre.etapa = 2; } if (H.desde('noche0') && T.etapa < 3) tigre.etapa = 3;
      if (k !== 'rescate') soltarPersecucion(); else tigre.escena = { ver: false };
      if (k !== 'noche') limpiarNoche();
      HP.sinNoche = k === 'noche0' || k === 'noche'; H.sinMica = k === 'rescate';
      if (!['dragon'].includes(k) && HP.dragon) HP.dragon.quitar();
      if (k === 'fin') ponerColec(TALLER.x, TALLER.z, 2.6); else if (!cine.activa) sacarColec();
      if (k === 'crater0' && HP.diaNoche.hora > 17) HP.diaNoche.hora = 7.4;
      vivo.tomas.lugar = null;
      if (k === 'noche') { (D.combate || {}).fogata = 'pueblo'; }
      if (['rapto', 'rescate', 'noche0', 'crater1', 'dragon'].includes(k)) vestirColec();
    }

    // =====================================================================
    // acto 2 y premios de cada zona
    // =====================================================================
    // después de los tres focos la zona cambia de forma y aparecen tres cosas para juntar
    function cambio(i, lineas, aviso) {
      R.sellos = []; misiones.avanzar(); if (repTermino) return true; J.sacudon = 0.5; son('grieta', 1); J.inv = 4;
      const Z = M.ZONAS[i], f = grietas.grupos[i].refugio, y = yEn(Z.x, Z.z);
      cine.reproducir({ tomas: [{ de: [Z.x + 26, y + 15, Z.z + 26], a: [Z.x + 19, y + 10, Z.z + 29], mira: [Z.x, y + 2, Z.z], seg: lineas.reduce((s, l) => s + l[2], 0) }], lineas,
        alTerminar: () => { if (tigre.montado) tigre.bajar(); jugador.teletransportar(f.x + 1.8, f.z + 1.8, 0); J.refugio = f.id; J.vida = J.vidaMax; J.inv = 2; misiones.mensaje(aviso); } });
      return true;
    }
    function trasFocos(est) {
      const k = id();
      if (est.i === 1 && k === 'mina1') return cambio(1, [['Vos', '¡Se derrumba! Los túneles cambiaron.', 2.8], ['Vos', 'Esos cristales grises… son como el del Cuervo. Me los llevo antes que ellos.', 3.8]], 'Estás en el refugio 🔥. Juntá los tres cristales grises 💎 en las puntas de los senderos.');
      if (est.i === 2 && k === 'islas1') return cambio(2, [['Vos', 'Este lugar era de los guardianes. ¡Hay tigres tallados por todos lados!', 3.4], ['Vos', 'Alguien dejó páginas de un diario. Están firmadas… ¿por el Coleccionista?', 3.8]], 'Estás en el refugio 🔥. Buscá las tres páginas del diario 📖.');
      if (est.i === 3 && k === 'crater1') return cambio(3, [['Vos', 'El último foco se cerró… pero la grieta grande sigue abierta.', 3.2], ['Vos', 'Alguien está parado en el centro. Es él.', 2.8]], 'Descansá en el refugio 🔥 y andá al centro. Es la última pelea.');
      return false;
    }
    const DIARIO = ['«Hoy cumplí diez años. El abuelo me dejó dormir al lado de Trueno, mi tigre. Dice que soy un guardián.»', '«La Hondonada se abrió de noche. Trueno saltó para salvarme y la grieta se cerró. Lo escuché rugir del otro lado.»', '«Voy a juntar todos los cristales grises y todos los tigres. Voy a abrir la grieta grande, y lo voy a traer de vuelta.»'];
    const CRISTALES = ['Está helado… y zumba, como si tuviera algo adentro.', 'Mica tenía razón: Los Cuervos vienen a buscar esto.', '¡Ese ruido! Algo enorme se despertó en el centro.'];
    H.alJuntar = (i, n) => { if (i === 1) decir('Vos', CRISTALES[n - 1], 5); if (i === 2) decir('Diario del Coleccionista', DIARIO[n - 1], 9); };
    // Brasa en primer plano después de vencer a un jefe
    function escenaBrasa(lineas, medio, alTerminar) {
      if (tigre.montado) tigre.bajar();
      const B = tigre.B, d = Math.hypot(p.x - B.x, p.z - B.z), h = d > 0.5 ? Math.atan2(p.x - B.x, p.z - B.z) : jugador.rumbo, y = yEn(B.x, B.z), g = 1 + (T.etapa - 1) * 0.55, seg = lineas.reduce((s, l) => s + l[2], 0);
      tigre.escena = { ver: true, x: B.x, z: B.z, h, anim: 'Idle' };
      contar({ tomas: [{ de: [B.x + Math.sin(h + 0.8) * 3.6 * g, y + 1.1 * g, B.z + Math.cos(h + 0.8) * 3.6 * g], a: [B.x + Math.sin(h + 0.45) * 2.7 * g, y + 0.75 * g, B.z + Math.cos(h + 0.45) * 2.7 * g], mira: [B.x, y + 0.5 * g, B.z], seg }], lineas, alTerminar: () => { tigre.escena = null; alTerminar(); } }, medio ? [[lineas[0][2], () => medio(B, y)]] : []);
    }
    function alSellar(i) {
      const k = id();
      if (i === 1 && k === 'mina2') {
        luego(2.6, () => escenaBrasa([['Vos', '¡El Rey Hongo no molesta más! El segundo sello está cerrado.', 3.2], ['Vos', '¿Qué olés, Brasa? ¡Encontraste un rastro!', 3], ['Vos', 'Las huellas brillan… ¡Podés seguir a cualquiera!', 3]],
          (B, y) => { tigre.escena.anim = 'Eating'; combate.particulas(14, 'estrella', B.x, y + 0.6, B.z, 4); },
          () => { T.rastreo = true; if (T.etapa < 2) tigre.etapa = 2; misiones.avanzar(); acto(2); telefono.recibir('Don Ramón', '¿Cristales grises, decís? Vení ya a la granja, y traé a Brasa. Hay algo que no te conté.', 'ramon-acto2'); }));
        return true;
      }
      if (i === 2 && k === 'islas2') {
        luego(2.6, () => escenaBrasa([['Vos', 'El tercer sello… Y ese diario. Él también perdió a su tigre.', 3.6], ['Vos', '¡Brasa! ¡Mirá cómo creciste!', 2.8], ['Vos', 'Ya sos tan grande que podría subirme arriba tuyo.', 3.2]],
          (B, y) => { tigre.etapa = 3; tigre.sonar(1); tigre.onda(12); J.sacudon = 0.3; combate.particulas(24, 'estrella', B.x, y + 1.2, B.z, 7); },
          () => { tigre.etapa = 3; misiones.dar('diario'); misiones.avanzar(); acto(3); telefono.recibir('Tomás', '¡Se puso todo oscuro en el pueblo! Se abren grietas en la avenida. ¡Vení a la plaza, rápido!', 'tomas-noche'); }));
        return true;
      }
      return i === 3 && k === 'dragon'; // el final se cuenta aparte
    }

    // =====================================================================
    // nivel 7: el rapto y la persecución del auto negro
    // =====================================================================
    const AL = {
      rapto() {
        const Ra = vivo.RAMON, C = lugarPara(Ra.x, Ra.z, 2.6, 9, 17), h = Math.atan2(C.x - Ra.x, C.z - Ra.z), hA = h + Math.PI / 2;
        charla(Ra, [['Don Ramón', 'Con esos cristales alguien puede abrir la grieta grande, la del cráter.', 3.8], ['Don Ramón', 'Hace muchos años hubo un chico guardián que perdió a su tigre ahí adentro. Nunca volvió a ser el mismo.', 5], ['Vos', '¿Quién era?', 1.6], ['Don Ramón', '¿Escuchás un motor? ¡Cuidado, atrás tuyo!', 3]], () => {
          traerNegro(); ponerNegro(C.x, C.z, hA); const y = yEn(C.x, C.z), cx = C.x - Math.sin(h) * 2, cz = C.z - Math.cos(h) * 2, bx = cx + Math.sin(hA) * 1.3, bz = cz + Math.cos(hA) * 1.3;
          ponerColec(cx, cz, h + Math.PI); tigre.escena = { ver: true, x: bx, z: bz, h: h + Math.PI, anim: 'Idle_2_HeadLow' }; son('golpe', 0.5);
          const cam = [cx - Math.sin(h) * 5 + Math.sin(hA) * 2.5, y + 1.9, cz - Math.cos(h) * 5 + Math.cos(hA) * 2.5];
          contar({ tomas: [{ de: cam, a: [cam[0] + Math.sin(h) * 1.4, y + 1.6, cam[2] + Math.cos(h) * 1.4], mira: [cx, y + 1.1, cz], seg: 9.6 }, { de: [cam[0], y + 2.4, cam[2]], mira: [C.x, y + 1, C.z], mira2: [C.x + Math.sin(hA) * 14, y + 1, C.z + Math.cos(hA) * 14], seg: 3.4 }],
            lineas: [['El Coleccionista', 'Así que este es el último tigre del valle.', 3], ['Vos', '¡Brasa! ¡Soltala!', 1.8], ['El Coleccionista', 'Conmigo va a estar a salvo. Nadie va a perder otro tigre.', 4.6], ['Vos', '¡Se la lleva! ¡A la moto!', 3]],
            alTerminar: () => { quitarNegro(); sacarColec(); if (id() !== 'rapto') return; misiones.avanzar(); empezarPersecucion(); } },
            [[9.6, () => { tigre.escena = { ver: false }; sacarColec(); son('golpe', 0.4); }], [10.2, () => { if (negro) negro.arranca = { t: 0, x: C.x, z: C.z, h: hA }; }]]);
        });
        return false;
      },
      noche0() {
        const y = yEn(PZ.x, PZ.z); if (V.conduciendo) { V.conduciendo.v = 0; V.bajar(); }
        const cx = PZ.x, cz = PZ.z - 5.2, h = Math.atan2(p.x - cx, p.z - cz); ponerColec(cx, cz, h);
        cine.reproducir({ tomas: [{ de: [cx + Math.sin(h + 0.5) * 4.6, y + 1.7, cz + Math.cos(h + 0.5) * 4.6], a: [cx + Math.sin(h + 0.3) * 3.6, y + 1.5, cz + Math.cos(h + 0.3) * 3.6], mira: [cx, y + 1.25, cz], seg: 11 }, { de: [PZ.x + 15, y + 8, PZ.z - 16], a: [PZ.x + 13, y + 7, PZ.z - 13], mira: [PZ.x, y + 1, PZ.z], seg: 6.4 }],
          lineas: [['El Coleccionista', 'Llegás tarde. Ya tengo todos los cristales: este es el Corazón Gris.', 4.2], ['Vos', 'Leí tu diario. ¡Esa grieta no te va a devolver a Trueno!', 3.4], ['El Coleccionista', '¡Vos no sabés nada! La grieta del cráter ya está abierta.', 3.4], ['Don Ramón', 'Debajo de la fuente está la piedra que cuida al pueblo. ¡Que no la rompan!', 4]],
          alTerminar: () => { sacarColec(); combate.particulas(14, 'humo', cx, y + 1, cz, 3); if (id() === 'noche0') { misiones.avanzar(); } } });
        return false;
      },
    };

    const pista = cuervos.PISTA, SAL = cuervos.SALIDA;
    H.rescate = () => { if (CH && negro) return { x: negro.x, z: negro.z }; const q = cuervos.lugar(SAL, 1.6); return { x: q.x, z: q.z }; };
    { const q = cuervos.lugar(SAL, 1.6); HP.puntos.push({ extra: true, manejando: true, x: q.x, z: q.z, r: 8, aviso: 'Perseguir al auto negro 🏍️', activo: () => id() === 'rescate' && !CH && !cine.activa, al: () => empezarPersecucion() }); }
    const GOLPES = 4, DURA = 2.6; // cuánto tarda en poder recibir otro golpe (primero se frena y después acelera)
    function empezarPersecucion() {
      soltarPersecucion(); const m = moto(), q = cuervos.lugar(SAL, 1.6); if (!m) return;
      if (V.conduciendo && V.conduciendo !== m) { V.conduciendo.v = 0; V.bajar(); }
      if (tigre.montado) tigre.bajar(); tigre.escena = { ver: false };
      V.poner(m, q.x, q.z, q.h); if (V.conduciendo !== m) V.subir(m); camaraTP.mirarHacia(q.h + Math.PI, 0.8);
      traerNegro(); CH = { t: -1.4, s: SAL + 34, v: 0, lat: 1.2, golpes: 0, tGolpe: 0, lejos: 0, mio: SAL, esc: [], mica: null, fin: null };
      CH.esc = [['#b9b9b9', 24, -1.4], ['#c9a85a', 29, 2.8]].map(([c, s, lat], i) => { const n = cuervos.crear('cuervo', i ? 0x2a1a10 : 0x0c0c0e, { fileteado: c, vida: 1 }), r = cuervos.lugar(SAL + s, lat); n.s = SAL + s; n.lat = n.latObj = n.carril = lat; n.estado = 'corre'; cuervos.plantar(n, r.x, r.z, r.h); return n; });
      colocarNegro(0); misiones.mensaje('¡No lo dejes escapar! Chocalo de costado o de atrás hasta que pare.');
    }
    function colocarNegro(dt) { const r = cuervos.lugar(CH.s, CH.lat); ponerNegro(r.x, r.z, r.h + (CH.tGolpe > DURA - 0.9 ? Math.sin(CH.tGolpe * 14) * 0.12 : 0), CH.v, dt); }
    function soltarPersecucion() { if (!CH) return; for (const n of CH.esc) cuervos.quitar(n); if (CH.mica) cuervos.quitar(CH.mica); CH = null; quitarNegro(); }
    function actualizarPersecucion(dt) {
      if (!CH) { hud('🏍️ Volvé a la salida de la granja para perseguir al auto negro'); return; }
      const c = CH, mio = V.conduciendo, y = mio || p, L = pista.L; c.t += dt; c.tGolpe -= dt;
      if (c.fin) {
        c.fin.t += dt; c.v = Math.max(0, c.v - 9 * dt); if (c.fin.gano) { c.s += c.v * dt; colocarNegro(dt); if (Math.random() < dt * 14) combate.particulas(1, 'humo', negro.x + negro.tx * 1.8, negro.g.position.y + 1.1, negro.z + negro.tz * 1.8, 1.2); }
        for (const n of c.esc.concat(c.mica || [])) { if (n.estado === 'caido') cuervos.deslizar(n, dt); else cuervos.rodar(n, dt, pista, n === c.mica ? 0 : 24); cuervos.animar(n, dt); }
        if (c.fin.t > (c.fin.gano ? 2.6 : 3.4)) { if (c.fin.gano) escenaRescate(); else empezarPersecucion(); } return;
      }
      // por dónde vas vos
      let dm = 1e9, ms = c.mio; for (let s = Math.max(0, c.mio - 25); s < Math.min(L, c.mio + 45); s++) { const q = pista.P[Math.floor(s)], d = Math.hypot(q.x - y.x, q.z - y.z); if (d < dm) { dm = d; ms = s; } } if (dm < 60) c.mio = ms;
      // el auto: espera si te quedaste, y se cansa con los golpes
      const d = Math.hypot(negro.x - y.x, negro.z - y.z), q = pista.en(c.s + 7 + c.v * 0.8), final = c.s > L * 0.72;
      let vo = c.t < 0 ? 0 : Math.min(22.5, Math.sqrt(11 / Math.max(0.004, Math.abs(q.k)))) * (1 - c.golpes * 0.05); vo *= d > 120 ? 0.12 : d > 80 ? 0.4 : d > 50 ? 0.66 : d > 26 ? 0.86 : 1; if (final) vo *= 0.82; if (c.tGolpe > 0) vo *= c.tGolpe > DURA - 0.7 ? 0.6 : 1.22;
      c.v += lim(vo - c.v, -11 * dt, 8 * dt); c.s += c.v * dt; c.lat += lim(1.2 + Math.sin(c.t * 0.7) * 1.3 - c.lat, -1.6 * dt, 1.6 * dt); colocarNegro(dt);
      // el choque
      if (mio) {
        const rx = mio.x - negro.x, rz = mio.z - negro.z, lon = rx * negro.tx + rz * negro.tz, lat = rx * -negro.tz + rz * negro.tx, hl = negro.T.largo / 2 + 0.95, ha = negro.T.ancho / 2 + (mio.moto ? 0.55 : 1.1);
        if (Math.abs(lon) < hl && Math.abs(lat) < ha && Math.abs(mio.y - negro.g.position.y) < 1.8) {
          const deLado = ha - Math.abs(lat) < hl - Math.abs(lon), sg = Math.sign(deLado ? lat : lon) || 1; if (deLado) { const e = (ha - Math.abs(lat)) * sg; mio.x += -negro.tz * e; mio.z += negro.tx * e; } else { const e = (hl - Math.abs(lon)) * sg; mio.x += negro.tx * e; mio.z += negro.tz * e; if (sg < 0) mio.v = Math.min(mio.v, c.v + 1); }
          if (c.tGolpe <= 0) { c.golpes++; c.tGolpe = DURA; c.lat = lim(c.lat - (deLado ? sg * 0.7 : 0), -3, 3.4); mio.v *= 0.95; son('golpe', 0.7); combate.particulas(10, 'estrella', (mio.x + negro.x) / 2, negro.g.position.y + 0.8, (mio.z + negro.z) / 2, 5);
            if (c.golpes >= GOLPES) { c.fin = { gano: true, t: 0 }; son('exito'); misiones.mensaje('¡Lo paraste!'); } else misiones.mensaje(['¡Buen golpe! Otra vez.', '¡Pierde velocidad!', '¡Ya casi! Uno más.'][c.golpes - 1]); }
        }
      }
      // los escoltas se te cruzan; Mica viene a ayudarte
      if (!c.mica && c.t > 9 && (c.golpes >= 1 || c.t > 20)) { const n = (c.mica = cuervos.crear('mica', 0x1c6f7a, { fileteado: '#f3e7c4' })), s = Math.max(2, c.mio - 16), r = cuervos.lugar(s, -2.6); n.s = s; n.lat = n.latObj = -2.6; n.v = 24; n.estado = 'corre'; cuervos.plantar(n, r.x, r.z, r.h); n.v = 24; decir('Mica', '¡Me cansé de Los Cuervos! Yo te saco a estos de encima, vos seguí al auto.', 6); }
      const vivos = c.esc.filter((n) => n.estado !== 'caido');
      for (const n of c.esc) {
        if (n.estado === 'caido') { cuervos.deslizar(n, dt); cuervos.animar(n, dt); continue; }
        const dy = Math.hypot(n.x - y.x, n.z - y.z), k = pista.en(n.s + 5 + n.v * 0.75).k, gap = n.s - c.mio; n.tGolpe -= dt;
        let v = c.t < 0 ? 0 : Math.min(25, Math.sqrt(12 / Math.max(0.004, Math.abs(k)))) * (gap > 40 ? 0.35 : gap > 14 ? 0.8 : gap < -6 ? 1.12 : 0.98); if (n.s > c.s - 6) v = Math.min(v, c.v * 0.9); if (n.s > L - 12) v = 0;
        const suLat = mio ? lim(-(y.x - pista.en(c.mio).x) * pista.en(c.mio).tz + (y.z - pista.en(c.mio).z) * pista.en(c.mio).tx, -3, 3.4) : n.carril; n.latObj = gap > 0 && gap < 20 ? suLat : n.carril;
        cuervos.rodar(n, dt, pista, v); cuervos.animar(n, dt);
        if (mio && dy < (mio.moto ? 1.7 : 2.5) && Math.abs(mio.y - n.y) < 1.4) { cuervos.voltear(n, (n.x - y.x) / (dy || 1), (n.z - y.z) / (dy || 1)); mio.v *= 0.9; misiones.mensaje('¡Un Cuervo menos!'); }
      }
      if (c.mica) { const n = c.mica, b = vivos.filter((o) => o.s > n.s - 4).sort((a, e) => a.s - e.s)[0], g = b ? b.s - n.s : c.mio + 7 - n.s; n.latObj = b ? (g < 14 ? b.lat : -2.6) : -2.8; const k = pista.en(n.s + 5 + n.v * 0.75).k; cuervos.rodar(n, dt, pista, n.s > L - 14 ? 0 : Math.min(30, Math.sqrt(15 / Math.max(0.004, Math.abs(k)))) * (b ? 1.05 : lim(0.9 + g * 0.02, 0.5, 1.1))); cuervos.animar(n, dt); if (b && c.t > 14 && Math.hypot(b.x - n.x, b.z - n.z) < 1.9) { cuervos.voltear(b, (b.x - n.x) / 1.9, (b.z - n.z) / 1.9); misiones.mensaje('¡Mica volteó a un Cuervo!'); } }
      c.lejos = d > 230 ? c.lejos + dt : 0;
      if (c.s > L - 10 || c.lejos > 12) { c.fin = { gano: false, t: 0 }; son('fallo'); misiones.mensaje('Se escapó… ¡Otra vez desde la salida!'); return; }
      hud('🚗 El auto negro a <em' + (d > 80 ? ' class="alerta"' : '') + '>' + Math.round(d) + ' m</em> · golpes <em>' + '▮'.repeat(c.golpes) + '▯'.repeat(GOLPES - c.golpes) + '</em> · ruta ' + Math.round(lim(c.s / L, 0, 1) * 100) + '%');
    }
    function escenaRescate() {
      const a = negro, y = a.g.position.y, lx = -a.tz, lz = a.tx; if (V.conduciendo) { V.conduciendo.v = 0; V.conduciendo.vy = 0; V.bajar(); }
      const bx = a.x + lx * 2.7, bz = a.z + lz * 2.7, hB = Math.atan2(lx, lz), cx = a.x + lx * 1.5 + a.tx * 2.7, cz = a.z + lz * 1.5 + a.tz * 2.7;
      jugador.teletransportar(bx + lx * 1.7, bz + lz * 1.7, hB + Math.PI); tigre.escena = { ver: true, x: bx, z: bz, h: hB, anim: 'Idle' }; ponerColec(cx, cz, hB);
      const mc = CH.mica; if (mc) { cuervos.plantar(mc, a.x - a.tx * 5 + lx * 3.4, a.z - a.tz * 5 + lz * 3.4, Math.atan2(a.tx, a.tz)); mc.estado = 'corre'; }
      contar({ tomas: [
        { de: [bx + lx * 4.4 - a.tx * 3.4, y + 1.9, bz + lz * 4.4 - a.tz * 3.4], a: [bx + lx * 3.4 - a.tx * 2.6, y + 1.5, bz + lz * 3.4 - a.tz * 2.6], mira: [bx, y + 0.8, bz], seg: 5 },
        { de: [cx + lx * 4.4, y + 1.7, cz + lz * 4.4], a: [cx + lx * 3.8 - a.tx, y + 1.6, cz + lz * 3.8 - a.tz], mira: [cx, y + 1.2, cz], mira2: [cx + a.tx * 4, y + 1.2, cz + a.tz * 4], seg: 6 },
        { de: [a.x - a.tx * 1 + lx * 4.4, y + 1.6, a.z - a.tz * 1 + lz * 4.4], a: [a.x - a.tx * 1.8 + lx * 4.2, y + 1.5, a.z - a.tz * 1.8 + lz * 4.2], mira: [a.x - a.tx * 5 + lx * 3.2, y + 1.15, a.z - a.tz * 5 + lz * 3.2], seg: 7.4 }],
        lineas: [['Vos', '¡Brasa! ¿Estás bien? Ya pasó, ya pasó.', 3.4], ['El Coleccionista', 'No entendés… Yo solo quiero lo que me sacaron.', 3.6], ['El Coleccionista', '¡Quedátela! Con los cristales me alcanza.', 3.6], ['Mica', 'Yo andaba con ellos porque no tenía a nadie. Ya no. Ahora corro con vos.', 4.2], ['Mica', 'Él siempre va a unas ruinas, al oeste, donde está el tercer portal.', 3.6]],
        alTerminar: () => {
          sacarColec(); if (id() !== 'rescate') return; const rep = !!R.rep; tigre.escena = null; misiones.avanzar(); if (rep) return;
          // de vuelta en el valle, cerca del portal 3
          const q = vivo.portales[2], s = lugarPara(q.x + q.nx * 14, q.z + q.nz * 14, 1.2, 0, 8), h = Math.atan2(q.x - s.x, q.z - s.z); llevarA(s.x, s.z, h); const m = claro(s.x + 2.4, s.z + 1, 0.8); V.poner(moto(), m.x, m.z, h);
          luego(1.5, () => misiones.mensaje('Volvieron juntos al valle. El portal 3 está acá adelante.')); telefono.recibir('Mica', 'Cambié el casco. Desde hoy soy de tu banda. Cuidá a esa tigresa.', 'mica-amiga');
        } }, [[8.2, () => { colec.quiere = 'Run'; colec.camina = { h: Math.atan2(a.tx, a.tz), v: 5.5 }; }]]);
    }

    // =====================================================================
    // nivel 10: la noche de San Huellas
    // =====================================================================
    const OLAS = [['parasito', 'parasito', 'parasito', 'zombi', 'zombi'], ['esqueleto', 'esqueleto', 'calabaza', 'calabaza', 'mutante', 'mutante'], ['warrok', 'nightshade', 'nightshade', 'zombi', 'zombi', 'esqueleto']], VIDA_FUENTE = 60;
    const rajas = []; let bocas = null;
    const geoPi = new THREE.IcosahedronGeometry(0.09, 0), matPi = new THREE.MeshStandardMaterial({ color: 0xa09a90, roughness: 0.9 }), tiros = [];
    // por dónde entran: tres lugares despejados alrededor de la fuente, con camino libre hasta ella
    function buscarBocas() {
      if (bocas) return bocas; const l = [];
      for (let k = 0; k < 48; k++) { const a = k / 48 * 6.283, ux = Math.sin(a), uz = Math.cos(a); let d = 5; while (d < 24 && claro(PZ.x + ux * d, PZ.z + uz * d, 0.75).libre) d += 0.5; l.push({ a, d: d - 1.2, ux, uz }); }
      bocas = []; for (const q of l.sort((x, y) => y.d - x.d)) { if (bocas.every((b) => Math.abs(Math.atan2(Math.sin(b.a - q.a), Math.cos(b.a - q.a))) > 1.25)) bocas.push(q); if (bocas.length === 3) break; }
      return (bocas = bocas.map((q) => ({ x: PZ.x + q.ux * Math.min(20, q.d), z: PZ.z + q.uz * Math.min(20, q.d), ux: q.ux, uz: q.uz })));
    }
    const golpeFuente = (dano, e) => { if (!NO || NO.fin) return 'nada'; NO.vida = Math.max(0, NO.vida - dano); NO.tGolpe = 0.4; J.sacudon = Math.max(J.sacudon, 0.06); combate.particulas(5, 'humo', (e.x * 2 + PZ.x) / 3, e.y + 0.8, (e.z * 2 + PZ.z) / 3, 2); return 'bloqueado'; };
    // a quién van: a la fuente, salvo que los tengas encima o les hayas pegado
    function blanco(e) {
      const d = Math.hypot(p.x - e.x, p.z - e.z); if (e.vida < (e.vidaVista == null ? e.vidaMax : e.vidaVista)) e.enojo = 6; e.vidaVista = e.vida; if (e.enojo > 0) e.enojo -= 1 / 60;
      if (!J.muerto && (d < 2.6 || (e.enojo > 0 && d < 12))) return null;
      const x = e.x - PZ.x, z = e.z - PZ.z, l = Math.hypot(x, z) || 1; return { x: PZ.x + x / l * 3.3, z: PZ.z + z / l * 3.3, y: e.y, golpe: golpeFuente };
    }
    function empezarNoche() {
      limpiarNoche(); const B = buscarBocas(); vivo.ramon.lugar = null;
      B.forEach((b, i) => { const r = HP.rajaduras.crear(0xff5a2a, 4.4); r.g.position.set(b.x, yEn(b.x, b.z), b.z); escena.add(r.g); r.k = 0.02; rajas[i] = r; });
      const am = [[2.35, 'Tomás'], [-2.35, 'Don Ramón'], [0.2, 'Mica']].map(([a, quien]) => { const q = claro(PZ.x + Math.sin(a) * 5.2, PZ.z + Math.cos(a) * 5.2, 0.5); return { quien, x: q.x, z: q.z, t: 1 + Math.random() * 2 }; });
      vivo.tomas.lugar = { x: am[0].x, z: am[0].z, h: Math.atan2(am[0].x - PZ.x, am[0].z - PZ.z) }; vivo.ramon.lugar = { x: am[1].x, z: am[1].z, h: Math.atan2(am[1].x - PZ.x, am[1].z - PZ.z) };
      const mica = cuervos.crear('mica', 0x1c6f7a, { fileteado: '#f3e7c4' }); cuervos.plantar(mica, am[2].x, am[2].z, Math.atan2(am[2].x - PZ.x, am[2].z - PZ.z) + 1.2);
      NO = { ola: 0, vida: VIDA_FUENTE, lista: [], t: -2.5, tGolpe: 0, am, mica, fin: false }; misiones.mensaje('¡Vienen por la fuente! Que no la rompan.');
    }
    function limpiarNoche() {
      for (const r of rajas) escena.remove(r.g); rajas.length = 0; for (const t of tiros) escena.remove(t.m); tiros.length = 0;
      if (!NO) return; for (const e of NO.lista) if (!e.quitado) combate.quitar(e); cuervos.quitar(NO.mica); NO = null; vivo.tomas.lugar = null; vivo.ramon.lugar = null;
    }
    function soltarOla(n) {
      const B = buscarBocas(), l = OLAS[n].slice(0, tactil ? 5 : 9);
      NO.lista = l.map((tipo, i) => {
        const b = B[i % B.length], k = (Math.floor(i / B.length) - 0.5) * 1.8, x = b.x - b.ux * 2.6 - b.uz * k, z = b.z - b.uz * 2.6 + b.ux * k;
        const e = combate.crearEnemigo(tipo, x, z, { oleada: true, blanco, T: { detecta: 90, huye: false, rodea: false } }); HP.rajaduras.salir(e, b.x, b.z, 0.3 + Math.floor(i / B.length) * 1.6 + (i % 3) * 0.4); return e;
      });
      son('oleada'); son('grieta', 1); combate.mensaje('Oleada ' + (n + 1) + ' de 3', 1.8, '#ffd36b');
    }
    function moverTiros(dt) {
      for (let i = tiros.length - 1; i >= 0; i--) { const q = tiros[i]; q.t += dt; const k = Math.min(1, q.t / q.dura), e = q.e; q.m.position.set(q.x + (e.x - q.x) * k, q.y + (e.y + e.alto * 0.6 - q.y) * k + Math.sin(k * 3.14) * 1.1, q.z + (e.z - q.z) * k);
        if (k >= 1) { escena.remove(q.m); tiros.splice(i, 1); if (!e.quitado && e.estado !== 'muere') { const h = J.hitstop, s = J.sacudon, v = e.vidaVista; combate.danar(e, 0.5, 0, 0, 0); if (v != null) e.vidaVista = e.vida; J.hitstop = h; J.sacudon = s; } } }
    }
    function actualizarNoche(dt) {
      if (!NO) empezarNoche(); const n = NO, d = Math.hypot(p.x - PZ.x, p.z - PZ.z); n.t += dt; n.tGolpe -= dt;
      rajas.forEach((r) => { r.k = lim(r.k + dt * (n.fin ? -0.9 : 0.8), 0, 1); r.g.visible = r.k > 0.02; r.poner(r.k); r.g.rotation.y = camaraTP.yaw; }); moverTiros(dt); if (n.mica) cuervos.animar(n.mica, dt);
      if (n.fin) return;
      const vivos = n.lista.filter((e) => !e.quitado);
      // los amigos tiran piedras
      for (const a of n.am) { if ((a.t -= dt) > 0) continue; a.t = 2.2 + Math.random(); const e = vivos.filter((q) => q.estado !== 'aparece' && q.estado !== 'muere').sort((x, z) => Math.hypot(x.x - a.x, x.z - a.z) - Math.hypot(z.x - a.x, z.z - a.z))[0]; if (!e || Math.hypot(e.x - a.x, e.z - a.z) > 16) continue; const m = new THREE.Mesh(geoPi, matPi); escena.add(m); tiros.push({ m, e, x: a.x, y: yEn(a.x, a.z) + 1.5, z: a.z, t: 0, dura: 0.55 }); }
      if (d > 75 && !J.muerto) { limpiarNoche(); misiones.mensaje('Te alejaste de la plaza. Volvé: los monstruos siguen ahí.'); NO = null; esperaNoche = true; return; }
      if (n.vida <= 0) { son('fallo'); for (const e of vivos) { combate.particulas(8, 'humo', e.x, e.y + 0.5, e.z, 2); combate.quitar(e); } n.lista = []; n.vida = VIDA_FUENTE; n.t = -5; n.soltada = false; misiones.mensaje('La fuente no aguantó… Los vecinos la arreglaron. ¡Otra vez la oleada ' + (n.ola + 1) + '!'); return; }
      if (!n.soltada) { if (n.t > 0) { n.soltada = true; soltarOla(n.ola); } }
      else if (!vivos.length) { n.soltada = false; n.ola++; n.t = -4; J.vida = J.vidaMax; combate.soltarGemas(p.x, p.z, 4 + n.ola * 2); if (n.ola >= 3) { finNoche(); return; } n.vida = Math.min(VIDA_FUENTE, n.vida + 15); misiones.mensaje(['¡Bien! Vienen más: ahora son más rápidos.', '¡La última! Y viene uno enorme.'][n.ola - 1]); }
      const k = Math.ceil(n.vida / VIDA_FUENTE * 10); hud('⛲ Fuente <em' + (k < 4 || n.tGolpe > 0 ? ' class="alerta"' : '') + '>' + '▮'.repeat(k) + '▯'.repeat(10 - k) + '</em> · oleada ' + (n.ola + 1) + ' de 3 · quedan <em>' + (n.soltada ? vivos.length : '…') + '</em>');
    }
    let esperaNoche = false;
    function finNoche() {
      NO.fin = true; son('exito'); const y = yEn(PZ.x, PZ.z);
      luego(1.6, () => { if (!NO) return; const a = NO.am[2]; if (tigre.montado) tigre.bajar();
        cine.reproducir({ tomas: [{ de: [PZ.x + 11, y + 5, PZ.z + 12], a: [PZ.x + 8.5, y + 3, PZ.z + 10], mira: [PZ.x, y + 1.6, PZ.z], seg: 5.4 }, { de: [a.x + (a.x - PZ.x) * 0.75 + 1, y + 2.5, a.z + (a.z - PZ.z) * 0.75], a: [a.x + (a.x - PZ.x) * 0.6 + 0.6, y + 2.2, a.z + (a.z - PZ.z) * 0.6], mira: [a.x, y + 1.2, a.z], seg: 7 }],
          lineas: [['Tomás', '¡Se van! ¡Lo logramos! ¡Todo el pueblo ayudó!', 3], ['Don Ramón', 'Pero la grieta del cráter sigue abierta. Falta el último sello.', 3.6], ['Mica', 'El Coleccionista se fue para allá. Andá con Brasa: es más rápida que cualquier moto.', 4.4]],
          alTerminar: () => { if (id() !== 'noche') return; misiones.avanzar(); luego(1.4, () => misiones.mensaje('Amanece. Montá a Brasa (' + USAR + ') y cruzá el portal 4, al norte.')); telefono.recibir('Don Ramón', 'El portal 4 está al norte del valle. Mi abuelo nunca volvió de ahí. Vos sí vas a volver.', 'ramon-crater'); } }); });
    }

    // =====================================================================
    // nivel 12: el Dragón y el final
    // =====================================================================
    let intro = false, finDragon = false, epilogo = null;
    function empezarDragon(Z) {
      const larga = !R.dragonVisto; intro = true; R.dragonVisto = true; if (tigre.montado) tigre.bajar();
      const d = Math.hypot(p.x - Z.x, p.z - Z.z) || 1, ux = (p.x - Z.x) / d, uz = (p.z - Z.z) / d, sx = -uz, sz = ux, y = yEn(Z.x, Z.z), h = Math.atan2(ux, uz), q = claro(Z.x + ux * 13, Z.z + uz * 13, 0.8); HP.dragon.alMorir = finalDragon;
      jugador.teletransportar(q.x, q.z, h + Math.PI); J.vida = J.vidaMax;
      if (!larga) { HP.dragon.salir(Z.x, Z.z, h, 3); misiones.mensaje('¡El Dragón vuelve a salir!'); luego(1, () => { intro = false; }); return; }
      const c = claro(Z.x + ux * 5 + sx * 3, Z.z + uz * 5 + sz * 3, 0.6); ponerColec(c.x, c.z, h + 0.5);
      contar({ tomas: [
        { de: [c.x + ux * 4.4 + sx * 1.6, y + 1.8, c.z + uz * 4.4 + sz * 1.6], a: [c.x + ux * 3.4 + sx, y + 1.6, c.z + uz * 3.4 + sz], mira: [c.x, y + 1.3, c.z], seg: 8.6 },
        { de: [Z.x + ux * 17 + sx * 5, y + 3, Z.z + uz * 17 + sz * 5], a: [Z.x + ux * 15 + sx * 3, y + 2.2, Z.z + uz * 15 + sz * 3], mira: [Z.x, y + 6, Z.z], mira2: [Z.x, y + 3.4, Z.z], seg: 6.8 }],
        lineas: [['El Coleccionista', 'Con el Corazón Gris voy a abrir la Hondonada del todo. ¡Trueno, volvé conmigo!', 4.8], ['Vos', '¡Pará! ¡Algo viene, y no es tu tigre!', 3], ['El Coleccionista', '¡No! ¡No me obedece! ¡No lo puedo controlar!', 3.4], ['Vos', '¡Juntos, Brasa!', 2.4]],
        alTerminar: () => { if (!HP.dragon.e) HP.dragon.salir(Z.x, Z.z, h, 1.5); sacarColec(); intro = false; J.inv = 1.5; camaraTP.mirarHacia(h, 0.8); misiones.mensaje(tactil ? 'Esquivá (↪) lo que se marca en rojo y pegale cuando descansa.' : 'Esquivá (K) lo que se marca en rojo y pegale cuando descansa.'); } },
        [[8.8, () => { HP.dragon.salir(Z.x, Z.z, h, 5); son('grieta', 1); J.sacudon = 0.4; }], [10.5, () => { colec.quiere = 'Run'; colec.camina = { h: h - 1.2, v: 5 }; }]]);
    }
    function actualizarDragon() {
      const Z = M.ZONAS[3], dr = HP.dragon; if (dr.e && dr.e.quitado) dr.quitar();
      if (HP.zonaActual !== Z) { if (dr.e) dr.quitar(); return; }
      if (finDragon || intro) return; const est = grietas.estado; if (!est || est.fase !== 'dragon') return;
      if (!dr.e) { if (est.G.centro.k > 0.8 && Math.hypot(p.x - Z.x, p.z - Z.z) < 23 && !J.muerto) empezarDragon(Z); return; }
      const e = dr.e, k = Math.ceil(Math.max(0, e.vida) / e.vidaMax * 14); hud('🐉 El Dragón <em>' + '▮'.repeat(k) + '▯'.repeat(14 - k) + '</em>' + (e.d.est === 'vuela' ? (tigre.montado ? ' · bajate y tirale con la honda' : ' · honda (' + (tactil ? '🪨' : 'F') + '): ' + e.d.piedras + '/4') : e.d.est === 'descansa' ? ' · ¡ahora, pegale!' : ''));
    }
    // vencido: Brasa y el espíritu de Trueno rugen juntos, y la grieta se cierra
    let trueno = null;
    function finalDragon(e) {
      finDragon = true; const Z = M.ZONAS[3]; if (tigre.montado) tigre.bajar();
      const h = e.h, y = yEn(e.x, e.z), ux = Math.sin(h), uz = Math.cos(h), sx = uz, sz = -ux, a = { x: e.x + ux * 9.5, z: e.z + uz * 9.5 }; // delante del dragón
      const lugar = (l, f) => claro(a.x + sx * l + ux * f, a.z + sz * l + uz * f, 0.5), yo = lugar(-2.2, 0.6), br = lugar(-0.3, 0), co = lugar(3.4, 0.8), tr = lugar(1.7, -0.6), mirar = h + Math.PI;
      jugador.teletransportar(yo.x, yo.z, mirar); tigre.escena = { ver: true, x: br.x, z: br.z, h: mirar, anim: 'Idle' }; ponerColec(co.x, co.z, mirar);
      trueno = trueno || tigre.fantasma(); trueno.g.position.set(tr.x, yEn(tr.x, tr.z), tr.z); trueno.g.rotation.y = mirar; trueno.meta = 0; escena.add(trueno.g);
      const fre = [a.x - ux * 3.6, y + 1.5, a.z - uz * 3.6];
      contar({ tomas: [
        { de: [a.x + ux * 7 - sx * 3, y + 3, a.z + uz * 7 - sz * 3], a: [a.x + ux * 5.4 - sx * 2, y + 2.4, a.z + uz * 5.4 - sz * 2], mira: [e.x, y + 1.4, e.z], seg: 4 },
        { de: [co.x - ux * 3.6 - sx * 0.4, y + 1.7, co.z - uz * 3.6 - sz * 0.4], a: [co.x - ux * 3 - sx * 0.8, y + 1.6, co.z - uz * 3 - sz * 0.8], mira: [co.x, y + 1.3, co.z], mira2: [tr.x, y + 1.0, tr.z], seg: 9.6 },
        { de: [fre[0] - sx, fre[1], fre[2] - sz], a: [fre[0] + sx * 0.6, fre[1] - 0.2, fre[2] + sz * 0.6], mira: [a.x + sx * 0.8, y + 1, a.z + sz * 0.8], seg: 4.2 },
        { de: [a.x + ux * 8, y + 4, a.z + uz * 8], a: [a.x + ux * 10, y + 5, a.z + uz * 10], mira: [e.x, y + 2.6, e.z], seg: 6 }],
        lineas: [['Vos', '¡Cayó!', 2.4], ['El Coleccionista', 'Lo arruiné todo. Yo solo quería verlo una vez más…', 4.4], ['El Coleccionista', '¿Trueno? ¿Sos vos?', 3.4], ['El Coleccionista', 'Ya entiendo. Nunca te fuiste. Perdoname, amigo.', 4.2], ['Brasa y Trueno', '¡¡GROOOAAAR!!', 3.6], ['El Coleccionista', 'Chau, Trueno. Gracias por cuidarme.', 3.4]],
        alTerminar: () => {
          trueno.meta = 0; luego(2, () => escena.remove(trueno.g)); HP.dragon.quitar(); if (!D.grietas.selladas.includes(3)) grietas.sellar(); finDragon = false; sacarColec(); if (id() !== 'dragon') return;
          misiones.dar('collar'); tigre.escena = null; misiones.avanzar(); if (repTermino) return; empezarEpilogo(); void Z;
        } }, [[7.4, () => { trueno.meta = 1; combate.particulas(20, 'estrella', tr.x, y + 1, tr.z, 4); }], [14.4, () => { tigre.escena.anim = 'Attack'; trueno.anim('Attack'); tigre.sonar(1.2); tigre.sonar(0.6); tigre.onda(16); J.sacudon = 0.5; HP.dragon.cenizas(); }], [17.8, () => grietas.sellar()]]);
    }
    function empezarEpilogo() {
      epilogo = { t: 0 }; clima.forzar('despejado'); HP.diaNoche.hora = 7.8; llevarA(PZ.x + 1.6, PZ.z - 6.4, 0); const y = yEn(PZ.x, PZ.z) + 0.15, m = moto(); V.poner(m, TALLER.x - 1.6, TALLER.z + 0.5, 1.4); ponerColec(TALLER.x - 1.4, TALLER.z - 0.9, 0.2);
      const t = claro(PZ.x - 2.2, PZ.z - 6.6, 0.5), r = claro(PZ.x + 3.6, PZ.z - 7.2, 0.5), mi = claro(PZ.x - 4.6, PZ.z - 7.4, 0.8), b = claro(PZ.x + 0.2, PZ.z - 8, 0.6), yt = yEn(TALLER.x, TALLER.z);
      vivo.tomas.lugar = { x: t.x, z: t.z, h: Math.PI }; vivo.ramon.lugar = { x: r.x, z: r.z, h: Math.PI }; epilogo.mica = cuervos.crear('mica', 0x1c6f7a, { fileteado: '#f3e7c4' }); cuervos.plantar(epilogo.mica, mi.x, mi.z, 2.4); tigre.escena = { ver: true, x: b.x, z: b.z, h: 2.5, anim: 'Idle' };
      jugador.fijarRumbo(Math.PI);
      const V0 = M.CENTRO || { x: 0, z: 0 }, yv = yEn(V0.x + 60, V0.z + 90) + 46;
      luego(0.3, () => cine.reproducir({ tomas: [
        { de: [V0.x + 80, yv, V0.z + 120], a: [V0.x + 50, yv - 8, V0.z + 90], mira: [V0.x, 14, V0.z], seg: 5 },
        { de: [TALLER.x + 2.6, yt + 1.7, TALLER.z + 4.4], a: [TALLER.x + 1.4, yt + 1.4, TALLER.z + 4], mira: [TALLER.x - 1.4, yt + 1, TALLER.z - 0.4], seg: 5.4 },
        { de: [PZ.x - 1.5, y + 2.1, PZ.z - 15], a: [PZ.x - 0.6, y + 1.7, PZ.z - 13], mira: [PZ.x - 0.4, y + 1.1, PZ.z - 6.6], seg: 6 },
        { de: [b.x + 2.6, y + 1.4, b.z - 3], a: [b.x + 1.7, y + 0.9, b.z - 2.3], mira: [b.x, y + 0.4, b.z], seg: 6 }],
        lineas: [['', 'Al amanecer, la grieta ya no estaba.', 4.6], ['El Coleccionista', 'Las motos no son tigres… pero también hay que cuidarlas.', 5.2], ['Mica', '¡Ahí está! ¡La carrera de la victoria te la gano yo!', 3], ['Tomás', '¡Todo el pueblo te quiere saludar!', 2.8], ['Don Ramón', 'El rugido volvió al valle. Y esta vez, para quedarse.', 5.4]],
        alTerminar: () => { cuervos.quitar(epilogo.mica); epilogo = null; clima.forzar(null); vivo.tomas.lugar = vivo.ramon.lugar = null; tigre.escena = null; ponerColec(TALLER.x, TALLER.z, 2.6); J.vida = J.vidaMax; acto(4); telefono.recibir('El Coleccionista', 'Estoy en el taller Ruedas, arreglando motos. Pasá cuando quieras. Y gracias.', 'colec-fin'); } }));
    }

    // el Coleccionista en el taller, después del final
    const FRASES = ['Estoy dejando la moto del abuelo de Ramón como nueva. Es lo menos que puedo hacer.', 'Trueno también se dormía al sol, igual que Brasa.', 'De noche todavía andan algunos monstruos sueltos. Vos ya sabés qué hacer.', 'Los Cuervos me piden trabajo. Les dije que empiecen por barrer.']; let nF = 0;
    HP.puntos.push({ extra: true, x: TALLER.x, z: TALLER.z, r: 2.8, aviso: 'Hablar con el Coleccionista', activo: () => id() === 'fin' && !cine.activa, al: () => decir('El Coleccionista', FRASES[nF++ % FRASES.length]) });

    // =====================================================================
    // lo que dicen Tomás y Don Ramón en cada momento
    // =====================================================================
    const CHARLAS = {
      carrera: { tomas: 'Esa chica Mica corre como el viento. Te espera en la salida de la granja, donde empieza la ruta del paso.', ramon: '¡Cerraste el primer sello! Mi abuelo estaría orgulloso. ¿Mica quiere una carrera? Ganale: ella sabe dónde se esconden Los Cuervos.' },
      mina: { tomas: 'La mina vieja está abandonada hace años. Dicen que ahí crecen hongos del tamaño de una casa.', ramon: 'El portal 2 está en el bosque y da a la mina abandonada. Ojo con las vagonetas y los puentes flojos.' },
      rescate: { tomas: '¡Vi pasar un auto negro a toda velocidad! ¡Iba para la ruta del paso!', ramon: '¡Corré, pibe! El auto negro se fue por la ruta del paso. ¡Traela de vuelta!' },
      islas: { tomas: 'Qué suerte que Brasa está bien. El portal 3 está al oeste, pasando la colina.', ramon: 'Las ruinas de la isla eran el santuario de los tigres. Ahí vivía la familia de Brasa.' },
      noche: { tomas: '¡Vamos a la plaza! ¡Hay que ayudar!', ramon: '¡Al pueblo, rápido! ¡Que no rompan la fuente!' },
      crater: { tomas: 'Todo el pueblo está pensando en vos. ¡Cuidate!', ramon: 'Falta el último sello. Andá montando a Brasa, y descansá en la fogata antes de pelear.' },
    };
    const GRUPO = { carrera: 'carrera', mina0: 'mina', mina1: 'mina', mina2: 'mina', rapto: 'mina', rescate: 'rescate', islas0: 'islas', islas1: 'islas', islas2: 'islas', noche0: 'noche', noche: 'noche', crater0: 'crater', crater1: 'crater', dragon: 'crater' };
    const dicho = {};
    function charlaDe(q) { const g = GRUPO[id()]; if (!g || (q === 'tomas' && dicho[g])) { return null; } if (q === 'tomas') { dicho[g] = true; setTimeout(() => { dicho[g] = false; }, 45000); } return CHARLAS[g][q]; } // Tomás: primero esto; si le hablás otra vez, su pedido

    // =====================================================================
    // cada cuadro
    // =====================================================================
    function siempre(dt) {
      moverEscena();
      moverColec(dt);
      if (negro && negro.arranca) { const a = negro.arranca; a.t += dt; const s = a.t * a.t * 3.2; ponerNegro(a.x + Math.sin(a.h) * s, a.z + Math.cos(a.h) * s, a.h, a.t * 6.4, dt); }
      if (negro && CH) { const a = negro, o = camaraTP.camara.position; { const rx = o.x - a.x, rz = o.z - a.z; a.g.visible = cine.activa || Math.abs(rx * a.tx + rz * a.tz) > a.T.largo / 2 + 0.7 || Math.abs(rx * a.tz - rz * a.tx) > a.T.ancho / 2 + 0.7; } } // si la cámara queda adentro, no se dibuja
      if (trueno && trueno.g.parent) trueno.actualizar(dt);
      if (epilogo && epilogo.mica) cuervos.animar(epilogo.mica, dt);
      const k = id(); if (k === 'noche0' && Math.hypot(p.x - PZ.x, p.z - PZ.z) < 200 || k === 'noche') HP.diaNoche.hora = 20.6;
      if (cine.activa && NO) { rajas.forEach((r) => { if (r.k > 0) { r.k = Math.max(0, r.k - (NO.fin ? dt : 0)); r.g.visible = r.k > 0.02; r.poner(r.k); } }); cuervos.animar(NO.mica, dt); moverTiros(dt); }
    }
    function actualizar(k, dt) {
      if (k === 'carrera') { if (!cuervos.carrera && E.carrera.ganadas > (R.rep ? R.rep.ganadas : 0)) { misiones.avanzar(); telefono.recibir('Mica', 'Los Cuervos sacan cristales grises de la mina vieja, para el Coleccionista. Se entra por el portal 2, en el bosque.', 'mica-mina'); } }
      else if (k === 'mina0') { if (HP.zonaActual && HP.zonaActual.i === 1) misiones.avanzar(); }
      else if (k === 'islas0') { if (HP.zonaActual && HP.zonaActual.i === 2) misiones.avanzar(); }
      else if (k === 'crater0') { if (HP.zonaActual && HP.zonaActual.i === 3) misiones.avanzar(); }
      else if (k === 'rescate') actualizarPersecucion(dt);
      else if (k === 'noche') { if (esperaNoche || !NO) { if (Math.hypot(p.x - PZ.x, p.z - PZ.z) < 26 && !J.muerto) { esperaNoche = false; actualizarNoche(dt); } } else actualizarNoche(dt); }
      else if (k === 'dragon') actualizarDragon();
    }

    const api = { AL, preparar, trasFocos, alSellar, acto, repeticion, siempre, actualizar, charlaDe, listaNiveles, repetir, dejar, empezarPersecucion, colec, buscarBocas, limpiarTodo, get repite() { return !!R.rep; }, get termino() { return repTermino; }, get persecucion() { return CH; }, get noche() { return NO; }, get negro() { return negro; } };
    return api;
  };
})();
