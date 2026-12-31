// ============================================================
// Mundo abierto · detalle de árboles, arbustos y piedras según la distancia
// ============================================================
// Cada planta cambia sola y de a poco (antes cambiaba de golpe un cuadrado entero de 44 m):
//   modelo completo → modelo liviano → foto (solo los árboles) o nada (arbustos y piedras).
// En la franja del cambio se dibujan los dos, cada uno con los puntos que le faltan al otro (un punteado fino),
// así nunca hay un salto. Todo lo que comparte modelo y material es un solo dibujo, solo con lo que ve la cámara.
(function () {
  const HP = window.HP = window.HP || {};
  // desde dónde se miden las distancias (la cámara). Cada planta corre su franja un poco: si no, se vería un anillo
  const centro = { value: new THREE.Vector3() };
  const GLSL_DIST = `float distLod(vec2 p){ return distance(p, uLodC.xz) * (0.92 + 0.16 * fract(p.x * 0.37 + p.y * 0.71)); }`;
  const distancia = (x, z, c) => { const f = x * 0.37 + z * 0.71; return Math.hypot(x - c.x, z - c.z) * (0.92 + 0.16 * (f - Math.floor(f))); };
  const GLSL_PUNTO = `fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))))`;

  // uLod: dónde empieza a aparecer, en cuántos metros, dónde ya no está, en cuántos metros se va
  THREE.ShaderChunk.clipping_planes_pars_vertex += `
#ifdef HP_LOD
  uniform vec4 uLod; uniform vec3 uLodC; varying vec2 vLod; ${GLSL_DIST}
#endif`;
  THREE.ShaderChunk.clipping_planes_vertex += `
#ifdef HP_LOD
  vLod = vec2(1.0);
  #ifdef USE_INSTANCING
    { float dL = distLod(instanceMatrix[3].xz); vLod = vec2(clamp((dL - uLod.x) / uLod.y, 0.0, 1.0), clamp((uLod.z - dL) / uLod.w, 0.0, 1.0)); }
  #endif
#endif`;
  THREE.ShaderChunk.clipping_planes_pars_fragment += `
#ifdef HP_LOD
  varying vec2 vLod;
#endif`;
  THREE.ShaderChunk.clipping_planes_fragment = `
#ifdef HP_LOD
  { float nL = ${GLSL_PUNTO}; if (nL >= vLod.y || nL < 1.0 - vLod.x) discard; }
#endif
` + THREE.ShaderChunk.clipping_planes_fragment;
  // la sombra del sol cubre un cuadrado alrededor de Nico: en el borde se pierde de a poco en vez de cortarse
  THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('return shadow;', `{ vec2 bS = abs(shadowCoord.xy - 0.5) * 2.0; shadow = mix(shadow, 1.0, smoothstep(0.78, 0.99, max(bS.x, bS.y))); }
		return shadow;`);

  function conDetalle(m, uLod) {
    const u = m.userData; m.userData = {}; const c = m.clone(); m.userData = u; c.userData = u;
    const antes = m.onBeforeCompile, clave = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey : () => antes.toString();
    c.defines = Object.assign({}, m.defines, { HP_LOD: '' });
    c.onBeforeCompile = (sh, r) => { antes.call(c, sh, r); sh.uniforms.uLod = uLod; sh.uniforms.uLodC = centro; };
    c.customProgramCacheKey = () => clave.call(m) + '|detalle'; return c;
  }

  // ---------- modelo liviano: junta de a poco los puntos que menos cambian la forma ----------
  HP.aliviar = function (geo, meta) {
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, ix = geo.index ? geo.index.array : Uint32Array.from({ length: p.count }, (_, i) => i);
    if (ix.length / 3 <= meta) return geo;
    const ids = new Map(), id = new Int32Array(p.count), X = [], copias = [];
    for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(4) + ',' + p.getY(i).toFixed(4) + ',' + p.getZ(i).toFixed(4); let v = ids.get(k); if (v === undefined) { v = X.length; ids.set(k, v); X.push([p.getX(i), p.getY(i), p.getZ(i)]); copias.push([]); } id[i] = v; copias[v].push(i); }
    let tri = []; for (let t = 0; t < ix.length; t += 3) { const o = [ix[t], ix[t + 1], ix[t + 2]], a = o.map((i) => id[i]); if (a[0] !== a[1] && a[1] !== a[2] && a[0] !== a[2]) tri.push({ a, o }); }
    const Q = X.map(() => new Float64Array(10)), nv = X.length;
    const cruz = (A, B, C) => { const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
    const plano = (v, N, d, w) => { const q = Q[v], [a, b, c] = N; q[0] += a * a * w; q[1] += a * b * w; q[2] += a * c * w; q[3] += a * d * w; q[4] += b * b * w; q[5] += b * c * w; q[6] += b * d * w; q[7] += c * c * w; q[8] += c * d * w; q[9] += d * d * w; };
    const punto = (A, B) => A[0] * B[0] + A[1] * B[1] + A[2] * B[2];
    const lados = () => { const m = new Map(); for (const t of tri) for (let i = 0; i < 3; i++) { const u = t.a[i], v = t.a[(i + 1) % 3], k = Math.min(u, v) * nv + Math.max(u, v), e = m.get(k); if (e) e.n++; else m.set(k, { u, v, n: 1, t }); } return m; };
    for (const t of tri) { const N = cruz(X[t.a[0]], X[t.a[1]], X[t.a[2]]), l = Math.hypot(...N) || 1e-9, U = N.map((k) => k / l); t.N = U; for (const v of t.a) plano(v, U, -punto(U, X[t.a[0]]), l); }
    for (const e of lados().values()) if (e.n === 1) { const A = X[e.u], B = X[e.v], D = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], N = cruz([0, 0, 0], D, e.t.N), l = Math.hypot(...N) || 1e-9, U = N.map((k) => k / l), w = punto(D, D) * 12; plano(e.u, U, -punto(U, A), w); plano(e.v, U, -punto(U, A), w); }
    const costo = (u, v) => { const [x, y, z] = X[v], e = (q) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9]; return Math.max(0, e(Q[u])) + Math.max(0, e(Q[v])) + 1e-6 * ((X[u][0] - x) ** 2 + (X[u][1] - y) ** 2 + (X[u][2] - z) ** 2); };
    // la copia del punto v con la textura más parecida a la de "viejo"
    const parecida = (v, viejo) => { let mejor = copias[v][0], dm = Infinity; for (const c of copias[v]) { const d = Math.hypot(uv.getX(c) - uv.getX(viejo), uv.getY(c) - uv.getY(viejo)) - (n.getX(c) * n.getX(viejo) + n.getY(c) * n.getY(viejo) + n.getZ(c) * n.getZ(viejo)) * 0.05; if (d < dm) { dm = d; mejor = c; } } return mejor; };
    let cuida = true;
    for (let vuelta = 0; vuelta < 60 && tri.length > meta; vuelta++) {
      const de = X.map(() => []), borde = new Uint8Array(nv), L = lados(), ops = []; for (const t of tri) for (const v of t.a) de[v].push(t);
      const usadas = new Set(); for (const t of tri) for (const o of t.o) usadas.add(o);
      for (const e of L.values()) if (e.n === 1) borde[e.u] = borde[e.v] = 1;
      for (const e of L.values()) for (const [u, v] of [[e.u, e.v], [e.v, e.u]]) if (!borde[u] || e.n === 1) ops.push([costo(u, v), u, v]);
      ops.sort((a, b) => a[0] - b[0]);
      const tocado = new Uint8Array(nv); let quedan = tri.length, hubo = false; const tope = Math.max(meta, tri.length * 0.8);
      for (const [, u, v] of ops) {
        if (quedan <= tope) break; if (tocado[u] || tocado[v]) continue;
        // (ni se estira el dibujo de la corteza: el punto nuevo tiene que caer cerca en la textura)
        let mal = false; if (cuida) for (const c of copias[u]) if (usadas.has(c)) { const j = parecida(v, c); if (Math.hypot(uv.getX(j) - uv.getX(c), uv.getY(j) - uv.getY(c)) > 0.12) { mal = true; break; } } if (mal) continue;
        for (const t of de[u]) if (!t.a.includes(v)) { const B = t.a.map((k) => X[k === u ? v : k]), N = cruz(...B), V = cruz(...t.a.map((k) => X[k])); if (punto(N, V) <= 0.2 * Math.hypot(...N) * Math.hypot(...V)) { mal = true; break; } } if (mal) continue;
        for (const t of de[u]) for (const k of t.a) tocado[k] = 1; for (const t of de[v]) for (const k of t.a) tocado[k] = 1;
        for (const t of de[u]) {
          if (t.a.includes(v)) { t.fuera = true; quedan--; continue; }
          const i = t.a.indexOf(u); t.o[i] = parecida(v, t.o[i]); t.a[i] = v;
        }
        for (let k = 0; k < 10; k++) Q[v][k] += Q[u][k]; hubo = true;
      }
      tri = tri.filter((t) => !t.fuera); if (!hubo) { if (!cuida) break; cuida = false; }
    }
    const usado = new Map(), nIx = [], P = [], N = [], T = [];
    for (const t of tri) for (const o of t.o) { let k = usado.get(o); if (k === undefined) { k = usado.size; usado.set(o, k); P.push(p.getX(o), p.getY(o), p.getZ(o)); N.push(n.getX(o), n.getY(o), n.getZ(o)); T.push(uv.getX(o), uv.getY(o)); } nIx.push(k); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(nIx); return g;
  };

  // ---------- fotos de los árboles ----------
  // Dos fotos por árbol y por lado: el color, sin luz, y hacia dónde mira cada hoja. Así el sol, el atardecer y la noche
  // lo iluminan igual que al árbol de cerca. Se mezclan los dos lados más parecidos a cómo lo ves.
  function crearFotos(escena, renderizador, plantillas, arboles, uLod) {
    const tipos = [...new Set(arboles.map((p) => p.tipo))], VISTAS = HP.esTactil ? 4 : 8, PX = HP.esTactil ? 128 : HP.calidad.ultra ? 384 : 192, FILAS = Math.max(1, tipos.length);
    const lienzo = (color) => { const rt = new THREE.WebGLRenderTarget(VISTAS * PX, FILAS * PX, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }); if (color) rt.texture.encoding = THREE.sRGBEncoding; rt.texture.anisotropy = HP.calidad.ultra ? 8 : 2; return rt; };
    const rtC = lienzo(true), rtN = lienzo(false), esc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, 0, -60, 60), fichas = {};
    const antes = { rt: renderizador.getRenderTarget(), tono: renderizador.toneMapping, color: renderizador.getClearColor(new THREE.Color()).clone(), alfa: renderizador.getClearAlpha(), auto: renderizador.autoClear, sombra: renderizador.shadowMap.autoUpdate };
    renderizador.toneMapping = THREE.NoToneMapping; renderizador.shadowMap.autoUpdate = false; renderizador.autoClear = false;
    for (const [rt, c] of [[rtC, 0], [rtN, 0]]) { renderizador.setRenderTarget(rt); renderizador.setClearColor(c, 0); renderizador.clear(); }
    tipos.forEach((tipo, fila) => {
      const P = plantillas[tipo], g = new THREE.Group(), v = new THREE.Vector3(), piezas = []; let radio = 0, y0 = Infinity, y1 = -Infinity;
      for (const pt of P.partes) {
        const hoja = pt.mat.alphaTest > 0, lado = hoja ? THREE.DoubleSide : THREE.FrontSide, corte = pt.mat.alphaTest || 0;
        const hacer = (color) => new THREE.ShaderMaterial({ side: lado, uniforms: { m: { value: pt.mat.map }, t: { value: pt.mat.alphaMap || pt.mat.map }, k: { value: corte }, g: { value: pt.mat.alphaMap ? 1 : 0 }, c: { value: pt.mat.color } },
          vertexShader: 'varying vec3 vN; varying vec2 vU; void main(){ vN = mat3(modelViewMatrix) * normal; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: `uniform sampler2D m, t; uniform float k, g; uniform vec3 c; varying vec3 vN; varying vec2 vU;
            void main(){ if (k > 0.0) { vec4 q = texture2D(t, vU); if (mix(q.a, q.g, g) < k) discard; } gl_FragColor = vec4(${color ? 'pow(pow(texture2D(m, vU).rgb, vec3(2.2)) * c, vec3(1.0 / 2.2))' : 'normalize(vN) * 0.5 + 0.5'}, 1.0); }` });
        const mC = hacer(true), mN = hacer(false);
        const o = new THREE.Mesh(pt.geo, mC); o.matrixAutoUpdate = false; o.matrix.copy(pt.local); g.add(o); piezas.push({ o, mC, mN });
        const q = pt.geo.attributes.position; for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix4(pt.local); radio = Math.max(radio, Math.hypot(v.x, v.z)); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      }
      esc.add(g); const al = (y1 - y0) * 1.02;
      cam.left = -radio; cam.right = radio; cam.bottom = y0; cam.top = y0 + al; cam.updateProjectionMatrix();
      for (const rt of [rtC, rtN]) {
        for (const z of piezas) z.o.material = rt === rtC ? z.mC : z.mN;
        for (let k = 0; k < VISTAS; k++) { g.rotation.y = -k / VISTAS * Math.PI * 2; rt.viewport.set(k * PX + 2, fila * PX + 2, PX - 4, PX - 4); renderizador.setRenderTarget(rt); renderizador.render(esc, cam); }
      }
      esc.remove(g); for (const z of piezas) { z.mC.dispose(); z.mN.dispose(); }
      fichas[tipo] = { fila, an: radio * 2, al, y0: y0 - P.base };
    });
    for (const rt of [rtC, rtN]) rt.viewport.set(0, 0, VISTAS * PX, FILAS * PX);
    renderizador.setRenderTarget(antes.rt); renderizador.toneMapping = antes.tono; renderizador.setClearColor(antes.color, antes.alfa); renderizador.autoClear = antes.auto; renderizador.shadowMap.autoUpdate = antes.sombra;

    const geo = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1); base.translate(0, 0.5, 0);
    geo.index = base.index; for (const k of ['position', 'normal', 'uv']) geo.setAttribute(k, base.attributes[k]);
    const aPos = new Float32Array(arboles.length * 4), aFicha = new Float32Array(arboles.length * 4);
    arboles.forEach((p, i) => { const f = fichas[p.tipo]; aPos.set([p.x, p.y - 0.05 + f.y0 * p.esc, p.z, p.giro], i * 4); aFicha.set([f.an * p.esc, f.al * p.esc, f.fila, 0], i * 4); });
    geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(aPos, 4)); geo.setAttribute('aFicha', new THREE.InstancedBufferAttribute(aFicha, 4)); geo.instanceCount = arboles.length;
    const mat = new THREE.MeshStandardMaterial({ name: 'foto-arbol', map: rtC.texture, alphaTest: 0.5, roughness: 1, metalness: 0, envMapIntensity: 0.8, color: 0xd6dccb }); // (sin sombra propia: un poco más oscuros que los de cerca)
    HP.dosCaras(mat, 0.25); const anterior = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      anterior(sh, r); Object.assign(sh.uniforms, { uLod, uLodC: centro, tNorm: { value: rtN.texture } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
          attribute vec4 aPos, aFicha; uniform vec4 uLod; uniform vec3 uLodC; varying float vSale, vMez; varying vec2 vMira, vUb; ${GLSL_DIST}`)
        .replace('#include <uv_vertex>', `
          vec2 mira = normalize(cameraPosition.xz - aPos.xz + 1e-3); vec3 lat = vec3(mira.y, 0.0, -mira.x); vMira = mira;
          float vis = mod((atan(mira.x, mira.y) - aPos.w) / 6.2831853 * ${VISTAS.toFixed(1)}, ${VISTAS.toFixed(1)}), v0 = floor(vis); vMez = smoothstep(0.25, 0.75, vis - v0);
          vec2 celda = uv * ${((PX - 4) / PX).toFixed(5)} + ${(2 / PX).toFixed(5)}, tam = vec2(${VISTAS.toFixed(1)}, ${FILAS.toFixed(1)});
          vUv = (vec2(mod(v0, tam.x), aFicha.z) + celda) / tam; vUb = (vec2(mod(v0 + 1.0, tam.x), aFicha.z) + celda) / tam;
          vSale = clamp((uLod.z - distLod(aPos.xz)) / uLod.w, 0.0, 1.0);`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(mira.x, 0.0, mira.y);')
        .replace('#include <begin_vertex>', 'vec3 transformed = aPos.xyz + lat * position.x * aFicha.x + vec3(0.0, position.y * aFicha.y, 0.0); if (vSale >= 1.0) transformed = vec3(0.0, -9999.0, 0.0);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSale, vMez; varying vec2 vMira, vUb; uniform sampler2D tNorm;')
        .replace('#include <map_fragment>', `
          if (${GLSL_PUNTO} < vSale) discard;
          vec4 cA = texture2D(map, vUv), cB = texture2D(map, vUb); float aA = cA.a * (1.0 - vMez), aB = cB.a * vMez;
          diffuseColor.a = min(1.0, (aA + aB) * 1.45);
          diffuseColor.rgb *= mapTexelToLinear(vec4((cA.rgb * (1.0 - vMez) + cB.rgb * vMez) / max(aA + aB, 0.004), 1.0)).rgb; // (el borde sin el negro del fondo)`)
        .replace('#include <normal_fragment_maps>', `
          { vec3 nF = (texture2D(tNorm, vUv).rgb * (1.0 - vMez) + texture2D(tNorm, vUb).rgb * vMez) / max(aA + aB, 0.004) * 2.0 - 1.0;
            normal = normalize(mat3(viewMatrix) * (vec3(vMira.y, 0.0, -vMira.x) * nF.x + vec3(0.0, nF.y, 0.0) + vec3(vMira.x, 0.0, vMira.y) * nF.z)); }`);
    };
    mat.customProgramCacheKey = () => 'foto-arbol-' + VISTAS + '-' + FILAS;
    const malla = new THREE.Mesh(geo, mat); malla.frustumCulled = false; escena.add(malla); return malla;
  }

  // ---------- reparto ----------
  // fino: hasta dónde va el modelo completo; lejos: hasta dónde hay modelo; sombra: hasta dónde da sombra
  const CAPAS = {
    alta: { arbol: { fino: 21, lejos: 78, banda: 14, sombra: 46 }, cactus: { fino: 150, lejos: 150, banda: 30, sombra: 30 }, roca: { fino: 26, lejos: 115, banda: 18, sombra: 32 }, arbusto: { fino: 12, lejos: 60, banda: 14, sombra: 14 }, pasto: { fino: 40, lejos: 40, banda: 12, sombra: 0 } },
    media: { arbol: { fino: 15, lejos: 58, banda: 12, sombra: 40 }, cactus: { fino: 110, lejos: 110, banda: 20, sombra: 0 }, roca: { fino: 18, lejos: 90, banda: 14, sombra: 18 }, arbusto: { fino: 8, lejos: 42, banda: 10, sombra: 0 }, pasto: { fino: 28, lejos: 28, banda: 8, sombra: 0 } },
    baja: { arbol: { fino: 10, lejos: 42, banda: 10, sombra: 20 }, cactus: { fino: 80, lejos: 80, banda: 15, sombra: 0 }, roca: { fino: 12, lejos: 70, banda: 12, sombra: 0 }, arbusto: { fino: 5, lejos: 26, banda: 7, sombra: 0 }, pasto: { fino: 17, lejos: 17, banda: 5, sombra: 0 } },
  };

  HP.crearDetalle = function (escena, renderizador, { lista, plantillas, calidad, matriz }) {
    if (calidad.ultra) { CAPAS.alta.arbol = { fino: 32, lejos: 105, banda: 18, sombra: 66 }; CAPAS.alta.roca = { fino: 36, lejos: 130, banda: 20, sombra: 45 }; CAPAS.alta.arbusto = { fino: 18, lejos: 75, banda: 16, sombra: 24 }; CAPAS.alta.pasto = { fino: 52, lejos: 52, banda: 14, sombra: 0 }; }
    const C = CAPAS[calidad.nombre] || CAPAS.media, grupos = new Map(), livianas = new Map(), PEGADO = 19;
    const U = {}; for (const [k, c] of Object.entries(C)) { const b = Math.min(6, c.fino * 0.4); U[k] = { bf: b, fina: { value: new THREE.Vector4(-9, 1, c.fino, b) }, media: { value: new THREE.Vector4(c.fino - b, b, c.lejos, c.banda) }, unica: { value: new THREE.Vector4(-9, 1, c.lejos, c.banda) } }; }
    const liviana = (g) => { if (!livianas.has(g)) { const t = (g.index ? g.index.count : g.attributes.position.count) / 3; livianas.set(g, t > 500 && g.attributes.uv ? HP.aliviar(g, Math.max(180, Math.round(t * 0.3))) : g); } return livianas.get(g); };
    const nada = { [THREE.FrontSide]: new THREE.MeshBasicMaterial({ side: THREE.FrontSide }), [THREE.DoubleSide]: new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }) };
    const mL = new THREE.Matrix4();
    for (const p of lista) {
      const capa = p.capa === 'arbol' && /Cactus/.test(p.tipo) ? 'cactus' : p.capa, P = plantillas[p.tipo], m = matriz(p).clone(), alto = P.alto * p.esc;
      for (const pt of P.partes) {
        const k = capa + pt.geo.uuid + pt.mat.uuid; let g = grupos.get(k); if (!g) grupos.set(k, g = { capa, pt, items: [] });
        g.items.push({ x: p.x, z: p.z, cy: p.y + alto / 2, r: Math.max(alto, P.ancho * p.esc) * 0.62 + 0.3, m: new Float32Array(mL.multiplyMatrices(m, pt.local).elements), d: 0 });
      }
    }
    function malla(geo, mat, g, orden) {
      const im = new THREE.InstancedMesh(geo, mat, g.items.length); im.count = 0; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.receiveShadow = g.capa !== 'pasto'; im.renderOrder = orden; escena.add(im); im.arr = im.instanceMatrix.array; return im;
    }
    for (const g of grupos.values()) {
      const c = C[g.capa], u = U[g.capa], { geo, mat, velada } = g.pt, li = liviana(geo); g.dos = li !== geo && c.fino < c.lejos;
      const uF = g.dos ? u.fina : u.unica;
      g.fina = malla(geo, conDetalle(mat, uF), g, 0); g.cerca = velada && velada !== mat ? malla(geo, conDetalle(velada, uF), g, -1) : null; // lo pegado a la cámara se puede ver a través (camara-3d.js)
      g.media = g.dos ? malla(li, conDetalle(mat, u.media), g, 0) : null;
      if (c.sombra) { // la sombra la da el modelo liviano, aunque el árbol quede fuera de la vista; en la imagen no se dibuja
        const s = g.sombra = malla(li, nada[mat.side] || nada[THREE.FrontSide], g, 5); s.castShadow = true; s.receiveShadow = false; if (mat.userData.sombra) s.customDepthMaterial = mat.userData.sombra;
        let n = 0; s.onBeforeRender = () => { n = s.count; s.count = 0; }; s.onAfterRender = () => { s.count = n; };
      }
      g.cand = [];
    }
    const conFoto = lista.filter((p) => p.capa === 'arbol' && !/Cactus/.test(p.tipo)), fotos = crearFotos(escena, renderizador, plantillas, conFoto, U.arbol.media);
    const subir = (im, n) => { im.count = n; im.visible = n > 0; if (n) { im.instanceMatrix.updateRange.offset = 0; im.instanceMatrix.updateRange.count = n * 16; im.instanceMatrix.needsUpdate = true; } };
    let ux = Infinity, uz = Infinity, kv = 1;
    const api = {
      capas: C, grupos, fotos, k: 1, // k: el gobernador de calidad acerca los cambios (streaming.escalar)
      actualizar(fr, c) {
        centro.value.copy(c); const k = Math.max(0.55, api.k);
        if (k !== kv) { kv = k; ux = Infinity; for (const [n, q] of Object.entries(C)) { const u = U[n]; u.fina.value.z = q.fino * k; u.media.value.set(q.fino * k - u.bf, u.bf, q.lejos * k, q.banda); u.unica.value.z = q.lejos * k; } }
        if (Math.hypot(c.x - ux, c.z - uz) > 3) { // los que pueden verse, del más cercano al más lejano (así no se pinta de más lo tapado)
          ux = c.x; uz = c.z;
          for (const g of grupos.values()) {
            const q = C[g.capa], R = q.lejos * k * 1.09 + 4; g.cand.length = 0;
            for (const o of g.items) { const dx = o.x - ux, dz = o.z - uz, d = dx * dx + dz * dz; if (d < R * R) { o.d = d; g.cand.push(o); } }
            g.cand.sort((a, b) => a.d - b.d);
            if (g.sombra) { let n = 0; const S = q.sombra * q.sombra; for (const o of g.cand) { if (o.d > S) break; g.sombra.arr.set(o.m, n++ * 16); } subir(g.sombra, n); }
          }
        }
        const pl = fr.planes;
        for (const g of grupos.values()) {
          const q = C[g.capa], lejos = q.lejos * k, fino = g.dos ? q.fino * k : lejos, ini = g.dos ? fino - U[g.capa].bf : Infinity; let a = 0, b = 0, d = 0;
          for (const o of g.cand) {
            const dl = distancia(o.x, o.z, c); if (dl >= lejos) continue;
            let ve = true; for (let i = 0; i < 6; i++) { const N = pl[i].normal; if (N.x * o.x + N.y * o.cy + N.z * o.z + pl[i].constant < -o.r) { ve = false; break; } } if (!ve) continue;
            if (dl < fino) { if (g.cerca && dl < PEGADO) g.cerca.arr.set(o.m, a++ * 16); else g.fina.arr.set(o.m, b++ * 16); }
            if (dl > ini) g.media.arr.set(o.m, d++ * 16);
          }
          if (g.cerca) subir(g.cerca, a); subir(g.fina, b); if (g.media) subir(g.media, d);
        }
      },
    };
    return api;
  };
})();
