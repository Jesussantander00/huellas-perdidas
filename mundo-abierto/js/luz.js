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
    { const x = lzNiebla.getContext('2d'); x.setTransform(1, 0, 0, 0.5, 0, 0); const g = x.createRadialGradient(64, 64, 4, 64, 64, 63); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(0.6, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
    const matNiebla = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(lzNiebla), color: 0xdfe6ee, transparent: true, depthWrite: false, opacity: 0, fog: true });
    const nieblas = [], N_NIEBLA = baja ? 8 : 16;
    for (let i = 0; i < N_NIEBLA; i++) { const s = new THREE.Sprite(matNiebla); s.scale.set(34, 9, 1); s.visible = false; escena.add(s); nieblas.push({ s, a: i / N_NIEBLA * Math.PI * 2 + Math.random() * 0.3, r: 22 + Math.random() * 45, v: (Math.random() - 0.5) * 0.02 }); }

    // =====================================================================
    // calle mojada: charcos y reflejos de las luces
    // =====================================================================
    // charcos: manchas oscuras como espejo sobre el asfalto del pueblo
    // la forma: varias manchas juntas con el borde irregular, que se pierde de a poco
    const lzCh = document.createElement('canvas'); lzCh.width = lzCh.height = 128;
    { const x = lzCh.getContext('2d'), q = x.createImageData(128, 128), M0 = [[0, 0, 0.62], [0.42, 0.18, 0.36], [-0.4, -0.22, 0.4], [-0.15, 0.4, 0.3], [0.3, -0.38, 0.28]];
      const o = (u, v) => Math.sin(u * 9.1 + v * 4.3) * 0.5 + Math.sin(v * 13.7 - u * 6.1) * 0.3 + Math.sin(u * 23 + v * 19) * 0.2;
      for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const u = i / 63.5 - 1, v = j / 63.5 - 1; let c = 0; for (const [a, b, r] of M0) { const d = ((u - a) ** 2 + (v - b) ** 2) / (r * r); c += Math.exp(-d * 1.7); }
        c = (c - 0.52 + o(u, v) * 0.1) / 0.16; const k = (j * 128 + i) * 4, a = Math.max(0, Math.min(1, c)) * Math.max(0, Math.min(1, (1 - Math.max(Math.abs(u), Math.abs(v))) * 8)); q.data[k] = q.data[k + 1] = q.data[k + 2] = 255; q.data[k + 3] = 255 * a; }
      x.putImageData(q, 0, 0); }
    const matCharco = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lzCh), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    const cieloCh = { value: new THREE.Color() }; // refleja el cielo que hay en ese momento: de frente casi nada (se ve el fondo oscuro), de costado como un espejo
    matCharco.onBeforeCompile = (sh) => { sh.uniforms.uCieloCh = cieloCh;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCh;').replace('#include <project_vertex>', '#include <project_vertex>\nvCh = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz - cameraPosition;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCh; uniform vec3 uCieloCh;').replace('#include <map_fragment>', `#include <map_fragment>
        { float cosV = abs(normalize(vCh).y), fr = 0.03 + 0.97 * pow(1.0 - cosV, 4.0); diffuseColor.rgb = mix(vec3(0.008, 0.009, 0.011), uCieloCh, fr); diffuseColor.a *= 0.55 + 0.45 * fr; }`); };
    const geoCh = new THREE.PlaneGeometry(2.4, 2.4); geoCh.rotateX(-Math.PI / 2);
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
    // =====================================================================
    // sombras de contacto: una mancha suave bajo la gente, los autos, los monstruos y los troncos, para que
    // no parezca que flotan. Todas juntas son un solo dibujo.
    // =====================================================================
    const lzSombra = document.createElement('canvas'); lzSombra.width = lzSombra.height = 64;
    { const x = lzSombra.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(0.35, 'rgba(0,0,0,.62)'); g.addColorStop(0.7, 'rgba(0,0,0,.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
    const geoSC = new THREE.PlaneGeometry(2, 2); geoSC.rotateX(-Math.PI / 2);
    const N_SC = HP.esTactil ? 60 : 160, matSC = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lzSombra), color: 0x05070c, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const manchas = new THREE.InstancedMesh(geoSC, matSC, N_SC); manchas.count = 0; manchas.frustumCulled = false; manchas.renderOrder = 1; escena.add(manchas);
    const mS = new THREE.Matrix4(), qS = new THREE.Quaternion(), qG = new THREE.Quaternion(), vS = new THREE.Vector3(), eS = new THREE.Vector3(), ARR = new THREE.Vector3(0, 1, 0);
    let nSC = 0, nArb = 0, tArb = 0;
    function mancha(x, y, z, giro, ancho, largo) { // y: null = apoyada en el terreno
      if (nSC >= N_SC) return;
      if (y == null) { y = M.alturaEn(x, z); qS.setFromUnitVectors(ARR, M.normalEn(x, z)); } else qS.identity();
      if (giro) qS.multiply(qG.setFromAxisAngle(ARR, giro));
      manchas.setMatrixAt(nSC++, mS.compose(vS.set(x, y + 0.04, z), qS, eS.set(ancho, 1, largo)));
    }
    function sombrasDeContacto(dt, dia) {
      const W = window.__mundo, p = jugador.pos; if (!W) return;
      const cerca = (x, z, r) => Math.abs(x - p.x) < r && Math.abs(z - p.z) < r;
      if ((tArb -= dt) <= 0) { // los árboles no se mueven: cada medio segundo alcanza
        tArb = 0.5; nSC = 0; const l = [...M.colisiones.cerca(p.x, p.z, 34)].filter((o) => o.velable && !o.off && cerca(o.x, o.z, 36));
        l.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); l.length = Math.min(l.length, N_SC - 40);
        for (const o of l) { const r = 0.9 + o.r * 2.2; mancha(o.x, null, o.z, 0, r, r); }
        nArb = nSC;
      }
      nSC = nArb;
      const V = HP.vehiculos, piso = (x, y, z) => { const h = M.alturaEn(x, z); return y - h > 0.1 && y - h < 0.6 ? y : null; }; // vereda o piso de madera
      const SB = V && V.subirse && V.subirse.T && jugador.objeto.visible ? jugador.objeto.getWorldPosition(new THREE.Vector3()) : null;
      if (SB) mancha(SB.x, null, SB.z, 0, 0.5, 0.5); // subiéndose o bajándose
      else if (!(V && V.conduciendo) && !(W.tigre && W.tigre.montado)) { const alto = jugador.enSuelo ? 0 : Math.max(0, p.y - M.alturaEn(p.x, p.z)), r = 0.52 / (1 + alto * 0.5); if (jugador.enSuelo || alto < 4) mancha(p.x, jugador.enSuelo && p.y - M.alturaEn(p.x, p.z) > 0.1 ? p.y : null, p.z, 0, r, r); }
      if (W.tigre && W.tigre.B && W.tigre.B.g && W.tigre.B.g.visible) { const g = W.tigre.B.g, k = g.scale.x; mancha(g.position.x, piso(g.position.x, g.position.y, g.position.z), g.position.z, g.rotation.y, 0.5 * k, 1.05 * k); }
      for (const o of [...W.trafico.gente, ...W.pueblo.vecinos, W.vivo.tomas, W.vivo.ramon]) if (o && o.g && o.g.visible && cerca(o.g.position.x, o.g.position.z, 26)) mancha(o.g.position.x, piso(o.g.position.x, o.g.position.y, o.g.position.z), o.g.position.z, 0, 0.55, 0.55);
      for (const a of W.trafico.autos) if (a.g.visible && cerca(a.x, a.z, 45)) mancha(a.x, null, a.z, a.g.rotation.y, a.T.ancho * 0.78, a.T.largo * 0.68);
      if (V) for (const v of V.lista) if (!v.oculto && cerca(v.x, v.z, 45)) mancha(v.x, null, v.z, v.h, v.moto ? 0.5 : 1.45, v.moto ? 1.3 : 2.95);
      for (const e of W.combate.enemigos) if (e.g.visible && cerca(e.x, e.z, 30)) { const r = (e.T.radio + 0.25) / (1 + (e.vueloActual || 0) * 0.35); mancha(e.x, null, e.z, 0, r, r); }
      manchas.count = nSC; manchas.instanceMatrix.needsUpdate = true;
      matSC.opacity = 0.5 + 0.12 * (1 - dia);
    }

    const PIEL_CALLE = ['asfalto', 'ruta', 'vereda', 'plaza'];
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
      sombrasDeContacto(dt, dia);
      if (HP.vidrioCasas) HP.vidrioCasas.emissiveIntensity = Math.min(1, Math.max(0, (noche - 0.25) / 0.45)) * 1.5; // las ventanas de la casa y la granja
      // niebla de madrugada (5 a 9 h) y después de la lluvia
      const mojado = HP.climaU ? HP.climaU.uMojado.value : 0, llueve = HP.clima ? HP.clima.actual.lluvia : 0;
      const madrugada = Math.max(0, 1 - Math.abs(hora - 6.6) / 2.2), niebla = Math.min(1, madrugada * 0.9 + Math.max(0, mojado - llueve) * 0.6) * (jugador.pos.x < 300 ? 1 : 0.2);
      matNiebla.opacity = niebla * 0.42; matNiebla.color.setRGB(0.16 + dia * 0.79, 0.2 + dia * 0.78, 0.3 + dia * 0.69); // (de noche, bruma azul oscura)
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
          const fuerza = k === 'asfalto' || k === 'ruta' ? 1 : 0.6;
          m.roughness = Math.max(0.32, base[k].r * (1 - 0.7 * mojado * fuerza)); // no tan liso: el relieve brillaría como purpurina m.envMapIntensity = base[k].e + 1.1 * mojado * fuerza;
          m.color.copy(base[k].c).multiplyScalar(1 - 0.22 * mojado * fuerza);
        }
      }
      const cerca = P && Math.hypot(jugador.pos.x - P.x, jugador.pos.z - P.z) < 170;
      matCharco.opacity = Math.min(0.85, mojado); cieloCh.value.copy(escena.fog.color).multiplyScalar(0.62); charcos.visible = cerca && mojado > 0.05;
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
