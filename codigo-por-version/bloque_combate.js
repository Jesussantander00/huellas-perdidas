
  // ============================================================
  // v37 · Espada de madera y PERREROS (enemigos humanos con red)
  // ============================================================
  // Los perreros quieren atrapar a tu perro: patrullan, te persiguen, levantan la
  // red y la bajan de golpe. Se les gana con 3 espadazos (J, F o el botón ⚔️) o
  // saltándoles en la cabeza. La espada también sirve contra escarabajos, avispas
  // y el Gran Jabalí (solo cuando está aturdido).
  G.mod37 = {};
  let perreros = [];
  const ATQ = { t0: -9999, dur: 280, cd: 430, golpeHecho: true };
  const ESC_ESPADA = 0.62; // largo de la espada en el mundo (el niño mide 1.35)

  // ---------- espada en la mano (quieta) y espada del golpe ----------
  let espadaMano = null, espadaGolpe = null, estela = null;
  const pivGolpe = new THREE.Group(); pivGolpe.position.set(0.08, 0.42, 0.32); pivGolpe.visible = false; personaje.add(pivGolpe);
  const matEstela = new THREE.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  function copiaEspada() {
    const m = G.mod37.espada.clone(true);
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material = o.material.clone(); o.material.metalness = 0; } });
    return m;
  }
  function ponerEspada37() {
    if (!G.mod37.espada) return;
    if (!espadaGolpe) { espadaGolpe = copiaEspada(); espadaGolpe.scale.setScalar(ESC_ESPADA / 0.78); espadaGolpe.position.y = 0.1; pivGolpe.add(espadaGolpe); }
    if (espadaMano) return;
    let mano = null; personaje.traverse((o) => { if (o.isBone && /RightHand$/.test(o.name)) mano = o; });
    if (!mano) return; // el modelo del niño todavía no cargó: se reintenta
    personaje.updateMatrixWorld(true);
    const s = new THREE.Vector3(); mano.getWorldScale(s);
    espadaMano = new THREE.Group(); espadaMano.add(copiaEspada());
    espadaMano.scale.setScalar((ESC_ESPADA / 0.78) / s.x);
    espadaMano.position.set(0, 9, 3);              // en la palma (unidades del hueso, cm)
    espadaMano.rotation.set(Math.PI / 2, 0, 0);    // hoja hacia adelante, como empuñada
    mano.add(espadaMano);
  }

  function atacar37() {
    const ahora = performance.now();
    if (!juegoIniciado || muriendo || nivelCompletado || (typeof enPausa !== 'undefined' && enPausa)) return;
    if (ahora - ATQ.t0 < ATQ.cd) return;
    ATQ.t0 = ahora; ATQ.golpeHecho = false;
    tono('triangle', 950, 260, 0.14, 0.07); // zumbido del espadazo
  }
  window.addEventListener('keydown', (e) => { if (e.key === 'j' || e.key === 'J' || e.key === 'f' || e.key === 'F') atacar37(); });
  // botón táctil ⚔️ (junto al ⚡)
  (() => {
    const b = document.createElement('button'); b.id = 'boton-espada'; b.textContent = '⚔️'; document.body.appendChild(b);
    b.addEventListener('touchstart', (e) => { e.preventDefault(); atacar37(); }, { passive: false });
    const st = document.createElement('style');
    st.textContent = '#boton-espada{position:fixed;right:170px;bottom:calc(30px + env(safe-area-inset-bottom,0px));width:64px;height:64px;border-radius:50%;border:2px solid rgba(255,255,255,.6);background:rgba(120,60,20,.45);color:#fff;font-size:28px;z-index:9;display:none;touch-action:none}@media (pointer:coarse){#boton-espada{display:block}}';
    document.head.appendChild(st);
    const ay = document.querySelector('#pantalla-inicio .ayuda-ctrl'); if (ay) ay.textContent += ' · Espada: J';
  })();

  // ---------- perreros ----------
  function crearPerreroG() {
    const g = new THREE.Group();
    const ph = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.6, 10), new THREE.MeshStandardMaterial({ color: 0xe06a1a }));
    ph.position.y = 0.8; g.add(ph); g.userData.reserva = ph;
    return g;
  }
  function vestirPerrero37(p) {
    if (!G.mod37.perrero || p.partes) return;
    const m = G.mod37.perrero.clone(true);
    const cuerpo = [];
    m.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      if (/malla_red/.test(o.material.name)) { o.material = new THREE.MeshBasicMaterial({ color: 0xf2f2ea, wireframe: true, transparent: true, opacity: 0.85 }); o.castShadow = false; }
      else { o.material = o.material.clone(); o.material.metalness = 0; cuerpo.push(o); }
    });
    p.g.userData.reserva.visible = false; p.g.add(m);
    p.partes = { pi: m.getObjectByName('pierna_izq'), pd: m.getObjectByName('pierna_der'), bi: m.getObjectByName('brazo_izq'), bd: m.getObjectByName('brazo_der'), cuerpo };
  }
  function barraVida37(p) {
    if (!p.barra) {
      const c = document.createElement('canvas'); c.width = 64; c.height = 14;
      p.barraCtx = c.getContext('2d'); p.barraTex = new THREE.CanvasTexture(c);
      p.barra = new THREE.Sprite(new THREE.SpriteMaterial({ map: p.barraTex, transparent: true, depthWrite: false, fog: false }));
      p.barra.scale.set(0.7, 0.15, 1); p.barra.position.y = 2.15; p.g.add(p.barra);
    }
    const x = p.barraCtx; x.clearRect(0, 0, 64, 14);
    for (let i = 0; i < 3; i++) { x.fillStyle = i < p.hp ? '#ff4040' : 'rgba(0,0,0,.45)'; x.fillRect(2 + i * 21, 2, 18, 10); }
    p.barraTex.needsUpdate = true;
  }
  function colocarPerreros37(datos, indice) {
    perreros = [];
    if (indice < 1 || indice > 9) return;
    const ini = datos.inicioPersonaje, fin = datos.meta;
    let ps = plataformas.filter((p) => !p.mueve && !p.cae && p.ancho >= 6 && p.y > -900 && Math.abs(p.x - ini.x) > 9 && Math.abs(p.x - fin.x) > 7);
    if (indice === 9 && jefe) ps = ps.filter((p) => Math.abs(p.x - jefe.g.position.x) > p.ancho / 2 + 2); // no se mete en la pelea del jefe
    ps.sort((a, b) => a.x - b.x);
    const n = Math.min(ps.length, indice >= 5 ? 2 : 1);
    for (let k = 0; k < n; k++) {
      const p = ps[Math.min(ps.length - 1, Math.floor((k + 1) * ps.length / (n + 1)))];
      if (perreros.some((q) => q.plat === p)) continue;
      const top = p.y + p.alto / 2, g = crearPerreroG();
      const x = p.x + (ini.x < fin.x ? 1 : -1) * Math.min(1.5, p.ancho / 4);
      g.position.set(x, top, 0); agregarMejora(g);
      const pr = { g, plat: p, x, y: top, xMin: p.x - p.ancho / 2 + 0.7, xMax: p.x + p.ancho / 2 - 0.7, dir: ini.x < fin.x ? -1 : 1, hp: 3, estado: 'patrulla', t: 0, aturdido: 0, vx: 0, flash: 0, vivo: true, paso: Math.random() * 6 };
      vestirPerrero37(pr); perreros.push(pr);
    }
    G.vistoPerrero = false;
  }
  function golpearPerrero37(p, dir) {
    if (!p.vivo) return;
    p.hp--; p.aturdido = 0.45; p.vx = dir * 0.11; p.flash = 0.18; p.estado = 'persigue'; p.t = 0;
    crearChispas(p.x, p.y + 1.3, 0xffd23f); crearChispas(p.x, p.y + 1.1, 0xffffff);
    tono('square', 520, 120, 0.18, 0.12); sacudida = Math.max(sacudida, 0.12);
    barraVida37(p);
    if (p.hp <= 0) {
      p.vivo = false; p.t = 0; p.barra.visible = false;
      textoFlotante3d('¡Perrero derrotado!', p.x, p.y + 2.3); sonidoCheckpoint && sonidoCheckpoint();
      [0xff6fa5, 0xffd23f, 0x6fe3ff].forEach((c) => crearChispas(p.x, p.y + 1.2, c));
    } else textoFlotante3d(['¡Toma!', '¡Zas!'][p.hp % 2], p.x, p.y + 2.3);
  }

  // ---------- el golpe de espada: a quién le pega ----------
  function impactoEspada37() {
    const dir = Math.cos(personaje.rotation.y) >= 0 ? 1 : -1, px = personaje.position.x, py = personaje.position.y;
    const delante = (x, a, b) => { const d = (x - px) * dir; return d > a && d < b; };
    let pego = false;
    for (const p of perreros) if (p.vivo && delante(p.x, -0.35, 1.7) && py > p.y - 0.6 && py < p.y + 2.2) { golpearPerrero37(p, dir); pego = true; }
    for (const e of enemigos) if (e.vivo && delante(e.x, -0.25, 1.45) && Math.abs(e.y - (py - 0.5)) < 1.0) {
      e.vivo = false; e.t = 0; crearChispas(e.x, e.y + 0.3, 0xffd23f); textoFlotante3d('¡Zas!', e.x, e.y + 0.8); pego = true;
    }
    for (const a of avispas) if (a.vivo && delante(a.g.position.x, -0.25, 1.5) && Math.abs(a.g.position.y - py) < 1.0) {
      a.vivo = false; a.t = 0; crearChispas(a.g.position.x, a.g.position.y, 0xffc21f); textoFlotante3d('¡Avispa!', a.g.position.x, a.g.position.y + 0.8); pego = true;
    }
    if (jefe && jefe.hp > 0 && jefe.inv <= 0 && delante(jefe.g.position.x, -1, 2.6)) {
      if (jefe.estado === 'aturdido') {
        jefe.hp--; jefe.inv = 1; jefe.t = 0.9; pintarHudJefe(); pego = true; sacudida = Math.max(sacudida, 0.3);
        [0xffd23f, 0xff6a3a, 0xffffff].forEach((c) => crearChispas(jefe.g.position.x, jefe.top + 1.4, c));
        textoFlotante3d(jefe.hp > 0 ? '¡Espadazo!' : '¡Derrotado!', jefe.g.position.x, jefe.top + 2.6);
        if (jefe.hp <= 0) { jefe.t = 0; hudJefe.style.display = 'none'; aviso('🐗 ¡Gran Jabalí derrotado! El perro te espera'); sonidoCheckpoint(); }
      } else if (performance.now() - (G.avisoEsp || 0) > 3000) { G.avisoEsp = performance.now(); aviso('🐗 La piel es muy dura: pégale cuando esté aturdido'); }
    }
    if (pego) congeladoHasta = performance.now() + 60; // pequeña pausa al pegar: se siente el golpe
  }

  // ---------- actualización por fotograma ----------
  function actualizarEspada37() {
    ponerEspada37();
    const k = (performance.now() - ATQ.t0) / ATQ.dur, activo = k >= 0 && k < 1 && !muriendo;
    if (espadaMano) espadaMano.visible = !activo;
    pivGolpe.visible = activo && !!espadaGolpe;
    if (!activo) { matEstela.opacity = 0; if (estela) estela.visible = false; return; }
    // siempre del lado de la cámara (al mirar a la izquierda el grupo está girado 180°)
    pivGolpe.position.z = 0.32 * (Math.cos(personaje.rotation.y) >= 0 ? 1 : -1);
    const e = 1 - Math.pow(1 - k, 3);                 // arranca rápido y frena
    const a0 = 1.0, a1 = -2.35, ang = a0 + (a1 - a0) * e; // de arriba-atrás a adelante-abajo
    pivGolpe.rotation.z = ang;
    // estela blanca del corte
    const ini = a0 + Math.PI / 2, act = ang + Math.PI / 2;
    if (estela) { estela.geometry.dispose(); pivGolpe.parent.remove(estela); }
    estela = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.8, 18, 1, act, Math.max(0.01, ini - act)), matEstela);
    estela.position.copy(pivGolpe.position); estela.position.z += 0.02 * Math.sign(pivGolpe.position.z); personaje.add(estela);
    matEstela.opacity = 0.55 * (1 - k);
    if (!ATQ.golpeHecho && k > 0.35) { ATQ.golpeHecho = true; impactoEspada37(); }
  }
  function actualizarPerreros37() {
    const ahora = performance.now();
    const jugando = juegoIniciado && !(typeof enPausa !== 'undefined' && enPausa) && ahora >= congeladoHasta;
    if (!jugando) return;
    const dt = 1 / 60, px = personaje.position.x, py = personaje.position.y, pies = py - 0.5;
    for (let i = perreros.length - 1; i >= 0; i--) {
      const p = perreros[i], g = p.g, P = p.partes;
      vestirPerrero37(p);
      if (!p.vivo) { // cae de espaldas y desaparece
        p.t += dt; g.rotation.z = Math.min(1.45, p.t * 3.2); g.position.y = p.y + Math.sin(Math.min(1, p.t * 2.5) * Math.PI) * 0.25;
        if (p.t > 1.4) g.scale.setScalar(Math.max(0.01, 1 - (p.t - 1.4) * 2.5));
        if (p.t > 1.8) { escena.remove(g); perreros.splice(i, 1); }
        continue;
      }
      if (p.flash > 0) p.flash -= dt;
      if (P) P.cuerpo.forEach((o) => o.material.emissive && o.material.emissive.setHex(p.flash > 0 ? 0x992222 : 0x000000));
      const dx = px - p.x, ve = !muriendo && !nivelCompletado && Math.abs(dx) < 7 && py > p.y - 1.5 && py < p.y + 3.5;
      let andar = 0, brazo = 0;
      if (p.aturdido > 0) { p.aturdido -= dt; p.x += p.vx; p.vx *= 0.85; }
      else if (p.estado === 'patrulla') {
        p.x += p.dir * 0.022; andar = 1;
        if (p.x < p.xMin) p.dir = 1; if (p.x > p.xMax) p.dir = -1;
        if (ve) { p.estado = 'persigue'; if (!G.vistoPerrero) { G.vistoPerrero = true; aviso('🚐 ¡Un perrero quiere atrapar a tu perro! Espada: J (o ⚔️) · o sáltale encima'); } }
      } else if (p.estado === 'persigue') {
        p.dir = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) > 1.45) { p.x += p.dir * 0.04; andar = 1.6; }
        if (Math.abs(dx) < 1.9 && py < p.y + 2.2) { p.estado = 'prepara'; p.t = 0; tono('sawtooth', 180, 120, 0.3, 0.06); }
        if (!ve) p.estado = 'patrulla';
      } else if (p.estado === 'prepara') { // levanta la red (¡aviso para esquivar!)
        p.t += dt; brazo = Math.min(1, p.t / 0.45) * 1.5;
        if (p.t > 0.5) { p.estado = 'golpe'; p.t = 0; p.pego = false; tono('triangle', 600, 150, 0.2, 0.08); }
      } else if (p.estado === 'golpe') { // la baja de golpe
        p.t += dt; brazo = 1.5 - Math.min(1, p.t / 0.18) * 2.3;
        if (!p.pego && p.t > 0.08) {
          p.pego = true; const d = dx * p.dir;
          if (d > 0.2 && d < 2.1 && pies < p.y + 1.4 && py > p.y - 0.8) morir('perrero');
        }
        if (p.t > 0.25) { p.estado = 'recupera'; p.t = 0; }
      } else if (p.estado === 'recupera') {
        p.t += dt; brazo = -0.8 * (1 - Math.min(1, p.t / 0.6));
        if (p.t > 0.7) p.estado = ve ? 'persigue' : 'patrulla';
      }
      p.x = Math.max(p.xMin - 0.3, Math.min(p.xMax + 0.3, p.x));
      g.position.x = p.x; g.position.y = p.y; g.rotation.y = p.dir > 0 ? 0 : Math.PI;
      // pisotón en la cabeza
      if (velocidadY < -0.01 && Math.abs(dx) < 0.55 && pies > p.y + 1.45 && pies < p.y + 2.1) { velocidadY = 0.22; saltosUsadosEnElAire = 0; golpearPerrero37(p, dx >= 0 ? -1 : 1); }
      // animación: piernas al caminar, brazos al moverse, brazo de la red al atacar
      p.paso += dt * 9 * andar;
      if (P) {
        const s = Math.sin(p.paso) * 0.5 * Math.min(1, andar);
        if (P.pi) P.pi.rotation.z = s; if (P.pd) P.pd.rotation.z = -s;
        if (P.bi) P.bi.rotation.z = -s * 0.7;
        if (P.bd) P.bd.rotation.z += ((brazo || s * 0.25) - P.bd.rotation.z) * 0.5;
      }
    }
  }
  const alIniciarNivelBase37 = alIniciarNivel;
  alIniciarNivel = function (esReinicio, datos, indice) { alIniciarNivelBase37(esReinicio, datos, indice); colocarPerreros37(datos, indice); };
  const upd37Base = actualizarMejoras5;
  actualizarMejoras5 = function () { upd37Base(); actualizarEspada37(); actualizarPerreros37(); };
  cargarGLB33(window.ESPADA_GLB, (m) => { G.mod37.espada = m; ponerEspada37(); });
  cargarGLB33(window.PERRERO_GLB, (m) => { G.mod37.perrero = m; perreros.forEach(vestirPerrero37); });

