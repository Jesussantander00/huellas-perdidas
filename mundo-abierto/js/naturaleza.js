// ============================================================
// Mundo abierto · naturaleza: pasto tupido, piedra con grano, copas suaves y árboles lejanos
// ============================================================
// Lo que hace que el paisaje se vea natural sin bajar nada de internet:
// · pasto: miles de matas alrededor del jugador (se arman por cuadraditos a medida que camina),
//   del mismo color que el suelo y movidas por el viento.
// · piedra: a rocas, columnas y piedras que flotan se les pinta grano, vetas, relieve y musgo
//   según hacia dónde mira cada cara (así no se estira y no parecen de plástico).
// · copas: las hojas reciben la luz como una copa redonda, no como cartones sueltos.
// · árboles lejanos: una "foto" de cada árbol, sacada al empezar, en vez de conos.
(function () {
  const HP = (window.HP = window.HP || {});
  const tiempo = { value: 0 }, pie = { value: new THREE.Vector3() };
  let texPiedra = null;

  // ---------- piedra ----------
  // tono: color de la piedra; musgo: 0..1 en las caras que miran arriba; grano: cuántas veces se repite por metro
  HP.vestirPiedra = function (m, { tono = 0x8b8579, musgo = 0, grano = 0.34, relieve = 1, movil = 0 } = {}) {
    if (!texPiedra) { texPiedra = new THREE.TextureLoader().load('../texturas-polyhaven/juego/' + 'concrete_floor_02_diff.jpg'); texPiedra.wrapS = texPiedra.wrapT = THREE.RepeatWrapping; texPiedra.anisotropy = 4; }
    const U = { tPiedra: { value: texPiedra }, tRuido: { value: HP.texRuido() }, uTono: { value: new THREE.Color(tono).convertSRGBToLinear() }, uMusgo: { value: musgo }, uGrano: { value: grano }, uRelieve: { value: relieve }, uMovil: { value: movil } }; // movil: el dibujo viaja con la piedra (bloques que se mueven)
    m.map = null; m.color.set(0xffffff); m.roughness = 0.93; m.metalness = 0; m.envMapIntensity = 1.9; m.vertexColors = false; m.normalMap = null;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPm, vNm; uniform float uMovil;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { vec4 q = vec4(transformed, 1.0); vec3 nq = objectNormal;
            #ifdef USE_INSTANCING
              q = instanceMatrix * q; nq = mat3(instanceMatrix) * nq;
            #endif
            vPm = (modelMatrix * vec4(q.xyz, 1.0 - uMovil)).xyz; vNm = mat3(modelMatrix) * nq; }`);
      sh.fragmentShader = HP.sinReflejo(sh.fragmentShader).replace('#include <common>', `#include <common>
          varying vec3 vPm, vNm; uniform sampler2D tPiedra; uniform vec3 uTono; uniform float uMusgo, uGrano, uRelieve; float altoP; ${HP.GLSL_RUIDO.replace('ruidoS', 'nN')}
          float granoP(vec2 u){ return dot(texture2D(tPiedra, u).rgb, vec3(0.333)); }`)
        .replace('#include <map_fragment>', `
          vec3 nM = normalize(vNm);
          #ifdef FLAT_SHADED
            nM = normalize(cross(dFdx(vPm), dFdy(vPm)));
          #endif
          vec3 pesoP = pow(abs(nM), vec3(5.0)); pesoP /= pesoP.x + pesoP.y + pesoP.z;
          vec3 qP = vPm * uGrano;
          float fino = granoP(qP.zy) * pesoP.x + granoP(qP.xz) * pesoP.y + granoP(qP.xy) * pesoP.z;
          float grueso = granoP(qP.zy * 0.23 + 0.3) * pesoP.x + granoP(qP.xz * 0.23 + 0.3) * pesoP.y + granoP(qP.xy * 0.23 + 0.3) * pesoP.z;
          vec2 lado = vec2(vPm.x + vPm.z * 0.8, vPm.y);
          float veta = nN(lado * vec2(0.35, 2.6) + nN(lado * 0.8) * 1.5);                       // capas de la piedra
          float fisura = smoothstep(0.03, 0.0, abs(nN(lado * vec2(0.55, 0.3) + nN(lado * 3.1) * 0.35 + grueso * 0.8) - 0.5)) * (1.0 - pesoP.y) * smoothstep(0.45, 0.7, nN(lado * 0.4 + 7.0)) * 0.7;
          altoP = fino * 0.75 + grueso * 0.5 + veta * 0.22 - fisura * 0.3;
          vec3 colP = uTono * (0.35 + fino * 0.85) * (0.6 + grueso * 0.75) * (0.8 + 0.36 * veta) * (1.0 - 0.6 * fisura) * 1.25;
          colP = mix(colP, colP * vec3(1.12, 0.98, 0.8), nN(vPm.xz * 0.5 + vPm.y) * 0.6);          // manchas de óxido
          float mus = uMusgo * smoothstep(0.35, 0.8, nM.y + (nN(vPm.xz * 1.3) - 0.5) * 0.7 + (fino - 0.5) * 0.5);
          colP = mix(colP, vec3(0.05, 0.075, 0.02) * (0.5 + fino), mus);
          diffuseColor.rgb *= colP;`)
        // relieve sacado del mismo grano (no hace falta otra textura); a lo lejos se apaga solo
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float ax = dFdx(altoP), ay = dFdy(altoP);
            vec3 ra = cross(dpy, normal), rb = cross(normal, dpx); float det = dot(dpx, ra);
            float cerca = uRelieve * 0.09 * smoothstep(60.0, 12.0, length(vViewPosition));
            normal = normalize(abs(det) * normal - sign(det) * (ax * ra + ay * rb) * cerca); }`);
    };
    m.customProgramCacheKey = () => 'piedra-1' + (m.flatShading ? 'f' : '');
    m.needsUpdate = true; return m;
  };

  // ---------- copas ----------
  // las normales de las hojas pasan a mirar hacia afuera de la copa: la luz la recorre como un volumen
  HP.redondearCopa = function (geo, fuerza = 0.8, desdeAbajo = 0.3) {
    const p = geo.attributes.position, n = geo.attributes.normal; if (!p || !n || geo.userData.redonda) return;
    geo.userData.redonda = true; geo.computeBoundingBox();
    const c = geo.boundingBox.getCenter(new THREE.Vector3()), t = geo.boundingBox.getSize(new THREE.Vector3()), v = new THREE.Vector3(), a = new THREE.Vector3();
    c.y -= t.y * desdeAbajo;
    const nuevo = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).sub(c); v.x /= t.x || 1; v.y /= t.y || 1; v.z /= t.z || 1; v.normalize();
      a.fromBufferAttribute(n, i); if (a.dot(v) < 0) a.negate(); a.lerp(v, fuerza).normalize(); a.toArray(nuevo, i * 3);
    }
    geo.setAttribute('normal', new THREE.BufferAttribute(nuevo, 3));
  };
  // las dos caras de una hoja usan la misma normal (si no, la de atrás queda negra); un poco de sol pasa a través
  HP.dosCaras = function (m, luz = 0.0) {
    const antes = m.onBeforeCompile, clave = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => '';
    m.onBeforeCompile = (sh, r) => {
      if (antes) antes(sh, r);
      sh.fragmentShader = HP.sinReflejo(sh.fragmentShader).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);');
      if (luz) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.15, 1.1, 0.6) * directionalLights[0].color * pow(max(dot(normalize(vViewPosition), -directionalLights[0].direction), 0.0), 3.0) * ${luz.toFixed(2)};
        #endif`);
    };
    m.customProgramCacheKey = () => clave() + '|2caras' + luz;
  };

  // junta las normales de los vértices que están en el mismo lugar: saca las facetas de un modelo
  HP.suavizar = function (geo) {
    const p = geo.attributes.position, n = geo.attributes.normal; if (!p || !n || geo.userData.suave) return; geo.userData.suave = true;
    const suma = new Map(), clave = (i) => Math.round(p.getX(i) * 1e4) + ',' + Math.round(p.getY(i) * 1e4) + ',' + Math.round(p.getZ(i) * 1e4);
    for (let i = 0; i < p.count; i++) { const k = clave(i), v = suma.get(k) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); suma.set(k, v); }
    const nuevo = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const v = suma.get(clave(i)), l = Math.hypot(v[0], v[1], v[2]) || 1; nuevo[i * 3] = v[0] / l; nuevo[i * 3 + 1] = v[1] / l; nuevo[i * 3 + 2] = v[2] / l; }
    geo.setAttribute('normal', new THREE.BufferAttribute(nuevo, 3));
  };

  // ---------- fotos de los árboles para la distancia ----------
  // devuelve { malla, poner(i, p, visible), listo() }: un cartel por árbol que gira hacia la cámara
  HP.crearArbolesLejanos = function (escena, renderizador, plantillas, tipos, cantidad) {
    const LADO = 4, PX = HP.esTactil ? 128 : 256, N = LADO * LADO;
    const rt = new THREE.WebGLRenderTarget(LADO * PX, LADO * PX, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
    rt.texture.encoding = THREE.sRGBEncoding; rt.texture.anisotropy = 4;
    const esc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, 0, -60, 60), fichas = {};
    esc.add(new THREE.HemisphereLight(0xffffff, 0x6d7466, 1.05)); const l = new THREE.DirectionalLight(0xffffff, 0.75); l.position.set(-0.5, 0.9, 0.6); esc.add(l);
    const antes = { rt: renderizador.getRenderTarget(), tono: renderizador.toneMapping, color: renderizador.getClearColor(new THREE.Color()).clone(), alfa: renderizador.getClearAlpha(), auto: renderizador.autoClear, sombra: renderizador.shadowMap.autoUpdate };
    renderizador.toneMapping = THREE.NoToneMapping; renderizador.shadowMap.autoUpdate = false; renderizador.autoClear = false;
    renderizador.setRenderTarget(rt); renderizador.setClearColor(0x2c3a1e, 0); rt.scissorTest = false; renderizador.clear();
    tipos.slice(0, N).forEach((tipo, k) => {
      const P = plantillas[tipo], g = new THREE.Group(), caja = new THREE.Box3(), propios = [];
      for (const pt of P.partes) {
        const hoja = pt.mat.alphaTest > 0, mat = new THREE.MeshLambertMaterial({ map: pt.mat.map, alphaMap: pt.mat.alphaMap || null, color: pt.mat.color, alphaTest: hoja ? (pt.mat.alphaMap ? 0.12 : 0.3) : 0, side: hoja ? THREE.DoubleSide : THREE.FrontSide }); propios.push(mat);
        const o = new THREE.Mesh(pt.geo, mat); o.matrixAutoUpdate = false; o.matrix.copy(pt.local); g.add(o);
        pt.geo.computeBoundingBox(); caja.union(pt.geo.boundingBox.clone().applyMatrix4(pt.local));
      }
      esc.add(g);
      const an = Math.max(-caja.min.x, caja.max.x, -caja.min.z, caja.max.z) * 1.03, al = (caja.max.y - caja.min.y) * 1.03;
      cam.left = -an; cam.right = an; cam.bottom = caja.min.y; cam.top = caja.min.y + al; cam.updateProjectionMatrix();
      const cx = k % LADO, cy = Math.floor(k / LADO); rt.viewport.set(cx * PX + 2, cy * PX + 2, PX - 4, PX - 4); renderizador.setRenderTarget(rt); renderizador.render(esc, cam);
      esc.remove(g); propios.forEach((m) => m.dispose());
      fichas[tipo] = { u: cx / LADO, v: cy / LADO, an: an * 2, al };
    });
    rt.viewport.set(0, 0, LADO * PX, LADO * PX);
    renderizador.setRenderTarget(antes.rt); renderizador.toneMapping = antes.tono; renderizador.setClearColor(antes.color, antes.alfa); renderizador.autoClear = antes.auto; renderizador.shadowMap.autoUpdate = antes.sombra;

    const geo = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1); base.translate(0, 0.5, 0);
    geo.index = base.index; geo.setAttribute('position', base.attributes.position); geo.setAttribute('uv', base.attributes.uv);
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([-0.45, 0.8, 0.4, 0.45, 0.8, 0.4, -0.5, 0.35, 0.6, 0.5, 0.35, 0.6]), 3));
    const aPos = new THREE.InstancedBufferAttribute(new Float32Array(cantidad * 4), 4), aFicha = new THREE.InstancedBufferAttribute(new Float32Array(cantidad * 4), 4);
    geo.setAttribute('aPos', aPos); geo.setAttribute('aFicha', aFicha); geo.instanceCount = 0;
    const mat = new THREE.MeshStandardMaterial({ map: rt.texture, alphaTest: 0.42, roughness: 1, metalness: 0, envMapIntensity: 0.55 });
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aPos, aFicha; varying float vTono;')
        .replace('#include <uv_vertex>', 'vUv = aFicha.xy + (uv * 0.984 + 0.008) * ' + (1 / LADO).toFixed(4) + '; vTono = 0.6 + 0.28 * fract(aPos.x * 0.37 + aPos.z * 0.71);')
        .replace('#include <beginnormal_vertex>', 'vec2 mira = normalize(cameraPosition.xz - aPos.xz + 1e-3); vec3 lat = vec3(mira.y, 0.0, -mira.x); vec3 objectNormal = lat * normal.x + vec3(0.0, normal.y, 0.0) + vec3(mira.x, 0.0, mira.y) * normal.z;')
        .replace('#include <begin_vertex>', 'vec3 transformed = aPos.xyz + lat * position.x * aFicha.z + vec3(0.0, position.y * aFicha.w, 0.0);');
      sh.fragmentShader = HP.sinReflejo(sh.fragmentShader).replace('#include <common>', '#include <common>\nvarying float vTono;').replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.a = clamp(diffuseColor.a * 1.7, 0.0, 1.0);\n  diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15))), diffuseColor.rgb, 0.8) * vTono;');
    };
    mat.customProgramCacheKey = () => 'arboles-lejanos';
    const malla = new THREE.Mesh(geo, mat); malla.frustumCulled = false; escena.add(malla);
    let n = 0;
    return {
      malla, textura: rt.texture, tiene: (t) => !!fichas[t],
      empezar() { n = 0; },
      sumar(p) { const f = fichas[p.tipo]; if (!f) return; aPos.setXYZW(n, p.x, p.y - 0.15, p.z, 0); aFicha.setXYZW(n, f.u, f.v, f.an * p.esc, f.al * p.esc); n++; },
      terminar() { geo.instanceCount = n; aPos.needsUpdate = aFicha.needsUpdate = true; },
    };
  };

  // ---------- pasto tupido ----------
  HP.crearPasto = function (escena, jugador, Q) {
    const M = HP.mundo, cfg = { alta: { r: 30, n: 265 }, media: { r: 20, n: 130 }, baja: { r: 0, n: 0 } }[Q.nombre] || { r: 0, n: 0 };
    if (HP.esTactil && cfg.r) { cfg.r = Math.min(cfg.r, 16); cfg.n = Math.min(cfg.n, 90); }
    const api = { actualizar() {}, cfg, trozos: new Map(), get cantidad() { return api.trozos.size * cfg.n; } };
    if (!cfg.r) return api;
    const T = 8, HOJAS = 11;
    // una mata: hojas curvas con la punta fina, abiertas en abanico
    const pos = [], col = [], nor = [], idx = [];
    let sem = 7; const az = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
    for (let h = 0; h < HOJAS; h++) {
      const a = az() * 6.283, d = Math.sqrt(az()) * 0.3, x0 = Math.cos(a * 2.7) * d, z0 = Math.sin(a * 2.7) * d, al = 0.55 + az() * 0.6, an = 0.011 + az() * 0.009, cae = 0.12 + az() * 0.35, b = pos.length / 3, cx = Math.cos(a), cz = Math.sin(a), t = 0.8 + az() * 0.4;
      for (const [k, w] of [[0, 1], [0.5, 0.8], [1, 0]]) {
        const y = al * k * (1 - cae * k * 0.35), s = cae * al * k * k, px = x0 + cx * s, pz = z0 + cz * s;
        for (const l of w ? [-1, 1] : [0]) {
          pos.push(px - cz * an * w * l, y, pz + cx * an * w * l); nor.push(cx * 0.25 - cz * l * 0.2, 1, cz * 0.25 + cx * l * 0.2);
          const q = 0.34 + 0.72 * k; col.push(q * t * (0.88 + 0.16 * k), q * t, q * t * (0.95 - 0.1 * k));
        }
      }
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4);
    }
    const geo = new THREE.BufferGeometry(); geo.setIndex(idx);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9, metalness: 0, envMapIntensity: 0.6 });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uPie = pie; sh.uniforms.uRadio = { value: cfg.r };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uPie; uniform float uRadio;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { vec3 raiz = instanceMatrix[3].xyz; float dP = distance(raiz.xz, uPie.xz);
            transformed.y *= smoothstep(uRadio, uRadio * 0.62, dP + fract(raiz.x * 7.3 + raiz.z * 3.1) * uRadio * 0.25);  // se pierde de a poco a lo lejos
            transformed.y *= 0.35 + 0.65 * smoothstep(0.15, 0.75, dP); }                                                     // y se aplasta donde pisás`);
    };
    mat.customProgramCacheKey = () => 'pasto-tupido';
    HP.dosCaras(mat, 0.35); if (HP.agregarViento) HP.agregarViento(mat, 'pasto');

    const libres = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    function llenar(im, ti, tj) {
      const x0 = ti * T, z0 = tj * T, ESP = M.ESP, NG = Math.round(T / ESP), H = []; let n = 0; // alturas del terreno una sola vez por punto
      for (let j = 0; j <= NG; j++) for (let i = 0; i <= NG; i++) H.push(M.alturaAnalitica(x0 + i * T / NG, z0 + j * T / NG));
      let sm = ((ti * 73856093) ^ (tj * 19349663)) >>> 0 || 1; const r = () => { sm = (Math.imul(sm, 1664525) + 1013904223) >>> 0; return sm / 4294967296; };
      const Z = z0 > 600 ? M.zonaEn(x0 + T / 2, z0 + T / 2, 20) : null, B = M.SECTORES[1];
      if (Z && Z.id !== 'ruinas') return 0;
      for (let k = 0; k < cfg.n; k++) {
        const x = x0 + r() * T, z = z0 + r() * T, az1 = r(), t1 = r(), t2 = r(), giro = r() * 6.283;
        const gx = (x - x0) / T * NG, gz = (z - z0) / T * NG, i = Math.min(NG - 1, Math.floor(gx)), j = Math.min(NG - 1, Math.floor(gz)), u = gx - i, w = gz - j;
        const h00 = H[j * (NG + 1) + i], h10 = H[j * (NG + 1) + i + 1], h01 = H[(j + 1) * (NG + 1) + i], h11 = H[(j + 1) * (NG + 1) + i + 1];
        const y = u + w <= 1 ? h00 + u * (h10 - h00) + w * (h01 - h00) : h11 + (1 - u) * (h01 - h11) + (1 - w) * (h10 - h11);
        if (Math.abs(h10 - h00) + Math.abs(h01 - h00) > ESP * 0.9) continue;
        const macro = HP.fbm(x * 0.03, z * 0.03, 2); // manchones altos y ralos
        let dens = 0.72 + macro * 1.1, seco = Math.max(0, macro * 0.9);
        if (Z) { if (M.sendero(Z, x, z) < 3.2) continue; dens *= 0.5; }
        else {
          const mp = M.leerMapa(x, z); if (mp[0] > 0.12 || mp[1] > 0.1) continue; if (mp[2] > 0.3) continue;
          if (M.PUEBLO && M.pesoPueblo(x, z) > 0.02) continue; if (M.agua && M.agua(x, z) > 0) continue; if (x > 400) continue;
          const dB = Math.hypot(x - B.x, z - B.z) / B.r; dens *= 0.25 + 0.75 * Math.min(1, Math.max(0, (dB - 0.7) / 0.35));
          dens *= 1 - Math.min(1, mp[0] * 6);
        }
        if (az1 > dens) continue;
        const alt = (0.2 + t1 * 0.24) * (0.8 + Math.max(0, macro) * 0.9);
        e.set((t2 - 0.5) * 0.25, giro, (t1 - 0.5) * 0.25); q.setFromEuler(e); im.setMatrixAt(n, m4.compose(v.set(x, y - 0.03, z), q, s.set(0.75 + t2 * 0.6, alt, 0.75 + t2 * 0.6)));
        const p = Math.min(1, seco + (t2 > 0.9 ? 0.6 : 0)); // verde oliva → pajizo
        if (Z) c.setRGB(0.055 + 0.035 * t1 + 0.05 * p, 0.10 + 0.03 * t2 + 0.03 * p, 0.05); else c.setRGB(0.052 + 0.024 * t1 + 0.095 * p, 0.092 + 0.026 * t2 + 0.03 * p, 0.02 + 0.026 * p);
        im.setColorAt(n, c); n++;
      }
      return n;
    }
    let cola = [], ci = null, cj = null;
    api.actualizar = function (dt, p) {
      pie.value.copy(p);
      const i = Math.floor(p.x / T), j = Math.floor(p.z / T);
      if (i !== ci || j !== cj) {
        ci = i; cj = j; const R = Math.ceil(cfg.r / T); cola = [];
        for (const [k, t] of api.trozos) if (Math.hypot((t.i + 0.5) * T - p.x, (t.j + 0.5) * T - p.z) > cfg.r + T * 1.6) { t.im.visible = false; libres.push(t.im); api.trozos.delete(k); }
        for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const d = Math.hypot((i + a + 0.5) * T - p.x, (j + b + 0.5) * T - p.z); if (d < cfg.r + T * 0.5 && !api.trozos.has((i + a) + ',' + (j + b))) cola.push([i + a, j + b, d]); }
        cola.sort((a, b) => a[2] - b[2]);
      }
      for (let k = 0; k < (cola.length > 25 ? 3 : 1) && cola.length; k++) {
        const [a, b] = cola.shift(); let im = libres.pop();
        if (!im) { im = new THREE.InstancedMesh(geo, mat, cfg.n); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cfg.n * 3), 3); im.receiveShadow = true; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); escena.add(im); }
        im.count = llenar(im, a, b); im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
        api.trozos.set(a + ',' + b, { i: a, j: b, im, y: M.alturaAnalitica((a + 0.5) * T, (b + 0.5) * T) });
      }
    };
    // solo se dibuja lo que mira la cámara
    const fr = new THREE.Frustum(), mp = new THREE.Matrix4(), esf = new THREE.Sphere(new THREE.Vector3(), T * 0.95);
    api.recortar = function (camara) { fr.setFromProjectionMatrix(mp.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse)); for (const t of api.trozos.values()) { esf.center.set((t.i + 0.5) * T, t.y, (t.j + 0.5) * T); t.im.visible = t.im.count > 0 && fr.intersectsSphere(esf); } };
    api.apagar = function () { for (const t of api.trozos.values()) t.im.visible = false; api.actualizar = api.recortar = () => {}; };
    return api;
  };
  HP.naturaleza = { tiempo, pie };
})();
