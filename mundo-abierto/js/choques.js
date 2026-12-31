// ============================================================
// Mundo abierto · choques de autos con peso
// ============================================================
// Cada vehículo es un cuerpo con masa: el golpe le cambia la velocidad y lo hace girar según dónde pega
// (de punta frena en seco, en la punta de la cola lo hace trompear). La chapa se hunde hacia donde empujó
// el golpe, saltan vidrios y pedazos, y muy golpeado larga humo del capó.
//   HP.choques.impulso(A, B, px, pz, nx, nz): cuerpos { x, z, vx, vz, w, m, I } · B null = algo fijo · la normal va de B hacia A
//   HP.choques.abollar(auto, x, y, z, dx, dz, fuerza): auto { cuerpo, mats: { pintura, cristal }, caja, danio }
//   HP.choques.efectos(x, y, z, nx, nz, fuerza, mio)
(function () {
  const HP = (window.HP = window.HP || {});
  const MASA = { moto: 190, buggy: 750, hatch: 950, sedan: 1200, familiar: 1350, camioneta: 1650, negro: 1700, furgon: 1900 };
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  HP.crearChoques = function (escena) {
    // ---------- la cuenta del choque ----------
    const masa = (tipo) => MASA[tipo] || 1200;
    const inercia = (m, largo, ancho) => m * (largo * largo + ancho * ancho) / 12 * 1.5; // (las gomas agarradas al piso frenan el giro)
    function impulso(A, B, px, pz, nx, nz, roce = 0.35) {
      const ax = px - A.x, az = pz - A.z, bx = B ? px - B.x : 0, bz = B ? pz - B.z : 0;
      const vx = A.vx + A.w * az - (B ? B.vx + B.w * bz : 0), vz = A.vz - A.w * ax - (B ? B.vz - B.w * bx : 0), vn = vx * nx + vz * nz;
      if (vn >= 0) return 0; // ya se están separando
      const cruz = (rx, rz, ux, uz) => rz * ux - rx * uz, rebote = lim(0.3 - (-vn - 4) * 0.012, 0.1, 0.3); // cuanto más fuerte, más se aplasta la chapa y menos rebota
      const inv = (ux, uz) => 1 / A.m + cruz(ax, az, ux, uz) ** 2 / A.I + (B ? 1 / B.m + cruz(bx, bz, ux, uz) ** 2 / B.I : 0);
      const j = -(1 + rebote) * vn / inv(nx, nz), tx = -nz, tz = nx, vt = vx * tx + vz * tz, jt = lim(-vt / inv(tx, tz), -roce * j, roce * j);
      for (const [C, s, rx, rz] of [[A, 1, ax, az], [B, -1, bx, bz]]) if (C) {
        const ix = (nx * j + tx * jt) * s, iz = (nz * j + tz * jt) * s; C.vx += ix / C.m; C.vz += iz / C.m; C.w = lim(C.w + cruz(rx, rz, ix, iz) / C.I, -4.5, 4.5);
      }
      return -vn;
    }
    // un círculo contra una caja { x, z, h, hl (medio largo), ha (medio ancho) }: punto, normal hacia afuera y cuánto se metieron
    function circuloCaja(cx, cz, r, o) {
      const fx = Math.sin(o.h), fz = Math.cos(o.h), dx = cx - o.x, dz = cz - o.z, lon = dx * fx + dz * fz, lat = dx * -fz + dz * fx; // lat: hacia la derecha
      const l = lim(lon, -o.hl, o.hl), a = lim(lat, -o.ha, o.ha); let el = lon - l, ea = lat - a, d = Math.hypot(el, ea), hondo;
      if (d >= r) return null;
      if (d > 1e-4) { el /= d; ea /= d; hondo = r - d; } else { const sl = o.hl - Math.abs(lon), sa = o.ha - Math.abs(lat); if (sl < sa) { el = Math.sign(lon) || 1; ea = 0; hondo = sl + r; } else { el = 0; ea = Math.sign(lat) || 1; hondo = sa + r; } }
      return { nx: el * fx - ea * fz, nz: el * fz + ea * fx, x: o.x + l * fx - a * fz, z: o.z + l * fz + a * fx, hondo };
    }

    // ---------- la chapa ----------
    let texRaspon = null; const p0 = new THREE.Vector3(), dir = new THREE.Vector3(), q0 = new THREE.Quaternion();
    const ruido = (x, y, z) => Math.sin(x * 8.3 + z * 3.1) * 0.5 + Math.sin(y * 9.7 - x * 4.3) * 0.3 + Math.sin(z * 11.9 + y * 5.1) * 0.2; // igual para puntos iguales: la chapa se arruga pero no se abre
    function raspon(v, p, fuerza) {
      if (!texRaspon) {
        const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
        const g = x.createRadialGradient(64, 32, 4, 64, 32, 60); g.addColorStop(0, 'rgba(40,36,32,.8)'); g.addColorStop(1, 'rgba(40,36,32,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 64);
        x.strokeStyle = 'rgba(210,210,205,.75)'; x.lineWidth = 1; for (let k = 0; k < 26; k++) { const y0 = 12 + Math.random() * 40, x0 = 10 + Math.random() * 40; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + 40 + Math.random() * 40, y0 + (Math.random() - 0.5) * 8); x.stroke(); }
        texRaspon = new THREE.CanvasTexture(c);
      }
      v.raspones = v.raspones || []; if (v.raspones.length >= 8) { const viejo = v.raspones.shift(); v.cuerpo.remove(viejo); viejo.geometry.dispose(); viejo.material.dispose(); }
      const C = v.caja || { x: 0.99, z0: 2.25, z1: 2.25 }, lado = Math.abs(p.x) / C.x > Math.abs(p.z) / (p.z < 0 ? C.z0 : C.z1), tam = Math.min(1.2, 0.4 + fuerza * 0.03);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(tam, tam * 0.5), new THREE.MeshStandardMaterial({ map: texRaspon, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3 }));
      if (lado) { const s = Math.sign(p.x) || 1; m.position.set(s * C.x * 1.004, lim(p.y, 0.55, 0.9), lim(p.z, -C.z0 + 0.5, C.z1 - 0.5)); m.rotation.y = s * Math.PI / 2; v.cuerpo.add(m); v.raspones.push(m); } // (de punta alcanza con la chapa hundida)
      else { m.geometry.dispose(); m.material.dispose(); }
    }
    function rajar(v) {
      if (v.rajado || !v.mats.cristal) return; v.rajado = true;
      const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#14202a'; x.fillRect(0, 0, 256, 256);
      const ox = 90 + Math.random() * 80, oy = 80 + Math.random() * 60, an = Array.from({ length: 15 }, (_, k) => (k + Math.random() * 0.7) / 15 * 6.283);
      x.strokeStyle = 'rgba(230,240,255,.75)'; x.lineWidth = 1.3; for (const a of an) { let px = ox, py = oy; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 7; j++) { px += Math.cos(a + (Math.random() - 0.5) * 0.4) * 18; py += Math.sin(a + (Math.random() - 0.5) * 0.4) * 18; x.lineTo(px, py); } x.stroke(); }
      x.lineWidth = 0.8; for (let r = 12; r < 70; r += 13) { x.beginPath(); an.forEach((a, k) => { const rr = r * (0.85 + Math.random() * 0.3), px = ox + Math.cos(a) * rr, py = oy + Math.sin(a) * rr; k ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath(); x.stroke(); } // telaraña
      const m = v.mats.cristal; v.colorVidrio = v.colorVidrio || m.color.clone(); m.map = new THREE.CanvasTexture(c); m.color.set(0xffffff); m.needsUpdate = true;
    }
    // la chapa de fábrica tiene pocos puntos: se parten los triángulos largos para que se pueda arrugar.
    // Se decide por el largo del borde: dos triángulos vecinos parten el mismo borde igual y no queda ninguna rendija
    function refinar(g, largo = 0.19, pasadas = 3) {
      const N = Object.keys(g.attributes), T = {}, tam = {}; for (const k of N) { tam[k] = g.attributes[k].itemSize; T[k] = Array.from(g.attributes[k].array); }
      let ix = g.index ? Array.from(g.index.array) : Array.from({ length: g.attributes.position.count }, (_, i) => i); const P = T.position, l2 = largo * largo;
      for (let v = 0; v < pasadas; v++) {
        const medio = new Map(), nu = []; let cambio = false;
        const parte = (a, b) => {
          const x = P[a * 3] - P[b * 3], y = P[a * 3 + 1] - P[b * 3 + 1], z = P[a * 3 + 2] - P[b * 3 + 2]; if (x * x + y * y + z * z < l2) return -1;
          const k = a < b ? a * 1e6 + b : b * 1e6 + a; let m = medio.get(k); if (m != null) return m;
          m = P.length / 3; for (const n of N) { const s = tam[n], A = T[n]; for (let c = 0; c < s; c++) A.push((A[a * s + c] + A[b * s + c]) / 2); } medio.set(k, m); return m;
        };
        for (let i = 0; i < ix.length; i += 3) {
          const a = ix[i], b = ix[i + 1], c = ix[i + 2], ab = parte(a, b), bc = parte(b, c), ca = parte(c, a), q = (ab >= 0) + (bc >= 0) + (ca >= 0);
          if (!q) { nu.push(a, b, c); continue; } cambio = true;
          if (q === 3) nu.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
          else { let [x, y, z, xy, yz] = q === 2 ? (ca < 0 ? [a, b, c, ab, bc] : ab < 0 ? [b, c, a, bc, ca] : [c, a, b, ca, ab]) : ab >= 0 ? [a, b, c, ab, -1] : bc >= 0 ? [b, c, a, bc, -1] : [c, a, b, ca, -1]; if (q === 1) nu.push(x, xy, z, xy, y, z); else nu.push(xy, y, yz, x, xy, z, xy, yz, z); }
        }
        ix = nu; if (!cambio || P.length > 90000) break;
      }
      const o = new THREE.BufferGeometry(); for (const k of N) o.setAttribute(k, new THREE.BufferAttribute(new Float32Array(T[k]), tam[k])); o.setIndex(new THREE.BufferAttribute(P.length / 3 > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); o.computeBoundingSphere(); return o;
    }
    // dx, dz: hacia dónde empujó el golpe (hacia adentro del auto)
    function abollar(v, x, y, z, dx, dz, fuerza) {
      const chapas = v.cuerpo.children.filter((o) => o.isMesh && (/^auto_/.test(o.name) || o.material === v.mats.pintura)); if (!chapas.length) return;
      v.cuerpo.updateWorldMatrix(true, false); const pto = v.cuerpo.worldToLocal(p0.set(x, y, z)).clone(); dir.set(dx, 0, dz).applyQuaternion(v.cuerpo.getWorldQuaternion(q0).invert()); dir.y = 0; dir.normalize();
      { const C = v.caja || { x: 0.99, z0: 2.25, z1: 2.25 }; pto.x = lim(pto.x, -C.x, C.x); pto.z = lim(pto.z, -C.z0, C.z1); } // (a alta velocidad el dibujo va un cuadro atrasado: el golpe siempre cae sobre la chapa)
      if (HP.anotaChoque) HP.anotaChoque.push([v.id || v.tipo, +pto.x.toFixed(2), +pto.y.toFixed(2), +pto.z.toFixed(2), +dir.x.toFixed(2), +dir.z.toFixed(2), +fuerza.toFixed(1)]);
      const R = Math.min(1.35, 0.6 + fuerza * 0.036), prof = Math.min(0.46, fuerza * 0.022), TOPE = 0.55;
      for (const o of chapas) {
        if (!o.userData.propia) { const At = Object.values(o.geometry.attributes); if (At.some((q) => q.normalized || q.isInterleavedBufferAttribute)) continue; o.geometry = refinar(o.geometry, o.name === 'auto_piezas' ? 0.4 : 0.19); o.userData.propia = o.geometry.attributes.position.array.slice(); o.userData.normal = o.geometry.attributes.normal && o.geometry.attributes.normal.array.slice(); } // (al chocar, cada auto pasa a tener su propia forma)
        const pos = o.geometry.attributes.position, a = pos.array, or = o.userData.propia, toca = []; if (!pos.isBufferAttribute || pos.normalized || pos.itemSize !== 3) continue;
        const ex = o.position.x, ey = o.position.y, ez = o.position.z;
        for (let i = 0; i < pos.count; i++) {
          const k = i * 3, X = or[k], Y = or[k + 1], Z = or[k + 2], d = Math.hypot(X + ex - pto.x, (Y + ey - pto.y) * 0.62, Z + ez - pto.z); if (d >= R) continue; // (más alto que ancho: se arruga toda la trompa, no un punto)
          const f = 1 - (d / R) ** 2, n = ruido(X, Y, Z), q = prof * f * (0.8 + 0.75 * n), pliegue = Math.abs(Math.sin((X * dir.x + Z * dir.z) * 11 + n)) - 0.4; // la chapa hace pliegues atravesados al golpe
          let mx = a[k] - X + dir.x * q, my = a[k + 1] - Y + prof * f * (pliegue * (Y > 0.75 ? 0.32 : 0.08) + n * 0.12), mz = a[k + 2] - Z + dir.z * q; const l = Math.hypot(mx, my, mz); if (l > TOPE) { mx *= TOPE / l; my *= TOPE / l; mz *= TOPE / l; }
          a[k] = X + mx; a[k + 1] = Y + my; a[k + 2] = Z + mz; toca.push(i);
        }
        if (!toca.length) continue; pos.needsUpdate = true;
        const N = o.geometry.attributes.normal; if (N) { const viejo = N.array.slice(); o.geometry.computeVertexNormals(); const nu = o.geometry.attributes.normal.array.slice(); N.array.set(viejo); for (const i of toca) for (let c = 0; c < 3; c++) N.array[i * 3 + c] = nu[i * 3 + c]; N.needsUpdate = true; } // el brillo cambia solo donde se hundió
      }
      raspon(v, pto, fuerza); v.danio = Math.min(1, (v.danio || 0) + fuerza / 60); if (pto.z < -0.8) v.trompa = Math.min(1, (v.trompa || 0) + fuerza / 45);
      const P = v.mats.pintura; if (P && P.roughness != null) P.roughness = Math.max(P.roughness, Math.min(0.7, 0.42 + v.danio * 0.25));
      if (fuerza > 12 && pto.z < 0.4) rajar(v);
    }

    // como nuevo (cuando te alejás, o la historia lo pone en su lugar)
    function reparar(v) {
      if (!v.danio) return; v.danio = 0; v.trompa = 0; v.rajado = false;
      for (const o of v.cuerpo.children) if (o.userData.propia) { const A = o.geometry.attributes; A.position.array.set(o.userData.propia); A.position.needsUpdate = true; if (o.userData.normal) { A.normal.array.set(o.userData.normal); A.normal.needsUpdate = true; } }
      for (const m of v.raspones || []) { v.cuerpo.remove(m); m.geometry.dispose(); m.material.dispose(); } v.raspones = [];
      const c = v.mats.cristal; if (c && c.map && v.colorVidrio) { c.map.dispose(); c.map = null; c.color.copy(v.colorVidrio); c.needsUpdate = true; }
    }

    // ---------- lo que salta: vidrios, plásticos y pedazos ----------
    const N = 64, mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.2 }), restos = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, N); restos.frustumCulled = false; restos.castShadow = false; restos.count = N; restos.visible = false; escena.add(restos);
    const R0 = Array.from({ length: N }, () => ({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, r: new THREE.Euler(), g: 0, t: 99, s: new THREE.Vector3(1, 1, 1) })), COL = [0xcfe6f2, 0xcfe6f2, 0x17181a, 0x17181a, 0xb8bcc0, 0xff7a2a].map((c) => new THREE.Color(c).convertSRGBToLinear()); let iR = 0;
    const m4 = new THREE.Matrix4(), qR = new THREE.Quaternion(), vR = new THREE.Vector3(), CERO = new THREE.Vector3(0, 0, 0);
    for (let i = 0; i < N; i++) { restos.setMatrixAt(i, m4.compose(vR.set(0, -99, 0), qR, CERO)); restos.setColorAt(i, COL[0]); }
    function soltar(x, y, z, nx, nz, fuerza) {
      const n = Math.min(26, Math.round(fuerza * 1.7));
      for (let i = 0; i < n; i++) {
        const k = iR++ % N, r = R0[k], c = Math.floor(Math.random() * COL.length), a = (Math.random() - 0.5) * 2.6, s = (0.25 + Math.random() * 0.4) * fuerza * 0.42 + 0.8, co = Math.cos(a), si = Math.sin(a), g = c < 2 ? 0.03 + Math.random() * 0.045 : 0.06 + Math.random() * 0.12;
        r.x = x + (Math.random() - 0.5) * 0.5; r.y = y + (Math.random() - 0.4) * 0.4; r.z = z + (Math.random() - 0.5) * 0.5; r.vx = (nx * co - nz * si) * s; r.vz = (nx * si + nz * co) * s; r.vy = 1 + Math.random() * 2.6; r.t = 0; r.g = (Math.random() - 0.5) * 22; r.r.set(Math.random() * 6, Math.random() * 6, 0); r.s.set(g, g * 0.3, g * (0.6 + Math.random()));
        restos.setColorAt(k, COL[c]);
      }
      restos.instanceColor.needsUpdate = true; restos.visible = true;
    }
    let tSon = 0;
    function efectos(x, y, z, nx, nz, fuerza, mio) {
      const I = HP.impacto, k = Math.min(2, fuerza / 9), suelo = HP.vehiculos ? HP.vehiculos.tipoSuelo(x, z) : 'asfalto';
      if (I) { if (fuerza > 3.5) I.chispas(vR.set(x, y, z), nx, nz, k); I.polvo(x, y - 0.3, z, Math.min(10, 3 + Math.round(fuerza * 0.5)), 1.4 + k * 1.3, suelo === 'asfalto' ? 0x8d8a85 : undefined, 0.55 + k * 0.4); if (mio) { I.patada(nx, nz, Math.min(3.6, fuerza * 0.2)); const J = window.__mundo && window.__mundo.combate && window.__mundo.combate.J; if (J) J.sacudon = Math.max(J.sacudon, Math.min(0.32, fuerza * 0.018)); } }
      if (fuerza > 5) soltar(x, y, z, nx, nz, fuerza);
      if (tSon <= 0 && fuerza > 1.5 && HP.sonido && HP.sonido.golpe) { tSon = 0.22; HP.sonido.golpe(Math.min(1, 0.12 + fuerza / 19) * (mio ? 1 : 0.6)); }
    }
    let tHumo = 0;
    function actualizar(dt, autos) {
      tSon -= dt;
      if (restos.visible) {
        let hay = false;
        for (let i = 0; i < N; i++) { const r = R0[i]; if (r.t > 9) continue; r.t += dt; hay = true; const piso = HP.mundo.alturaEn(r.x, r.z) + 0.02;
          if (r.y > piso || r.vy > 0) { r.vy -= 14 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt; r.r.x += r.g * dt; r.r.z += r.g * 0.7 * dt; if (r.y <= piso) { r.y = piso; r.vy = r.vy < -1.6 ? -r.vy * 0.3 : 0; r.vx *= 0.55; r.vz *= 0.55; r.g *= 0.5; if (!r.vy) r.r.x = r.r.z = 0; } }
          restos.setMatrixAt(i, m4.compose(vR.set(r.x, r.y, r.z), qR.setFromEuler(r.r), r.t > 9 ? CERO : r.s)); }
        restos.instanceMatrix.needsUpdate = true; if (!hay) restos.visible = false;
      }
      if ((tHumo -= dt) <= 0) { tHumo = 0.16; for (const v of autos) if (v && (v.trompa || 0) > 0.62 && !v.oculto && HP.impacto) { const z = (v.caja ? v.caja.z0 : 2.2) * 0.72; HP.impacto.polvo(v.x + Math.sin(v.h) * z, v.g.position.y + 0.95, v.z + Math.cos(v.h) * z, 1, 0.25, v.trompa > 0.9 ? 0x3a3a3c : 0xc8c8c8, 0.4); } }
    }
    return (HP.choques = { masa, inercia, impulso, circuloCaja, abollar, reparar, efectos, actualizar, restos });
  };
})();
