// Huellas Perdidas · mundo abierto · los niveles clásicos jugados DENTRO del mundo.
// Cada nivel (HP.NIVELES_CLASICOS) se arma en 3D junto a su piedra de desafío: una pista
// de plataformas elevada, con pinchos, trampas que se mueven, banderas de control, el poder
// de doble salto y la meta (un hueso dorado). Se juega con los mismos controles del mundo.
// Caerse o tocar un obstáculo te devuelve a la última bandera. Llegar a la meta lo supera.
//
// Escala: 1 unidad del nivel 2D = EX metros a lo largo y EY metros en altura. El salto corriendo del
// mundo llega casi el doble de lejos que en el 2D, así que a lo largo se estira más. Con el salto de la pista (un poco más alto que
// el normal) los escalones y los pozos de los niveles clásicos se pueden pasar igual que antes.
(function () {
  const HP = (window.HP = window.HP || {});

  HP.crearDesafios3D = function (escena, jugador) {
    const M = HP.mundo;
    const EX = 1.3, EY = 0.8; // metros por unidad del nivel clásico: a lo largo y en altura
    const ALTO_PISTA = 9;     // la pista flota por encima de árboles y casas
    const FONDO = 3;          // ancho de las plataformas (el nivel 2D no tenía profundidad)

    // ---------- materiales por tema ----------
    // mates: Lambert (no toma el reflejo del cielo, que dejaba las tapas blancas al sol); metales: Standard
    const mat = (c, r = 0.9, extra = {}) => extra.metalness ? new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, envMapIntensity: 0.35 }, extra)) : new THREE.MeshLambertMaterial(Object.assign({ color: c }, extra));
    // texturas hechas con código (sin archivos): pasto, tierra, baldosas y ladrillo
    function lienzo(dibujar, n = 128) { const c = document.createElement('canvas'); c.width = c.height = n; dibujar(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
    let semilla = 7; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
    const TEX = {
      pasto: lienzo((x, n) => {
        x.fillStyle = '#3f6e25'; x.fillRect(0, 0, n, n);
        for (let k = 0; k < 900; k++) { const v = azar(); x.fillStyle = v < 0.5 ? 'rgba(30,62,18,.55)' : v < 0.9 ? 'rgba(98,140,52,.5)' : 'rgba(150,170,70,.6)'; const a = azar() * n, b = azar() * n; x.fillRect(a, b, 1 + azar() * 2, 2 + azar() * 4); }
        for (let k = 0; k < 6; k++) { x.fillStyle = azar() < 0.5 ? '#f3e27a' : '#ffffff'; x.beginPath(); x.arc(azar() * n, azar() * n, 1.4, 0, 7); x.fill(); }
      }),
      tierra: lienzo((x, n) => {
        x.fillStyle = '#5a3d24'; x.fillRect(0, 0, n, n);
        for (let k = 0; k < 7; k++) { x.fillStyle = k % 2 ? 'rgba(80,52,30,.7)' : 'rgba(110,76,46,.55)'; x.fillRect(0, k * n / 7 + azar() * 4, n, 3 + azar() * 6); }
        for (let k = 0; k < 60; k++) { x.fillStyle = 'rgba(150,140,125,.8)'; x.beginPath(); x.arc(azar() * n, azar() * n, 1 + azar() * 2.2, 0, 7); x.fill(); }
        x.fillStyle = '#3f6e25'; x.fillRect(0, 0, n, 10); for (let a = 0; a < n; a += 3) x.fillRect(a, 10, 2, 2 + azar() * 7);
      }),
      baldosa: lienzo((x, n) => {
        x.fillStyle = '#7c8087'; x.fillRect(0, 0, n, n);
        for (let k = 0; k < 500; k++) { x.fillStyle = azar() < 0.5 ? 'rgba(60,62,66,.25)' : 'rgba(170,172,176,.25)'; x.fillRect(azar() * n, azar() * n, 2, 2); }
        x.strokeStyle = 'rgba(40,42,46,.8)'; x.lineWidth = 2; for (let a = 0; a <= n; a += n / 2) { x.beginPath(); x.moveTo(a, 0); x.lineTo(a, n); x.stroke(); x.beginPath(); x.moveTo(0, a); x.lineTo(n, a); x.stroke(); }
        x.fillStyle = 'rgba(255,214,60,.9)'; x.fillRect(0, 0, n, 5); // borde de precaución
      }),
      ladrillo: lienzo((x, n) => {
        x.fillStyle = '#5e5650'; x.fillRect(0, 0, n, n);
        const h = n / 8, w = n / 4;
        for (let f = 0; f < 8; f++) for (let c = -1; c < 5; c++) { const o = f % 2 ? w / 2 : 0, v = azar(); x.fillStyle = v < 0.33 ? '#8a3b2c' : v < 0.66 ? '#9c4632' : '#7a3326'; x.fillRect(c * w + o + 1.5, f * h + 1.5, w - 3, h - 3); }
      }),
    };
    // cada plataforma copia el material y ajusta cuántas veces se repite la textura según su tamaño
    const conTex = (tex, rx, ry, tinte = 0xbdbdbd) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshLambertMaterial({ map: t, color: tinte }); };
    const TEMAS = {
      pasto: { tapa: (l, f) => conTex(TEX.pasto, l / 2, f / 2), lado: (l, a) => conTex(TEX.tierra, l / 2, 1), borde: mat(0x2e2014) },
      rural: { tapa: (l, f) => conTex(TEX.pasto, l / 2, f / 2, 0xd6c98a), lado: (l, a) => conTex(TEX.tierra, l / 2, 1), borde: mat(0x2e2014) },
      ciudad: { tapa: (l, f) => conTex(TEX.baldosa, l / 2, f / 2), lado: (l, a) => conTex(TEX.ladrillo, l / 2, Math.max(1, a)), borde: mat(0x2e3034) },
    };
    const mPincho = mat(0xb9bec6, 0.35, { metalness: 0.7 }), mBasePincho = mat(0x8a2a22);
    const mTrampa = mat(0x6d6f73, 0.4, { metalness: 0.8 });
    const mOro = mat(0xffc23a, 0.3, { metalness: 0.6, emissive: 0x5a3a00 });
    const mPoder = new THREE.MeshBasicMaterial({ color: 0x7fd8ff });
    const mPalo = mat(0xdddddd, 0.5), mBandera = mat(0xe0533a, 0.9, { side: THREE.DoubleSide }), mBanderaOk = mat(0x4fbf5a, 0.9, { side: THREE.DoubleSide });
    const mPoste = mat(0x3a2c20);

    // ---------- dónde va cada pista: junto a su piedra, hacia donde el terreno es más parejo ----------
    function elegirRumbo(px, pz, largo) {
      let mejor = null;
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a);
        let ok = true, maxH = -1e9, minH = 1e9;
        for (let t = 0; t <= largo + 6; t += 3) {
          for (const lado of [-FONDO, 0, FONDO]) {
            const x = px + dx * (t + 3) + dz * lado, z = pz + dz * (t + 3) - dx * lado;
            if (!M.dentro(x, z)) { ok = false; break; }
            const h = M.alturaEn(x, z); maxH = Math.max(maxH, h); minH = Math.min(minH, h);
          }
          if (!ok) break;
        }
        if (!ok) continue;
        const nota = maxH - minH;
        if (!mejor || nota < mejor.nota) mejor = { a, dx, dz, maxH, nota };
      }
      return mejor || { a: 0, dx: 0, dz: 1, maxH: M.alturaEn(px, pz) + 10, nota: 0 };
    }

    // ---------- armar una pista ----------
    function armar(i, piedra) {
      const N = HP.NIVELES_CLASICOS[i];
      const xs = N.plataformas.map((p) => p.x + p.ancho / 2).concat([N.meta.x]);
      const x0 = N.inicioPersonaje.x, largo = (Math.max(...xs) - x0 + 2) * EX;
      const R = elegirRumbo(piedra.x, piedra.z, largo);
      const base = R.maxH + ALTO_PISTA;
      // de unidades del nivel a metros del mundo: u = a lo largo, w = a lo ancho, y = altura
      const O = { x: piedra.x + R.dx * 4, z: piedra.z + R.dz * 4 };
      const aMundo = (u, w, y) => ({ x: O.x + R.dx * u + R.dz * w, z: O.z + R.dz * u - R.dx * w, y: base + y });
      const aLocal = (x, z) => { const dx = x - O.x, dz = z - O.z; return { u: dx * R.dx + dz * R.dz, w: dx * R.dz - dz * R.dx }; };
      const g = new THREE.Group(); g.position.set(O.x, base, O.z); g.rotation.y = Math.atan2(-R.dz, R.dx); g.visible = false; escena.add(g);
      // dentro del grupo: X local = a lo largo (u), Z local = a lo ancho (-w)
      const pon = (o, u, y, w = 0) => { o.position.set(u, y, -w); g.add(o); return o; };
      const tema = TEMAS[N.tema] || TEMAS.pasto;

      // plataformas: caja de arriba (tapa) + costados; guardamos su rectángulo para pisar y chocar
      const plats = N.plataformas.map((p) => {
        const u = (p.x - x0) * EX, larg = p.ancho * EX, alt = Math.max(0.35, p.alto * EY), tope = (p.y + p.alto / 2) * EY;
        const fondo = p.ancho <= 3 ? FONDO * 0.8 : FONDO;
        const lado = tema.lado(larg, alt), punta = tema.lado(fondo, alt);
        const caja = new THREE.Mesh(new THREE.BoxGeometry(larg, alt, fondo), [punta, punta, tema.tapa(larg, fondo), tema.borde, lado, lado]);
        caja.castShadow = caja.receiveShadow = true; pon(caja, u, tope - alt / 2);
        // postes que la sostienen (si es ancha), para que no parezca flotar en el aire
        if (p.ancho >= 6) for (const du of [-larg / 2 + 0.4, larg / 2 - 0.4]) {
          const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, ALTO_PISTA, 6), mPoste); poste.castShadow = true;
          pon(poste, u + du, tope - alt - ALTO_PISTA / 2 + 0.2, 0);
        }
        return { u0: u - larg / 2, u1: u + larg / 2, w: fondo / 2, tope, fondoY: tope - alt };
      });
      // lo que hay arriba de cada punto (el tope de la plataforma más alta por debajo de y)
      function pisoBajo(u, y) { let t = -1e9; for (const p of plats) if (u >= p.u0 && u <= p.u1 && p.tope <= y + 0.05 && p.tope > t) t = p.tope; return t; }

      // obstáculos: pinchos o trampas de oso; algunos se mueven de un lado a otro
      const obst = N.obstaculos.map((o, k) => {
        const u = (o.x - x0) * EX, piso = pisoBajo(u, (o.y + o.alto / 2) * EY);
        const y = piso > -1e8 ? piso : (o.y - o.alto / 2) * EY;
        const og = new THREE.Group();
        // cubren todo el ancho de la plataforma: en 3D no se pueden esquivar por el costado, hay que saltarlos
        if (o.tipo === 'trampa') {
          for (const zc of [-1, 0, 1]) {
            const aro = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.06, 6, 16), mTrampa); aro.rotation.x = Math.PI / 2; aro.position.set(0, 0.06, zc * 0.95); og.add(aro);
            for (let d = 0; d < 10; d++) { const a = d / 10 * Math.PI * 2, die = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4), mTrampa); die.position.set(Math.cos(a) * 0.4, 0.16, zc * 0.95 + Math.sin(a) * 0.4); og.add(die); }
          }
        } else {
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, FONDO), mBasePincho); b.position.y = 0.06; og.add(b);
          for (let a = -1.25; a <= 1.26; a += 0.5) for (let c = -0.5; c <= 0.5; c += 0.5) { const pz = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.6, 5), mPincho); pz.position.set(c * 0.6, 0.42, a); pz.castShadow = true; og.add(pz); }
        }
        pon(og, u, y);
        return { og, u, y, trampa: o.tipo === 'trampa', rango: (o.rango || 0) * EX, mueve: !!o.mueve, fase: k * 1.7, alto: o.tipo === 'trampa' ? 0.4 : 0.75, ancho: o.tipo === 'trampa' ? 0.55 : 0.6 };
      });

      // poder de doble salto
      const poderes = (N.poderes || []).map((p) => {
        const u = (p.x - x0) * EX, y = (p.y) * EY + 0.4;
        const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mPoder); pon(o, u, y);
        return { o, u, y, tomado: false };
      });
      // banderas de control
      const banderas = (N.checkpoints || []).map((c) => {
        const u = (c.x - x0) * EX, piso = pisoBajo(u, c.y * EY + 0.6);
        const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2, 6), mPalo); palo.position.y = 1; const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), mBandera); tela.position.set(0.4, 1.7, 0);
        const bg = new THREE.Group(); bg.add(palo, tela); pon(bg, u, piso, -FONDO / 2 + 0.3);
        return { u, y: piso, tela, tomada: false };
      });
      // meta: hueso dorado girando sobre un pedestal, con una luz
      // la meta va sobre la plataforma que tiene abajo; si en el nivel 2D flotaba pasado el borde,
      // se apoya en el final de la plataforma más cercana (si no, no se podría alcanzar en 3D)
      let um = (N.meta.x - x0) * EX, pisoMeta = pisoBajo(um, N.meta.y * EY + 1);
      if (pisoMeta < -1e8) {
        let mejor = null;
        for (const p of plats) { const uu = Math.max(p.u0 + 0.6, Math.min(p.u1 - 0.6, um)), d = Math.abs(uu - um) + Math.max(0, p.tope - N.meta.y * EY); if (!mejor || d < mejor.d) mejor = { d, uu, t: p.tope }; }
        um = mejor.uu; pisoMeta = mejor.t;
      }
      const ym = pisoMeta;
      const meta = new THREE.Group();
      const hueso = new THREE.Group();
      const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.7, 8), mOro); palo.rotation.z = Math.PI / 2; hueso.add(palo);
      for (const sx of [-0.38, 0.38]) for (const sz of [-0.1, 0.1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mOro); b.position.set(sx, 0, sz); hueso.add(b); }
      hueso.position.y = 1.2; meta.add(hueso);
      const aro = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 28), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); aro.rotation.x = -Math.PI / 2; aro.position.y = 0.03; meta.add(aro);
      pon(meta, um, ym);
      // inicio: donde arranca el personaje en el nivel clásico
      const pisoIni = pisoBajo(0, N.inicioPersonaje.y * EY + 0.3);
      const inicio = { u: 0, y: pisoIni > -1e8 ? pisoIni : 0 };

      return { i, N, g, R, O, base, aMundo, aLocal, plats, obst, poderes, banderas, meta, hueso, um, ym, inicio, largo };
    }

    // =====================================================================
    // jugar
    // =====================================================================
    const pistas = [];
    let P = null; // la pista que se está jugando
    let resp = null, caidas = 0, tiempo = 0, alTerminar = null, tAviso = 0;
    const hud = document.createElement('div'); hud.id = 'pista-hud'; hud.hidden = true;
    hud.innerHTML = '<b></b><span></span><button type="button" aria-label="Salir del desafío">Salir</button>';
    document.body.appendChild(hud);
    const st = document.createElement('style');
    st.textContent = '#pista-hud{position:fixed;top:92px;left:50%;transform:translateX(-50%);z-index:6;display:flex;gap:12px;align-items:center;padding:7px 10px 7px 16px;border-radius:999px;background:rgba(20,24,30,.72);color:#fff;font:600 14px system-ui,sans-serif}' +
      '#pista-hud span{font-weight:400;opacity:.9}#pista-hud button{border:0;border-radius:999px;padding:6px 12px;background:#ffd36b;color:#2a2000;font:700 13px system-ui;cursor:pointer}' +
      '@media (max-width:700px){#pista-hud{top:96px;font-size:12px;flex-wrap:wrap;justify-content:center;max-width:92vw}}';
    document.head.appendChild(st);
    hud.querySelector('button').addEventListener('click', () => salir(false));
    addEventListener('keydown', (e) => { if (P && e.code === 'KeyQ') salir(false); });

    const fmt = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
    function ponerEn(u, y) { const m = P.aMundo(u, 0, y); jugador.teletransportar(m.x, m.z, Math.atan2(P.R.dx, P.R.dz), m.y + 0.05); }

    function empezar(i, piedra, fin) {
      if (P) return;
      if (!pistas[i]) pistas[i] = armar(i, piedra);
      P = pistas[i]; alTerminar = fin; caidas = 0; tiempo = 0;
      P.g.visible = true;
      P.poderes.forEach((p) => { p.tomado = false; p.o.visible = true; });
      P.banderas.forEach((b) => { b.tomada = false; b.tela.material = mBandera; });
      resp = { u: P.inicio.u, y: P.inicio.y };
      // como en los niveles clásicos: el doble salto se consigue en el nivel 1 y después se tiene siempre
      HP.pista = api; HP.dobleSalto = i > 0; HP.saltoPista = 1.25;
      ponerEn(resp.u, resp.y);
      HP.camaraTP && HP.camaraTP.mirarHacia(Math.atan2(-P.R.dx, -P.R.dz), 1.2);
      hud.hidden = false; pintarHud();
    }
    function salir(ok) {
      if (!P) return;
      const p = P, piedra = { x: p.O.x - p.R.dx * 4, z: p.O.z - p.R.dz * 4 };
      p.g.visible = false; P = null; HP.pista = null; HP.dobleSalto = false; HP.saltoPista = 1;
      hud.hidden = true;
      // de vuelta al lado de la piedra
      const x = piedra.x - p.R.dz * 2.5, z = piedra.z + p.R.dx * 2.5;
      jugador.teletransportar(x, z, Math.atan2(p.R.dx, p.R.dz));
      alTerminar && alTerminar(p.i, ok, { tiempo, caidas });
    }
    function caer(motivo) {
      caidas++; HP.sonido && HP.sonido.golpe ? HP.sonido.golpe() : (HP.sonido && HP.sonido.aterrizaje && HP.sonido.aterrizaje(1));
      HP.dobleSalto = P.i > 0 || P.poderes.some((p) => p.tomado);
      ponerEn(resp.u, resp.y);
      tAviso = 1.6; hud.querySelector('span').textContent = motivo;
    }
    function pintarHud() {
      hud.querySelector('b').textContent = 'Desafío ' + (P.i + 1);
      if (tAviso <= 0) hud.querySelector('span').textContent = 'Llegá al hueso dorado · ' + fmt(tiempo) + (caidas ? ' · caídas ' + caidas : '') + (HP.dobleSalto ? ' · doble salto ✨' : '');
    }

    // ---------- el jugador pregunta: ¿hay piso de pista acá? ¿choco con un costado? ----------
    function suelo(x, z, y) {
      if (!P) return -1e9;
      const l = P.aLocal(x, z); let t = -1e9;
      for (const p of P.plats) if (l.u >= p.u0 - 0.1 && l.u <= p.u1 + 0.1 && Math.abs(l.w) <= p.w + 0.1 && P.base + p.tope <= y + 0.45 && P.base + p.tope > t) t = P.base + p.tope;
      return t;
    }
    function resolver(pos) {
      if (!P) return false;
      const l = P.aLocal(pos.x, pos.z), r = 0.3; let choco = false;
      for (const p of P.plats) {
        const pies = pos.y - P.base;
        if (pies >= p.tope - 0.4 || pies + 1.0 <= p.fondoY) continue; // por encima o por debajo (como en el nivel 2D, se puede pasar agachado por debajo de una plataforma baja)
        const du0 = l.u - (p.u0 - r), du1 = (p.u1 + r) - l.u, dw0 = l.w + p.w + r, dw1 = p.w + r - l.w;
        if (du0 > 0 && du1 > 0 && dw0 > 0 && dw1 > 0) {
          const m = Math.min(du0, du1, dw0, dw1);
          if (m === du0) l.u -= du0; else if (m === du1) l.u += du1; else if (m === dw0) l.w -= dw0; else l.w += dw1;
          choco = true;
        }
      }
      if (choco) { const m = P.aMundo(l.u, l.w, 0); pos.x = m.x; pos.z = m.z; }
      return choco;
    }

    function actualizar(dt, t) {
      if (!P) return;
      tiempo += dt; if (tAviso > 0) tAviso -= dt;
      const l = P.aLocal(jugador.pos.x, jugador.pos.z), y = jugador.pos.y - P.base;
      // obstáculos que se mueven
      for (const o of P.obst) {
        const u = o.u + (o.mueve ? Math.sin(t * 1.6 + o.fase) * o.rango : 0);
        o.og.position.x = u; o.uAhora = u;
        if (Math.abs(l.u - u) < o.ancho && Math.abs(l.w) < FONDO / 2 + 0.2 && y < o.y + o.alto && y > o.y - 0.6) { caer(o.trampa ? '¡Una trampa! Volvés a la bandera.' : '¡Pinchos! Volvés a la bandera.'); return; }
      }
      // caída al vacío
      if (y < -4) { caer('¡Te caíste! Volvés a la bandera.'); return; }
      // poder de doble salto
      for (const p of P.poderes) {
        p.o.rotation.y += dt * 2; p.o.position.y = p.y + Math.sin(t * 3) * 0.12;
        if (!p.tomado && Math.abs(l.u - p.u) < 0.9 && Math.abs(l.w) < 1.2 && Math.abs(y - p.y) < 1.4) {
          p.tomado = true; p.o.visible = false; HP.dobleSalto = true; HP.sonido && HP.sonido.objeto && HP.sonido.objeto();
          tAviso = 2.5; hud.querySelector('span').textContent = '✨ ¡Doble salto! Saltá otra vez en el aire.';
        }
      }
      // banderas de control
      for (const b of P.banderas) if (!b.tomada && l.u >= b.u - 0.3 && y > b.y - 1) {
        b.tomada = true; b.tela.material = mBanderaOk; resp = { u: b.u, y: b.y }; HP.sonido && HP.sonido.hueso && HP.sonido.hueso();
        tAviso = 1.8; hud.querySelector('span').textContent = '🚩 Punto de control';
      }
      // meta
      P.hueso.rotation.y += dt * 1.5; P.hueso.position.y = 1.2 + Math.sin(t * 2) * 0.1;
      if (Math.abs(l.u - P.um) < 1.1 && Math.abs(l.w) < 1.4 && Math.abs(y - P.ym) < 1.8) { salir(true); return; }
      pintarHud();
    }

    const api = { suelo, resolver, get activa() { return !!P; } };
    return { empezar, salir, actualizar, get jugando() { return P ? P.i : -1; }, get pista() { return P; }, pistas, armar, EX, EY };
  };
})();
