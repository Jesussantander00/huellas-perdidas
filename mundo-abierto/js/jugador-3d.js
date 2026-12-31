// ============================================================
// Mundo abierto · jugador: movimiento libre en X y Z, salto y colisiones
// ============================================================
// El personaje camina hacia donde mira la cámara. Pisa siempre el terreno
// (la altura exacta de la malla), no puede trepar pendientes muy empinadas y
// no puede salir del valle. El cuerpo es el niño del juego (modelo de
// Mixamo) con sus animaciones reales; si no está disponible, un muñeco simple.
(function () {
  const HP = window.HP = window.HP || {};
  const CAMINAR = 4.2, CORRER = 8.5, ACEL = 14, GRAVEDAD = 22, SALTO = 7.2;
  const ARRANCA = 6.5, FRENA = 7.5, VUELTA = 6; // qué tan rápido cambia de velocidad: el cuerpo pesa (en las torres de saltos se usa ACEL, para no resbalarse)
  const ZANCADA = { caminar: 1.0, trotar: 2.2, correr: 3.65 }; // metros por segundo de cada animación a velocidad normal (medido con el pie apoyado)
  const PENDIENTE_MAX = 0.68; // normal.y mínima que se puede subir (≈ 47°)

  function crearCuerpo() {
    const g = new THREE.Group();
    const piel = new THREE.MeshStandardMaterial({ color: 0xe0a77f, roughness: 0.7 });
    const ropa = new THREE.MeshStandardMaterial({ color: 0x2b3442, roughness: 0.85 });
    const pantalon = new THREE.MeshStandardMaterial({ color: 0x3a4a63, roughness: 0.9 });
    const bufanda = new THREE.MeshStandardMaterial({ color: 0xc8322b, roughness: 0.8 });
    const pelo = new THREE.MeshStandardMaterial({ color: 0x2a1c14, roughness: 0.9 });
    const caja = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; return o; };
    const pivote = (x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); g.add(p); return p; };
    const torso = caja(0.46, 0.56, 0.26, ropa, 0, 1.08, 0); g.add(torso);
    const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), piel); cabeza.position.set(0, 1.58, 0); cabeza.castShadow = true; g.add(cabeza);
    const gorro = new THREE.Mesh(new THREE.SphereGeometry(0.215, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), pelo); gorro.position.set(0, 1.6, -0.01); g.add(gorro);
    g.add(caja(0.5, 0.12, 0.3, bufanda, 0, 1.38, 0));
    const cola = caja(0.12, 0.34, 0.05, bufanda, 0.1, 1.2, -0.16); g.add(cola);
    const brazoI = pivote(-0.3, 1.32, 0), brazoD = pivote(0.3, 1.32, 0);
    brazoI.add(caja(0.13, 0.55, 0.14, ropa, 0, -0.27, 0)); brazoD.add(caja(0.13, 0.55, 0.14, ropa, 0, -0.27, 0));
    const piernaI = pivote(-0.12, 0.8, 0), piernaD = pivote(0.12, 0.8, 0);
    piernaI.add(caja(0.17, 0.8, 0.19, pantalon, 0, -0.4, 0)); piernaD.add(caja(0.17, 0.8, 0.19, pantalon, 0, -0.4, 0));
    return { g, brazoI, brazoD, piernaI, piernaD, cola };
  }

  // ---- el niño del juego (del menú: MODELO_GLB + MODELO_TEX + ANIM_MIXAMO; solo: modelos/nino*) ----
  // "correr" viene en el modelo; "quieto", "salto", "cae" y "aterriza" son de Mixamo.
  // Caminar = el mismo correr, más lento. La cadera no se desplaza: la física mueve al niño.
  async function cargarNino(cuerpo) {
    const [gltf, AM, AX] = await Promise.all([
      HP.cargarGLB('MODELO_GLB', '../modelos/nino.glb'),
      HP.cargarJSON('ANIM_MIXAMO', '../modelos/nino_animaciones.json').catch(() => null),
      HP.cargarJSON('ANIM_NINO_EXTRA', '../modelos/nino_animaciones_extra.json').catch(() => null),
    ]);
    const texs = HP.global('MODELO_TEX') || ['../modelos/nino_textura_0.jpg', '../modelos/nino_cara.webp'];
    const modelo = gltf.scene;
    const tl = new THREE.TextureLoader();
    const mapas = texs ? texs.map((u) => { const t = tl.load(u); t.flipY = true; t.encoding = THREE.sRGBEncoding; t.anisotropy = HP.finura || 4; /* (al revés, la ropa quedaba en cualquier lado y el niño se veía negro) */ return t; }) : [];
    modelo.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
        if (mapas.length) m.map = /Body/.test(m.name) ? mapas[0] : mapas[1];
        m.metalness = 0; m.roughness = 0.75; m.envMapIntensity = 0.9; m.needsUpdate = true;
        // los colores muy puros (la gorra roja) se quemaban al sol y parecían una lámpara
        if (/Body/.test(m.name)) m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  { float mx = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), mn = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)); diffuseColor.rgb *= 1.0 - 0.5 * smoothstep(0.35, 0.8, mx - mn); }'); };
        if (!/Body/.test(m.name)) { m.transparent = true; m.alphaTest = 0.1; m.depthWrite = false; m.roughness = 0.45; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; } // ojos, boca y cejas: dibujo con transparencia sobre la cara
      });
    });
    modelo.updateMatrixWorld(true);
    const caja = new THREE.Box3().setFromObject(modelo), alto = caja.max.y - caja.min.y;
    const esc = 1.45 / alto, centro = caja.getCenter(new THREE.Vector3());
    modelo.scale.setScalar(esc);
    modelo.position.set(-centro.x * esc, -caja.min.y * esc, -centro.z * esc);
    const enSitio = (clip, fijarY) => {
      for (const t of clip.tracks) if (/Hips\.position$/.test(t.name)) {
        const v = t.values; for (let i = 0; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; if (fijarY) v[i + 1] = v[1]; }
      }
      return clip;
    };
    const mixer = new THREE.AnimationMixer(modelo), acc = {};
    if (gltf.animations[0]) acc.correr = mixer.clipAction(enSitio(gltf.animations[0]));
    if (AM) for (const k of ['quieto', 'salto', 'cae', 'aterriza']) {
      const d = AM[k]; if (!d) continue;
      const pistas = d.p.map((p) => /quaternion$/.test(p.n) ? new THREE.QuaternionKeyframeTrack(p.n, p.t, Float32Array.from(p.v)) : new THREE.VectorKeyframeTrack(p.n, p.t, Float32Array.from(p.v)));
      acc[k] = mixer.clipAction(enSitio(new THREE.AnimationClip(k, d.d, pistas), k === 'salto'));
    }
    // caminar, trotar, esperar (cambiar el peso de pierna), asentir y agachado: de X Bot (Mixamo),
    // convertidas al esqueleto del niño (giro de cada hueso respecto del reposo); la cadera se adapta a su altura
    const huesos = {};
    modelo.traverse((o) => { if (o.isBone) huesos[o.name.replace(/^mixamorig[_:]?/, '')] = o; });
    if (AX) for (const k of ['caminar', 'trotar', 'esperar', 'asentir', 'agachado']) {
      const d = AX[k]; if (!d) continue;
      const pistas = [];
      for (const pt of d.p) {
        const nombre = pt.n.replace(/^mixamorig_/, 'mixamorig_');
        if (/\.posRel$/.test(pt.n)) {
          const h = huesos.Hips; if (!h) continue; const r0 = h.position, v = [];
          for (let i = 0; i < pt.v.length; i += 3) v.push(r0.x, r0.y * (1 + pt.v[i + 1]), r0.z); // solo el subir y bajar
          pistas.push(new THREE.VectorKeyframeTrack(h.name + '.position', pt.t, Float32Array.from(v)));
        } else if (huesos[nombre.split('.')[0].replace(/^mixamorig_/, '')]) {
          const hb = huesos[nombre.split('.')[0].replace(/^mixamorig_/, '')];
          pistas.push(new THREE.QuaternionKeyframeTrack(hb.name + '.quaternion', pt.t, Float32Array.from(pt.v)));
        }
      }
      acc[k] = mixer.clipAction(new THREE.AnimationClip(k, d.d, pistas));
    }
    if (acc.asentir) { acc.asentir.setLoop(THREE.LoopOnce, 1); acc.asentir.clampWhenFinished = true; }
    if (acc.aterriza) { acc.aterriza.setLoop(THREE.LoopOnce, 1); acc.aterriza.clampWhenFinished = true; }
    if (acc.salto) { acc.salto.setLoop(THREE.LoopOnce, 1); acc.salto.clampWhenFinished = true; }
    for (const a of Object.values(acc)) { a.enabled = true; a.setEffectiveWeight(0); a.play(); }
    // se esconde el muñeco y entra el niño
    for (const c of [...cuerpo.g.children]) c.visible = false;
    cuerpo.g.add(modelo);
    const peso = {}; for (const k in acc) peso[k] = k === 'quieto' ? 1 : 0;
    modelo.updateMatrixWorld(true);
    const pieY = (b) => { const v = new THREE.Vector3(); b.getWorldPosition(v); return v.y; };
    cuerpo.nino = { mixer, acc, peso, aire: 0, tAterriza: 0, modelo, baseY: modelo.position.y, baseZ: modelo.position.z, huesos,
      tobillo: huesos.LeftFoot ? (pieY(huesos.LeftFoot) + pieY(huesos.RightFoot)) / 2 - cuerpo.g.position.y : 0.1,
      tQuieto: 0, tEspera: 0, gesto: null, tGesto: 0, rumboAnt: null, velAnt: new THREE.Vector3(), lean: 0, inclina: 0, caida: 0, comp: 0, compV: 0, freno: 0, estira: 1, mira: 0, miraV: 0, pies: [0, 0] };
    console.info('[jugador] niño cargado: ' + Object.keys(acc).join(', '));
  }
  const suaveP = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function animarNino(N, dt, rapidez, enSuelo, vy, saltoNuevo, aterrizo, extra = {}) {
    const obj = {}; for (const k in N.acc) obj[k] = 0;
    if (saltoNuevo && N.acc.salto) { N.acc.salto.reset().play(); N.aire = 0; }
    // caer: las piernas amortiguan según la altura; si fue de muy alto, se agacha del todo aunque venga corriendo
    const golpe = extra.golpe || 0;
    if (aterrizo) { N.compV += Math.min(3.4, golpe * 0.27); if (N.acc.aterriza && (golpe > 10.5 || (rapidez < 2 && golpe > 6))) { N.acc.aterriza.reset().play(); N.acc.aterriza.timeScale = golpe > 10.5 ? 1 : 1.35; N.tAterriza = golpe > 10.5 ? 0.6 : 0.34; } }
    if (!enSuelo) { N.comp *= Math.exp(-10 * dt); N.compV = 0; }
    { const h = Math.min(dt, 0.034); N.compV += (-N.comp * 190 - N.compV * 17) * h; N.comp = Math.max(-0.03, Math.min(0.25, N.comp + N.compV * h)); }
    N.freno += ((extra.freno || 0) - N.freno) * Math.min(1, dt * (extra.freno ? 16 : 7));
    N.tAterriza -= dt; N.tGesto -= dt;
    if (N.tGesto <= 0) N.gesto = null;
    if (!enSuelo) { N.aire += dt; if (vy > 0 || N.aire < 0.5) obj.salto = 1; else obj.cae = 1; N.tQuieto = 0; }
    else if (N.tAterriza > 0) obj.aterriza = 1;
    else if (rapidez > 0.35) {
      // caminar → trotar → correr, mezclados según la velocidad (como en los juegos de mundo abierto)
      N.tQuieto = 0; N.gesto = null;
      const wC = N.acc.caminar ? 1 - suaveP(1.7, 2.8, rapidez) : 0;
      const wR = N.acc.correr ? suaveP(5.6, 7.2, rapidez) : 0;
      const wT = N.acc.trotar ? Math.max(0, 1 - wC - wR) : 0;
      // (si falta alguna animación, su parte la hace la que sigue)
      obj.caminar = wC; obj.trotar = wT; obj.correr = wR + (N.acc.trotar ? 0 : 1 - wC - wR);
    } else {
      N.tQuieto += dt;
      if (N.gesto && N.acc[N.gesto]) obj[N.gesto] = 1;
      else if (N.acc.esperar && N.tQuieto > 6 && (N.tQuieto % 14) < 5) obj.esperar = 1; // cambia el peso de pierna de vez en cuando
      else obj.quieto = 1;
    }
    if (!N.acc.salto) { obj.cae += obj.salto; obj.salto = 0; }
    if (!N.acc.cae) { obj.correr += obj.cae; obj.cae = 0; }
    if (!N.acc.quieto) { obj.correr += obj.quieto; obj.quieto = 0; }
    const k = 1 - Math.exp(-9 * dt);
    for (const n in N.acc) {
      N.peso[n] += ((obj[n] || 0) - N.peso[n]) * k;
      N.acc[n].setEffectiveWeight(N.peso[n]);
    }
    // cada paso a su ritmo: los tres andares van en el mismo momento del ciclo y a la velocidad que pide el suelo.
    // Lo que falta (al correr fuerte) lo pone la zancada, que se alarga: los pies no patinan
    const ciclo = ['caminar', 'trotar', 'correr'].filter((n) => N.acc[n]);
    let largo = 0, suma = 0; for (const n of ciclo) { largo += N.peso[n] * ZANCADA[n] * N.acc[n].getClip().duration; suma += N.peso[n]; }
    if (suma > 0.02) {
      largo /= suma; const vel = enSuelo ? rapidez : Math.min(rapidez, 3), normal = largo / (0.63 * N.peso.correr + 0.7 * N.peso.trotar + 0.97 * N.peso.caminar || 0.8) * suma;
      const pide = vel / Math.max(0.3, normal), estira = enSuelo ? Math.max(1, Math.min(1.48, Math.pow(Math.max(1, pide), 0.52))) : 1;
      N.estira += (estira - N.estira) * Math.min(1, dt * 8);
      const frec = Math.max(0.42, Math.min(2.75, vel / (largo * N.estira))); // pasos dobles por segundo
      const lider = ciclo.reduce((a, b) => (N.peso[a] > N.peso[b] ? a : b)), L = N.acc[lider]; let fase = (L.time % L.getClip().duration) / L.getClip().duration;
      if (N.parado && rapidez > 0.35 && enSuelo) { fase = 0.02; N.parado = false; } // arranca siempre levantando el pie, no a mitad de un paso
      for (const n of ciclo) { const D = N.acc[n].getClip().duration; N.acc[n].timeScale = frec * D; N.acc[n].time = fase * D; }
      N.fase = fase;
    }
    if (rapidez < 0.2) N.parado = true;
    // los huesos que se acomodan a mano (golpes, pies, mirada) vuelven a como los dejó la animación: si no, se irían sumando
    if (!N.tocados) N.tocados = ['Hips', 'Spine', 'Spine1', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm', 'LeftUpLeg', 'LeftLeg', 'RightUpLeg', 'RightLeg'].map((k) => N.huesos[k]).filter(Boolean).map((b) => ({ b, q: b.quaternion.clone() }));
    else if (!extra.montado) for (const e of N.tocados) e.b.quaternion.copy(e.q);
    N.mixer.update(dt);
    for (const e of N.tocados) e.q.copy(e.b.quaternion);
    // inclinarse: hacia adentro en las curvas y un poco hacia adelante al acelerar o al correr
    if (extra.vel && enSuelo) {
      const ax = (extra.vel.x - N.velAnt.x) / Math.max(dt, 1e-3), az = (extra.vel.z - N.velAnt.z) / Math.max(dt, 1e-3);
      const r = extra.rumbo, fx = Math.sin(r), fz = Math.cos(r), lx = Math.cos(r), lz = -Math.sin(r);
      const lat = ax * lx + az * lz, adel = ax * fx + az * fz;
      N.lean += (Math.max(-0.26, Math.min(0.26, -lat * 0.0105)) - N.lean) * Math.min(1, dt * 7);
      N.inclina += (Math.max(-0.24, Math.min(0.27, adel * 0.0075 + rapidez * 0.0115 - N.freno * 0.16)) - N.inclina) * Math.min(1, dt * 9);
    } else { N.lean *= 1 - Math.min(1, dt * 6); N.inclina *= 1 - Math.min(1, dt * 6); }
    if (extra.vel) N.velAnt.copy(extra.vel);
    N.modelo.rotation.z = N.lean; N.modelo.rotation.x = N.inclina;
    // pies en el suelo: en lomas, cordones y escalones cada pie va al piso y la cadera acompaña
    if (extra.alturaEn && N.huesos.LeftUpLeg) piesEnElSuelo(N, dt, enSuelo && rapidez < 6.5, extra.alturaEn, extra.raiz, extra.rumbo, enSuelo);
    // la mirada: la cabeza gira hacia lo interesante que tiene cerca
    if (N.huesos.Head) mirar(N, dt, extra.mirar, extra.rumbo);
  }
  // ---- cinemática inversa de dos huesos (muslo y pierna) para apoyar cada pie ----
  const _A = new THREE.Vector3(), _B = new THREE.Vector3(), _C = new THREE.Vector3(), _T = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _B2 = new THREE.Vector3();
  const _q = new THREE.Quaternion(), _wq = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _u = new THREE.Vector3(), _w = new THREE.Vector3();
  function girarHacia(hueso, desde, hacia) {
    _u.copy(desde).normalize(); _w.copy(hacia).normalize();
    _q.setFromUnitVectors(_u, _w);
    hueso.getWorldQuaternion(_wq); hueso.parent.getWorldQuaternion(_pq);
    hueso.quaternion.copy(_pq.invert().multiply(_q).multiply(_wq));
    hueso.updateMatrixWorld(true);
  }
  function ik(muslo, pierna, pie, objetivo) {
    muslo.getWorldPosition(_A); pierna.getWorldPosition(_B); pie.getWorldPosition(_C);
    const l1 = _A.distanceTo(_B), l2 = _B.distanceTo(_C);
    _d.subVectors(objetivo, _A); const dist = Math.max(0.01, Math.min(l1 + l2 - 0.002, _d.length())); _d.normalize();
    _p.subVectors(_B, _A); _p.addScaledVector(_d, -_p.dot(_d)); if (_p.lengthSq() < 1e-6) return; _p.normalize(); // hacia dónde dobla la rodilla
    const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist))));
    _B2.copy(_A).addScaledVector(_d, l1 * Math.cos(a)).addScaledVector(_p, l1 * Math.sin(a));
    girarHacia(muslo, _u.subVectors(_B, _A).clone(), _w.subVectors(_B2, _A).clone());
    pierna.getWorldPosition(_B); pie.getWorldPosition(_C); _T.copy(_A).addScaledVector(_d, dist);
    girarHacia(pierna, _u.subVectors(_C, _B).clone(), _w.subVectors(_T, _B).clone());
  }
  HP.ikPierna = ik;
  function piesEnElSuelo(N, dt, activo, alturaEn, raizY, rumbo, enSuelo) {
    const H = N.huesos, lados = [[H.LeftUpLeg, H.LeftLeg, H.LeftFoot], [H.RightUpLeg, H.RightLeg, H.RightFoot]];
    const dif = [0, 0];
    lados.forEach(([, , pie], i) => { pie.getWorldPosition(_C); dif[i] = activo ? Math.max(-0.45, Math.min(0.45, alturaEn(_C.x, _C.z) - raizY)) : 0; });
    // la cadera baja lo que haga falta para que el pie más bajo llegue al piso
    const caida = Math.min(0, dif[0], dif[1]);
    N.caida += (caida - N.caida) * Math.min(1, dt * 12);
    // además baja al amortiguar una caída, al frenar y con la zancada larga
    const baja = N.comp + N.freno * 0.07 + (N.estira - 1) * 0.07, estira = N.estira - 1, fx = Math.sin(rumbo || 0), fz = Math.cos(rumbo || 0);
    N.modelo.position.y = N.baseY + N.caida - baja; N.modelo.position.z = N.baseZ; N.modelo.updateMatrixWorld(true);
    const cx = N.modelo.parent.position.x, cz = N.modelo.parent.position.z;
    lados.forEach(([muslo, pierna, pie], i) => {
      N.pies[i] += (dif[i] - N.pies[i]) * Math.min(1, dt * 14);
      const subir = N.pies[i] - N.caida + baja, fr = N.freno * (i ? -0.1 : 0.2);
      if (subir < 0.008 && estira < 0.02 && N.freno < 0.02) return;
      pie.getWorldPosition(_C); const ad = enSuelo ? ((_C.x - cx) * fx + (_C.z - cz) * fz) * estira + fr : 0;
      ik(muslo, pierna, pie, _T.set(_C.x + fx * ad, _C.y + Math.max(0, subir), _C.z + fz * ad));
    });
  }
  function mirar(N, dt, punto, rumbo) {
    let yaw = 0, pitch = 0;
    if (punto) {
      N.huesos.Head.getWorldPosition(_A);
      const dx = punto.x - _A.x, dy = punto.y - _A.y, dz = punto.z - _A.z;
      yaw = Math.atan2(Math.sin(Math.atan2(dx, dz) - rumbo), Math.cos(Math.atan2(dx, dz) - rumbo));
      if (Math.abs(yaw) > 1.7) yaw = 0; // muy atrás: no gira la cabeza
      yaw = Math.max(-1.05, Math.min(1.05, yaw)); pitch = Math.max(-0.35, Math.min(0.35, Math.atan2(dy, Math.hypot(dx, dz))));
    }
    N.mira += (yaw - N.mira) * Math.min(1, dt * 4); N.miraV += (pitch - N.miraV) * Math.min(1, dt * 4);
    if (Math.abs(N.mira) < 0.002 && Math.abs(N.miraV) < 0.002) return;
    if (N.huesos.Neck) N.huesos.Neck.rotateY(N.mira * 0.4);
    N.huesos.Head.rotateY(N.mira * 0.6); N.huesos.Head.rotateX(-N.miraV * 0.7);
  }

  HP.crearJugador = function (escena, inicio) {
    const M = HP.mundo;
    const cuerpo = crearCuerpo();
    escena.add(cuerpo.g);
    cargarNino(cuerpo).catch((e) => console.info('[jugador] sin modelo del niño (se usa el muñeco): ' + e.message));
    const pos = new THREE.Vector3(inicio.x, (HP.piso || M.alturaEn)(inicio.x, inicio.z), inicio.z);
    const vel = new THREE.Vector3();
    let vy = 0, enSuelo = true, rumbo = inicio.rumbo || Math.PI, fase = 0, coyote = 0;

    // ---- arriba de un vehículo: el cuerpo va en el asiento y la física la hace el vehículo ----
    let montado = null;
    const empuje = new THREE.Vector3();
    function montar(padre, asiento, verCuerpo) {
      montado = padre; padre.add(cuerpo.g);
      cuerpo.g.position.copy(asiento); cuerpo.g.rotation.set(0, Math.PI, 0); cuerpo.g.visible = verCuerpo;
      vel.set(0, 0, 0); vy = 0;
    }
    function desmontar(x, z, r) {
      montado = null; escena.add(cuerpo.g); cuerpo.g.visible = true; cuerpo.g.rotation.set(0, r, 0);
      pos.set(x, (HP.piso || M.alturaEn)(x, z), z); vel.set(0, 0, 0); vy = 0; enSuelo = true; rumbo = r;
    }
    // llevar al jugador a otro lugar (al salir de un portal): al suelo, con el rumbo dado
    function teletransportar(x, z, r) {
      pos.set(x, (HP.piso || M.alturaEn)(x, z), z); vel.set(0, 0, 0); vy = 0; enSuelo = true; if (r != null) rumbo = r;
      cuerpo.g.position.copy(pos); cuerpo.g.rotation.y = rumbo;
    }
    function actualizar(dt, E, yawCamara) {
      if (montado) { if (cuerpo.nino) { animarNino(cuerpo.nino, dt, api.subiendo ? api.pasoMontado || 0 : 0, true, 0, false, false, { montado: !api.subiendo }); if (api.poseMontado) api.poseMontado(cuerpo.nino, dt); } return; }
      // dirección deseada relativa a la cámara
      const s = Math.sin(yawCamara), c = Math.cos(yawCamara);
      const dx = E.mx * c + E.mz * s, dz = -E.mx * s + E.mz * c;
      const fuerza = Math.min(1, Math.hypot(E.mx, E.mz));
      const prof = M.agua ? M.agua(pos.x, pos.z) : 0;           // en el agua se camina más lento
      const vMax = (E.correr ? CORRER : CAMINAR) * fuerza * (prof > 0.2 ? Math.max(0.4, 1 - prof * 0.5) : 1);
      const l = Math.hypot(dx, dz) || 1;
      const objX = dx / l * vMax, objZ = dz / l * vMax;
      const antes = Math.hypot(vel.x, vel.z), contra = vel.x * objX + vel.z * objZ, enTorre = enSuelo && pos.y - (HP.piso || M.alturaEn)(pos.x, pos.z) > 0.5;
      const da = enTorre ? ACEL : vMax < 0.1 ? FRENA : contra < -0.2 * antes * vMax ? VUELTA : antes < vMax - 0.3 ? ARRANCA : 9; // arrancar, frenar y dar la vuelta llevan su tiempo
      const k = 1 - Math.exp(-(enSuelo ? da : ACEL * 0.3) * dt); // en el aire se controla menos
      // frenada fuerte: el cuerpo se echa atrás, clava un pie y levanta un poco de tierra
      const frenando = enSuelo && antes > 2.2 && (vMax < 0.1 || contra < -0.2 * antes * vMax) ? Math.min(1, (antes - 1.5) / 5) : 0;
      if (frenando > 0.7 && !api.derrapa) { api.derrapa = true; if (HP.impacto) HP.impacto.polvo(pos.x + vel.x * 0.03, pos.y, pos.z + vel.z * 0.03, 5, 0.7, undefined, 0.3, vel.x * 0.12, vel.z * 0.12); if (HP.sonido && HP.sonido.derrape) HP.sonido.derrape(); } else if (frenando < 0.1) api.derrapa = false;
      vel.x += (objX - vel.x) * k; vel.z += (objZ - vel.z) * k;

      // paso horizontal con colisión de pendiente: si es muy empinado y subimos, se frena
      let nx = pos.x + (vel.x + empuje.x) * dt, nz = pos.z + (vel.z + empuje.z) * dt;
      const hA = (HP.piso || M.alturaEn)(pos.x, pos.z), hN = (HP.piso || M.alturaEn)(nx, nz);
      if (hN > hA + 0.02) {
        const n = M.normalEn(nx, nz);
        if (n.y < PENDIENTE_MAX) {
          // se desliza a lo largo de la pendiente (quita la parte que va cuesta arriba)
          const lh = Math.hypot(n.x, n.z) || 1, ux = -n.x / lh, uz = -n.z / lh;
          const contra = vel.x * ux + vel.z * uz;
          if (contra > 0) { vel.x -= ux * contra; vel.z -= uz * contra; }
          nx = pos.x + vel.x * dt; nz = pos.z + vel.z * dt;
        }
      }
      // límite del mundo: el valle, la carretera y el desierto (además las montañas ya son muy empinadas).
      // Si el paso entero sale del mundo, se prueba deslizando solo en X o solo en Z.
      if (!M.dentro(nx, nz)) {
        if (M.dentro(nx, pos.z)) { nz = pos.z; vel.z = 0; }
        else if (M.dentro(pos.x, nz)) { nx = pos.x; vel.x = 0; }
        else { nx = pos.x; nz = pos.z; vel.x = vel.z = 0; }
      }
      pos.x = nx; pos.z = nz;
      // árboles, rocas, casas y cercas
      if (M.colisiones.resolver(pos, 0.35, pos.y)) {
        // si chocó, la velocidad que iba contra el obstáculo se pierde (no "empuja" para siempre)
        const dx = pos.x - (nx), dz = pos.z - (nz), l = Math.hypot(dx, dz);
        if (l > 1e-4) { const ux = dx / l, uz = dz / l, c = vel.x * ux + vel.z * uz; if (c < 0) { vel.x -= ux * c; vel.z -= uz * c; } }
      }

      // vertical: salto y gravedad
      // el piso es el terreno o, en las torres de saltos, la plataforma que tiene debajo
      const suelo = Math.max((HP.piso || M.alturaEn)(pos.x, pos.z), HP.plataformas ? HP.plataformas.suelo(pos.x, pos.z, pos.y) : -Infinity);
      coyote = enSuelo ? 0.12 : coyote - dt;
      let saltoNuevo = false; const estabaEnSuelo = enSuelo;
      if (E.saltar && coyote > 0) { vy = SALTO; enSuelo = false; coyote = 0; saltoNuevo = true; }
      E.saltar = false;
      vy -= GRAVEDAD * dt; const caeA = -vy;
      pos.y += vy * dt;
      // pegado al suelo al bajar lomas caminando (no "vuela" en cada bajada)
      if (pos.y <= suelo || (enSuelo && vy <= 0 && pos.y - suelo < 0.35)) { pos.y = suelo; vy = 0; enSuelo = true; }
      else enSuelo = false;

      const aterrizo = enSuelo && !estabaEnSuelo && !saltoNuevo;
      if (aterrizo && caeA > 5) { // el peso de la caída
        const f = Math.min(1, (caeA - 5) / 9); if (HP.impacto) { HP.impacto.polvo(pos.x, pos.y, pos.z, 3 + Math.round(f * 7), 0.8 + f, undefined, 0.26 + f * 0.16); if (caeA > 9) HP.impacto.patada(0, 0, 0.8 + f * 2.2); }
        if (caeA > 10.5) { vel.x *= 0.35; vel.z *= 0.35; }
      }
      // girar hacia donde camina
      const rapidez = Math.hypot(vel.x, vel.z);
      if (rapidez > 0.3 && !api.rumboFijo) {
        const obj = Math.atan2(vel.x, vel.z);
        let d = obj - rumbo; d = Math.atan2(Math.sin(d), Math.cos(d));
        rumbo += d * (1 - Math.exp(-(rapidez < 2 ? 12 : 9.5) * dt));
      }
      cuerpo.g.position.copy(pos);
      cuerpo.g.rotation.y = rumbo;

      if (cuerpo.nino) {
        cuerpo.g.updateMatrixWorld(true);
        animarNino(cuerpo.nino, dt * api.ritmo, rapidez, enSuelo, vy, saltoNuevo, aterrizo,
          { golpe: caeA, freno: frenando, vel, rumbo, alturaEn: (x, z) => ((HP.pista && HP.pista.activa) || pos.y - (HP.piso || M.alturaEn)(pos.x, pos.z) > 0.5 ? pos.y : (HP.piso || M.alturaEn)(x, z)), raiz: pos.y, mirar: HP.queMirar ? HP.queMirar(pos) : null });
        if (api.pose) api.pose(cuerpo.nino, dt, rumbo);
        return;
      }
      // animación simple del muñeco (si no cargó el niño)
      fase += dt * (2.2 + rapidez * 1.25);
      const amp = enSuelo ? Math.min(1, rapidez / CORRER) * 0.95 : 0.4;
      const sw = Math.sin(fase) * amp;
      cuerpo.piernaI.rotation.x = sw; cuerpo.piernaD.rotation.x = -sw;
      cuerpo.brazoI.rotation.x = -sw * 0.8; cuerpo.brazoD.rotation.x = sw * 0.8;
      cuerpo.cola.rotation.x = 0.2 + rapidez * 0.06 + Math.sin(fase * 2) * 0.1;
      cuerpo.g.position.y += enSuelo ? Math.abs(Math.cos(fase)) * 0.05 * amp : 0;
    }
    // un gesto corto con el cuerpo, si está quieto (asentir, agachado…)
    function gesto(nombre, seg = 1.6) { const N = cuerpo.nino; if (!N || !N.acc[nombre]) return; N.gesto = nombre; N.tGesto = seg; N.tQuieto = 0; if (N.acc[nombre].loop === THREE.LoopOnce) N.acc[nombre].reset().play(); }
    // api.pose(N, dt, rumbo): el combate mueve los huesos después de la animación; api.rumboFijo: no girar solo
    const api = { pos, vel, empuje, actualizar, impulsar(v) { vy = v; enSuelo = false; coyote = 0; pos.y += 0.05; }, montar, desmontar, teletransportar, gesto, pose: null, ritmo: 1, subiendo: false, pasoMontado: 0, rumboFijo: false, fijarRumbo(r) { rumbo = r; }, get montado() { return !!montado; }, get enSuelo() { return enSuelo; }, get rumbo() { return rumbo; }, get nino() { return cuerpo.nino; }, objeto: cuerpo.g };
    return api;
  };
})();
