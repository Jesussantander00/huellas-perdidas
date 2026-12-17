
  // ============================================================
  // v47 · Naturaleza viva
  // ============================================================
  // 1) El pasto se aparta cuando el niño pasa por encima (y vuelve despacio).
  // 2) Huellas del niño en la nieve (y en el barro cuando llueve); se borran solas.
  // 3) Los pies levantan polvo, nieve u hojitas al correr, según el suelo.
  // 4) Pajaritos en el suelo que picotean y salen volando cuando te acercas.
  const NAT47 = { huellas: [], polvo: [], aves: [], ultX: null, pie: 1, tPolvo: 0 };

  // ---- 1) pasto que se aparta ----
  function pastoAparta47(px, pies) {
    if (typeof pastitos === 'undefined') return;
    const corre = Math.min(1, Math.abs(velocidadX) / (velocidadMaxima || 0.1));
    for (const p of pastitos) {
      if (p.grande) continue;
      const gp = p.g.position, dx = gp.x - px;
      let meta = 0;
      if (Math.abs(dx) < 0.75 && Math.abs(gp.y - pies) < 0.5 && Math.abs(gp.z) < 0.9) meta = -Math.sign(dx || 1) * (1 - Math.abs(dx) / 0.75) * (0.45 + 0.45 * corre);
      p.doblez47 = (p.doblez47 || 0) + (meta - (p.doblez47 || 0)) * (meta ? 0.35 : 0.06); // se dobla rápido, se levanta lento
      if (Math.abs(p.doblez47) > 0.002) p.g.rotation.z += p.doblez47;
    }
  }

  // ---- 2) huellas ----
  const geoHuella47 = new THREE.CircleGeometry(0.07, 10);
  function dejarHuella47(x, y, color, opac) {
    let h = NAT47.huellas.length >= 40 ? NAT47.huellas.shift() : null;
    if (!h) { h = { m: new THREE.Mesh(geoHuella47, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })) }; h.m.rotation.x = -Math.PI / 2; h.m.scale.set(1.5, 0.75, 1); agregarMejora(h.m); }
    h.m.material.color.setHex(color); h.m.material.opacity = opac; h.op = opac;
    NAT47.pie = -NAT47.pie;
    h.m.position.set(x, y + 0.012, 0.1 * NAT47.pie); h.t = 0; h.m.visible = true;
    NAT47.huellas.push(h);
  }

  // ---- 3) polvo al correr ----
  const geoPolvo47 = new THREE.IcosahedronGeometry(0.06, 0);
  function polvo47(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      let q = NAT47.polvo.find((o) => !o.vivo);
      if (!q) {
        if (NAT47.polvo.length >= 40) return;
        q = { m: new THREE.Mesh(geoPolvo47, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })) };
        agregarMejora(q.m); NAT47.polvo.push(q);
      }
      q.vivo = true; q.t = 0; q.vida = 0.45 + Math.random() * 0.25;
      q.m.material.color.setHex(color); q.m.visible = true;
      q.m.position.set(x + (Math.random() - 0.5) * 0.2, y + 0.05, (Math.random() - 0.5) * 0.3);
      q.vx = -Math.sign(velocidadX || 1) * (0.006 + Math.random() * 0.01); q.vy = 0.008 + Math.random() * 0.01;
    }
  }

  // ---- 4) pajaritos en el suelo ----
  function crearAvesSuelo47(datos, indice) {
    NAT47.aves = [];
    if (typeof crearPajaro !== 'function') return;
    const bio = (typeof bioActual !== 'undefined' && bioActual) || null;
    if (bio === 'cueva' || bio === 'nieve' || indice > 9) return;
    const ini = datos.inicioPersonaje, fin = datos.meta;
    const ps = plataformas.filter((p) => !p.mueve && !p.cae && p.alto >= 1 && p.ancho >= 5 && p.y > -900 && Math.abs(p.x - ini.x) > 6 && Math.abs(p.x - fin.x) > 5
      && !(typeof perreros !== 'undefined' && perreros.some((q) => q.plat === p)));
    if (!ps.length) return;
    const colores = datos.tema === 'ciudad' ? [0x8a8f98, 0x6d727a, 0x9aa0a8] : [0x7a5a3a, 0x8c6b48, 0x5e5e5e];
    const nGrupos = Math.min(ps.length, 2);
    for (let k = 0; k < nGrupos; k++) {
      const p = ps[Math.floor((k + 0.5) * ps.length / nGrupos)], top = p.y + p.alto / 2;
      const n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const g = crearPajaro(colores[(i + k) % colores.length]); g.scale.setScalar(1.05);
        const x = p.x + (Math.random() - 0.5) * Math.min(p.ancho - 1, 4);
        g.position.set(x, top + 0.16, -0.6 + Math.random() * 1.2);
        g.rotation.y = Math.random() < 0.5 ? 0 : Math.PI;
        agregarMejora(g);
        NAT47.aves.push({ g, x, y: top + 0.16, base: top + 0.16, estado: 'come', t: Math.random() * 3, vx: 0, vy: 0, ud: g.userData });
      }
    }
  }
  function animarAves47(dt, px, py) {
    for (const a of NAT47.aves) {
      const g = a.g, U = a.ud; a.t += dt;
      if (a.estado === 'come') {
        // picotea: inclina el cuerpo hacia adelante a ratos, da saltitos cortos
        const ciclo = a.t % 2.4, picando = ciclo > 1.5 && ciclo < 2.1;
        g.rotation.z = picando ? -0.55 * Math.abs(Math.sin((ciclo - 1.5) * 16)) : 0;
        if (ciclo < 0.25) { g.position.y = a.base + Math.sin(ciclo / 0.25 * Math.PI) * 0.06; g.position.x += (g.rotation.y === 0 ? 1 : -1) * 0.004; }
        if (U.alaI) { U.alaI.rotation.x = -0.15; U.alaD.rotation.x = 0.15; }
        if (Math.abs(px - g.position.x) < 3.2 && Math.abs(py - a.base) < 2.5) { // ¡se espanta!
          a.estado = 'vuela'; a.t = 0;
          const lejos = Math.sign(g.position.x - px) || 1;
          a.vx = lejos * (0.05 + Math.random() * 0.04); a.vy = 0.06 + Math.random() * 0.04; a.vz = -0.02 - Math.random() * 0.03;
          g.rotation.y = lejos > 0 ? 0 : Math.PI; g.rotation.z = 0;
          if (window.sonar39 && Math.random() < 0.5) sonar39('aleteo', 0.25, 0.2);
        }
      } else if (a.estado === 'vuela') {
        g.position.x += a.vx; g.position.y += a.vy; g.position.z += a.vz; a.vy = Math.max(0.025, a.vy * 0.985);
        g.rotation.z = 0.35; // sube con el pico hacia arriba
        const aleteo = Math.sin(a.t * 38);
        if (U.alaI) { U.alaI.rotation.x = aleteo * 0.9; U.alaD.rotation.x = -aleteo * 0.9; }
        if (a.t > 4) { g.visible = false; a.estado = 'fuera'; }
      }
    }
  }

  function actualizarNaturaleza47() {
    const jugando = juegoIniciado && !(typeof enPausa !== 'undefined' && enPausa) && performance.now() >= congeladoHasta;
    if (!jugando) return;
    const dt = 1 / 60, px = personaje.position.x, py = personaje.position.y, pies = py - 0.5;
    pastoAparta47(px, pies);
    // huellas y polvo según el suelo
    const bio = (typeof bioActual !== 'undefined' && bioActual) || null;
    const corre = enElSuelo && !muriendo && Math.abs(velocidadX) > (velocidadMaxima || 0.1) * 0.25;
    if (corre) {
      const suelo = typeof suelo39 === 'function' ? suelo39() : 'pasto';
      const barro = typeof hayLluvia !== 'undefined' && hayLluvia && suelo === 'pasto';
      if (NAT47.ultX === null || Math.abs(px - NAT47.ultX) > 0.42) {
        NAT47.ultX = px;
        if (suelo === 'nieve') dejarHuella47(px, pies, 0x9fb3cc, 0.55);
        else if (barro) dejarHuella47(px, pies, 0x3a2c1e, 0.45);
      }
      NAT47.tPolvo -= dt;
      if (NAT47.tPolvo <= 0 && Math.abs(velocidadX) > (velocidadMaxima || 0.1) * 0.4) {
        NAT47.tPolvo = 0.11;
        const color = suelo === 'nieve' ? 0xffffff : suelo === 'madera' ? null : suelo === 'cemento' ? (bio === 'cueva' ? 0x8a7fa8 : 0xcfd3d8)
          : bio === 'otono' ? 0xd9893a : temaActual === 'rural' ? 0xd8c29a : 0xc9d6a0;
        if (color !== null) polvo47(px - Math.sign(velocidadX) * 0.15, pies, color, suelo === 'nieve' ? 3 : 2);
      }
    } else if (!enElSuelo) NAT47.ultX = null;
    for (const h of NAT47.huellas) { h.t += dt; if (h.t > 5) { h.m.material.opacity = h.op * Math.max(0, 1 - (h.t - 5) / 3); if (h.t > 8) h.m.visible = false; } }
    for (const q of NAT47.polvo) {
      if (!q.vivo) continue;
      q.t += dt; const k = q.t / q.vida;
      q.m.position.x += q.vx; q.m.position.y += q.vy; q.vy *= 0.9;
      q.m.scale.setScalar(1 + k * 1.8); q.m.material.opacity = 0.5 * (1 - k);
      if (k >= 1) { q.vivo = false; q.m.visible = false; }
    }
    animarAves47(dt, px, py);
  }
  const alIniciarNivelBase47 = alIniciarNivel;
  alIniciarNivel = function (esReinicio, datos, indice) {
    alIniciarNivelBase47(esReinicio, datos, indice);
    NAT47.huellas = []; NAT47.polvo = []; NAT47.ultX = null; // limpiarMejoras ya sacó las mallas viejas de la escena
    crearAvesSuelo47(datos, indice);
  };
  const upd47Base = actualizarMejoras5;
  actualizarMejoras5 = function () { upd47Base(); actualizarNaturaleza47(); };
