// ============================================================
// Mundo abierto · luz y materiales (plan de realismo, fase 5)
// ============================================================
// · Cielo real según la hora: cuatro cielos HDR de 360° (amanecer, día, atardecer y noche,
//   CC0) dan la luz ambiente y los reflejos de autos, vidrios y calles.
// · Niebla de madrugada: bancos de niebla baja en el valle al amanecer y después de la lluvia.
// · Calle mojada: con lluvia el asfalto se oscurece y brilla, aparecen charcos que reflejan
//   el cielo, y de noche cada farol, faro y luz trasera deja un reflejo alargado en la calle
//   (como en los juegos de mundo abierto: manchas de luz estiradas hacia la cámara).
(function () {
  const HP = (window.HP = window.HP || {});

  HP.crearLuz = function (escena, renderizador, camara, jugador, pueblo) {
    const M = HP.mundo, P = M.PUEBLO;
    const baja = HP.calidad && HP.calidad.nombre === 'baja';

    // =====================================================================
    // cielos HDR según la hora
    // =====================================================================
    const cielos = {}; let cieloActual = null;
    if (THREE.EXRLoader && HP.CIELOS_HDR && !baja) {
      const pm = new THREE.PMREMGenerator(renderizador);
      const cargador = new THREE.EXRLoader().setDataType(THREE.HalfFloatType);
      for (const [nombre, url] of Object.entries(HP.CIELOS_HDR)) {
        cargador.load(url, (t) => { cielos[nombre] = pm.fromEquirectangular(t).texture; t.dispose(); }, undefined, () => console.warn('[luz] sin el cielo ' + nombre));
      }
    }
    const cieloDeLaHora = (h) => h >= 5 && h < 7.6 ? 'amanecer' : h >= 7.6 && h < 17.6 ? 'dia' : h >= 17.6 && h < 20.2 ? 'atardecer' : 'noche';

    // =====================================================================
    // niebla de madrugada: bancos bajos alrededor tuyo
    // =====================================================================
    const lzNiebla = document.createElement('canvas'); lzNiebla.width = 128; lzNiebla.height = 64;
    { const x = lzNiebla.getContext('2d'); const g = x.createRadialGradient(64, 40, 4, 64, 40, 60); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(0.6, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 64); }
    const matNiebla = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(lzNiebla), color: 0xdfe6ee, transparent: true, depthWrite: false, opacity: 0, fog: true });
    const nieblas = [], N_NIEBLA = baja ? 8 : 16;
    for (let i = 0; i < N_NIEBLA; i++) { const s = new THREE.Sprite(matNiebla); s.scale.set(34, 9, 1); s.visible = false; escena.add(s); nieblas.push({ s, a: i / N_NIEBLA * Math.PI * 2 + Math.random() * 0.3, r: 22 + Math.random() * 45, v: (Math.random() - 0.5) * 0.02 }); }

    // =====================================================================
    // calle mojada: charcos y reflejos de las luces
    // =====================================================================
    // charcos: manchas oscuras como espejo sobre el asfalto del pueblo
    const matCharco = new THREE.MeshStandardMaterial({ color: 0x1c2024, roughness: 0.03, metalness: 0.65, envMapIntensity: 1.4, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    const geoCh = new THREE.CircleGeometry(1, 20); geoCh.rotateX(-Math.PI / 2);
    const N_CH = P ? 46 : 0, charcos = new THREE.InstancedMesh(geoCh, matCharco, Math.max(1, N_CH));
    if (P) {
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
      let n = 0, intentos = 0;
      while (n < N_CH && intentos++ < 2000) {
        const c = P.calles[Math.floor(Math.random() * P.calles.length)].r, x = c[0] + 0.8 + Math.random() * (c[2] - c[0] - 1.6), z = c[1] + 0.8 + Math.random() * (c[3] - c[1] - 1.6);
        e.set(0, Math.random() * 6, 0); q.setFromEuler(e);
        m4.compose(v.set(x, M.alturaEn(x, z) + 0.05, z), q, s.set(0.7 + Math.random() * 1.6, 1, 0.4 + Math.random() * 0.9)); charcos.setMatrixAt(n++, m4);
      }
      charcos.count = n;
    }
    charcos.renderOrder = 2; charcos.visible = false; escena.add(charcos);
    // reflejos de luces: un plano acostado en el piso, estirado hacia la cámara, con brillo aditivo
    const lzRefl = document.createElement('canvas'); lzRefl.width = 32; lzRefl.height = 256;
    { const x = lzRefl.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.15, 'rgba(255,255,255,.9)'); g.addColorStop(0.45, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 256);
      const h = x.createLinearGradient(0, 0, 32, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = h; x.fillRect(0, 0, 32, 256); }
    const texRefl = new THREE.CanvasTexture(lzRefl);
    const geoRefl = new THREE.PlaneGeometry(1, 1); geoRefl.rotateX(-Math.PI / 2); geoRefl.translate(0, 0, 0.5); // de la base de la luz hacia +z
    const reflejos = {};
    for (const [k, color, max] of [['calida', 0xffc27a, 70], ['blanca', 0xe8f0ff, 24], ['roja', 0xff3020, 24]]) {
      const m = new THREE.InstancedMesh(geoRefl, new THREE.MeshBasicMaterial({ map: texRefl, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), max);
      m.count = 0; m.renderOrder = 3; m.frustumCulled = false; escena.add(m); reflejos[k] = m;
    }
    const mR = new THREE.Matrix4(), qR = new THREE.Quaternion(), eR = new THREE.Euler(), vR = new THREE.Vector3(), sR = new THREE.Vector3();
    function ponerReflejo(malla, i, x, z, ancho, largo) {
      const a = Math.atan2(camara.position.x - x, camara.position.z - z); // estirado hacia donde está la cámara
      eR.set(0, a, 0); qR.setFromEuler(eR); mR.compose(vR.set(x, M.alturaEn(x, z) + 0.07, z), qR, sR.set(ancho, 1, largo)); malla.setMatrixAt(i, mR);
    }
    const PIEL_CALLE = ['asfalto', 'vereda', 'plaza'];
    const base = {}; // los valores secos de los materiales del pueblo

    // =====================================================================
    // cada cuadro
    // =====================================================================
    let tCielo = 0;
    function actualizar(dt, t) {
      const dn = HP.diaNoche, hora = dn ? dn.horaVista : 12, dia = dn ? dn.dia : 1, noche = 1 - dia;
      // cielo según la hora (cada medio segundo alcanza)
      if ((tCielo -= dt) <= 0) {
        tCielo = 0.5;
        const quiere = cielos[cieloDeLaHora(hora)];
        if (quiere && quiere !== cieloActual) { cieloActual = quiere; escena.environment = quiere; }
      }
      // niebla de madrugada (5 a 9 h) y después de la lluvia
      const mojado = HP.climaU ? HP.climaU.uMojado.value : 0, llueve = HP.clima ? HP.clima.actual.lluvia : 0;
      const madrugada = Math.max(0, 1 - Math.abs(hora - 6.6) / 2.2), niebla = Math.min(1, madrugada * 0.9 + Math.max(0, mojado - llueve) * 0.6) * (jugador.pos.x < 300 ? 1 : 0.2);
      matNiebla.opacity = niebla * 0.42; matNiebla.color.setRGB(0.75 + dia * 0.2, 0.78 + dia * 0.2, 0.84 + dia * 0.15);
      for (const n of nieblas) {
        n.s.visible = niebla > 0.02; if (!n.s.visible) continue;
        n.a += n.v * dt; const x = jugador.pos.x + Math.cos(n.a) * n.r, z = jugador.pos.z + Math.sin(n.a) * n.r;
        n.s.position.set(x, M.alturaEn(x, z) + 2.2, z);
      }
      // calle mojada: asfalto, veredas y plaza más oscuros y brillantes
      if (pueblo && pueblo.MAT) {
        for (const k of PIEL_CALLE) {
          const m = pueblo.MAT[k]; if (!m) continue;
          if (!base[k]) base[k] = { r: m.roughness, e: m.envMapIntensity, c: m.color.clone() };
          const fuerza = k === 'asfalto' ? 1 : 0.6;
          m.roughness = Math.max(0.32, base[k].r * (1 - 0.7 * mojado * fuerza)); // no tan liso: el relieve brillaría como purpurina m.envMapIntensity = base[k].e + 1.1 * mojado * fuerza;
          m.color.copy(base[k].c).multiplyScalar(1 - 0.22 * mojado * fuerza);
        }
      }
      const cerca = P && Math.hypot(jugador.pos.x - P.x, jugador.pos.z - P.z) < 170;
      matCharco.opacity = Math.min(0.92, mojado * 1.1); charcos.visible = cerca && mojado > 0.05;
      // reflejos de luces: solo de noche, con la calle mojada y cerca del pueblo
      const luces = mojado * Math.min(1, Math.max(0, (noche - 0.25) / 0.45));
      const activos = cerca && luces > 0.03;
      for (const m of Object.values(reflejos)) { m.visible = activos; m.material.opacity = Math.min(1, luces) * (m === reflejos.blanca ? 0.3 : 0.6); } // más fuerte, los faros quedaban como manchas blancas
      if (!activos) return;
      let n = 0;
      for (const [fx, fz] of (pueblo.faroles || [])) { if (n >= reflejos.calida.instanceMatrix.count) break; ponerReflejo(reflejos.calida, n++, fx, fz, 1.8, 13); }
      reflejos.calida.count = n; reflejos.calida.instanceMatrix.needsUpdate = true;
      let nb = 0, nr = 0;
      const autos = (HP.trafico ? HP.trafico.autos : []).concat(HP.vehiculos && HP.vehiculos.conduciendo ? [HP.vehiculos.conduciendo] : []);
      for (const a of autos) {
        const h = a.tx != null ? Math.atan2(a.tx, a.tz) : a.h, fx = Math.sin(h), fz = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h), L = a.T ? a.T.largo / 2 : 2.2;
        for (const lado of [-0.7, 0.7]) {
          if (nb < 24) ponerReflejo(reflejos.blanca, nb++, a.x + fx * (L + 0.6) + rx * lado, a.z + fz * (L + 0.6) + rz * lado, 1.1, 10);
          if (nr < 24) ponerReflejo(reflejos.roja, nr++, a.x - fx * (L + 0.3) + rx * lado, a.z - fz * (L + 0.3) + rz * lado, 0.8, 6);
        }
      }
      reflejos.blanca.count = nb; reflejos.roja.count = nr;
      reflejos.blanca.instanceMatrix.needsUpdate = true; reflejos.roja.instanceMatrix.needsUpdate = true;
      void t;
    }
    const api = { actualizar, cielos, get cielo() { return Object.keys(cielos).find((k) => cielos[k] === cieloActual) || 'el de siempre'; } };
    HP.luz = api;
    return api;
  };
})();
