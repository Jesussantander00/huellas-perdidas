// ============================================================
// Mundo abierto · clima: nubes, lluvia, suelo mojado, viento y relámpagos
// ============================================================
// El tiempo cambia solo en ciclos (despejado → nublado → lluvia → nublado…).
// Con ?clima=despejado|nublado|lluvia|tormenta queda fijo.
// HP.climaU son valores compartidos con los shaders del suelo y de las plantas:
// se crean antes que ellos, por eso este archivo se carga temprano.
(function () {
  const HP = window.HP = window.HP || {};
  HP.climaU = {
    uViento: { value: 0.35 },   // 0 = calma, 1 = viento fuerte
    uTiempoV: { value: 0 },
    uVientoDir: { value: new THREE.Vector2(0.8, 0.6) },
    uMojado: { value: 0 },      // 0 = seco, 1 = empapado
  };

  // ---------- viento en hojas, pasto y flores (en el shader de vértices) ----------
  // Se dobla más lo que está más alto respecto de la base de cada planta, con
  // una fase distinta por planta para que no se muevan todas igual.
  HP.agregarViento = function (mat, tipo) {
    const K = tipo === 'pasto' ? '0.32' : '0.0022', TOPE = tipo === 'pasto' ? '0.9' : '14.0';
    const anterior = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      if (anterior) anterior(sh, r);
      Object.assign(sh.uniforms, HP.climaU);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uViento, uTiempoV; uniform vec2 uVientoDir;')
        .replace('#include <project_vertex>', `
          vec4 mvPosition = vec4(transformed, 1.0);
          vec3 baseV = vec3(0.0);
          #ifdef USE_INSTANCING
            mvPosition = instanceMatrix * mvPosition; baseV = instanceMatrix[3].xyz;
          #endif
          float hV = clamp(mvPosition.y - baseV.y, 0.0, ${TOPE});
          float faseV = uTiempoV * (1.3 + uViento) + baseV.x * 0.21 + baseV.z * 0.17;
          float ondaV = sin(faseV) * 0.6 + sin(faseV * 2.3 + 1.7) * 0.3 + sin(faseV * 5.1 + mvPosition.y) * 0.1;
          float ampV = (0.15 + uViento) * ${K} * hV * hV;
          mvPosition.xz += uVientoDir * ampV * (0.55 + 0.45 * ondaV) + vec2(-uVientoDir.y, uVientoDir.x) * ampV * 0.25 * sin(faseV * 1.7);
          mvPosition = modelViewMatrix * mvPosition;
          gl_Position = projectionMatrix * mvPosition;`);
    };
    const clave = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
    mat.customProgramCacheKey = () => clave() + '|viento-' + tipo;
  };

  // ---------- lluvia: rayas que caen en una caja alrededor de la cámara ----------
  function crearLluvia(cantidad) {
    const CAJA = new THREE.Vector3(44, 26, 44);
    const pos = new Float32Array(cantidad * 6), ext = new Float32Array(cantidad * 2);
    for (let i = 0; i < cantidad; i++) {
      const x = Math.random() * CAJA.x, y = Math.random() * CAJA.y, z = Math.random() * CAJA.z;
      pos.set([x, y, z, x, y, z], i * 6); ext[i * 2] = 0; ext[i * 2 + 1] = 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aExt', new THREE.BufferAttribute(ext, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: { uT: { value: 0 }, uCentro: { value: new THREE.Vector3() }, uCaja: { value: CAJA }, uFuerza: { value: 0 }, uViento: HP.climaU.uViento, uDir: HP.climaU.uVientoDir, uLuz: { value: 1 } },
      vertexShader: `attribute float aExt; uniform float uT, uFuerza, uViento; uniform vec3 uCentro, uCaja; uniform vec2 uDir; varying float vA, vE;
        void main(){
          vec3 vel = vec3(uDir * (1.5 + uViento * 5.0), -17.0);
          vec3 p = position + vel * uT;
          p = mod(p - uCentro + uCaja * 0.5, uCaja) - uCaja * 0.5 + uCentro;   // se repite alrededor de la cámara
          p -= vel * 0.075 * aExt;                                             // largo de la raya
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vA = smoothstep(24.0, 2.5, length(mv.xyz)) * uFuerza; vE = aExt;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying float vA, vE; uniform float uLuz;
        void main(){ gl_FragColor = vec4(vec3(0.85, 0.88, 0.93) * uLuz, vA * (0.35 + 0.35 * vE)); }`,
    });
    const l = new THREE.LineSegments(geo, mat);
    l.frustumCulled = false; l.renderOrder = 3;
    return l;
  }

  // ---------- estados del tiempo ----------
  const ESTADOS = {
    despejado: { nubes: 0.0, lluvia: 0, viento: 0.3, icono: '☀️' },
    nublado: { nubes: 0.6, lluvia: 0, viento: 0.55, icono: '⛅' },
    lluvia: { nubes: 0.9, lluvia: 0.7, viento: 0.7, icono: '🌧️' },
    tormenta: { nubes: 1.0, lluvia: 1.0, viento: 1.0, icono: '⛈️' },
  };
  const CICLO = [['despejado', 160], ['nublado', 70], ['lluvia', 100], ['tormenta', 45], ['lluvia', 40], ['nublado', 60]];

  HP.crearClima = function (escena, entorno, renderizador, calidad) {
    const fijo = new URLSearchParams(location.search).get('clima');
    const lluvia = crearLluvia(calidad.nombre === 'alta' ? 5000 : calidad.nombre === 'media' ? 3000 : 1600);
    escena.add(lluvia);
    const actual = { nubes: 0, lluvia: 0, viento: 0.3 };
    let paso = 0, tPaso = 0, nombre = ESTADOS[fijo] ? fijo : 'despejado';
    if (ESTADOS[fijo]) { Object.assign(actual, ESTADOS[fijo]); HP.climaU.uMojado.value = Math.min(1, actual.lluvia * 1.4); }
    const base = {
      horizonte: entorno.HORIZONTE.clone(), niebla: escena.fog.density, sol: entorno.sol.intensity,
      exposicion: renderizador.toneMappingExposure,
    };
    const gris = new THREE.Color(0x7a848b), gris2 = new THREE.Color(), tmp = new THREE.Color();
    let relampago = 0, tRelampago = 8, forzado = null;
    const clima = { actual, get nombre() { return nombre; }, get icono() { return ESTADOS[nombre].icono; }, alTrueno: null,
      forzar(n) { if (forzado === n) return; forzado = n; nombre = n || 'despejado'; paso = tPaso = 0; Object.assign(actual, { nubes: ESTADOS[nombre].nubes, lluvia: ESTADOS[nombre].lluvia, viento: ESTADOS[nombre].viento }); }, // la historia manda (null: sigue el ciclo)
      rayo() { relampago = 1; setTimeout(() => clima.alTrueno && clima.alTrueno(1), 350); } };

    clima.actualizar = function (dt, t, centro) {
      // avanza el ciclo
      if (!ESTADOS[fijo] && !forzado) {
        tPaso += dt;
        if (tPaso > CICLO[paso][1]) { tPaso = 0; paso = (paso + 1) % CICLO.length; }
        nombre = CICLO[paso][0];
      }
      const meta = ESTADOS[nombre], k = 1 - Math.exp(-dt / 12); // los cambios tardan ~12 s
      actual.nubes += (meta.nubes - actual.nubes) * k;
      actual.lluvia += (meta.lluvia - actual.lluvia) * (1 - Math.exp(-dt / 6));
      actual.viento += (meta.viento - actual.viento) * k;
      const U = HP.climaU;
      // ráfagas
      U.uViento.value = actual.viento * (0.8 + 0.35 * Math.sin(t * 0.31) * Math.sin(t * 0.13 + 1));
      U.uTiempoV.value = t;
      // se moja rápido y se seca despacio
      U.uMojado.value += (Math.min(1, actual.lluvia * 1.4) - U.uMojado.value) * (1 - Math.exp(-dt / (actual.lluvia > U.uMojado.value ? 15 : 70)));

      // relámpagos en tormenta
      if (actual.lluvia > 0.85 && (tRelampago -= dt) <= 0) {
        tRelampago = 7 + Math.random() * 14; relampago = 1;
        const dist = 0.8 + Math.random() * 4; // segundos hasta el trueno
        setTimeout(() => clima.alTrueno && clima.alTrueno(1 / dist), dist * 1000);
      }
      relampago = Math.max(0, relampago - dt * 4.5);
      const flash = relampago > 0 ? (relampago > 0.6 || (relampago > 0.25 && relampago < 0.4) ? 1 : 0) : 0;

      // cielo, niebla y luz
      const Z = HP.zonaActual, n = Z ? 0 : actual.nubes, llueve = Z ? 0 : actual.lluvia; // en la Hondonada no llega el clima del valle
      entorno.cielo.material.uniforms.uNubes.value = n;
      entorno.cielo.material.uniforms.uFlash.value = Z ? 0 : flash;
      const DN = HP.diaNoche;
      tmp.copy(DN ? DN.horizonte : base.horizonte).lerp(DN ? gris2.copy(gris).multiplyScalar(0.25 + 0.75 * DN.dia) : gris, n * 0.75);
      if (Z) tmp.copy(Z.cBruma);
      { const U2 = entorno.cielo.material.uniforms; U2.uZonaF.value = Z ? 1 : 0;
        // desde el valle también se ve la grieta de la tormenta: suave de día, encendida de noche; se apaga al sellar las cuatro
        const sel = (HP.guardado.datos.grietas && HP.guardado.datos.grietas.selladas || []).length;
        U2.uGrietaV.value = Z ? 0 : (1 - (DN ? DN.dia : 1) * 0.6) * (1 - n * 0.6) * (1 - sel / 4); if (!Z) U2.uZonaBrillo.value.setRGB(0.6, 0.42, 1);
        if (Z) { U2.uZonaCielo.value.copy(Z.cCielo); U2.uZonaBrillo.value.copy(Z.cBrillo); } }
      entorno.HORIZONTE.copy(tmp);
      escena.fog.color.copy(tmp); escena.background.copy(tmp);
      escena.fog.density = base.niebla * (Z ? Z.niebla : 1 + n * 0.6 + actual.lluvia * 2.2);
      // las nubes reparten la luz del sol solo de día; de noche tapan la luna y oscurecen
      if (DN) { entorno.hemi.color.copy(DN.colorCielo); entorno.hemi.groundColor.copy(DN.colorPiso); }
      entorno.sol.intensity = (DN ? DN.intensidad : base.sol) * (1 - n * 0.9);
      entorno.hemi.intensity = entorno.hemiBase * (DN ? 1 + n * (2.4 * DN.dia * DN.dia - 0.3 * (1 - DN.dia)) : 1 + n * 2.4) * (DN ? DN.ambiente : 1) + (Z ? 0.12 : flash * 2.5);
      const sv = HP.solVisible = HP.solVisible || { dir: entorno.SOL_DIR, color: entorno.sol.color, fuerza: 0 }; sv.fuerza = Z || !DN ? 0 : Math.max(0, DN.dia * (1 - n * 1.6)) * (0.55 + 0.6 * DN.atardecer);
      renderizador.toneMappingExposure = base.exposicion * (1 - n * 0.12) * (DN ? DN.exposicion : 1);

      // lluvia
      const u = lluvia.material.uniforms;
      u.uT.value = t; u.uCentro.value.copy(centro); u.uFuerza.value = llueve; u.uLuz.value = (1 - n * 0.35) * (HP.diaNoche ? 0.3 + 0.7 * HP.diaNoche.dia : 1) + flash;
      lluvia.visible = llueve > 0.01;
    };
    return clima;
  };
})();
