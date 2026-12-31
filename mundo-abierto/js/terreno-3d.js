// ============================================================
// Mundo abierto · terreno por baldosas
// ============================================================
// Alrededor del jugador se arman baldosas de 96 x 96 m con un punto cada 2 m
// (según la calidad). Se construyen de a una o dos por cuadro, empezando por las
// más cercanas, y las que quedan lejos se borran. Más allá, la malla de fondo
// (una sola, para todo el mundo) muestra las montañas y el horizonte; esa malla
// no se dibuja dentro del cuadrado que ya cubren las baldosas.
// Todas las baldosas usan la misma grilla y la misma función de altura que la
// física (HP.mundo.alturaEn), así que no hay escalones entre ellas.
(function () {
  const HP = window.HP = window.HP || {};
  const TAM = 96;

  HP.crearTerrenoMundo = function (escena, renderizador, Q) {
    const M = HP.mundo, ESP = M.ESP, SEG = Math.round(TAM / ESP), N = SEG + 1, R = Q.radioTerreno;
    const material = M.crearMaterialSuelo(renderizador, false);
    const matLejano = M.crearMaterialSuelo(renderizador, true);

    // malla de fondo
    const fondo = new THREE.Mesh(M.crearTerreno(Q.celdas), matLejano);
    fondo.receiveShadow = false; fondo.renderOrder = 2; // el suelo, después de árboles y casas: lo que tapan no se calcula
    escena.add(fondo);
    const recorte = matLejano.userData.recorte; // cuadrado donde el fondo no se dibuja

    // índices compartidos por todas las baldosas (misma diagonal que alturaEn)
    const idx = new Uint32Array(SEG * SEG * 6);
    let p = 0;
    for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) {
      const a = j * N + i, b = a + 1, c = a + N, d = c + 1;
      idx[p++] = a; idx[p++] = c; idx[p++] = b; idx[p++] = c; idx[p++] = d; idx[p++] = b;
    }
    const indices = new THREE.BufferAttribute(idx, 1);

    // el borde de cada manzana (lo tapan la vereda y el cordón): el terreno baja ahí, así el pasto no asoma sobre el asfalto
    const enCordon = (x, z) => { for (const m of M.PUEBLO.manzanas) if (x > m[0] - 1.9 && x < m[2] + 1.9 && z > m[1] - 1.9 && z < m[3] + 1.9) return Math.min(x - m[0], m[2] - x, z - m[1], m[3] - z) < 0.6; return false; };
    const baldosas = new Map(); // "i,j" → malla
    function construir(ti, tj) {
      // alturas con un borde extra de un punto, para calcular las normales sin cortes entre baldosas
      const NB = N + 2, H = new Float32Array(NB * NB);
      const x0 = ti * TAM, z0 = tj * TAM;
      for (let j = 0; j < NB; j++) for (let i = 0; i < NB; i++) H[j * NB + i] = M.alturaAnalitica(x0 + (i - 1) * ESP, z0 + (j - 1) * ESP);
      const pos = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3);
      let yMin = Infinity, yMax = -Infinity;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const k = j * N + i, h = H[(j + 1) * NB + i + 1];
        pos[k * 3] = x0 + i * ESP; pos[k * 3 + 1] = h - (enCordon(x0 + i * ESP, z0 + j * ESP) ? 0.3 : 0); pos[k * 3 + 2] = z0 + j * ESP;
        const hx = H[(j + 1) * NB + i + 2] - H[(j + 1) * NB + i], hz = H[(j + 2) * NB + i + 1] - H[j * NB + i + 1];
        const nx = -hx, ny = 2 * ESP, nz = -hz, l = Math.hypot(nx, ny, nz);
        nor[k * 3] = nx / l; nor[k * 3 + 1] = ny / l; nor[k * 3 + 2] = nz / l;
        if (h < yMin) yMin = h; if (h > yMax) yMax = h;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setIndex(indices);
      g.boundingBox = new THREE.Box3(new THREE.Vector3(x0, yMin, z0), new THREE.Vector3(x0 + TAM, yMax, z0 + TAM));
      g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
      const m = new THREE.Mesh(g, material);
      m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = 1;
      escena.add(m);
      baldosas.set(ti + ',' + tj, m);
    }
    function borrar(k) { const m = baldosas.get(k); escena.remove(m); m.geometry.dispose(); baldosas.delete(k); }

    let centro = null, cola = [];
    function actualizar(pos, porCuadro = 1) {
      const ci = Math.floor(pos.x / TAM), cj = Math.floor(pos.z / TAM);
      if (!centro || centro.i !== ci || centro.j !== cj) {
        centro = { i: ci, j: cj };
        cola = [];
        for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R; i++) if (!baldosas.has(i + ',' + j)) cola.push([i, j]);
        cola.sort((a, b) => Math.hypot(a[0] - ci, a[1] - cj) - Math.hypot(b[0] - ci, b[1] - cj));
      }
      for (let n = 0; n < porCuadro && cola.length; n++) { const [i, j] = cola.shift(); construir(i, j); }
      if (!cola.length) {
        // listo el cuadrado nuevo: se borran las que quedaron afuera y se mueve el recorte del fondo
        for (const k of [...baldosas.keys()]) {
          const [i, j] = k.split(',').map(Number);
          if (Math.abs(i - ci) > R || Math.abs(j - cj) > R) borrar(k);
        }
        recorte.set((ci + 0.5) * TAM, (cj + 0.5) * TAM, (R + 0.5) * TAM - 0.5, 1);
      }
    }
    return { actualizar, fondo, baldosas, material, get pendientes() { return cola.length; } };
  };
})();
