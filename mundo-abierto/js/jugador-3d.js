// ============================================================
// Mundo abierto · jugador: movimiento libre en X y Z, salto y colisiones
// ============================================================
// El personaje camina hacia donde mira la cámara. Pisa siempre el terreno
// (la altura exacta de la malla), no puede trepar pendientes muy empinadas y
// no puede salir del valle. El cuerpo es provisorio: en el paso 6 se cambia
// por el modelo del niño con sus animaciones de Mixamo.
(function () {
  const HP = window.HP = window.HP || {};
  const CAMINAR = 4.2, CORRER = 8.5, ACEL = 14, GRAVEDAD = 22, SALTO = 7.2;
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

  HP.crearJugador = function (escena, inicio) {
    const M = HP.mundo;
    const cuerpo = crearCuerpo();
    escena.add(cuerpo.g);
    const pos = new THREE.Vector3(inicio.x, M.alturaEn(inicio.x, inicio.z), inicio.z);
    const vel = new THREE.Vector3();
    let vy = 0, enSuelo = true, rumbo = inicio.rumbo || Math.PI, fase = 0, coyote = 0;

    function actualizar(dt, E, yawCamara) {
      // dirección deseada relativa a la cámara
      const s = Math.sin(yawCamara), c = Math.cos(yawCamara);
      const dx = E.mx * c + E.mz * s, dz = -E.mx * s + E.mz * c;
      const fuerza = Math.min(1, Math.hypot(E.mx, E.mz));
      const vMax = (E.correr ? CORRER : CAMINAR) * fuerza;
      const l = Math.hypot(dx, dz) || 1;
      const objX = dx / l * vMax, objZ = dz / l * vMax;
      const k = 1 - Math.exp(-(enSuelo ? ACEL : ACEL * 0.3) * dt); // en el aire se controla menos
      vel.x += (objX - vel.x) * k; vel.z += (objZ - vel.z) * k;

      // paso horizontal con colisión de pendiente: si es muy empinado y subimos, se frena
      let nx = pos.x + vel.x * dt, nz = pos.z + vel.z * dt;
      const hA = M.alturaEn(pos.x, pos.z), hN = M.alturaEn(nx, nz);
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
      // límite del valle (además las montañas ya son muy empinadas)
      const rx = nx - M.CENTRO.x, rz = nz - M.CENTRO.z, r = Math.hypot(rx, rz);
      if (r > M.LIMITE) { nx = M.CENTRO.x + rx / r * M.LIMITE; nz = M.CENTRO.z + rz / r * M.LIMITE; }
      pos.x = nx; pos.z = nz;
      // árboles, rocas, casas y cercas
      if (M.colisiones.resolver(pos, 0.35, pos.y)) {
        // si chocó, la velocidad que iba contra el obstáculo se pierde (no "empuja" para siempre)
        const dx = pos.x - (nx), dz = pos.z - (nz), l = Math.hypot(dx, dz);
        if (l > 1e-4) { const ux = dx / l, uz = dz / l, c = vel.x * ux + vel.z * uz; if (c < 0) { vel.x -= ux * c; vel.z -= uz * c; } }
      }

      // vertical: salto y gravedad
      const suelo = M.alturaEn(pos.x, pos.z);
      coyote = enSuelo ? 0.12 : coyote - dt;
      if (E.saltar && coyote > 0) { vy = SALTO; enSuelo = false; coyote = 0; }
      E.saltar = false;
      vy -= GRAVEDAD * dt;
      pos.y += vy * dt;
      // pegado al suelo al bajar lomas caminando (no "vuela" en cada bajada)
      if (pos.y <= suelo || (enSuelo && vy <= 0 && pos.y - suelo < 0.35)) { pos.y = suelo; vy = 0; enSuelo = true; }
      else enSuelo = false;

      // girar hacia donde camina
      const rapidez = Math.hypot(vel.x, vel.z);
      if (rapidez > 0.3) {
        const obj = Math.atan2(vel.x, vel.z);
        let d = obj - rumbo; d = Math.atan2(Math.sin(d), Math.cos(d));
        rumbo += d * (1 - Math.exp(-12 * dt));
      }
      cuerpo.g.position.copy(pos);
      cuerpo.g.rotation.y = rumbo;

      // animación simple de caminar/correr
      fase += dt * (2.2 + rapidez * 1.25);
      const amp = enSuelo ? Math.min(1, rapidez / CORRER) * 0.95 : 0.4;
      const sw = Math.sin(fase) * amp;
      cuerpo.piernaI.rotation.x = sw; cuerpo.piernaD.rotation.x = -sw;
      cuerpo.brazoI.rotation.x = -sw * 0.8; cuerpo.brazoD.rotation.x = sw * 0.8;
      cuerpo.cola.rotation.x = 0.2 + rapidez * 0.06 + Math.sin(fase * 2) * 0.1;
      cuerpo.g.position.y += enSuelo ? Math.abs(Math.cos(fase)) * 0.05 * amp : 0;
    }
    return { pos, vel, actualizar, get enSuelo() { return enSuelo; }, get rumbo() { return rumbo; }, objeto: cuerpo.g };
  };
})();
