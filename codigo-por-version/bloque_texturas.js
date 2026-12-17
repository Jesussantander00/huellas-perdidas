
  // ============================================================
  // v40 · Texturas reales (Poly Haven, licencia CC0)
  // ============================================================
  // Fotos escaneadas de tierra, tierra seca, tablas, cemento, pasto, nieve y hojas,
  // con mapa de relieve para que la luz marque piedritas y vetas. Una sola textura
  // compartida por tipo: el tamaño de cada plataforma se ajusta en sus coordenadas UV
  // (así no se gasta memoria de más). Si no cargan, quedan las texturas de antes.
  const TEX40 = {}; let tex40Listas = false;
  (function cargarTexturas40() {
    const lista = Object.entries(window.TEXTURAS_PH || {}); if (!lista.length) return;
    let faltan = lista.length; const cargador = new THREE.TextureLoader();
    for (const [k, b64] of lista) {
      const t = cargador.load('data:image/jpeg;base64,' + b64, () => { if (--faltan === 0) { tex40Listas = true; aplicarTexturas40(); } });
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
      TEX40[k] = t;
    }
  })();
  // ajusta las UV de una caja para que la textura mida "tam" unidades en el mundo (sin estirarse)
  function uvCaja40(geo, ancho, alto, prof, tam) {
    if (geo.userData.uv40) return; geo.userData.uv40 = true;
    const uv = geo.attributes.uv, caras = [[prof, alto], [prof, alto], [ancho, prof], [ancho, prof], [ancho, alto], [ancho, alto]];
    for (let i = 0; i < uv.count; i++) { const c = caras[Math.floor(i / 4)] || [1, 1]; uv.setXY(i, uv.getX(i) * c[0] / tam, uv.getY(i) * c[1] / tam); }
    uv.needsUpdate = true;
  }
  function uvPlano40(geo, w, h, tam) {
    if (geo.userData.uv40) return; geo.userData.uv40 = true;
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tam, uv.getY(i) * h / tam);
    uv.needsUpdate = true;
  }
  function vestirMaterial40(m, nombre, tinte = 0xffffff, relieve = 0.85) {
    m.map = TEX40[nombre + '_diff'] || null;
    m.normalMap = TEX40[nombre + '_nor'] || null; if (m.normalMap) m.normalScale.set(relieve, relieve);
    m.color.setHex(tinte); m.roughness = 0.95; m.metalness = 0; m.needsUpdate = true;
  }
  function elegir40(tema, esSuelo, bio) {
    if (bio === 'cueva') return null;                               // la cueva mantiene su piedra violeta
    if (bio === 'nieve') return esSuelo ? ['snow_02', 0xffffff] : null; // las chicas siguen siendo hielo
    if (bio === 'otono') return esSuelo ? ['forest_leaves_02', 0xffffff] : ['weathered_brown_planks', 0xffd9a8];
    if (tema === 'ciudad') return esSuelo ? ['concrete_floor_02', 0xffffff] : ['leafy_grass', 0xffffff];
    if (tema === 'rural') return esSuelo ? ['dry_ground_01', 0xffffff] : ['weathered_brown_planks', 0xe8d0b0];
    return esSuelo ? ['forest_ground_04', 0xffffff] : ['weathered_brown_planks', 0xffffff];
  }
  const SUELO_FONDO40 = { pasto: 'leafy_grass', rural: 'dry_ground_01', ciudad: 'concrete_floor_02' };
  function aplicarTexturas40() {
    if (!tex40Listas) return;
    const bio = (typeof BIOMAS !== 'undefined' && BIOMAS[nivelActual]) || null;
    for (const p of plataformas) {
      if (!p.tema40 || p.vestida40 || !p.malla || !p.malla.material || p.y < -900) continue;
      const e = elegir40(p.tema40, p.alto >= 1, bio); if (!e) continue;
      uvCaja40(p.malla.geometry, p.ancho, p.alto, 2, 2.2);
      vestirMaterial40(p.malla.material, e[0], e[1]); p.vestida40 = true;
    }
    for (const d of decorados) {
      const tema = d.userData && d.userData.suelo40; if (!tema || d.userData.vestido40) continue;
      const nombre = bio === 'nieve' ? 'snow_02' : bio === 'otono' ? 'forest_leaves_02' : bio === 'cueva' ? null : SUELO_FONDO40[tema];
      if (!nombre) continue;
      const previo = d.material && d.material.color ? d.material.color.clone() : new THREE.Color(0xffffff);
      const m = new THREE.MeshStandardMaterial({ roughness: 1 });
      vestirMaterial40(m, nombre, new THREE.Color(0xffffff).lerp(previo, 0.35).getHex(), 0.6);
      const gp = d.geometry.parameters || {}; uvPlano40(d.geometry, gp.width || 40, gp.height || 90, 5);
      d.material = m; d.userData.propio = true; d.userData.vestido40 = true;
    }
  }
  // marcamos qué plataformas y suelos son "normales" (las de colores de los puzzles no se tocan)
  const crearPlataformaBase40 = crearPlataforma;
  crearPlataforma = function (x, y, ancho, alto, temaForzado = null) {
    crearPlataformaBase40(x, y, ancho, alto, temaForzado);
    const p = plataformas[plataformas.length - 1]; if (p) p.tema40 = temaForzado || temaActual;
  };
  const crearSueloDecoradoBase40 = crearSueloDecorado;
  crearSueloDecorado = function (xDesde, xHasta, tema) {
    crearSueloDecoradoBase40(xDesde, xHasta, tema);
    const d = decorados[decorados.length - 1]; if (d) d.userData.suelo40 = tema;
  };
  // se aplica al final de armar el nivel (después de los colores de cada bioma)
  const alIniciarNivelBase40 = alIniciarNivel;
  alIniciarNivel = function (esReinicio, datos, indice) { alIniciarNivelBase40(esReinicio, datos, indice); aplicarTexturas40(); };

