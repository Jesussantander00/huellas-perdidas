// ============================================================
// Mundo abierto · la Hondonada: el otro lado de los portales
// ============================================================
// Cada portal lleva a una zona abierta de este mismo mundo (el terreno está en mundo-abierto.js):
// · Seis senderos. Con la semilla se sortea en qué puntas están los 3 focos, el refugio (una fogata) y los
//   2 cofres, qué guardianes hay y qué piezas se ponen en el camino (trampas.js). La semilla sale del rango:
//   mientras no la selles, la zona es la misma y se la puede aprender; al sellarla, la próxima es otra.
// · 3 focos de grieta con guardianes: al derrotarlos el foco se cierra.
// · Con los 3 cerrados aparece el jefe en el claro del centro. Al ganarle, la grieta queda sellada
//   (premio en gemas) y se abre el portal siguiente.
// · Mientras tanto, y también después, andan monstruos sueltos: se puede pelear todo lo que quieras.
// · Cada vez que la volvés a sellar sube el rango: más vida, más esencias y más premio.
// · Si perdés, reaparecés en la fogata de la entrada; lo que ya cerraste sigue cerrado.
// En qué zona estás sale de tu posición, así que también anda al cargar una partida guardada adentro.
(function () {
  const HP = (window.HP = window.HP || {});

  // cielo, bruma, hora fija (siempre con luz), monstruos y jefe de cada zona (mismo orden que M.ZONAS)
  const DATOS = [
    { hora: 16.4, cielo: 0xd98a5a, bruma: 0xe2b48c, niebla: 1.5, aviso: 'Cerrá los tres focos de la grieta.',
      guardias: [['parasito', 'parasito', 'zombi'], ['zombi', 'zombi', 'parasito'], ['calabaza', 'parasito', 'parasito']], sueltos: ['parasito', 'zombi'],
      esencias: [], jefe: { tipo: 'warrok', nombre: 'El Bruto', T: { vida: 36, jefe: true, gemas: 12 } } },
    { hora: 9.5, cielo: 0x8d78c8, bruma: 0xb3a6d2, niebla: 2.0, aviso: 'Los cristales grises atraen a los monstruos.',
      guardias: [['calabaza', 'calabaza', 'zombi'], ['esqueleto', 'zombi', 'zombi'], ['esqueleto', 'calabaza', 'parasito']], sueltos: ['zombi', 'calabaza', 'parasito'],
      esencias: ['veneno'], jefe: { tipo: 'calabaza', nombre: 'El Rey Hongo', esencia: 'veneno', T: { alto: 2.7, vida: 34, dano: 2, radio: 0.9, alcanceAt: 2.5, jefe: true, aguanta: true, ruge: true, gemas: 16, voz: 0.6 } } },
    { hora: 10.5, cielo: 0x62b6c4, bruma: 0xb4dcd6, niebla: 1.5, aviso: 'El santuario de los tigres.',
      guardias: [['mutante', 'mutante', 'esqueleto'], ['nightshade', 'esqueleto', 'esqueleto'], ['nightshade', 'mutante', 'zombi']], sueltos: ['mutante', 'esqueleto', 'zombi'],
      esencias: ['hielo'], jefe: { tipo: 'mutante', nombre: 'El Yeti del lago', esencia: 'hielo', T: { alto: 2.6, vida: 42, dano: 2, radio: 0.95, huye: false, jefe: true, aguanta: true, ruge: true, gemas: 20, voz: 0.6 } } },
    { hora: 16.8, cielo: 0xb4503c, bruma: 0xcf8e78, niebla: 1.8, aviso: 'Donde nació todo.',
      guardias: [['vampiro', 'esqueleto', 'esqueleto'], ['warrok', 'nightshade'], ['vampiro', 'nightshade', 'mutante']], sueltos: ['esqueleto', 'nightshade', 'vampiro'],
      esencias: ['fuego', 'sombra'], jefe: { tipo: 'maw', nombre: 'Maw, el devorador', esencia: 'fuego', T: { vida: 48, gemas: 30 } } },
  ];

  HP.crearGrietas = function (escena, jugador, camaraTP, { combate, vivo, misiones, terreno, streaming, tigre }) {
    const M = HP.mundo, D = HP.guardado.datos, GR = D.grietas, V3 = THREE.Vector3;
    const lin = (c) => new THREE.Color(c); // el cielo y la bruma se escriben tal como se ven
    M.ZONAS.forEach((Z, i) => { const d = DATOS[i]; Object.assign(Z, { i, hora: d.hora, niebla: d.niebla, cCielo: lin(d.cielo), cBruma: lin(d.bruma), cBrillo: lin(Z.brillo), aviso: d.aviso }); });

    // =====================================================================
    // pantalla: el objetivo de la zona y el remolino del viaje
    // =====================================================================
    const css = document.createElement('style');
    css.textContent = `
      #obj-grieta{top:44px;left:50%;transform:translateX(-50%);display:none;align-items:center;gap:10px;padding:6px 14px 6px 10px;border-radius:18px;background:rgba(20,28,20,.5);font-size:15px;max-width:80vw}
      #obj-grieta i{display:inline-block;width:22px;text-align:center;color:#ffd36b;font-size:18px;font-style:normal} #obj-grieta em{font-style:normal;opacity:.8;font-size:13px;white-space:nowrap}
      body.en-grieta #obj-grieta{display:flex} body.en-grieta #objetivo,body.en-grieta #cont-huesos{display:none}
      #viaje{position:fixed;inset:0;z-index:14;pointer-events:none;opacity:0;transition:opacity .4s;background:radial-gradient(circle,#fff 0%,#bff4ff 16%,rgb(80,170,255) 45%,rgb(60,110,220) 100%);overflow:hidden}
      #viaje.activo{opacity:1} #viaje::before{content:"";position:absolute;left:50%;top:50%;width:220vmax;height:220vmax;margin:-110vmax 0 0 -110vmax;border-radius:50%;background:repeating-conic-gradient(rgba(255,255,255,.28) 0deg 10deg,rgba(255,255,255,0) 10deg 30deg);animation:viaje-gira 1.4s linear infinite;animation-play-state:paused}
      #viaje.activo::before{animation-play-state:running} .calma #viaje::before{display:none}
      @keyframes viaje-gira{from{transform:rotate(0)}to{transform:rotate(360deg)}}
      @media (max-height:450px){#obj-grieta{top:40px;font-size:13px}}`;
    document.head.appendChild(css);
    const obj = document.createElement('div'); obj.id = 'obj-grieta'; obj.className = 'hud'; obj.innerHTML = '<i>▲</i><span></span><em></em>'; document.body.appendChild(obj);
    const velo = document.createElement('div'); velo.id = 'viaje'; document.body.appendChild(velo);
    const [oFlecha, oTexto, oDist] = obj.children;

    // =====================================================================
    // lo que se ve en cada zona: portal de vuelta, focos, piedras que flotan, cristales, columnas
    // =====================================================================
    let semilla = 77; const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), p4 = new V3(), s4 = new V3();
    function varios(geo, mat, lista, sombra = true) {
      const im = new THREE.InstancedMesh(geo, mat, Math.max(1, lista.length)); im.count = lista.length;
      lista.forEach(([x, y, z, rx, ry, rz, sx, sy, sz], i) => { e4.set(rx, ry, rz); q4.setFromEuler(e4); im.setMatrixAt(i, m4.compose(p4.set(x, y, z), q4, s4.set(sx, sy, sz))); });
      im.frustumCulled = false; im.castShadow = sombra; im.receiveShadow = sombra; return im;
    }
    const lejosDe = (Z, x, z, r) => ![Z, Z.entrada, ...Z.puntas].some((p) => Math.hypot(p.x - x, p.z - z) < r) && !Z.casillas.some((p) => Math.hypot(p.x - x, p.z - z) < 11) && Math.hypot(Z.saltos.x - x, Z.saltos.z - z) > 17 && M.sendero(Z, x, z) > 4;
    function lugares(Z, n, r = 12) {
      const out = [];
      for (let k = 0; k < 900 && out.length < n; k++) { const a = azar() * 6.283, d = 18 + azar() * (Z.r - 24), x = Z.x + Math.cos(a) * d, z = Z.z + Math.sin(a) * d; if (lejosDe(Z, x, z, r) && M.normalEn(x, z).y > 0.85) out.push([x, z]); }
      return out;
    }
    const geoCristal = new THREE.CylinderGeometry(0, 0.5, 1, 5); geoCristal.translate(0, 0.42, 0);
    const geoColumna = new THREE.CylinderGeometry(0.5, 0.56, 1, 10); geoColumna.translate(0, 0.5, 0);
    const geoLosa = new THREE.BoxGeometry(1, 1, 1);
    const geoPiedra = new THREE.DodecahedronGeometry(1, 0);
    const geoHaz = new THREE.CylinderGeometry(0.5, 0.8, 1, 14, 1, true); geoHaz.translate(0, 0.5, 0);
    function crearFoco(grupo, Z, x, z, alto) {
      const y = M.alturaEn(x, z), g = new THREE.Group(); g.position.set(x, y, z);
      const basico = (color, op) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const raja = HP.rajaduras.crear(Z.brillo, alto); g.add(raja.g);
      const haz = new THREE.Mesh(geoHaz, basico(Z.brillo, 0.07)); haz.scale.set(alto * 0.35, 70, alto * 0.35); g.add(haz);
      grupo.add(g);
      return { x, z, y, g, raja, haz, alto, k: 1 };
    }
    const grupos = [];
    function armarZona(Z) {
      const g = new THREE.Group(); g.visible = false;
      const brilla = new THREE.MeshStandardMaterial({ color: Z.brillo, emissive: Z.brillo, emissiveIntensity: 0.55, roughness: 0.25, flatShading: true });
      const piedra = HP.vestirPiedra(new THREE.MeshStandardMaterial({ flatShading: true }), { tono: Z.roca, musgo: Z.id === 'ruinas' ? 0.9 : 0, relieve: 1.2 });
      // racimos de cristales
      const cr = [];
      for (const [x, z] of lugares(Z, Z.id === 'mina' ? 34 : 13)) {
        const y = M.alturaEn(x, z), t = 0.8 + azar() * (Z.id === 'mina' ? 2.2 : 1.1);
        for (let k = 0; k < 5; k++) { const a = azar() * 6.283, d = k ? 0.35 * t : 0; cr.push([x + Math.cos(a) * d, y - 0.15, z + Math.sin(a) * d, Math.sin(a) * 0.45 * (k ? 1 : 0.1), a, -Math.cos(a) * 0.45 * (k ? 1 : 0.1), t * 0.45, t * (k ? 1 + azar() * 0.5 : 2.1), t * 0.45]); }
        M.colisiones.circulo(x, z, 0.55 * t, 2.5 * t);
      }
      g.add(varios(geoCristal, brilla, cr));
      // piedras que flotan (nadie las toca: van altas)
      const fl = [];
      for (let k = 0; k < 34; k++) { const a = azar() * 6.283, d = 20 + azar() * 105, x = Z.x + Math.cos(a) * d, z = Z.z + Math.sin(a) * d, t = 0.8 + azar() * 2.6; if (Math.hypot(Z.saltos.x - x, Z.saltos.z - z) < 17) continue; fl.push([x, M.alturaEn(x, z) + 14 + azar() * 22, z, azar() * 6, azar() * 6, 0, t * 1.3, t, t * 1.1]); }
      const flotan = varios(geoPiedra, piedra, fl, false); g.add(flotan);
      // ruinas de los guardianes: columnas (enteras y rotas) alrededor del claro del jefe; en las ruinas, por todos lados
      const col = [], los = [];
      const columna = (x, z, alto, r) => {
        const y = M.alturaEn(x, z); col.push([x, y - 0.3, z, 0, azar() * 6, 0, r * 2, alto, r * 2]);
        los.push([x, y + 0.12, z, 0, 0.3, 0, r * 3, 0.5, r * 3]); if (alto > 4) los.push([x, y + alto - 0.1, z, 0, 0.3, 0, r * 2.9, 0.5, r * 2.9]);
        M.colisiones.circulo(x, z, r * 1.4);
      };
      for (let k = 0; k < 10; k++) { const a = (k + 0.5) / 10 * 6.283, x = Z.x + Math.cos(a) * 19, z = Z.z + Math.sin(a) * 19; if (M.sendero(Z, x, z) > 3.5) columna(x, z, k % 3 ? 5.5 : 1.8 + azar() * 1.5, 0.6); }
      if (Z.id === 'ruinas') for (const [x, z] of lugares(Z, 34)) columna(x, z, azar() < 0.45 ? 5 + azar() * 2 : 1.2 + azar() * 2, 0.55);
      if (Z.id === 'crater') { const pu = []; for (const [x, z] of lugares(Z, 40)) { const t = 1.2 + azar() * 2; pu.push([x, M.alturaEn(x, z) - 0.4, z, (azar() - 0.5) * 0.3, azar() * 6, (azar() - 0.5) * 0.3, t, t * 2.6, t]); M.colisiones.circulo(x, z, t * 0.42); } g.add(varios(geoCristal, piedra, pu)); }
      g.add(varios(geoColumna, piedra, col), varios(geoLosa, piedra, los));
      escena.add(g);
      const focos = Z.focos.map((p) => crearFoco(g, Z, p.x, p.z, 4.6));
      const centro = crearFoco(g, Z, Z.x, Z.z, 8.5); centro.g.visible = false;
      // portal de vuelta, atrás de la entrada
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.font = '64px system-ui'; x.textAlign = 'center'; x.fillText('🏡', 64, 86);
      const portal = vivo.crearPortal({ x: Z.entrada.x, z: Z.entrada.z + 11 }, Math.PI, new THREE.CanvasTexture(c));
      portal.remolino.material.uniforms.uA.value.set(0x2f9a4a); portal.remolino.material.uniforms.uB.value.set(0xbfffc8); portal.luz.material.color.set(0x9fffb0);
      HP.puntos.push({ extra: true, x: portal.x, z: portal.z, r: 2.6, aviso: 'Volver al valle', al: () => volver() });
      const refugio = combate.crearFogata('refugio-' + Z.id, 'el refugio · ' + Z.nombre, Z.puntas[3].x, Z.puntas[3].z);
      grupos[Z.i] = { g, focos, centro, portal, flotan, refugio };
    }
    M.ZONAS.forEach(armarZona);

    // =====================================================================
    // el sorteo: la misma semilla arma siempre la misma zona
    // =====================================================================
    if (!GR.base) GR.base = 1 + Math.floor(Math.random() * 1e6);
    HP.dados = (s) => { let a = (s * 2654435761) >>> 0; const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r.mezclar = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }; return r; };
    // las grietas sin fin (sin-fin.js): otra forma de armar la misma zona
    const sinFin = (i) => (HP.sinFin ? HP.sinFin.para(i) : null), datosDe = (Z) => { const s = sinFin(Z.i); return s ? Object.assign({}, DATOS[Z.i], s.datos) : DATOS[Z.i]; };
    const cielo = (Z) => { const s = sinFin(Z.i), d = DATOS[Z.i], v = s && s.vista; Object.assign(Z, { hora: v ? v.hora : d.hora, niebla: v ? v.niebla : d.niebla }); Z.cCielo.set(v ? v.cielo : d.cielo); Z.cBruma.set(v ? v.bruma : d.bruma); if (s) { Z.receta = s.receta; Z.deSinFin = true; } else if (Z.deSinFin) { Z.receta = null; Z.deSinFin = false; } };
    const parte = (i) => (HP.historia && HP.historia.parte ? HP.historia.parte(i) : 0); // 1 o 2 si la historia está en esta zona
    const rangoDe = (Z) => { if (parte(Z.i)) return 0; const s = sinFin(Z.i); return s ? s.rango - 1 : GR.rango[Z.i] || 0; };
    function sortear(Z, semilla = sinFin(Z.i) ? sinFin(Z.i).semilla : GR.base + Z.i * 1013 + rangoDe(Z) * 7919) {
      if (Z.semilla === semilla) return; Z.semilla = semilla;
      const r = HP.dados(semilla), G = grupos[Z.i], P = r.mezclar(Z.puntas), d = datosDe(Z), rango = sinFin(Z.i) ? 0 : rangoDe(Z);
      Z.focos = P.slice(0, 3); Z.refugio = P[3]; Z.cofres = P.slice(4);
      G.focos.forEach((f, k) => { const p = Z.focos[k]; f.x = p.x; f.z = p.z; f.y = M.alturaEn(p.x, p.z); f.g.position.set(f.x, f.y, f.z); });
      combate.mudarFogata(G.refugio, Z.refugio.x, Z.refugio.z);
      // los guardianes: los de siempre en otro orden y, desde el rango 2, con cambios
      Z.guardias = r.mezclar(d.guardias).map((l) => l.map((t) => (rango && r() < 0.35 ? d.sueltos[Math.floor(r() * d.sueltos.length)] : t)));
    }

    // =====================================================================
    // viajar: el remolino tapa la pantalla mientras se arma el terreno del otro lado
    // =====================================================================
    let viajando = false;
    function llevar(x, z, r, camara) {
      if (jugador.montado && tigre && tigre.montado) tigre.bajar();
      jugador.teletransportar(x, z, r); combate.J.inv = 2.5; combate.J.fijado = null;
      camaraTP.mirarHacia(camara, 0.9);
      terreno.actualizar(jugador.pos, 999); streaming.actualizar(0, jugador.pos, true);
      actualizarZona();
    }
    function viajar(destino, inmediato, espera) {
      if (viajando) return false;
      if (HP.sonido && HP.sonido.portal) HP.sonido.portal();
      if (inmediato) { destino(); return true; }
      viajando = true; velo.classList.add('activo'); combate.J.inv = 3;
      const tope = new Promise((ok) => setTimeout(ok, 2500));
      setTimeout(() => { Promise.race([espera || Promise.resolve(), tope]).then(() => { combate.J.inv = 3; try { destino(); } finally { setTimeout(() => { velo.classList.remove('activo'); viajando = false; }, 300); } }); }, 450);
      return true;
    }
    function entrar(i, inmediato = false) {
      const Z = M.ZONAS[i]; if (!Z) return false;
      const d = datosDe(Z), s0 = sinFin(i);
      const listos = combate.precalentar([...d.guardias.flat(), ...d.sueltos, d.jefe.tipo, ...(s0 && s0.otro ? [s0.otro.tipo] : [])]); // así no se traba al aparecer
      return viajar(() => llevar(Z.entrada.x, Z.entrada.z, Math.PI, 0), inmediato, listos);
    }
    function volver(inmediato = false) {
      if (!est) return false;
      const s = est.sf ? HP.sinFin.salida(est.sf) : vivo.salidaDe(est.i);
      return viajar(() => { llevar(s.x, s.z, s.r, s.r); /* de frente, con el portal detrás */ HP.guardado.guardar(); }, inmediato);
    }

    // =====================================================================
    // lo que pasa adentro
    // =====================================================================
    let est = null; // { i, Z, datos, rango, focos, fase: 'focos' | 'jefe' | 'libre', jefe, tSuelto }
    function quitarMonstruos() { for (const e of [...combate.enemigos]) if (e.zona) combate.quitar(e); }
    function actualizarZona() {
      const Z = M.zonaEn(jugador.pos.x, jugador.pos.z, 25);
      if (Z === (HP.zonaActual || null)) return;
      quitarMonstruos();
      grupos.forEach((g, i) => { g.g.visible = !!Z && Z.i === i; });
      if (Z) cielo(Z); HP.zonaActual = Z; M.pintarZona(Z); document.body.classList.toggle('en-grieta', !!Z);
      quitarSellos(); if (!Z) { est = null; if (HP.sinFin) HP.sinFin.salio(); return; }
      sortear(Z); combate.J.refugio = null;
      const G = grupos[Z.i];
      est = { i: Z.i, Z, datos: datosDe(Z), rango: rangoDe(Z), sf: sinFin(Z.i), extra: [], ayudantes: [], crear, G, focos: G.focos.map((f) => ({ f, lista: [], activo: false, cerrado: false })), fase: 'focos', jefe: null, tSuelto: 7 };
      for (const f of G.focos) { f.k = 1; f.g.visible = true; f.cierra = false; } G.centro.g.visible = false; G.centro.k = 1; G.centro.cierra = false;
      if (parte(Z.i) === 2) { segundaMitad(); for (const f of G.focos) f.g.visible = false; }
      if (HP.mostrarCartel) HP.mostrarCartel({ nombre: Z.nombre, aviso: est.sf ? 'Rango ' + est.sf.rango + ' · ' + est.sf.info.icono + ' ' + est.sf.info.nombre + ': ' + est.sf.info.texto : est.rango ? 'Rango ' + (est.rango + 1) + ' · la grieta cambió de forma' : Z.aviso });
    }
    // esencias: las propias de la zona, cada vez más seguido con el rango
    function esencia() {
      if (est.sf) { const q = est.sf.datos.esencias; return Math.random() < est.sf.chanceEsencia ? q[Math.floor(Math.random() * q.length)] : 'normal'; }
      const l = est.datos.esencias.concat(est.rango > 0 ? ['fuego', 'hielo'] : [], est.rango > 1 ? ['veneno', 'sombra'] : []);
      return l.length && Math.random() < 0.18 + est.rango * 0.14 ? l[Math.floor(Math.random() * l.length)] : 'normal';
    }
    function crear(tipo, x, z, op = {}) {
      const vida = (op.T && op.T.vida) || combate.FAMILIAS[tipo].vida;
      const e = combate.crearEnemigo(tipo, x, z, Object.assign({ esencia: esencia(), zona: true }, op, { T: Object.assign({}, op.T, est.sf ? HP.sinFin.ajuste(est.sf, Object.assign({}, combate.FAMILIAS[tipo], op.T), vida) : { vida: vida * (1 + est.rango * 0.2) }) }));
      return e;
    }
    function despertarFoco(q) {
      q.activo = true; const n = est.focos.indexOf(q);
      est.Z.guardias[n].forEach((tipo, k, l) => { const a = k / l.length * 6.283 + 0.6; const e = crear(tipo, q.f.x + Math.cos(a) * 4.5, q.f.z + Math.sin(a) * 4.5); HP.rajaduras.salir(e, q.f.x, q.f.z, 0.3 + k * 0.8); q.lista.push(e); });
    }
    const vencidos = (l) => l.every((e) => e.quitado && e.vida <= 0);
    function cerrarFoco(q) {
      q.cerrado = true; q.f.cierra = true;
      const n = est.focos.filter((o) => o.cerrado).length; combate.soltarGemas(q.f.x, q.f.z, 3 + est.rango);
      combate.particulas(16, 'estrella', q.f.x, q.f.y + 2, q.f.z, 6); if (HP.sonido && HP.sonido.portal) HP.sonido.portal();
      if (n === 3 && HP.historia && HP.historia.trasFocos && HP.historia.trasFocos(est)) segundaMitad();
      else if (n === 3) abrirCentro();
      else combate.mensaje('Foco cerrado · ' + n + ' de 3', 2, '#9ee6ff');
    }
    // la segunda visita de la historia: tres cosas para juntar y el jefe; en el cráter, el Dragón (historia-2.js)
    function segundaMitad() {
      if (est.i !== 3) return ponerSellos();
      est.fase = 'dragon'; for (const f of est.G.focos) f.cierra = true; for (const q of est.focos) q.cerrado = q.activo = true;
      est.G.centro.g.visible = true; est.G.centro.k = 0.02;
    }
    function abrirCentro() { est.fase = 'jefe'; est.G.centro.g.visible = true; est.G.centro.k = 0.02; combate.mensaje('¡La grieta grande se abre en el centro!', 2.4, '#ffd36b'); }
    // ---------- las tres cosas para juntar en la segunda visita: sellos, cristales o páginas del diario ----------
    const RS = D.misiones.rugido, GUARDAS = [
      [['zombi', 'parasito'], ['parasito', 'parasito', 'parasito'], ['zombi', 'zombi']],
      [['esqueleto', 'zombi'], ['calabaza', 'calabaza'], ['zombi', 'zombi', 'parasito']],
      [['esqueleto', 'esqueleto'], ['nightshade', 'zombi'], ['mutante', 'mutante']]];
    const COSAS = [{ una: 'Sello', todas: 'Juntá los sellos de los guardianes', icono: '✴️', color: 0xffc860 }, { una: 'Cristal gris', todas: 'Juntá los cristales grises', icono: '💎', color: 0xbfd0e4 }, { una: 'Página', todas: 'Encontrá las páginas del diario', icono: '📖', color: 0xffe2a8 }];
    const matGris = new THREE.MeshStandardMaterial({ color: 0x9fb0c4, emissive: 0x5a6c86, emissiveIntensity: 0.6, roughness: 0.15, metalness: 0.2, flatShading: true }), matTapa = new THREE.MeshStandardMaterial({ color: 0x5a1f1a, roughness: 0.8 }), matHoja = new THREE.MeshStandardMaterial({ color: 0xf0e4c4, emissive: 0x6a5a34, emissiveIntensity: 0.5, roughness: 0.9 });
    function cosa(i) {
      if (i === 1) { const g = new THREE.Group(); for (const [x, s, a] of [[0, 1.1, 0], [0.22, 0.7, -0.5], [-0.2, 0.62, 0.5]]) { const m = new THREE.Mesh(geoCristal, matGris); m.scale.set(0.42 * s, s, 0.42 * s); m.position.set(x, -0.35, 0); m.rotation.z = a; m.castShadow = true; g.add(m); } return g; }
      if (i === 2) { const g = new THREE.Group(); for (const [w, h, d, z, mt] of [[0.62, 0.82, 0.03, -0.06, matTapa], [0.56, 0.76, 0.1, 0, matHoja], [0.62, 0.82, 0.03, 0.06, matTapa]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt); m.position.z = z; m.castShadow = true; g.add(m); } g.rotation.x = 0.25; return g; }
      const m = new THREE.Mesh(geoSello, matSello); m.castShadow = true; return m;
    }
    const matSello = new THREE.MeshStandardMaterial({ color: 0xffc860, emissive: 0xff9a2a, emissiveIntensity: 0.7, roughness: 0.35, metalness: 0.4 });
    const geoSello = new THREE.CylinderGeometry(0.42, 0.42, 0.12, 6); geoSello.rotateX(Math.PI / 2);
    function ponerSellos() {
      const Z = est.Z; quitarSellos(); est.fase = 'sellos';
      for (const f of est.G.focos) f.cierra = true; for (const q of est.focos) { q.cerrado = q.activo = true; }
      est.sellos = [...Z.cofres, Z.refugio].map((c, i) => {
        const a = Math.atan2(c.x - Z.x, c.z - Z.z) + Math.PI / 2, v = new V3(c.x + Math.sin(a) * 5, 0, c.z + Math.cos(a) * 5); M.colisiones.resolver(v, 1, null);
        const g = new THREE.Group(), m = cosa(Z.i), haz = new THREE.Mesh(geoHaz, new THREE.MeshBasicMaterial({ color: COSAS[Z.i].color, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
        m.position.y = 1.1; haz.scale.set(0.8, 40, 0.8); g.add(m, haz); g.position.set(v.x, M.alturaEn(v.x, v.z), v.z); g.visible = !RS.sellos.includes(i); est.G.g.add(g);
        return { i, x: v.x, z: v.z, g, m, lista: [], activo: false, listo: false };
      });
      sellosPuestos = est.sellos;
      if (RS.sellos.length >= 3) abrirCentro();
    }
    let sellosPuestos = [];
    function quitarSellos() { for (const s of sellosPuestos) if (s.g.parent) s.g.parent.remove(s.g); sellosPuestos = []; }
    function actualizarSellos(t) {
      const p = jugador.pos;
      for (const s of est.sellos) {
        if (RS.sellos.includes(s.i)) continue;
        s.m.rotation.y = t * 1.4; s.m.position.y = 1.1 + Math.sin(t * 2 + s.i) * 0.1;
        const d = Math.hypot(s.x - p.x, s.z - p.z);
        if (!s.activo && d < 22 && !combate.J.muerto && !(HP.cine && HP.cine.activa)) { s.activo = true; s.lista = GUARDAS[est.i][s.i].map((tipo, k, l) => { const a = k / l.length * 6.283, e = crear(tipo, s.x + Math.cos(a) * 3.5, s.z + Math.sin(a) * 3.5); return HP.rajaduras.salir(e, s.x, s.z, 0.3 + k * 0.7) || e; }); }
        else if (s.activo && !s.listo && s.lista.every((e) => e.quitado)) { if (vencidos(s.lista)) s.listo = true; else { s.activo = false; s.lista = []; } }
        if (s.listo && d < 1.9 && !combate.J.muerto) {
          RS.sellos.push(s.i); s.g.visible = false; combate.particulas(18, 'estrella', s.x, s.g.position.y + 1.2, s.z, 6); if (HP.sonido && HP.sonido.exito) HP.sonido.exito(); HP.guardado.guardar();
          if (HP.historia.alJuntar) HP.historia.alJuntar(est.i, RS.sellos.length);
          if (RS.sellos.length >= 3) { abrirCentro(); return; }
          combate.mensaje(COSAS[est.i].una + ' ' + RS.sellos.length + ' de 3', 2, '#ffd36b');
        }
      }
    }
    function llamarJefe() {
      const J = est.datos.jefe, Z = est.Z;
      const dj = Math.hypot(jugador.pos.x - Z.x, jugador.pos.z - Z.z) || 1, jx = Z.x + (jugador.pos.x - Z.x) / dj * 4.5, jz = Z.z + (jugador.pos.z - Z.z) / dj * 4.5; // sale de la grieta grande hacia vos
      est.jefe = HP.rajaduras.salir(crear(J.tipo, jx, jz, { esencia: J.esencia || 'normal', T: Object.assign({}, J.T, { detecta: 34 }) }), Z.x, Z.z, 0.5);
      est.jefe.nombre = J.nombre; combate.mensaje(J.nombre, 2.4, '#ffb300'); if (est.sf) { HP.sinFin.vestirJefe(est.jefe, J); HP.sinFin.acompanante(est); } combate.J.sacudon = 0.3;
    }
    function sellar() {
      if (est.sf) { est.fase = 'libre'; est.G.centro.cierra = true; est.jefe = null; for (const e of est.ayudantes) if (!e.quitado) combate.quitar(e); combate.particulas(24, 'estrella', est.Z.x, est.G.centro.y + 3, est.Z.z, 9); HP.sinFin.cerrar(est); return; }
      const i = est.i, nueva = !GR.selladas.includes(i), cuento = parte(i) > 0, premio = 10 + i * 5 + est.rango * 5;
      est.fase = 'libre'; est.G.centro.cierra = true; est.jefe = null;
      if (nueva) GR.selladas.push(i);
      GR.rango[i] = cuento ? Math.max(1, GR.rango[i] || 0) : est.rango + 1; // en la historia el rango no sube
      combate.soltarGemas(est.Z.x, est.Z.z, premio);
      combate.particulas(24, 'estrella', est.Z.x, est.G.centro.y + 3, est.Z.z, 9);
      vivo.refrescarPortales(); HP.guardado.guardar();
      combate.mensaje('¡Grieta sellada!', 3, '#9ee6ff');
      if (!(HP.historia && HP.historia.alSellar && HP.historia.alSellar(i))) misiones.mensaje('Podés seguir peleando acá o volver por el portal.');
    }
    // monstruos sueltos: van llegando mientras recorrés la zona
    const MAX_SUELTOS = HP.esTactil ? 2 : 3, vL = new V3();
    function soltarUno() {
      const p = jugador.pos, Z = est.Z, l = est.datos.sueltos;
      for (let k = 0; k < 16; k++) {
        const a = camaraTP.yaw + Math.PI + (Math.random() - 0.5) * (k < 9 ? 1.9 : 6.28), r = 17 + Math.random() * 13, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; // adelante, para ver abrirse la grieta
        if (Math.hypot(x - Z.x, z - Z.z) > Z.r - 8 || M.normalEn(x, z).y < 0.85 || Math.hypot(x - Z.entrada.x, z - Z.entrada.z) < 20) continue;
        vL.set(x, 0, z); M.colisiones.resolver(vL, 0.9, null); if (Math.hypot(vL.x - x, vL.z - z) > 0.05) continue;
        const d = Math.hypot(p.x - x, p.z - z), e = crear(l[Math.floor(Math.random() * l.length)], x + (p.x - x) / d * 3, z + (p.z - z) / d * 3, { T: { detecta: 26 } }); e.suelto = true;
        HP.rajaduras.sacar([e], x, z, Z.brillo); if (HP.sonido && HP.sonido.grieta) HP.sonido.grieta(0.6); return e;
      }
      return null;
    }

    let tTexto = 0;
    function actualizar(dt, t) {
      actualizarZona();
      if (!est) return;
      const { Z, G } = est, p = jugador.pos;
      // el portal de vuelta: caminando a través del remolino
      G.portal.remolino.material.uniforms.uT.value = t;
      const rx = p.x - G.portal.x, rz = p.z - G.portal.z;
      if (!viajando && Math.abs(rz) < 0.45 && Math.abs(rx) < 1.1) { volver(); return; }
      // las rajaduras miran a la cámara, laten y se cierran
      for (const f of [...G.focos, G.centro]) {
        if (!f.g.visible) continue;
        if (f.cierra) { f.k -= dt * 0.9; if (f.k <= 0.02) { f.g.visible = false; continue; } } else f.k = Math.min(1, f.k + dt * 0.7);
        f.raja.poner(f.k * (0.94 + Math.sin(t * 2.4 + f.x) * 0.06)); f.haz.material.opacity = 0.07 * f.k;
        f.g.rotation.y = camaraTP.yaw;
      }
      G.flotan.position.y = Math.sin(t * 0.4) * 1.2;
      // focos
      if (est.fase === 'focos') for (const q of est.focos) {
        if (q.cerrado) continue;
        const d = Math.hypot(q.f.x - p.x, q.f.z - p.z);
        if (!q.activo && d < 32 && !combate.J.muerto) despertarFoco(q);
        else if (q.activo && vencidos(q.lista)) cerrarFoco(q);
        else if (q.activo && q.lista.every((e) => e.quitado)) { q.activo = false; q.lista = []; } // seguro: si alguno se fue sin pelear, vuelven a salir
      }
      if (est.fase === 'sellos') actualizarSellos(t);
      // jefe
      if (est.fase === 'jefe') {
        if (!est.jefe && G.centro.k > 0.9 && Math.hypot(Z.x - p.x, Z.z - p.z) < 26 && !combate.J.muerto) llamarJefe();
        else if (est.jefe && vencidos([est.jefe, ...est.extra])) sellar();
      }
      // sueltos (en la pelea con el jefe no llegan más); los que quedaron muy lejos se van
      for (const e of [...combate.enemigos]) if (e.suelto && e.estado !== 'muere' && Math.hypot(e.x - p.x, e.z - p.z) > 60) combate.quitar(e);
      if (!est.jefe && est.fase !== 'dragon' && !combate.J.muerto && (est.tSuelto -= dt) <= 0) {
        est.tSuelto = est.fase === 'libre' ? 3 + Math.random() * 3 : 7 + Math.random() * 6;
        if (combate.enemigos.filter((e) => e.suelto).length < MAX_SUELTOS + (est.fase === 'libre' ? 1 : 0)) soltarUno();
      }
      // el cartel del objetivo
      if ((tTexto -= dt) <= 0) {
        tTexto = 0.1; let o = null, txt;
        if (est.fase === 'focos') {
          const ab = est.focos.filter((q) => !q.cerrado); o = ab.map((q) => q.f).reduce((a, b) => (Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b));
          txt = 'Derrotá a los guardianes de los focos · ' + (3 - ab.length) + '/3';
        } else if (est.fase === 'sellos') {
          const f = est.sellos.filter((s) => !RS.sellos.includes(s.i)); o = f.reduce((a, b) => (!a || Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a), null); txt = COSAS[est.i].todas + ' · ' + (3 - f.length) + '/3';
        } else if (est.fase === 'jefe') { const v = est.jefe && [est.jefe, ...est.extra].find((e) => e.vida > 0); o = v || Z; txt = est.jefe ? ('Derrotá a ' + (v || est.jefe).nombre).replace('a El ', 'al ').replace('a La ', 'a la ') : 'Andá a la grieta grande, en el centro'; }
        else if (est.fase === 'dragon') { o = (HP.dragon && HP.dragon.e) || Z; txt = HP.dragon && HP.dragon.e ? 'Vencé al Dragón de la Hondonada' : 'Andá a la grieta grande, en el centro'; }
        else txt = 'Grieta sellada · seguí peleando o volvé por el portal 🏡';
        if (oTexto.textContent !== txt) oTexto.textContent = txt;
        const m = o || G.portal, dx = m.x - p.x, dz = m.z - p.z, cy = Math.cos(camaraTP.yaw), sy = Math.sin(camaraTP.yaw);
        oFlecha.style.transform = `rotate(${Math.atan2(dx * cy - dz * sy, -dx * sy - dz * cy)}rad)`; oDist.textContent = Math.round(Math.hypot(dx, dz)) + ' m';
      }
    }
    const antes = HP.marcasMapa || (() => []);
    HP.marcasMapa = () => (est ? [{ x: est.G.portal.x, z: est.G.portal.z, icono: '🚪' }, { x: est.Z.refugio.x, z: est.Z.refugio.z, icono: '🔥' }, ...est.focos.filter((q) => !q.cerrado).map((q) => ({ x: q.f.x, z: q.f.z, icono: '🌀' })), ...(est.fase === 'sellos' ? est.sellos.filter((s) => !RS.sellos.includes(s.i)).map((s) => ({ x: s.x, z: s.z, icono: COSAS[est.i].icono })) : []), ...(est.fase === 'jefe' || est.fase === 'dragon' ? [{ x: est.Z.x, z: est.Z.z, icono: est.fase === 'dragon' ? '🐉' : '👹' }] : [])] : antes());

    // vuelve a armar la zona en la que estás (al empezar o dejar de repetir un nivel)
    function rehacer() { HP.zonaActual = {}; actualizarZona(); }
    const api = { sortear, entrar, volver, llevar, rehacer, sellar, actualizar, soltarUno, DATOS, grupos, get estado() { return est; }, get viajando() { return viajando; } };
    HP.grietas = api;
    return api;
  };
})();
