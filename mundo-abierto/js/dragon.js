// ============================================================
// Mundo abierto · el Dragón de la Hondonada, jefe final (plan del juego, fase 7)
// ============================================================
// Está hecho con código, sin ningún modelo descargado: un cuerpo con huesos (cuello, cola, cuatro patas y alas
// con membrana), escamas oscuras y grietas de fuego que laten (dibujadas en la tarjeta de video).
// Cómo pelea (siempre avisa antes de pegar):
// · En el piso: aliento de fuego (abanico), zarpazo de cerca y coletazo (se salta o se esquiva). Después de
//   cada ataque descansa un momento: es la ventana para pegarle.
// · Cuando le queda 2/3 y 1/3 de vida, vuela: tira bolas de fuego (se marca dónde caen) y llama monstruos.
//   Con cuatro piedras de la honda se cae y queda cansado; si no, baja solo con una onda.
// combate.js lo trata como a cualquier monstruo, pero lo mueve este archivo (cerebro).
(function () {
  const HP = (window.HP = window.HP || {});
  const V3 = THREE.Vector3, lim = (v, a, b) => Math.max(a, Math.min(b, v)), suave = (k) => { k = lim(k, 0, 1); return k * k * (3 - 2 * k); }, ang = (d) => Math.atan2(Math.sin(d), Math.cos(d));

  // =====================================================================
  // el cuerpo
  // =====================================================================
  function construir() {
    const huesos = {}, orden = [], reposo = {};
    const hueso = (n, x, y, z, padre) => { const b = new THREE.Bone(); b.name = n; reposo[n] = new V3(x, y, z); const p = padre ? reposo[padre] : new V3(); b.position.set(x - p.x, y - p.y, z - p.z); if (padre) huesos[padre].add(b); huesos[n] = b; b.userData.i = orden.length; b.userData.p0 = b.position.clone(); orden.push(b); };
    hueso('raiz', 0, 0, 0); hueso('cadera', 0, 2.35, -1.2, 'raiz'); hueso('torax', 0, 2.6, 0.7, 'cadera');
    hueso('cuello1', 0, 3.05, 2.2, 'torax'); hueso('cuello2', 0, 3.75, 3.1, 'cuello1'); hueso('cuello3', 0, 4.5, 3.75, 'cuello2'); hueso('cabeza', 0, 5.0, 4.4, 'cuello3'); hueso('mandibula', 0, 4.86, 4.5, 'cabeza');
    hueso('cola1', 0, 2.2, -2.4, 'cadera'); hueso('cola2', 0, 1.85, -3.9, 'cola1'); hueso('cola3', 0, 1.5, -5.4, 'cola2'); hueso('cola4', 0, 1.2, -6.9, 'cola3'); hueso('cola5', 0, 1.0, -8.3, 'cola4');
    for (const [l, s] of [['I', 1], ['D', -1]]) {
      hueso('ala1' + l, s * 0.7, 3.2, 1.2, 'torax'); hueso('ala2' + l, s * 2.5, 4.4, 0.5, 'ala1' + l); hueso('ala3' + l, s * 4.3, 4.9, 1.8, 'ala2' + l);
      hueso('dedoA' + l, s * 4.3, 4.9, 1.8, 'ala3' + l); hueso('dedoB' + l, s * 4.3, 4.9, 1.8, 'ala3' + l); hueso('dedoC' + l, s * 4.3, 4.9, 1.8, 'ala3' + l);
      hueso('brazo1' + l, s * 0.95, 2.35, 1.35, 'torax'); hueso('brazo2' + l, s * 1.25, 1.3, 0.95, 'brazo1' + l); hueso('brazo3' + l, s * 1.3, 0.32, 1.4, 'brazo2' + l);
      hueso('pata1' + l, s * 0.9, 2.2, -1.35, 'cadera'); hueso('pata2' + l, s * 1.35, 1.35, -0.75, 'pata1' + l); hueso('pata3' + l, s * 1.35, 0.38, -1.6, 'pata2' + l);
    }
    const pos = [], idx = [], si = [], sw = [], za = []; // za: 0 escamas · 1 panza · 2 membrana · 3 cuerno
    function vert(p, pesos, z) { pos.push(p.x, p.y, p.z); let t = 0; for (const [, w] of pesos) t += w; for (let k = 0; k < 4; k++) { const q = pesos[k]; si.push(q ? huesos[q[0]].userData.i : 0); sw.push(q ? q[1] / t : 0); } za.push(z); return za.length - 1; }
    const X = new V3(1, 0, 0), Y = new V3(0, 1, 0);
    // tubo por anillos { p, rx, ry, w }; plano: cuánto se achata abajo; panza: marca la parte de abajo
    function tubo(an, seg, z, o = {}) {
      let antes = null; const T = new V3(), R = new V3(), U = new V3(), p = new V3();
      an.forEach((a, i) => {
        T.subVectors(an[Math.min(an.length - 1, i + 1)].p, an[Math.max(0, i - 1)].p).normalize(); R.copy(o.ref || X); R.addScaledVector(T, -R.dot(T)).normalize(); U.crossVectors(T, R).normalize(); if (U.dot(o.arriba || Y) < 0) U.negate();
        const fila = [];
        for (let k = 0; k < seg; k++) { const q = k / seg * 6.2832, c = Math.cos(q), s = Math.sin(q), sy = s < 0 && o.plano ? s * o.plano : s; p.copy(a.p).addScaledVector(R, c * a.rx).addScaledVector(U, sy * a.ry); fila.push(vert(p, a.w, o.panza && s < -0.55 ? 1 : z)); }
        if (antes) for (let k = 0; k < seg; k++) { const n = (k + 1) % seg, A = antes[k], B = antes[n], C = fila[k], E = fila[n]; idx.push(A, C, B, B, C, E); }
        antes = fila;
      });
      const c0 = vert(an[0].p, an[0].w, z), c1 = vert(an[an.length - 1].p, an[an.length - 1].w, z), n0 = c0 - an.length * seg; // tapas
      for (let k = 0; k < seg; k++) { const n = (k + 1) % seg; idx.push(c0, n0 + k, n0 + n, c1, antes[n], antes[k]); }
    }
    const an = (x, y, z, rx, ry, ...w) => ({ p: new V3(x, y, z), rx, ry: ry == null ? rx : ry, w });
    function cono(base, dir, r, alto, w, z = 3, seg = 5) { const d = dir.clone().normalize(), a = []; for (const [k, f] of [[0, 1], [0.55, 0.6], [1, 0.04]]) a.push({ p: base.clone().addScaledVector(d, alto * k), rx: r * f, ry: r * f, w }); tubo(a, seg, z, { ref: Math.abs(d.x) > 0.8 ? new V3(0, 0, 1) : X, arriba: Math.abs(d.y) > 0.8 ? new V3(0, 0, 1) : Y }); }

    // ---------- el lomo, de la punta de la cola a la nuca ----------
    const LOMO = [[-9.7, 1.0, 0.03, 0.03], [-8.3, 1.0, 0.12, 0.13], [-6.9, 1.2, 0.2, 0.22], [-5.4, 1.5, 0.3, 0.33], [-3.9, 1.85, 0.46, 0.5], [-2.4, 2.2, 0.72, 0.78], [-1.2, 2.35, 0.98, 1.02], [0, 2.45, 0.98, 1.1], [0.9, 2.62, 1.06, 1.26], [1.7, 2.88, 0.86, 1.02], [2.3, 3.15, 0.6, 0.7], [3.1, 3.78, 0.42, 0.48], [3.75, 4.5, 0.37, 0.42], [4.45, 5.0, 0.4, 0.4]];
    const TRAMOS = [[0, 1, 'cola5'], [1, 2, 'cola4'], [2, 3, 'cola3'], [3, 4, 'cola2'], [4, 5, 'cola1'], [5, 7.2, 'cadera'], [7.2, 10, 'torax'], [10, 11, 'cuello1'], [11, 12, 'cuello2'], [12, 13.01, 'cuello3']];
    const pesoLomo = (u) => { const i = Math.max(0, TRAMOS.findIndex(([a, b]) => u >= a && u < b)), [a, b, n] = TRAMOS[i], f = (u - a) / (b - a), o = f < 0.5 ? TRAMOS[i - 1] : TRAMOS[i + 1], w = Math.abs(f - 0.5); return o ? [[n, 1 - w], [o[2], w]] : [[n, 1]]; };
    const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    const lomo = (u) => { const i = Math.min(12, Math.floor(u)), t = u - i, q = (k) => LOMO[lim(k, 0, 13)], m = (j) => cr(q(i - 1)[j], q(i)[j], q(i + 1)[j], q(i + 2)[j], t); return { z: m(0), y: m(1), rx: Math.max(0.02, m(2)), ry: Math.max(0.02, m(3)) }; };
    const anillos = []; for (let k = 0; k <= 64; k++) { const u = k / 64 * 13, l = lomo(u); anillos.push(an(0, l.y, l.z, l.rx, l.ry, ...pesoLomo(u))); }
    tubo(anillos, 20, 0, { panza: true });
    // púas del lomo: grandes en el cuello y la espalda, chicas en la cola
    for (let u = 0.6; u < 12.7; u += u > 5 && u < 10 ? 0.42 : 0.3) { const l = lomo(u), k = u < 5 ? 0.24 + u * 0.06 : u < 10 ? 0.62 : 0.5; cono(new V3(0, l.y + l.ry * 0.86, l.z), new V3(0, 1, u > 10 ? -1.1 : -0.75), k * 0.26, k, pesoLomo(u), 3, 4); }
    for (const s of [-1, 1]) for (let u = 0.35; u < 1.5; u += 0.35) { const l = lomo(u); cono(new V3(s * l.rx * 0.7, l.y, l.z), new V3(s * 1.4, 0.2, -1), 0.07, 0.34, pesoLomo(u), 3, 4); }

    // ---------- la cabeza ----------
    const cz = 4.4, cy = 5.0, CA = ['cabeza', 1], MA = ['mandibula', 1], cab = (x, y, z, rx, ry, w = CA) => an(x, cy + y, cz + z, rx, ry, w);
    tubo([cab(0, 0, -0.2, 0.37, 0.4), cab(0, 0.08, 0.15, 0.48, 0.44), cab(0, 0.12, 0.45, 0.5, 0.42), cab(0, 0.06, 0.75, 0.4, 0.33), cab(0, -0.01, 1.05, 0.31, 0.24), cab(0, -0.05, 1.4, 0.28, 0.2), cab(0, -0.06, 1.7, 0.26, 0.19), cab(0, -0.1, 1.88, 0.17, 0.13), cab(0, -0.12, 1.94, 0.05, 0.04)], 16, 0, { plano: 0.45 });
    tubo([cab(0, -0.2, 0.05, 0.36, 0.16, MA), cab(0, -0.24, 0.45, 0.38, 0.17, MA), cab(0, -0.25, 0.9, 0.28, 0.13, MA), cab(0, -0.24, 1.4, 0.22, 0.1, MA), cab(0, -0.23, 1.72, 0.16, 0.08, MA), cab(0, -0.22, 1.82, 0.04, 0.03, MA)], 12, 1, {});
    const curva = (pts, r0, w, z = 3) => tubo(pts.map(([x, y, zz], i) => an(x, cy + y, cz + zz, r0 * (1 - i / (pts.length - 1) * 0.93), null, w)), 7, z, {});
    for (const s of [-1, 1]) {
      curva([[s * 0.26, 0.32, 0.02], [s * 0.38, 0.62, -0.3], [s * 0.5, 0.82, -0.75], [s * 0.56, 0.92, -1.25], [s * 0.52, 1.1, -1.7], [s * 0.46, 1.32, -1.95]], 0.15, CA);
      curva([[s * 0.42, 0.05, 0.02], [s * 0.62, 0.08, -0.3], [s * 0.76, 0.16, -0.7], [s * 0.8, 0.3, -1.0]], 0.09, CA); curva([[s * 0.4, -0.18, 0.1], [s * 0.56, -0.26, -0.12], [s * 0.66, -0.28, -0.45]], 0.065, CA);
      curva([[s * 0.44, 0.34, 0.32], [s * 0.42, 0.4, 0.62], [s * 0.3, 0.28, 0.95]], 0.12, CA, 0); // la ceja
      cono(new V3(s * 0.13, cy + 0.1, cz + 1.68), new V3(s * 0.3, 0.9, 0.1), 0.07, 0.17, [CA], 0, 6);
      for (let k = 0; k < 8; k++) { const z = 0.72 + k * 0.155, x = 0.36 - k * 0.022; cono(new V3(s * x, cy - 0.08, cz + z), new V3(s * 0.12, -1, 0.05), 0.035, k === 6 || k === 1 ? 0.27 : 0.16, [CA], 3, 4); if (k < 7) cono(new V3(s * (x - 0.05), cy - 0.2, cz + z + 0.07), new V3(s * 0.1, 1, 0), 0.032, k === 5 ? 0.24 : 0.14, [MA], 3, 4); }
    }
    // ---------- patas y garras ----------
    for (const [l, s] of [['I', 1], ['D', -1]]) {
      const b1 = 'brazo1' + l, b2 = 'brazo2' + l, b3 = 'brazo3' + l, p1 = 'pata1' + l, p2 = 'pata2' + l, p3 = 'pata3' + l;
      tubo([an(s * 0.5, 2.75, 1.3, 0.5, 0.6, ['torax', 1]), an(s * 0.95, 2.35, 1.35, 0.44, 0.5, [b1, 0.7], ['torax', 0.3]), an(s * 1.12, 1.8, 1.14, 0.35, 0.38, [b1, 1]), an(s * 1.25, 1.3, 0.95, 0.26, 0.28, [b1, 0.5], [b2, 0.5]), an(s * 1.28, 0.8, 1.17, 0.2, 0.22, [b2, 1]), an(s * 1.3, 0.34, 1.38, 0.19, 0.2, [b2, 0.5], [b3, 0.5]), an(s * 1.3, 0.16, 1.62, 0.28, 0.15, [b3, 1]), an(s * 1.3, 0.12, 1.85, 0.22, 0.1, [b3, 1])], 10, 0, { arriba: new V3(0, 0, 1) });
      tubo([an(s * 0.45, 2.5, -1.35, 0.6, 0.8, ['cadera', 1]), an(s * 0.9, 2.2, -1.35, 0.52, 0.72, [p1, 0.7], ['cadera', 0.3]), an(s * 1.18, 1.75, -1.05, 0.42, 0.55, [p1, 1]), an(s * 1.35, 1.35, -0.75, 0.29, 0.33, [p1, 0.5], [p2, 0.5]), an(s * 1.36, 0.85, -1.2, 0.21, 0.24, [p2, 1]), an(s * 1.35, 0.4, -1.6, 0.18, 0.2, [p2, 0.5], [p3, 0.5]), an(s * 1.35, 0.17, -1.3, 0.27, 0.16, [p3, 1]), an(s * 1.35, 0.12, -1.0, 0.24, 0.11, [p3, 1])], 10, 0, { arriba: new V3(0, 0, 1) });
      for (const [bz, w, x0] of [[1.72, b3, 1.3], [-1.12, p3, 1.35]]) for (const d of [-0.2, 0, 0.2]) { tubo([an(s * x0 + d * 0.7, 0.14, bz, 0.11, 0.1, [w, 1]), an(s * x0 + d * 1.2, 0.16, bz + 0.26, 0.095, 0.09, [w, 1]), an(s * x0 + d * 1.5, 0.1, bz + 0.46, 0.07, 0.06, [w, 1])], 6, 0, {}); cono(new V3(s * x0 + d * 1.5, 0.12, bz + 0.42), new V3(d * 0.6, -0.28, 1), 0.06, 0.32, [[w, 1]], 3, 5); }
      // ---------- alas ----------
      const A1 = 'ala1' + l, A2 = 'ala2' + l, A3 = 'ala3' + l, DA = 'dedoA' + l, DB = 'dedoB' + l, DC = 'dedoC' + l, mu = new V3(s * 4.3, 4.9, 1.8), codo = new V3(s * 2.5, 4.4, 0.5), hom = new V3(s * 0.7, 3.2, 1.2), pA = new V3(s * 9.3, 5.5, 1.5), pB = new V3(s * 9.0, 5.0, -1.9), pC = new V3(s * 6.7, 4.5, -4.3), flanco = new V3(s * 0.85, 2.75, -1.9), adelante = { ref: new V3(0, 0, 1) };
      tubo([an(s * 0.45, 3.0, 1.2, 0.4, 0.4, ['torax', 1]), an(s * 0.8, 3.27, 1.15, 0.3, 0.3, [A1, 0.7], ['torax', 0.3]), an(s * 1.6, 3.8, 0.85, 0.22, 0.24, [A1, 1]), an(codo.x, codo.y, codo.z, 0.17, 0.17, [A1, 0.5], [A2, 0.5]), an(s * 3.4, 4.65, 1.15, 0.15, 0.15, [A2, 1]), an(mu.x, mu.y, mu.z, 0.13, 0.13, [A2, 0.5], [A3, 0.5]), an(s * 4.5, 4.93, 1.85, 0.06, 0.06, [A3, 1])], 9, 0, adelante);
      cono(new V3(mu.x, mu.y + 0.05, mu.z), new V3(s * 0.3, 0.5, 1), 0.08, 0.5, [[A3, 1]], 3, 5);
      const dedo = (t, w) => tubo([0, 0.25, 0.5, 0.75, 1].map((k) => { const p = mu.clone().lerp(t, k); p.y += Math.sin(k * 3.14) * 0.22; return { p, rx: 0.09 * (1 - k * 0.8), ry: 0.09 * (1 - k * 0.8), w: [[w, 1]] }; }), 6, 0, adelante); dedo(pA, DA); dedo(pB, DB); dedo(pC, DC);
      const enDedo = (t, w) => (v) => { const p = mu.clone().lerp(t, v); p.y += Math.sin(v * 3.14) * 0.2; return { p, w: [[w, 1]] }; };
      const raizAla = (v) => { const T = [[0, mu, [[A3, 1]]], [0.3, codo, [[A1, 0.5], [A2, 0.5]]], [0.55, hom, [['torax', 1]]], [1, flanco, [['cadera', 0.6], ['torax', 0.4]]]]; let i = 0; while (i < 2 && v > T[i + 1][0]) i++; const [a, P, w0] = T[i], [b, Q, w1] = T[i + 1], f = (v - a) / (b - a); return { p: P.clone().lerp(Q, f), w: [...w0.map(([n, w]) => [n, w * (1 - f)]), ...w1.map(([n, w]) => [n, w * f])] }; };
      function membrana(FA, FB, nu, nv, onda, panza) {
        const filas = []; for (let j = 0; j <= nv; j++) { const f = []; for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv * (1 - onda * Math.sin(u * 3.1416)), a = FA(v), b = FB(v), p = a.p.clone().lerp(b.p, u); p.y -= Math.sin(u * 3.1416) * v * panza; let w = [...a.w.map(([n, q]) => [n, q * (1 - u)]), ...b.w.map(([n, q]) => [n, q * u])].filter((q) => q[1] > 0.01).sort((x, y) => y[1] - x[1]).slice(0, 4); f.push(vert(p, w, 2)); } filas.push(f); }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = filas[j][i], b = filas[j][i + 1], c = filas[j + 1][i], d = filas[j + 1][i + 1]; idx.push(a, c, b, b, c, d); }
      }
      membrana(enDedo(pA, DA), enDedo(pB, DB), 7, 9, 0.17, 0.3); membrana(enDedo(pB, DB), enDedo(pC, DC), 7, 9, 0.17, 0.35); membrana(enDedo(pC, DC), raizAla, 9, 12, 0.2, 0.4);
      { const a = vert(hom, [['torax', 1]], 2), b = vert(codo, [[A2, 1]], 2), c = vert(mu, [[A3, 1]], 2), d = vert(new V3(s * 1.9, 3.9, 1.55), [[A1, 0.6], [A2, 0.4]], 2); idx.push(a, b, d, d, b, c); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); geo.setAttribute('aZona', new THREE.Float32BufferAttribute(za, 1)); geo.setIndex(idx); geo.computeVertexNormals();

    // ---------- la piel: escamas, panza, membranas y grietas de fuego ----------
    const U = { uBrasa: { value: 1 }, uGarganta: { value: 0 }, uFlash: { value: 0 }, uAviso: { value: 0 }, uDis: { value: 0 }, uTiempo: { value: 0 } };
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0.05, side: THREE.DoubleSide, skinning: true, envMapIntensity: 0.9 });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'attribute float aZona; varying float vZona; varying vec3 vPr;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vPr = position; vZona = aZona;');
      sh.fragmentShader = `varying float vZona; varying vec3 vPr; uniform float uBrasa, uGarganta, uFlash, uAviso, uDis, uTiempo;
        float azarD(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        vec3 azar3(vec3 p){ return vec3(azarD(p), azarD(p + 17.3), azarD(p + 41.9)); }
        float ruidoD(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(azarD(i), azarD(i + vec3(1,0,0)), f.x), mix(azarD(i + vec3(0,1,0)), azarD(i + vec3(1,1,0)), f.x), f.y), mix(mix(azarD(i + vec3(0,0,1)), azarD(i + vec3(1,0,1)), f.x), mix(azarD(i + vec3(0,1,1)), azarD(i + vec3(1,1,1)), f.x), f.y), f.z); }
        vec3 celdas(vec3 p){ vec3 b = floor(p - 0.5); float d1 = 9.0, d2 = 9.0, id = 0.0; for (int i = 0; i < 8; i++) { vec3 g = b + vec3(mod(float(i), 2.0), mod(floor(float(i) / 2.0), 2.0), floor(float(i) / 4.0)); float d = length(g + 0.25 + 0.5 * azar3(g) - p); if (d < d1) { d2 = d1; d1 = d; id = azarD(g); } else if (d < d2) d2 = d; } return vec3(d1, d2 - d1, id); }
        vec3 relieveD(vec3 pos, vec3 n, float h, float k){ vec3 sx = dFdx(pos), sy = dFdy(pos), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * n - k * g); }
        ` + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          float nD = ruidoD(vPr * 2.3); if (uDis > 0.0 && ruidoD(vPr * 3.1 + 7.0) * 0.75 + nD * 0.25 < uDis) discard;
          bool esMembrana = vZona > 1.5 && vZona < 2.5; bool esCuerno = vZona > 2.5; bool esPanza = vZona > 0.5 && vZona < 1.5;
          vec3 cD = celdas(vPr * (vPr.y > 4.4 && abs(vPr.x) < 1.0 ? 9.0 : 5.6)); float escama = smoothstep(0.0, 0.22, cD.y), alturaD = escama * (1.0 - cD.x * 0.7), calorD = 0.0;
          vec3 base = mix(vec3(0.030, 0.022, 0.024), vec3(0.095, 0.034, 0.026), cD.z * 0.55 + nD * 0.45);
          base = mix(base, vec3(0.13, 0.055, 0.032), smoothstep(2.6, 1.2, vPr.y) * 0.45); base *= 0.4 + 0.75 * escama;
          if (esPanza) { float p2 = fract(vPr.z * 2.6 + vPr.y * 1.4); alturaD = smoothstep(0.0, 0.25, p2) * 0.9; base = mix(vec3(0.17, 0.095, 0.055), vec3(0.27, 0.165, 0.095), nD) * (0.45 + 0.6 * alturaD); }
          if (esMembrana) { float vena = smoothstep(0.06, 0.0, abs(ruidoD(vPr * vec3(1.6, 1.6, 1.1)) - 0.5)); base = mix(vec3(0.13, 0.022, 0.018), vec3(0.26, 0.06, 0.03), nD) * (1.0 - vena * 0.45); alturaD = vena * 0.4; }
          if (esCuerno) { base = mix(vec3(0.05, 0.038, 0.03), vec3(0.2, 0.165, 0.12), 0.35 + 0.4 * sin(vPr.z * 26.0 + vPr.y * 19.0) * 0.4 + nD * 0.3); alturaD = 0.5 + 0.2 * sin(vPr.z * 26.0 + vPr.y * 19.0); }
          else if (!esMembrana) { float g1 = abs(ruidoD(vPr * vec3(1.5, 1.9, 1.5) + 3.7) - 0.5), zonaG = smoothstep(0.42, 0.62, ruidoD(vPr * 0.75 + 11.0)); calorD = smoothstep(0.045, 0.0, g1) * zonaG * (0.65 + 0.35 * sin(uTiempo * 2.3 + vPr.z * 1.7)); }
          diffuseColor.rgb = base;`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = relieveD(-vViewPosition, normal, alturaD, esMembrana ? 0.012 : 0.045);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          vec3 fuegoD = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.55, 0.12), calorD);
          totalEmissiveRadiance += fuegoD * calorD * 1.9 * uBrasa;
          float gar = smoothstep(1.6, 3.4, vPr.z) * smoothstep(1.0, 0.2, abs(vPr.x)); totalEmissiveRadiance += vec3(1.0, 0.3, 0.05) * gar * uGarganta * (0.25 + 0.75 * (1.0 - escama)) * (esPanza ? 1.4 : 0.5) * (esCuerno ? 0.0 : 1.0);
          if (esMembrana) totalEmissiveRadiance += vec3(0.10, 0.018, 0.008) * uBrasa;
          totalEmissiveRadiance += vec3(0.35) * uFlash + vec3(0.30, 0.02, 0.01) * uAviso;
          if (uDis > 0.0) totalEmissiveRadiance += vec3(2.2, 0.7, 0.15) * smoothstep(0.07, 0.0, ruidoD(vPr * 3.1 + 7.0) * 0.75 + nD * 0.25 - uDis);`);
    };
    mat.customProgramCacheKey = () => 'dragon-piel';
    const malla = new THREE.SkinnedMesh(geo, mat); malla.castShadow = malla.receiveShadow = true; malla.frustumCulled = false;
    malla.add(huesos.raiz); malla.updateMatrixWorld(true); malla.bind(new THREE.Skeleton(orden));
    // ojos encendidos
    const matOjo = new THREE.MeshBasicMaterial({ color: 0xffa21a }), matPupila = new THREE.MeshBasicMaterial({ color: 0x120300 }), geoOjo = new THREE.SphereGeometry(0.085, 12, 10);
    const ojos = [-1, 1].map((s) => { const o = new THREE.Mesh(geoOjo, matOjo), p = new THREE.Mesh(geoOjo, matPupila); o.position.set(s * 0.4, 0.22, 0.6); p.scale.set(0.35, 0.95, 0.3); p.position.set(s * 0.062, 0.0, 0.035); o.add(p); huesos.cabeza.add(o); return o; });
    const boca = new THREE.Object3D(); boca.position.set(0, -0.12, 1.75); huesos.cabeza.add(boca);
    return { g: malla, huesos, U, ojos, boca, reposo };
  }

  // =====================================================================
  // la pelea
  // =====================================================================
  HP.crearDragon = function (escena, jugador, { combate, cine }) {
    const M = HP.mundo, J = combate.J, p = jugador.pos, tactil = !!HP.esTactil;
    const VIDA = 150, son = (n, ...a) => HP.sonido && HP.sonido[n] && HP.sonido[n](...a);
    let C = null, E = null; // cuerpo y enemigo
    const rugir = (f) => { if (HP.tigre) HP.tigre.sonar(f); };
    // la pose que se busca (cada valor va llegando de a poco)
    const Q = { yaw: 0, baja: 0, boca: 0, alas: 0, aleteo: 0, garra: 0, agache: 0, vuela: 0, cae: 0, colaY: 0, vel: 0 }, O = Object.assign({}, Q); let fase = 0, tPose = 0;
    function posar(dt) {
      const H = C.huesos; tPose += dt; for (const k in Q) Q[k] += (O[k] - Q[k]) * (1 - Math.exp(-(k === 'garra' ? 16 : k === 'boca' ? 9 : 5) * dt)); fase += dt * (2.2 + Q.vel * 1.5) * Math.min(1, Q.vel);
      const r = Math.sin(tPose * 1.5), S = Math.sin(fase), C1 = Math.cos(fase), v = Math.min(1, Q.vel), f = Q.vuela, k = Q.cae, al = tPose * (4.2 + Q.aleteo), ale = Math.sin(al) * (0.12 + f * 0.62) * Q.alas;
      const g = (n, x, y, z) => H[n].rotation.set(x, y, z);
      H.raiz.position.y = f * Math.sin(al + 2.6) * 0.3 - Q.agache * 0.55 - k * 1.55 + Math.abs(S) * 0.06 * v; g('raiz', f * -0.12, 0, k * 0.12); g('cadera', Q.agache * 0.06 + S * 0.015 * v, C1 * 0.05 * v, 0); g('torax', r * 0.012 - Q.agache * 0.1, -C1 * 0.06 * v, 0);
      const y = Q.yaw * 0.27, b = Q.baja; g('cuello1', b * 0.34 + r * 0.02 + k * 0.55 + f * 0.2, y, 0); g('cuello2', b * 0.3 + k * 0.45, y * 1.1, 0); g('cuello3', b * 0.16 - k * 0.1 + f * 0.1, y * 1.1, 0); g('cabeza', b * 0.16 + 0.12 - k * 0.7 - Q.boca * 0.12, y * 0.7, k * 0.3); g('mandibula', 0.03 + Q.boca * 0.62 + r * 0.015, 0, 0);
      for (let i = 1; i <= 5; i++) g('cola' + i, (i < 3 ? 0.02 : -0.05) + Math.sin(tPose * 1.3 - i * 0.7) * 0.05 + k * 0.05 + f * 0.05, Math.sin(tPose * 1.1 - i * 0.75) * 0.1 + Q.colaY * 0.3 + C1 * 0.06 * v, 0);
      for (const [l, s] of [['I', 1], ['D', -1]]) {
        const pl = 1 - Q.alas; // 1 = plegada
        g('ala1' + l, pl * 0.1, s * pl * 0.75, s * (ale - pl * -0.32 + r * 0.02)); g('ala2' + l, 0, s * pl * 0.55, s * (Math.sin(al - 0.7) * 0.3 * f - pl * 0.35)); g('ala3' + l, 0, s * pl * 0.62, s * Math.sin(al - 1.1) * 0.22 * f);
        g('dedoA' + l, 0, s * pl * -0.12, s * (Math.sin(al - 1.4) * 0.16 * f - pl * 0.2)); g('dedoB' + l, 0, s * pl * -0.38, s * (Math.sin(al - 1.5) * 0.16 * f - pl * 0.22)); g('dedoC' + l, 0, s * pl * -0.75, s * (Math.sin(al - 1.6) * 0.14 * f - pl * 0.24));
        const w = (s > 0 ? S : -S) * v, w2 = (s > 0 ? C1 : -C1) * v, zar = s < 0 ? Q.garra : 0;
        g('brazo1' + l, w * 0.42 + f * 0.75 - zar * 1.35 + Q.agache * 0.35 + k * 0.7, 0, s * (k * 0.5 + zar * -0.25)); g('brazo2' + l, Math.max(0, w2) * -0.5 - f * 1.1 - zar * 0.35 - Q.agache * 0.7 - k * 1.1, 0, 0); g('brazo3' + l, -w * 0.2 + f * 0.7 + zar * 0.8 + Q.agache * 0.35 + k * 0.3, 0, 0);
        g('pata1' + l, -w * 0.38 + f * 0.7 - Q.agache * 0.42 - k * 0.8, 0, s * k * 0.45); g('pata2' + l, Math.max(0, -w2) * 0.45 + f * 0.6 + Q.agache * 0.85 + k * 1.5, 0, 0); g('pata3' + l, w * 0.18 + f * 0.35 - Q.agache * 0.43 - k * 0.7, 0, 0);
      }
      C.U.uTiempo.value = tPose;
    }

    // ---------- fuego ----------
    const N = tactil ? 26 : 52, llamas = [], matL = () => new THREE.SpriteMaterial({ map: combate.texBrillo, color: 0xff7a1e, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
    function chispa(x, y, z, vx, vy, vz, dura, tam) { let l = llamas.find((o) => o.t >= o.dura); if (!l) { if (llamas.length >= N) return; l = { s: new THREE.Sprite(matL()) }; escena.add(l.s); llamas.push(l); } Object.assign(l, { t: 0, dura, tam, v: new V3(vx, vy, vz) }); l.s.position.set(x, y, z); l.s.visible = true; }
    function moverLlamas(dt) { for (const l of llamas) { if (l.t >= l.dura) { l.s.visible = false; continue; } l.t += dt; const k = l.t / l.dura; l.s.position.addScaledVector(l.v, dt); l.v.multiplyScalar(Math.exp(-0.9 * dt)); l.v.y += 1.6 * dt; const y = M.alturaEn(l.s.position.x, l.s.position.z) + 0.3; if (l.s.position.y < y) { l.s.position.y = y; l.v.y = Math.abs(l.v.y) * 0.3; } l.s.scale.setScalar(l.tam * (0.5 + k * 2.1)); l.s.material.opacity = (1 - k) * 0.34; l.s.material.color.setRGB(1, 0.42 - k * 0.32, 0.09 - k * 0.08); } }
    // marcas en el piso: por dónde va a pegar
    const geoAro = new THREE.RingGeometry(0.86, 1, 40), geoDisco = new THREE.CircleGeometry(1, 40), geoAbanico = new THREE.CircleGeometry(1, 20, Math.PI / 2 - 0.42, 0.84); for (const g of [geoAro, geoDisco, geoAbanico]) g.rotateX(-Math.PI / 2);
    const matM = (op) => new THREE.MeshBasicMaterial({ color: 0xff4a14, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4 });
    function marca(forma) { const g = new THREE.Group(), a = new THREE.Mesh(forma === 'abanico' ? geoAbanico : geoDisco, matM(0.2)); g.add(a); if (forma !== 'abanico') g.add(new THREE.Mesh(geoAro, matM(0.75))); g.visible = false; g.renderOrder = 3; escena.add(g); return g; }
    const mPiso = marca('disco'), mAbanico = marca('abanico');
    const ponerMarca = (m, x, z, r, h = 0) => { m.visible = true; m.position.set(x, M.alturaEn(x, z) + 0.14, z); m.scale.set(r, 1, r); m.rotation.y = h + (m === mAbanico ? Math.PI : 0); };
    // bolas de fuego
    const bolas = [], geoBola = new THREE.IcosahedronGeometry(0.42, 1), matBola = new THREE.MeshBasicMaterial({ color: 0xffc46a, fog: false });
    function tirarBola(x, z) { let b = bolas.find((o) => o.fin); if (!b) { b = { m: new THREE.Mesh(geoBola, matBola), s: new THREE.Sprite(matL()), marca: marca('disco') }; b.s.scale.setScalar(3); b.m.add(b.s); escena.add(b.m); bolas.push(b); } C.boca.getWorldPosition(b.m.position); Object.assign(b, { fin: false, t: 0, dura: 1.35, de: b.m.position.clone(), x, z, y: M.alturaEn(x, z) }); b.m.visible = true; ponerMarca(b.marca, x, z, 2.3); son('golpe', 0.4); }
    function moverBolas(dt) {
      for (const b of bolas) { if (b.fin) continue; b.t += dt; const k = b.t / b.dura; b.m.position.set(b.de.x + (b.x - b.de.x) * k, b.de.y + (b.y - b.de.y) * k + Math.sin(k * 3.14) * 2.2, b.de.z + (b.z - b.de.z) * k); if (Math.random() < dt * 24) chispa(b.m.position.x, b.m.position.y, b.m.position.z, 0, 0.4, 0, 0.45, 0.8);
        if (k >= 1) { b.fin = true; b.m.visible = b.marca.visible = false; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; chispa(b.x, b.y + 0.4, b.z, Math.cos(a) * 5, 2.5, Math.sin(a) * 5, 0.6, 1.1); } combate.zona('fuego', b.x, b.z, 1.5, 2.2); son('golpe', 0.7); J.sacudon = Math.max(J.sacudon, 0.14); if (Math.hypot(p.x - b.x, p.z - b.z) < 2.5 && p.y - b.y < 2) combate.recibir(3, b.x + 0.01, b.z, null); } }
    }

    // ---------- cómo piensa ----------
    const ir = (d, s) => { d.est = s; d.t = 0; };
    function cerebro(e, dt) {
      const d = e.d, dx = p.x - e.x, dz = p.z - e.z, dist = Math.hypot(dx, dz), hacia = Math.atan2(dx, dz), rel = ang(hacia - e.h), K = d.centro; d.t += dt; let gira = 0, anda = 0;
      Object.assign(O, { yaw: lim(rel, -1.2, 1.2), baja: lim(1.15 - (dist - 4) * 0.07, 0.35, 1.15), boca: 0, alas: 0, aleteo: 0, garra: 0, agache: 0, vuela: 0, cae: 0, colaY: 0, vel: 0 });
      C.U.uFlash.value = Math.max(0, e.flash / 0.18); C.U.uAviso.value *= Math.exp(-8 * dt); C.U.uGarganta.value *= Math.exp(-3 * dt); mPiso.visible = mAbanico.visible = false;
      const avisar = () => { C.U.uAviso.value = 0.5 + 0.5 * Math.sin(d.t * 26); };
      if (e.estado !== 'muere' && e.vida > 0) e.estado = d.est === 'entra' ? 'aparece' : 'persigue';
      if (e.estado === 'muere' && d.est !== 'muere' && d.est !== 'cenizas') { ir(d, 'muere'); rugir(1.4); J.fijado = null; for (const m of d.crias) if (!m.quitado) combate.danar(m, 99, 0, 0, 0, true); }
      if (J.muerto && !['muere', 'entra', 'duerme'].includes(d.est)) { ir(d, 'duerme'); e.vida = Math.min(e.vidaMax, e.vida + 12); d.alto = 0; for (const m of d.crias) if (!m.quitado) combate.quitar(m); }
      switch (d.est) {
        case 'entra': { // sale volando de la grieta y se posa
          const k = d.t / d.dura; O.alas = 1; O.vuela = k < 0.8 ? 1 : 0; O.aleteo = 1.5; O.boca = k > 0.86 ? 1 : 0; O.yaw = 0; O.baja = 0.2; e.g.scale.setScalar(lim(0.25 + k * 1.6, 0.25, 1)); d.alto = k < 0.45 ? suave(k / 0.45) * 8 - 2 : k < 0.85 ? 6 * (1 - suave((k - 0.45) / 0.4)) : 0;
          if (k > 0.85 && !d.rugio) { d.rugio = true; rugir(1.5); J.sacudon = 0.5; combate.particulas(16, 'humo', e.x, e.y + 0.5, e.z, 6); } if (k >= 1) { e.g.scale.setScalar(1); ir(d, 'mira'); } break; }
        case 'duerme': gira = 0; O.yaw = 0; O.agache = 0.8; O.baja = 1; if (!J.muerto && dist < 30 && d.t > 2.5) { ir(d, 'mira'); rugir(1.2); } break;
        case 'mira': { // se acerca y elige cómo atacar
          gira = 1.5; if (dist > 7.5) { anda = 3.1; O.vel = 1; } if (d.t > d.espera && Math.abs(rel) < 0.7 || d.t > d.espera + 2.2) {
            const f = e.vida / e.vidaMax; if ((d.vuelos === 0 && f <= 0.66) || (d.vuelos === 1 && f <= 0.33)) { d.vuelos++; d.piedras = 0; ir(d, 'despega'); rugir(1.3); combate.mensaje('¡Levanta vuelo! Tirale piedras con la honda', 2.6, '#ffd36b'); break; }
            const atras = Math.abs(rel) > 1.6; if (dist < 7.5 && (atras || Math.random() < 0.3)) ir(d, 'cola'); else if (dist < 6.4) ir(d, Math.random() < 0.68 ? 'garra' : 'fuego'); else if (dist < 17) ir(d, 'fuego'); else d.t = 0; }
          break; }
        case 'fuego': { const T0 = 1.1, T1 = T0 + 2.3; O.boca = d.t > T0 * 0.6 ? 1 : 0.25; O.agache = d.t < T0 ? 0.35 : 0; O.baja = lim(1.2 - (dist - 4) * 0.05, 0.75, 1.2); gira = d.t < T0 ? 1.6 : 0.55; C.U.uGarganta.value = Math.min(1.6, d.t * 1.5); O.yaw = 0;
          if (d.t < T0) { avisar(); ponerMarca(mAbanico, e.x + Math.sin(e.h) * 3.4, e.z + Math.cos(e.h) * 3.4, 12, e.h); }
          else if (d.t < T1) { C.boca.getWorldPosition(ojo); const n = (tactil ? 26 : 48) * dt + d.resto; d.resto = n % 1; for (let i = 0; i < Math.floor(n); i++) { const a = e.h + (Math.random() - 0.5) * 0.75, v = 11 + Math.random() * 5; chispa(ojo.x, ojo.y, ojo.z, Math.sin(a) * v, -ojo.y * 0 - 3.6 + Math.random(), Math.cos(a) * v, 0.95, 1.1); }
            if (!d.sono) { d.sono = true; rugir(0.9); } const alc = Math.min(15, 3.4 + (d.t - T0) * 22), qx = p.x - e.x - Math.sin(e.h) * 2.4, qz = p.z - e.z - Math.cos(e.h) * 2.4, dq = Math.hypot(qx, qz); if (dq < alc && Math.abs(ang(Math.atan2(qx, qz) - e.h)) < 0.42 && (d.tQuema -= dt) <= 0) { d.tQuema = 0.55; combate.recibir(2, ojo.x, ojo.z, null); }
            if ((d.tPiso -= dt) <= 0) { d.tPiso = 0.6; const l = 6 + Math.random() * 7, a = e.h + (Math.random() - 0.5) * 0.5; combate.zona('fuego', e.x + Math.sin(a) * l, e.z + Math.cos(a) * l, 1.3, 1.8); } }
          else { d.sono = false; descansar(d, 1.9); } break; }
        case 'garra': { const T0 = 0.72; gira = d.t < T0 ? 2.4 : 0; O.garra = d.t < T0 ? 1 : 0; O.agache = d.t < T0 ? 0.2 : 0.5; O.boca = 0.5; if (d.t < T0) { avisar(); ponerMarca(mPiso, e.x + Math.sin(e.h) * 4.2, e.z + Math.cos(e.h) * 4.2, 2.9); }
          else { if (d.t < T0 + 0.18) anda = 7; if (!d.pego && d.t > T0 + 0.1) { d.pego = true; J.sacudon = Math.max(J.sacudon, 0.3); son('golpe', 0.9); const x = e.x + Math.sin(e.h) * 3.8, z = e.z + Math.cos(e.h) * 3.8; combate.particulas(8, 'humo', x, e.y + 0.3, z, 4); if (Math.hypot(p.x - x, p.z - z) < 3 && p.y - e.y < 2.5) combate.recibir(3, e.x, e.z, e); } if (d.t > T0 + 0.5) descansar(d, 1.6); } break; }
        case 'cola': { const T0 = 0.85, T1 = T0 + 0.75; if (d.t < T0) { avisar(); O.colaY = 1.4; O.agache = 0.55; ponerMarca(mPiso, e.x, e.z, 8.4); d.h0 = e.h; } else if (d.t < T1) { const k = suave((d.t - T0) / 0.75), a = d.h0 - k * 6.283; O.colaY = -1.5; O.agache = 0.4; e.h = a; O.yaw = 0;
            if (!d.pego && dist < 8.3 && dist > 1.5 && p.y - M.alturaEn(p.x, p.z) < 0.85) { const cola = ang(a + Math.PI - hacia); if (Math.abs(cola) < 0.7) { d.pego = true; combate.recibir(2, e.x, e.z, null); J.sacudon = Math.max(J.sacudon, 0.25); } } if (Math.random() < dt * 30) combate.particulas(1, 'humo', e.x - Math.sin(a) * 6, e.y + 0.3, e.z - Math.cos(a) * 6, 2); }
          else descansar(d, 1.7); break; }
        case 'descansa': O.agache = d.cansado > 3 ? 0.9 : 0.45; O.baja = d.cansado > 3 ? 1.5 : 1.15; O.boca = 0.35 + Math.sin(d.t * 5) * 0.15; if (d.t > d.cansado) { ir(d, 'mira'); d.espera = 0.5 + Math.random() * 0.7; d.cansado = 0; } break;
        case 'despega': O.alas = 1; O.aleteo = 2; O.vuela = d.t > 0.6 ? 1 : 0; O.agache = d.t < 0.6 ? 0.8 : 0; d.alto = suave((d.t - 0.6) / 1.6) * 7.5; if (d.t > 0.6 && d.t < 0.6 + dt * 1.5) { combate.particulas(16, 'humo', e.x, e.y + 0.4, e.z, 7); J.sacudon = 0.3; } if (d.t > 2.4) { ir(d, 'vuela'); d.a = Math.atan2(e.x - K.x, e.z - K.z); d.tBola = 1; llamarCrias(e); } break;
        case 'vuela': { O.alas = 1; O.vuela = 1; O.aleteo = 0.4; O.baja = 1.1; d.a += dt * 0.32; const tx = K.x + Math.sin(d.a) * 12, tz = K.z + Math.cos(d.a) * 12; e.x += (tx - e.x) * Math.min(1, dt * 1.1); e.z += (tz - e.z) * Math.min(1, dt * 1.1); d.alto = 7.5 + Math.sin(d.t * 0.8) * 0.5; gira = 2.2; O.boca = d.tBola < 0.45 ? 1 : 0.1; if (d.tBola < 0.8) C.U.uGarganta.value = 1.2;
          if ((d.tBola -= dt) <= 0) { d.tBola = 1.9; d.nBola = (d.nBola || 0) + 1; const v = jugador.vel, k = d.nBola % 2 ? 0.7 : 0; tirarBola(p.x + v.x * k, p.z + v.z * k); if (d.vuelos > 1 && d.nBola % 2 === 0) { const a = Math.random() * 6.283; tirarBola(p.x + Math.cos(a) * 4, p.z + Math.sin(a) * 4); } }
          if (d.piedras >= 4) { ir(d, 'cae'); rugir(1.1); combate.mensaje('¡Le diste! ¡Se cae!', 2, '#9ee6ff'); } else if (d.t > 21) ir(d, 'baja'); break; }
        case 'cae': O.alas = 0.7; O.cae = 0.5; O.boca = 1; d.alto = Math.max(0, d.alto - dt * (4 + d.t * 14)); if (d.alto <= 0) { J.sacudon = 0.55; son('golpe', 1); combate.particulas(18, 'humo', e.x, e.y + 0.4, e.z, 7); descansar(d, 5.5); combate.mensaje('¡Ahora! ¡Pegale!', 1.8, '#ffd36b'); } break;
        case 'baja': { const k = d.t / 1.7; O.alas = 1; O.vuela = 1; O.aleteo = 2; d.alto = 7.5 * (1 - suave(k)); ponerMarca(mPiso, e.x, e.z, 7); if (k >= 1) { J.sacudon = 0.5; son('golpe', 1); combate.particulas(18, 'humo', e.x, e.y + 0.4, e.z, 8); if (dist < 7 && p.y - e.y < 0.9) combate.recibir(3, e.x, e.z, null); d.alto = 0; descansar(d, 3.2); } break; }
        case 'muere': O.cae = 1; O.boca = d.t < 1.6 ? 1 : 0.3; O.alas = d.t < 1 ? 0.8 : 0.45; O.yaw = 0; O.baja = 0.8; d.alto = Math.max(0, d.alto - dt * 9); C.U.uBrasa.value = Math.max(0.05, 1 - d.t * 0.28); if (d.t > 1.1 && !d.golpeo) { d.golpeo = true; J.sacudon = 0.5; son('golpe', 1); combate.particulas(18, 'humo', e.x, e.y + 0.5, e.z, 7); } if (d.t > 3 && !d.aviso) { d.aviso = true; if (api.alMorir) api.alMorir(e); } break;
        case 'cenizas': O.cae = 1; O.alas = 0.45; O.yaw = 0; O.baja = 0.8; C.U.uDis.value = Math.min(1.05, d.t * 0.36); if (Math.random() < dt * 16) chispa(e.x + (Math.random() - 0.5) * 5, e.y + Math.random() * 1.5, e.z + (Math.random() - 0.5) * 7, 0, 2, 0, 1.2, 0.5); if (d.t > 3.1) quitar(); break;
      }
      if (!E) return;
      if (gira) { const g = lim(rel, -gira * dt, gira * dt); e.h += g; }
      if (anda) { e.x += Math.sin(e.h) * anda * dt; e.z += Math.cos(e.h) * anda * dt; const r = Math.hypot(e.x - K.x, e.z - K.z); if (r > 13) { e.x = K.x + (e.x - K.x) / r * 13; e.z = K.z + (e.z - K.z) / r * 13; } }
      e.y = M.alturaEn(e.x, e.z); e.vueloActual = Math.max(0, d.alto); e.g.position.set(e.x, e.y + d.alto, e.z); e.g.rotation.y = e.h; posar(dt); e.g.updateMatrixWorld(true);
      // no se lo atraviesa: pecho y cadera
      if (d.alto < 1.2 && !['muere', 'cenizas', 'entra'].includes(d.est) && !J.muerto) for (const [a, r] of [[1.2, 2.1], [-1.3, 2.0]]) { const cx = e.x + Math.sin(e.h) * a, cz = e.z + Math.cos(e.h) * a, ox = p.x - cx, oz = p.z - cz, o = Math.hypot(ox, oz); if (o < r && o > 1e-3 && !jugador.montado) { p.x = cx + ox / o * r; p.z = cz + oz / o * r; } }
      e.barra.s.visible = !['muere', 'cenizas', 'entra'].includes(d.est) && !cine.activa; e.barra.s.position.set(e.x, e.y + d.alto + 5.7, e.z);
    }
    const ojo = new V3();
    function descansar(d, s) { ir(d, 'descansa'); d.cansado = s; d.pego = false; d.sono = false; }
    function llamarCrias(e) {
      const l = e.d.vuelos > 1 ? ['nightshade', 'esqueleto'] : ['esqueleto', 'parasito'], K = e.d.centro;
      l.forEach((tipo, i) => { const a = Math.atan2(p.x - K.x, p.z - K.z) + (i ? 1.3 : -1.3), x = K.x + Math.sin(a) * 14, z = K.z + Math.cos(a) * 14, m = combate.crearEnemigo(tipo, x, z, { zona: true, T: { detecta: 40 } }); HP.rajaduras.sacar([m], K.x + Math.sin(a) * 16, K.z + Math.cos(a) * 16, 0xff4a1c); e.d.crias.push(m); });
    }
    // ---------- aparecer y sacar ----------
    function salir(x, z, h, dura = 4.6) {
      quitar(); if (!C) { C = construir(); C.g.updateMatrixWorld(true); } C.U.uDis.value = 0; C.U.uBrasa.value = 1; C.U.uGarganta.value = 0; Object.assign(Q, { alas: 1, vuela: 1, cae: 0 });
      E = combate.crearEnemigo('dragon', x, z, { zona: true, cerebro, propio: C.g, T: { nombre: 'El Dragón de la Hondonada', alto: 4.2, vida: VIDA, dano: 3, radio: 2.5, vel: 3, detecta: 60, jefe: true, aguanta: true, gemas: 60, voz: 0.4, aviso: 1 } });
      E.nombre = 'El Dragón de la Hondonada'; E.h = h; E.barra.s.scale.set(3.4, 0.34, 1); E.d = { est: 'entra', t: 0, dura, alto: -2, centro: { x, z }, espera: 0.8, vuelos: 0, piedras: 0, crias: [], resto: 0, tQuema: 0, tPiso: 0, cansado: 0 };
      E.alGolpe = (dano) => { if (E && E.d.est === 'vuela') E.d.piedras++; void dano; };
      return E;
    }
    function quitar() { if (!E) return; const e = E; E = null; for (const m of e.d.crias) if (!m.quitado) combate.quitar(m); combate.quitar(e); mPiso.visible = mAbanico.visible = false; for (const b of bolas) { b.fin = true; b.m.visible = b.marca.visible = false; } }
    function actualizar(dt) { moverLlamas(dt); moverBolas(dt); }
    const api = { salir, quitar, actualizar, construir, alMorir: null, VIDA, cenizas() { if (E) ir(E.d, 'cenizas'); }, get e() { return E; }, get cuerpo() { return C; }, Q, O, posar };
    HP.dragon = api; return api;
  };
})();
