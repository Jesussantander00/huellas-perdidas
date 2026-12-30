// ============================================================
// Mundo abierto · la moto y quien va arriba
// ============================================================
// Una moto clásica hecha acá mismo, pieza por pieza (cuadro de caños, motor con aletas,
// tanque en gota, ruedas con rayos, dos amortiguadores y escape cromado): no hace falta
// descargar ningún modelo. El frente mira hacia -Z y las ruedas apoyan en y = 0.
//   HP.crearMoto({ color, cajon }) → { g, inclina, cuerpo, direccion, ruedas, punos, pies, mats, asiento }
//   HP.jineteEnMoto(huesos, moto)  → acomoda a una persona: manos en los puños y pies en los estribos
(function () {
  const HP = (window.HP = window.HP || {});
  const EJE_D = -0.7, EJE_T = 0.66, R = 0.325, V3 = THREE.Vector3;
  const v3 = (x, y, z) => new V3(x, y, z);

  // ---------- formas ----------
  const tubo = (pts, r, seg = 20, lados = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => v3(...p)), false, 'centripetal'), seg, r, lados, false);
  const barra = (a, b, r, r2 = r, lados = 10) => { const A = v3(...a), B = v3(...b), g = new THREE.CylinderGeometry(r2, r, A.distanceTo(B), lados); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), B.clone().sub(A).normalize()))); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return g; };
  const caja = (w, h, d, x, y, z, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); return g; };
  const disco = (r, ancho, x, y, z, seg = 24) => { const g = new THREE.CylinderGeometry(r, r, ancho, seg); g.rotateZ(Math.PI / 2); g.translate(x, y, z); return g; };
  // cuerpo suave a partir de cortes: [z, y del centro, medio ancho, medio alto, redondez]
  function cortes(lista, n = 24) {
    const pos = [], uv = [], idx = [], K = lista.length;
    lista.forEach(([z, y, a, b, e = 2.4], i) => { for (let k = 0; k <= n; k++) { const t = k / n * Math.PI * 2 - Math.PI / 2, c = Math.cos(t), s = Math.sin(t); pos.push(Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * a, y + Math.sign(s) * Math.pow(Math.abs(s), 2 / e) * b, z); uv.push(k / n, i / (K - 1)); } });
    for (let i = 0; i < K - 1; i++) for (let k = 0; k < n; k++) { const p = i * (n + 1) + k, q = p + n + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // guardabarros: una chapa curva alrededor de la rueda (ángulos desde arriba, + hacia adelante)
  function guardabarros(z, r, ancho, a0, a1) {
    const pos = [], idx = [], N = 22, K = 6;
    for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N; for (let k = 0; k <= K; k++) { const u = k / K * 2 - 1, rr = r - 0.035 * u * u * u * u - 0.008 * u * u; pos.push(u * ancho, R + Math.cos(a) * rr, z - Math.sin(a) * rr); } }
    for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const p = i * (K + 1) + k, q = p + K + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function resorte(a, b, r, vueltas) {
    const A = v3(...a), B = v3(...b), q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), B.clone().sub(A).normalize()), L = A.distanceTo(B), pts = [];
    for (let i = 0; i <= vueltas * 8; i++) { const t = i / (vueltas * 8), w = t * vueltas * Math.PI * 2; pts.push(v3(Math.cos(w) * r, t * L, Math.sin(w) * r).applyQuaternion(q).add(A)); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), vueltas * 10, 0.0055, 5, false);
  }

  let G = null, comunes = null;
  function materiales() {
    if (comunes) return comunes;
    const m = (color, roughness, metalness, env = 1) => new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: env, side: THREE.FrontSide });
    return (comunes = {
      cromo: m(0xb9bcbf, 0.14, 1, 1.15), aluminio: m(0x5d6063, 0.46, 0.85, 0.9), hierro: m(0x17181a, 0.5, 0.45), goma: m(0x131313, 0.93, 0),
      cuero: m(0x2a1a11, 0.62, 0.02), madera: m(0x7a5330, 0.85, 0), reloj: m(0xe9e6da, 0.4, 0),
    });
  }
  // dibujo de la pintura: fileteado crema y la insignia de cada lado del tanque
  const dibujos = {};
  function pintura(hex, fileteado = '#e8d9b0') {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), col = '#' + new THREE.Color(hex).getHexString();
    x.fillStyle = col; x.fillRect(0, 0, 512, 256);
    for (const cx of [128, 384]) { // u = 0,25 y 0,75: los dos costados
      x.strokeStyle = fileteado; x.lineWidth = 4; x.beginPath(); x.ellipse(cx, 118, 62, 84, 0, 0, 7); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.ellipse(cx, 118, 54, 74, 0, 0, 7); x.stroke();
      x.save(); x.translate(cx, 118); x.rotate(cx < 256 ? Math.PI / 2 : -Math.PI / 2); x.fillStyle = fileteado; x.font = 'italic 700 23px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Huellas', 0, 0); x.restore();
    }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const baja = HP.calidad && HP.calidad.nombre === 'baja';
    const p = { map: t, roughness: 0.32, metalness: 0.25, envMapIntensity: 1.1, side: THREE.DoubleSide };
    return baja ? new THREE.MeshStandardMaterial(p) : new THREE.MeshPhysicalMaterial(Object.assign(p, { clearcoat: 1, clearcoatRoughness: 0.06 }));
  }

  // las piezas de cada grupo: { material: [formas] }. Se arman una sola vez y las comparten todas las motos.
  function piezas() {
    const cuerpo = { cromo: [], aluminio: [], hierro: [], goma: [], cuero: [], pintura: [], piloto: [], reloj: [] }, dir = { cromo: [], aluminio: [], hierro: [], goma: [], pintura: [], faro: [], reloj: [] }, cajon = { madera: [], hierro: [] };
    const c = cuerpo;
    // ---- cuadro ----
    c.hierro.push(tubo([[0, 0.86, -0.4], [0, 0.82, -0.15], [0, 0.74, 0.2]], 0.021), tubo([[0, 0.78, -0.4], [0, 0.55, -0.33], [0, 0.34, -0.24]], 0.02), barra([0, 0.9, -0.415], [0, 0.72, -0.365], 0.032));
    for (const s of [-1, 1]) {
      c.hierro.push(tubo([[0, 0.36, -0.25], [s * 0.1, 0.225, -0.17], [s * 0.115, 0.215, 0.12], [s * 0.115, 0.3, 0.26], [s * 0.1, 0.72, 0.24]], 0.015, 28),
        tubo([[s * 0.09, 0.73, 0.1], [s * 0.115, 0.73, 0.4], [s * 0.105, 0.755, 0.74], [0, 0.765, 0.83]], 0.014, 24), barra([s * 0.105, 0.34, 0.26], [s * 0.112, 0.72, 0.5], 0.011),
        barra([s * 0.105, 0.33, 0.24], [s * 0.105, R, EJE_T], 0.018), caja(0.03, 0.055, 0.09, s * 0.108, R, EJE_T));
      // amortiguadores con resorte
      const ab = [s * 0.135, 0.36, 0.6], ar = [s * 0.13, 0.71, 0.5]; c.cromo.push(barra(ab, ar, 0.011), resorte([s * 0.135, 0.42, 0.583], [s * 0.131, 0.65, 0.517], 0.027, 9)); c.hierro.push(barra([s * 0.131, 0.63, 0.522], ar, 0.03), barra(ab, [s * 0.135, 0.43, 0.58], 0.024));
      // estribos y pedales
      c.hierro.push(barra([s * 0.11, 0.3, 0.09], [s * 0.2, 0.3, 0.09], 0.009)); c.goma.push(barra([s * 0.17, 0.3, 0.09], [s * 0.275, 0.3, 0.09], 0.016));
      c.cromo.push(tubo([[s * 0.13, 0.3, 0.06], [s * 0.165, 0.29, -0.02], [s * 0.18, 0.31, -0.1]], 0.007, 10, 6)); c.goma.push(barra([s * 0.165, 0.312, -0.1], [s * 0.215, 0.312, -0.1], 0.011));
      c.goma.push(cortes([[-0.2, 0.86, 0.002, 0.02], [-0.18, 0.86, 0.012, 0.055], [-0.02, 0.85, 0.014, 0.06], [0.03, 0.845, 0.002, 0.03]], 12).translate(s * 0.125, 0, 0)); // rodilleras del tanque
      c.pintura.push(cortes([[0.1, 0.6, 0.004, 0.06], [0.14, 0.6, 0.02, 0.1, 3], [0.33, 0.6, 0.022, 0.09, 3], [0.38, 0.62, 0.004, 0.05]], 16).translate(s * 0.105, 0, 0)); // tapas laterales
      // intermitentes de atrás
      c.cromo.push(barra([s * 0.05, 0.7, 0.84], [s * 0.13, 0.7, 0.85], 0.006)); const li = new THREE.SphereGeometry(0.024, 10, 8); li.translate(s * 0.14, 0.7, 0.85); c.piloto.push(li);
    }
    // ---- motor: cárter, cilindro inclinado con aletas, tapa y carburador ----
    c.aluminio.push(caja(0.2, 0.17, 0.3, 0, 0.36, 0.02), disco(0.115, 0.24, 0, 0.36, -0.06), disco(0.095, 0.25, 0, 0.36, 0.13), disco(0.062, 0.275, 0, 0.36, -0.06), caja(0.15, 0.07, 0.24, 0, 0.255, 0.0));
    for (const s of [-1, 1]) { c.cromo.push(disco(0.05, 0.012, s * 0.142, 0.36, -0.06), disco(0.034, 0.012, s * 0.13, 0.36, 0.13)); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; c.hierro.push(disco(0.007, 0.01, s * 0.123, 0.36 + Math.cos(a) * 0.1, -0.06 + Math.sin(a) * 0.1, 6)); } }
    for (let k = 0; k < 9; k++) { const y = 0.47 + k * 0.021, g = caja(k > 5 ? 0.215 : 0.195, 0.008, k > 5 ? 0.225 : 0.205, 0, 0, 0); g.rotateX(-0.12); g.translate(0, y, -0.085 - (y - 0.47) * 0.12); c[k > 5 ? 'aluminio' : 'hierro'].push(g); }
    c.hierro.push(barra([0, 0.44, -0.082], [0, 0.65, -0.107], 0.075)); c.aluminio.push(caja(0.13, 0.045, 0.17, 0, 0.665, -0.108, -0.12)); c.cromo.push(disco(0.024, 0.15, 0, 0.67, -0.15), disco(0.024, 0.15, 0, 0.67, -0.065));
    c.aluminio.push(barra([0, 0.58, 0.0], [0, 0.57, 0.09], 0.024), barra([0, 0.51, 0.06], [0, 0.61, 0.06], 0.026)); c.hierro.push(barra([0, 0.57, 0.09], [0, 0.57, 0.17], 0.05, 0.045, 16), caja(0.17, 0.13, 0.12, 0, 0.6, 0.23));
    c.goma.push(tubo([[0.02, 0.69, -0.12], [0.06, 0.74, -0.06], [0.04, 0.73, 0.06]], 0.005, 12, 5));
    // ---- escape: sale adelante, baja y va por la derecha hasta el silenciador ----
    c.cromo.push(tubo([[0.045, 0.6, -0.2], [0.075, 0.55, -0.31], [0.11, 0.36, -0.29], [0.145, 0.265, -0.13], [0.16, 0.255, 0.12], [0.165, 0.275, 0.3]], 0.02, 40, 12));
    { const p = [[0.02, 0], [0.034, 0.05], [0.041, 0.12], [0.041, 0.4], [0.036, 0.46], [0.026, 0.48], [0.022, 0.47]].map(([r, y]) => new THREE.Vector2(r, y)), g = new THREE.LatheGeometry(p, 18); g.rotateX(Math.PI / 2 - 0.09); g.translate(0.167, 0.275, 0.28); c.cromo.push(g); }
    c.hierro.push(barra([0.167, 0.3, 0.52], [0.115, 0.36, 0.5], 0.007));
    // ---- cadena con cubrecadena (izquierda) y pata ----
    c.hierro.push(caja(0.008, 0.012, 0.5, -0.09, 0.395, 0.4, 0.05), caja(0.008, 0.012, 0.5, -0.09, 0.275, 0.4, -0.05)); c.cromo.push(caja(0.022, 0.05, 0.42, -0.098, 0.41, 0.4, 0.05));
    c.hierro.push(barra([-0.12, 0.24, 0.1], [-0.24, 0.02, 0.16], 0.009), barra([-0.255, 0.012, 0.16], [-0.215, 0.012, 0.16], 0.016));
    // ---- tanque, asiento, colín ----
    c.pintura.push(cortes([[-0.375, 0.875, 0.004, 0.01], [-0.365, 0.875, 0.05, 0.045], [-0.33, 0.878, 0.09, 0.07], [-0.26, 0.882, 0.122, 0.088], [-0.17, 0.882, 0.132, 0.092], [-0.06, 0.872, 0.122, 0.085], [0.04, 0.85, 0.095, 0.066], [0.11, 0.828, 0.062, 0.04], [0.13, 0.822, 0.004, 0.008]], 32), guardabarros(EJE_T, 0.375, 0.085, -1.75, 0.75));
    c.cromo.push(new THREE.CylinderGeometry(0.03, 0.032, 0.018, 18).translate(0, 0.978, -0.2), new THREE.TorusGeometry(0.029, 0.004, 6, 18).rotateX(Math.PI / 2).translate(0, 0.986, -0.2));
    const as = [[0.02, 0.8, 0.004, 0.01], [0.035, 0.803, 0.07, 0.035, 3]]; for (let k = 0; k <= 22; k++) { const t = k / 22, z = 0.06 + t * 0.6; as.push([z, 0.806 + 0.018 * t * t - 0.012 * Math.sin(t * Math.PI), 0.098 + 0.022 * Math.sin(t * Math.PI * 0.9), 0.036 + (k % 2 ? 0.0035 : 0), 3]); } as.push([0.69, 0.822, 0.085, 0.03, 3], [0.705, 0.82, 0.004, 0.008]); c.cuero.push(cortes(as, 22));
    c.cromo.push(tubo([[-0.112, 0.775, 0.1], [-0.128, 0.778, 0.4], [-0.1, 0.795, 0.68]], 0.005, 18, 6), tubo([[0.112, 0.775, 0.1], [0.128, 0.778, 0.4], [0.1, 0.795, 0.68]], 0.005, 18, 6));
    { const g = new THREE.SphereGeometry(0.044, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2); g.rotateX(Math.PI / 2); g.translate(0, 0.66, 0.99); c.piloto.push(g); } c.hierro.push(caja(0.07, 0.07, 0.1, 0, 0.66, 0.95), caja(0.19, 0.1, 0.006, 0, 0.53, 1.0, 0.18)); c.reloj.push(caja(0.175, 0.085, 0.004, 0, 0.53, 1.005, 0.18));
    // ---- dirección: horquilla, guardabarros de adelante, faro, manubrio y relojes ----
    const d = dir, alt = (y) => EJE_D + (y - R) * 0.5; // z de la horquilla a cada altura
    for (const s of [-1, 1]) {
      d.cromo.push(barra([s * 0.085, 0.56, alt(0.56)], [s * 0.085, 0.93, alt(0.93)], 0.0165)); d.aluminio.push(barra([s * 0.085, 0.3, alt(0.3)], [s * 0.085, 0.58, alt(0.58)], 0.025, 0.022, 14));
      for (let k = 0; k < 8; k++) { const y = 0.585 + k * 0.014; d.goma.push(barra([s * 0.085, y, alt(y)], [s * 0.085, y + 0.012, alt(y + 0.012)], 0.029 - k * 0.0005, 0.023)); }
      d.cromo.push(barra([s * 0.085, 0.42, alt(0.42)], [s * 0.05, 0.665, alt(0.42) - 0.0], 0.005));
      // puños, manijas, espejos e intermitentes
      d.goma.push(barra([s * 0.25, 1.045, -0.3], [s * 0.365, 1.035, -0.255], 0.0175)); d.hierro.push(barra([s * 0.225, 1.046, -0.31], [s * 0.25, 1.045, -0.3], 0.021)); d.cromo.push(tubo([[s * 0.235, 1.045, -0.325], [s * 0.29, 1.043, -0.345], [s * 0.36, 1.036, -0.305]], 0.006, 12, 6));
      d.hierro.push(tubo([[s * 0.22, 1.05, -0.31], [s * 0.25, 1.13, -0.33], [s * 0.3, 1.18, -0.32]], 0.005, 10, 6)); const es = new THREE.CylinderGeometry(0.047, 0.04, 0.018, 20); es.rotateX(Math.PI / 2); es.translate(s * 0.305, 1.2, -0.32); d.hierro.push(es); const lu = new THREE.CircleGeometry(0.042, 20); lu.translate(s * 0.305, 1.2, -0.3105); d.cromo.push(lu);
      const li = new THREE.SphereGeometry(0.024, 10, 8); li.translate(s * 0.155, 0.8, -0.5); d.faro.push(li); d.cromo.push(barra([s * 0.09, 0.8, -0.48], [s * 0.14, 0.8, -0.5], 0.006));
    }
    d.hierro.push(caja(0.22, 0.03, 0.07, 0, 0.72, alt(0.72)), caja(0.22, 0.025, 0.08, 0, 0.925, alt(0.925) + 0.01)); d.pintura.push(guardabarros(EJE_D, 0.365, 0.07, -1.2, 0.5));
    d.cromo.push(tubo([[-0.25, 1.045, -0.3], [-0.17, 1.045, -0.325], [-0.09, 0.985, -0.36], [0, 0.97, -0.37], [0.09, 0.985, -0.36], [0.17, 1.045, -0.325], [0.25, 1.045, -0.3]], 0.0115, 36, 8));
    { const g = new THREE.SphereGeometry(0.095, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 1.15, 1); g.rotateX(Math.PI / 2); g.translate(0, 0.83, -0.57); d.hierro.push(g); const a = new THREE.TorusGeometry(0.093, 0.009, 8, 28); a.translate(0, 0.83, -0.575); d.cromo.push(a); const f = new THREE.SphereGeometry(0.17, 20, 8, 0, Math.PI * 2, 0, 0.56); f.rotateX(-Math.PI / 2); f.translate(0, 0.83, -0.425); d.faro.push(f); }
    for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.036, 0.032, 0.045, 20); g.rotateX(0.75); g.translate(s * 0.045, 0.985, -0.44); d.cromo.push(g); const e = new THREE.CircleGeometry(0.031, 20); e.rotateX(-Math.PI / 2 + 0.75); e.translate(s * 0.045, 0.985 + 0.0235 * Math.cos(0.75), -0.44 + 0.0235 * Math.sin(0.75)); d.reloj.push(e); }
    d.goma.push(tubo([[0.2, 1.04, -0.33], [0.13, 0.98, -0.47], [0.05, 0.8, -0.44]], 0.005, 14, 5), tubo([[-0.2, 1.04, -0.33], [-0.14, 0.97, -0.47], [-0.08, 0.5, -0.6]], 0.005, 14, 5));
    d.aluminio.push(caja(0.03, 0.09, 0.055, 0.075, 0.42, -0.6));
    // ---- parrilla con el cajón del perro (solo la tuya) ----
    for (const s of [-1, 1]) cajon.hierro.push(barra([s * 0.1, 0.8, 0.62], [s * 0.1, 0.8, 1.26], 0.008), barra([s * 0.1, 0.8, 1.0], [s * 0.11, 0.5, 0.75], 0.007));
    cajon.madera.push(caja(0.4, 0.015, 0.62, 0, 0.815, 1.03)); for (let k = 0; k < 3; k++) { const y = 0.85 + k * 0.065; for (const s of [-1, 1]) cajon.madera.push(caja(0.014, 0.05, 0.62, s * 0.2, y, 1.03), caja(0.4, 0.05, 0.014, 0, y, 1.03 + s * 0.31)); } for (const s of [-1, 1]) for (const t of [-1, 1]) cajon.madera.push(caja(0.025, 0.2, 0.025, s * 0.185, 0.905, 1.03 + t * 0.295));
    // ---- rueda (centrada en su eje) ----
    const rueda = { goma: [], cromo: [], aluminio: [], hierro: [] };
    { const p = [[0.262, -0.03], [0.285, -0.046], [0.308, -0.043], [0.32, -0.026], [0.325, 0], [0.32, 0.026], [0.308, 0.043], [0.285, 0.046], [0.262, 0.03]].map(([r, y]) => new THREE.Vector2(r, y)), g = new THREE.LatheGeometry(p, 44); g.rotateZ(Math.PI / 2); rueda.goma.push(g);
      for (let k = 0; k < 44; k++) { const a = k / 44 * Math.PI * 2, t = caja(k % 2 ? 0.05 : 0.034, 0.011, 0.02, k % 2 ? 0 : (k % 4 ? 0.018 : -0.018), 0.3225, 0); t.rotateX(a); rueda.goma.push(t); }
      const l = new THREE.LatheGeometry([[0.262, -0.031], [0.254, -0.03], [0.247, -0.014], [0.247, 0.014], [0.254, 0.03], [0.262, 0.031]].map(([r, y]) => new THREE.Vector2(r, y)), 44); l.rotateZ(Math.PI / 2); rueda.cromo.push(l);
      rueda.aluminio.push(disco(0.034, 0.12, 0, 0, 0), disco(0.062, 0.012, 0.04, 0, 0), disco(0.062, 0.012, -0.04, 0, 0)); rueda.cromo.push(disco(0.012, 0.2, 0, 0, 0, 10));
      for (let k = 0; k < 32; k++) { const s = k % 2 ? 1 : -1, a = k / 32 * Math.PI * 2, b = a + (k % 4 < 2 ? 0.5 : -0.5); rueda.cromo.push(barra([s * 0.04, Math.cos(b) * 0.056, Math.sin(b) * 0.056], [s * 0.004, Math.cos(a) * 0.249, Math.sin(a) * 0.249], 0.0018, 0.0018, 4)); }
      const fr = new THREE.RingGeometry(0.075, 0.125, 32); fr.rotateY(Math.PI / 2); const f2 = fr.clone().rotateY(Math.PI); fr.translate(0.062, 0, 0); f2.translate(0.057, 0, 0); rueda.aluminio.push(fr, f2); }
    // cada lista de formas, en una sola
    const juntar = (grupo) => { const r = {}; for (const k in grupo) { if (!grupo[k].length) continue; const t = new THREE.Group(), mat = new THREE.MeshBasicMaterial(); grupo[k].forEach((g) => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); t.add(new THREE.Mesh(g, mat)); }); if (t.children.length > 1) HP.fusionar(t, { directos: true }); r[k] = t.children[0].geometry; r[k].computeBoundingSphere(); } return r; };
    return { cuerpo: juntar(cuerpo), dir: juntar(dir), rueda: juntar(rueda), cajon: juntar(cajon) };
  }

  HP.crearMoto = function (o = {}) {
    G = G || piezas();
    const C = materiales(), mats = Object.assign({}, C, { pintura: pintura(o.color == null ? 0x7a1712 : o.color, o.fileteado),
      faro: new THREE.MeshStandardMaterial({ color: 0xfff6e2, emissive: 0xffe6b8, emissiveIntensity: 0.4, roughness: 0.12 }), piloto: new THREE.MeshStandardMaterial({ color: 0x8a0d08, emissive: 0xff2412, emissiveIntensity: 0.5, roughness: 0.25 }) });
    // g: en el suelo, entre las dos ruedas · inclina: gira sobre el eje de la rueda de atrás (caballito)
    const g = new THREE.Group(), inclina = new THREE.Group(), base = new THREE.Group(), cuerpo = new THREE.Group(); inclina.position.set(0, R, EJE_T); base.position.set(0, -R, -EJE_T); g.add(inclina); inclina.add(base); base.add(cuerpo);
    const poner = (grupo, en) => { for (const k in grupo) { const m = new THREE.Mesh(grupo[k], mats[k]); m.castShadow = k !== 'faro' && k !== 'piloto' && k !== 'reloj'; m.receiveShadow = true; en.add(m); } };
    poner(G.cuerpo, cuerpo); if (o.cajon) poner(G.cajon, cuerpo);
    // la dirección gira sobre el eje inclinado de la horquilla
    const eje = new THREE.Group(), direccion = new THREE.Group(), vuelta = new THREE.Group(); const rake = Math.atan(0.5);
    eje.position.set(0, 0.85, -0.405); eje.rotation.x = rake; vuelta.rotation.x = -rake; const dentro = new THREE.Group(); dentro.position.set(0, -0.85, 0.405); base.add(eje); eje.add(direccion); direccion.add(vuelta); vuelta.add(dentro); poner(G.dir, dentro);
    const rueda = (en, z) => { const r = new THREE.Group(), gira = new THREE.Group(); r.position.set(0, R, z); r.add(gira); en.add(r); poner(G.rueda, gira); return { r, gira, delantera: false }; };
    const ruedas = [rueda(dentro, EJE_D), rueda(base, EJE_T)];
    const marca = (en, x, y, z) => { const p = new THREE.Object3D(); p.position.set(x, y, z); en.add(p); return p; };
    const sombra = HP.sombraAuto ? HP.sombraAuto() : null; if (sombra) { sombra.scale.set(0.85, 2.3, 1); g.add(sombra); }
    return { g, inclina, base, cuerpo, direccion, ruedas, mats, radio: R, fuegos: [], sombra, asiento: { x: 0, y: 0.845, z: 0.2 }, punos: { L: marca(dentro, -0.305, 1.05, -0.262), R: marca(dentro, 0.305, 1.05, -0.262) }, pies: { L: marca(cuerpo, -0.215, 0.325, 0.09), R: marca(cuerpo, 0.215, 0.325, 0.09) } };
  };

  // ---------- quien va arriba ----------
  const A = new V3(), B = new V3(), C3 = new V3(), T = new V3(), D = new V3(), P = new V3(), E = new V3(), u = new V3(), w = new V3(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qC = new THREE.Quaternion(), qF = new THREE.Quaternion();
  function girarMundo(h, dq) { h.getWorldQuaternion(qA).premultiply(dq); h.parent.getWorldQuaternion(qB).invert(); h.quaternion.copy(qB.multiply(qA)); h.updateMatrixWorld(true); }
  // brazo o pierna de dos huesos (a → b → c) hasta el punto T; polo: hacia dónde se dobla. Devuelve el largo que faltó
  function dosHuesos(a, b, c, polo, conserva) {
    const suelto = !(() => { for (let p = c.parent; p; p = p.parent) if (p === b) return true; return false; })(); // (el pie del granjero no cuelga de la pierna)
    if (conserva) c.getWorldQuaternion(qF);
    a.getWorldPosition(A); b.getWorldPosition(B); c.getWorldPosition(C3);
    const la = A.distanceTo(B), lb = B.distanceTo(C3), d = Math.min(A.distanceTo(T), (la + lb) * 0.998); D.copy(T).sub(A).normalize();
    P.copy(polo).addScaledVector(D, -polo.dot(D)).normalize();
    const cos = Math.max(-1, Math.min(1, (la * la + d * d - lb * lb) / (2 * la * d))), sen = Math.sqrt(1 - cos * cos);
    E.copy(A).addScaledVector(D, la * cos).addScaledVector(P, la * sen);
    girarMundo(a, qC.setFromUnitVectors(u.copy(B).sub(A).normalize(), w.copy(E).sub(A).normalize()));
    b.getWorldPosition(B); if (suelto) u.copy(C3).sub(E).normalize(); else { c.getWorldPosition(C3); u.copy(C3).sub(B).normalize(); }
    if (suelto) { // la pantorrilla apunta con su propio eje Y (así la hizo Quaternius)
      b.getWorldQuaternion(qA); u.set(0, 1, 0).applyQuaternion(qA);
    }
    girarMundo(b, qC.setFromUnitVectors(u, w.copy(T).sub(B).normalize()));
    if (suelto) { c.position.copy(c.parent.worldToLocal(E.copy(A).addScaledVector(D, 0).copy(T))); c.updateMatrixWorld(true); }
    if (conserva) { c.parent.getWorldQuaternion(qB).invert(); c.quaternion.copy(qB.multiply(qF)); c.updateMatrixWorld(true); }
  }
  const primero = (h, ...n) => n.map((k) => h[k]).find(Boolean);
  // jinete: { g, huesos, cadera (altura de la cadera parado), alza } — g cuelga de moto.cuerpo
  HP.jineteEnMoto = function (j, moto, o = {}) {
    const h = j.huesos, q = j.claves || (j.claves = {
      torso: [primero(h, 'Spine', 'Abdomen'), primero(h, 'Spine1', 'Torso'), primero(h, 'Spine2', 'Chest')].filter(Boolean), cabeza: primero(h, 'Neck', 'Head'), cadera: primero(h, 'Hips'),
      L: { a: primero(h, 'LeftArm', 'UpperArmL', 'UpperArm.L'), b: primero(h, 'LeftForeArm', 'LowerArmL', 'LowerArm.L'), c: primero(h, 'LeftHand', 'WristL', 'Wrist.L'), d: primero(h, 'LeftUpLeg', 'UpperLegL', 'UpperLeg.L'), e: primero(h, 'LeftLeg', 'LowerLegL', 'LowerLeg.L'), f: primero(h, 'LeftFoot', 'FootL', 'Foot.L') },
      R: { a: primero(h, 'RightArm', 'UpperArmR', 'UpperArm.R'), b: primero(h, 'RightForeArm', 'LowerArmR', 'LowerArm.R'), c: primero(h, 'RightHand', 'WristR', 'Wrist.R'), d: primero(h, 'RightUpLeg', 'UpperLegR', 'UpperLeg.R'), e: primero(h, 'RightLeg', 'LowerLegR', 'LowerLeg.R'), f: primero(h, 'RightFoot', 'FootR', 'Foot.R') },
    });
    const S = moto.asiento, atras = o.atras || 0;
    // el animador no reescribe los huesos que no cambian: esos se devuelven a como estaban antes de acomodarlos
    q.todos = q.todos || [...q.torso, q.cabeza, ...['L', 'R'].flatMap((l) => Object.values(q[l]))].filter(Boolean).map((b) => ({ b, q0: b.quaternion.clone(), p0: b.position.clone(), q1: null, p1: b.position.clone() }));
    for (const e of q.todos) { if (e.q1 && e.b.quaternion.equals(e.q1)) e.b.quaternion.copy(e.q0); else e.q0.copy(e.b.quaternion); if (e.q1 && e.b.position.equals(e.p1)) e.b.position.copy(e.p0); else e.p0.copy(e.b.position); }
    j.g.updateMatrixWorld(true);
    // la cadera, sobre el asiento
    moto.cuerpo.updateMatrixWorld(true); q.cadera.getWorldPosition(A); moto.cuerpo.worldToLocal(A);
    j.g.position.x += S.x - A.x; j.g.position.y += S.y + (j.alza || 0.06) - A.y; j.g.position.z += S.z - A.z; j.g.updateMatrixWorld(true);
    moto.cuerpo.getWorldQuaternion(qF); const der = new V3(1, 0, 0).applyQuaternion(qF), adel = new V3(0, 0, -1).applyQuaternion(qF), arr = new V3(0, 1, 0).applyQuaternion(qF);
    const inc = (o.agacha == null ? 0.32 : o.agacha) - atras; // hacia adelante
    q.torso.forEach((b) => girarMundo(b, new THREE.Quaternion().setFromAxisAngle(der, -inc / q.torso.length)));
    if (q.cabeza) girarMundo(q.cabeza, new THREE.Quaternion().setFromAxisAngle(der, inc * 0.75));
    for (const l of ['L', 'R']) {
      const s = l === 'L' ? -1 : 1, k = q[l], polo = new V3();
      if (k.a && k.b && k.c) { moto.punos[l].getWorldPosition(T); T.addScaledVector(adel, -0.05 * (j.escala || 1)); dosHuesos(k.a, k.b, k.c, polo.copy(arr).multiplyScalar(-0.55).addScaledVector(der, s * 0.8).addScaledVector(adel, -0.25)); }
      if (k.d && k.e && k.f) { moto.pies[l].getWorldPosition(T); T.addScaledVector(arr, j.tobillo || 0.07).addScaledVector(adel, -0.05); dosHuesos(k.d, k.e, k.f, polo.copy(adel).addScaledVector(der, s * 0.28).addScaledVector(arr, 0.35), true); }
    }
    for (const e of q.todos) { e.q1 = (e.q1 || new THREE.Quaternion()).copy(e.b.quaternion); e.p1.copy(e.b.position); }
  };
  // al bajarse o caerse, los huesos vuelven a como los dejó la animación
  HP.soltarDeMoto = (j) => { const q = j.claves; if (q && q.todos) for (const e of q.todos) if (e.q1) { e.b.quaternion.copy(e.q0); e.b.position.copy(e.p0); e.q1 = null; } };
  // casco: abierto y clásico (con antiparras) o integral con visera oscura. Se cuelga del hueso de la cabeza
  HP.crearCasco = function (color, integral, r = 0.15) {
    const g = new THREE.Group(), p = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, envMapIntensity: 0.7, side: THREE.DoubleSide }), n = new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.08, metalness: 0.4, envMapIntensity: 1.5, side: THREE.DoubleSide });
    const m = (geo, mat) => { const o = new THREE.Mesh(geo, mat); o.castShadow = true; g.add(o); return o; };
    const cal = m(new THREE.SphereGeometry(r, 28, 18, 0, Math.PI * 2, 0, integral ? 2.35 : 1.62), p); cal.scale.set(1, 1.06, 1.1);
    if (integral) { const v = m(new THREE.SphereGeometry(r * 1.015, 22, 8, Math.PI * 1.17, Math.PI * 0.66, 1.18, 0.6), n); v.scale.copy(cal.scale); const f = m(new THREE.TorusGeometry(r * 1.012, r * 0.05, 6, 40, Math.PI), new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.4 })); f.rotation.y = Math.PI / 2; f.scale.set(1.1, 1.06, 1.6); }
    else { const b = m(new THREE.TorusGeometry(r * 1.0, r * 0.055, 8, 30), n); b.rotation.x = Math.PI / 2; b.scale.set(1, 1.1, 1); b.position.y = r * 0.12; for (const s of [-1, 1]) { const l = m(new THREE.SphereGeometry(r * 0.3, 14, 8), n); l.scale.set(1, 0.75, 0.4); l.position.set(s * r * 0.36, r * 0.42, -r * 0.98); l.rotation.y = s * 0.33; } }
    return g;
  };
})();
