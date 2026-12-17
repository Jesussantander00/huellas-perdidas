
  // ============================================================
  // v38 · Animaciones propias del niño (capa por huesos sobre "correr")
  // ============================================================
  // El modelo de Mixamo solo trae "correr". Encima de esa animación movemos los
  // huesos con código para: respirar quieto, mirar alrededor, inclinarse al correr,
  // recoger las piernas al saltar, abrir los brazos al caer o planear, voltereta en
  // el doble salto, flexionar al aterrizar, acompañar el espadazo con el brazo y
  // celebrar al encontrar al perro. Ejes en el espacio del personaje:
  // +X adelante, +Y arriba, +Z a su derecha (hacia la cámara si mira a la derecha).
  const H38 = {}; let listo38 = false, cont38 = null;
  const EJE_X = new THREE.Vector3(1, 0, 0), EJE_Y = new THREE.Vector3(0, 1, 0), EJE_Z = new THREE.Vector3(0, 0, 1);
  const A38 = { quieto: 0, aire: 0, planeo: 0, celebra: 0, aterriza: 0, vueltaT: -1, saltosPrev: 0, sueloPrev: true, vyPrev: 0 };
  const _qP = new THREE.Quaternion(), _qPar = new THREE.Quaternion(), _q = new THREE.Quaternion(), _v = new THREE.Vector3();
  function prepararHuesos38() {
    if (listo38) return true;
    const nombres = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'];
    personaje.traverse((o) => { if (o.isBone) { const n = o.name.replace(/^mixamorig[_:]?/, ''); if (nombres.includes(n)) H38[n] = o; } });
    if (!H38.RightArm || !H38.Spine) return false;
    // el contenedor del modelo (para la voltereta)
    personaje.children.forEach((c) => { let tiene = false; c.traverse((o) => { if (o.isSkinnedMesh) tiene = true; }); if (tiene) cont38 = c; });
    if (cont38) { cont38.userData.q0 = cont38.quaternion.clone(); cont38.userData.p0 = cont38.position.clone(); }
    Object.values(H38).forEach((b) => { b.userData.base38 = b.quaternion.clone(); b.userData.hecho38 = null; });
    listo38 = true; return true;
  }
  // gira un hueso alrededor de un eje del PERSONAJE (no del hueso), sumándose a la pose actual
  function girar38(b, eje, ang) {
    if (!b || !ang) return;
    personaje.getWorldQuaternion(_qP);
    b.parent.getWorldQuaternion(_qPar);
    _v.copy(eje).applyQuaternion(_qP).applyQuaternion(_qPar.invert()).normalize();
    b.quaternion.premultiply(_q.setFromAxisAngle(_v, ang));
  }
  const suave38 = (actual, meta, k) => actual + (meta - actual) * k;
  function animarNino38() {
    if (!prepararHuesos38()) return;
    // 1) Si la animación de correr no escribió este fotograma, volvemos a la pose base (para no acumular giros)
    for (const b of Object.values(H38)) {
      if (b.userData.hecho38 && b.quaternion.equals(b.userData.hecho38)) b.quaternion.copy(b.userData.base38);
      b.userData.base38.copy(b.quaternion);
    }
    const t = performance.now() / 1000, F = G.forzar38 || null;
    const suelo = F ? F === 'quieto' || F === 'corre' : enElSuelo;
    const vel = F === 'corre' ? 1 : (F ? 0 : Math.min(1, Math.abs(velocidadX) / velocidadMaxima));
    const vy = F === 'sube' ? 0.15 : F === 'cae' ? -0.15 : F === 'planea' ? -0.028 : velocidadY;
    const ganando = F === 'celebra' || (nivelCompletado && !muriendo);
    const planea = F === 'planea' || (!suelo && saltosUsadosEnElAire >= 1 && vy < -0.02 && vy > -0.0295 && (teclas[' '] || teclas['ArrowUp'] || teclas['w']));
    const vivo = !muriendo && !(G.slide);
    // pesos suavizados
    A38.quieto = suave38(A38.quieto, suelo && vel < 0.15 && !ganando ? 1 : 0, 0.12);
    A38.aire = suave38(A38.aire, !suelo && vivo && !ganando ? 1 : 0, 0.25);
    A38.planeo = suave38(A38.planeo, planea ? 1 : 0, 0.2);
    A38.celebra = suave38(A38.celebra, ganando ? 1 : 0, 0.1);
    // aterrizaje (rodillas flexionadas un instante)
    if (suelo && !A38.sueloPrev && A38.vyPrev < -0.12) A38.aterriza = Math.min(1, -A38.vyPrev / 0.25);
    A38.aterriza = Math.max(0, A38.aterriza - 0.07);
    // voltereta en el doble salto
    if (!suelo && saltosUsadosEnElAire > A38.saltosPrev && saltosUsadosEnElAire === 1) A38.vueltaT = 0;
    A38.saltosPrev = suelo ? 0 : saltosUsadosEnElAire; A38.sueloPrev = suelo; A38.vyPrev = vy;
    if (!vivo) A38.vueltaT = -1;

    const H = H38;
    // --- quieto: respira, mira alrededor, brazos sueltos ---
    const q = A38.quieto * (1 - A38.celebra);
    if (q > 0.01) {
      const resp = Math.sin(t * 1.8);
      girar38(H.Spine, EJE_Z, 0.03 * resp * q);
      girar38(H.Spine2, EJE_Z, 0.025 * resp * q);
      girar38(H.Head, EJE_Y, (0.28 * Math.sin(t * 0.45) + 0.1 * Math.sin(t * 1.3)) * q);
      girar38(H.Head, EJE_Z, 0.06 * Math.sin(t * 0.7) * q);
      girar38(H.RightArm, EJE_Z, 0.05 * resp * q); girar38(H.LeftArm, EJE_Z, -0.05 * resp * q);
    }
    // --- correr: se inclina hacia adelante con la velocidad ---
    if (suelo && vel > 0.05) girar38(H.Spine, EJE_Z, -0.16 * vel * (1 - A38.celebra));
    // --- aire: sube recogido, cae con los brazos abiertos ---
    const a = A38.aire * (1 - A38.planeo);
    if (a > 0.01) {
      const sube = Math.max(0, Math.min(1, vy / 0.12)), cae = Math.max(0, Math.min(1, -vy / 0.14));
      girar38(H.RightUpLeg, EJE_Z, (0.75 * sube + 0.15 * cae) * a); girar38(H.LeftUpLeg, EJE_Z, (0.5 * sube - 0.1 * cae) * a);
      girar38(H.RightLeg, EJE_Z, -1.0 * sube * a); girar38(H.LeftLeg, EJE_Z, (-0.7 * sube - 0.25 * cae) * a);
      girar38(H.RightArm, EJE_Z, 0.9 * sube * a); girar38(H.LeftArm, EJE_Z, 0.6 * sube * a);
      girar38(H.RightArm, EJE_X, -0.95 * cae * a); girar38(H.LeftArm, EJE_X, 0.95 * cae * a);
      girar38(H.Spine, EJE_Z, (-0.12 * sube + 0.08 * cae) * a);
      girar38(H.Head, EJE_Z, -0.12 * cae * a); // mira hacia abajo, a dónde va a caer
    }
    // --- planear: brazos abiertos en cruz, cuerpo inclinado ---
    if (A38.planeo > 0.01) {
      const p = A38.planeo, ala = Math.sin(t * 9) * 0.08;
      girar38(H.RightArm, EJE_X, (-1.35 + ala) * p); girar38(H.LeftArm, EJE_X, (1.35 - ala) * p);
      girar38(H.Spine, EJE_Z, -0.3 * p);
      girar38(H.RightUpLeg, EJE_Z, -0.2 * p); girar38(H.LeftUpLeg, EJE_Z, 0.1 * p);
    }
    // --- aterrizaje ---
    if (A38.aterriza > 0.01) {
      const l = A38.aterriza;
      girar38(H.Spine, EJE_Z, -0.3 * l);
      girar38(H.RightUpLeg, EJE_Z, 0.55 * l); girar38(H.LeftUpLeg, EJE_Z, 0.55 * l);
      girar38(H.RightLeg, EJE_Z, -0.95 * l); girar38(H.LeftLeg, EJE_Z, -0.95 * l);
      girar38(H.RightArm, EJE_X, -0.35 * l); girar38(H.LeftArm, EJE_X, 0.35 * l);
    }
    // --- espadazo: el brazo derecho sigue a la espada y el torso gira ---
    const k = (performance.now() - ATQ.t0) / ATQ.dur;
    if (k >= 0 && k < 1 && vivo) {
      const e = 1 - Math.pow(1 - k, 3), ang = 1.0 + (-2.35 - 1.0) * e;
      const env = Math.sin(Math.min(1, k * 1.25) * Math.PI) * 0.5 + 0.5 * (k < 0.8 ? 1 : (1 - k) / 0.2);
      girar38(H.RightArm, EJE_Z, (ang + Math.PI - 0.15) * env);
      girar38(H.RightForeArm, EJE_Z, -0.2 * env);
      girar38(H.Spine, EJE_Y, (0.35 - 0.7 * e) * env);
      girar38(H.Spine, EJE_Z, -0.18 * e * env);
      girar38(H.LeftArm, EJE_Z, -0.5 * env);
    }
    // --- celebrar: brazos arriba saludando, mira al cielo ---
    if (A38.celebra > 0.01) {
      const c = A38.celebra;
      girar38(H.RightArm, EJE_Z, (2.6 + Math.sin(t * 11) * 0.25) * c); girar38(H.LeftArm, EJE_Z, (2.6 + Math.cos(t * 11) * 0.25) * c);
      girar38(H.RightArm, EJE_X, -0.35 * c); girar38(H.LeftArm, EJE_X, 0.35 * c);
      girar38(H.Head, EJE_Z, 0.2 * c); girar38(H.Spine, EJE_Z, 0.1 * c);
    }
    // guardar lo aplicado para detectar si el próximo fotograma la animación lo sobrescribe
    for (const b of Object.values(H38)) { if (!b.userData.hecho38) b.userData.hecho38 = new THREE.Quaternion(); b.userData.hecho38.copy(b.quaternion); }

    // --- voltereta del doble salto (gira todo el modelo alrededor de su cintura) ---
    if (cont38) {
      let ang = 0;
      if (A38.vueltaT >= 0) { A38.vueltaT += 1 / 60; const u = Math.min(1, A38.vueltaT / 0.42); ang = -Math.PI * 2 * (u * u * (3 - 2 * u)); if (u >= 1 || suelo) A38.vueltaT = -1; }
      _q.setFromAxisAngle(EJE_Z, ang);
      cont38.quaternion.copy(_q).multiply(cont38.userData.q0);
      const piv = new THREE.Vector3(0, 0.2, 0);
      cont38.position.copy(cont38.userData.p0).sub(piv).applyQuaternion(_q).add(piv);
      if (A38.aterriza > 0.01) cont38.position.y -= 0.07 * A38.aterriza; // se agacha un poquito al caer
    }
    // la espada del golpe sale desde el hombro real
    if (H.RightArm && typeof pivGolpe !== 'undefined') {
      H.RightArm.getWorldPosition(_v); personaje.worldToLocal(_v);
      pivGolpe.position.x = _v.x; pivGolpe.position.y = _v.y;
    }
  }
  const upd38Base = actualizarMejoras5;
  actualizarMejoras5 = function () { upd38Base(); animarNino38(); };

