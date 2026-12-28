// ============================================================
// Mundo abierto · arranque y bucle principal
// ============================================================
(function () {
  const HP = window.HP;
  const Q = HP.calidad;
  const params = new URLSearchParams(location.search);

  const renderizador = new THREE.WebGLRenderer({ antialias: Q.antialias, powerPreference: 'high-performance' });
  renderizador.setPixelRatio(Math.min(devicePixelRatio || 1, Q.pixeles));
  renderizador.setSize(innerWidth, innerHeight);
  renderizador.outputEncoding = THREE.sRGBEncoding;
  renderizador.toneMapping = THREE.ACESFilmicToneMapping;
  renderizador.toneMappingExposure = 0.8;
  renderizador.shadowMap.enabled = true;
  renderizador.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.prepend(renderizador.domElement);

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.15, 2600);
  const entorno = HP.crearEntorno(escena, renderizador, Q);

  const terreno = new THREE.Mesh(HP.mundo.crearTerreno(Q.celdas), HP.mundo.crearMaterialSuelo(renderizador));
  terreno.receiveShadow = true;
  escena.add(terreno);

  // inicio: en la pradera, frente al camino, mirando al norte
  const inicio = { x: -4, z: 66, rumbo: Math.PI };
  if (params.get('x')) { inicio.x = +params.get('x'); inicio.z = +params.get('z') || 0; }
  if (params.get('rumbo')) inicio.rumbo = +params.get('rumbo');
  HP.crearConstrucciones(escena, renderizador);
  const jugador = HP.crearJugador(escena, inicio);
  // vegetación y rocas: se cargan aparte (el valle ya se puede recorrer mientras tanto)
  const streaming = HP.crearStreaming();
  HP.crearVegetacion(escena, streaming, Q)
    .then((r) => {
      console.info('[vegetacion] ' + r.cantidad + ' plantas y rocas ' + JSON.stringify(r.porCapa));
      streaming.actualizar(0, jugador.pos, true);
      // compila todos los materiales ahora (si no, el primer árbol de cada tipo traba un cuadro)
      const vis = []; escena.traverse((o) => { if (o.isMesh && !o.visible) { vis.push(o); o.visible = true; } });
      try { renderizador.compile(escena, camara); } catch (e) {}
      vis.forEach((o) => { o.visible = false; }); streaming.actualizar(0, jugador.pos, true);
    })
    .catch((e) => console.warn('[vegetacion] no se pudo cargar', e))
    .finally(() => { const c = document.getElementById('carga'); c.classList.add('oculta'); setTimeout(() => c.remove(), 900); });
  const camaraTP = HP.crearCamara(camara, jugador);
  // el perro empieza perdido en el campamento de la zona de búsqueda
  const perro = HP.crearPerro(escena, { x: -149, z: -86, rumbo: 2.2 });
  if (params.get('perro') === 'sigue') perro.estado = 'sigue';
  const misiones = HP.crearMisiones(escena, jugador, perro, camaraTP);

  // ---- HUD: nombre del sector al entrar ----
  const cartel = document.getElementById('cartel'), coords = document.getElementById('coords'), fpsEl = document.getElementById('fps');
  let sectorActual = null, tCartel = 0;
  function mostrarCartel(s) {
    cartel.querySelector('b').textContent = s.nombre;
    cartel.querySelector('span').textContent = s.aviso;
    cartel.classList.add('visible'); tCartel = 4.5;
  }
  function revisarSector() {
    let mejor = null, dMejor = Infinity;
    for (const s of HP.mundo.SECTORES) {
      const d = Math.hypot(jugador.pos.x - s.x, jugador.pos.z - s.z);
      if (d < s.r && d < dMejor) { mejor = s; dMejor = d; }
    }
    if (mejor && mejor !== sectorActual) mostrarCartel(mejor);
    if (mejor) sectorActual = mejor;
  }
  const RUMBOS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];

  // ---- salir al menú del juego ----
  document.getElementById('b-menu').addEventListener('click', () => {
    if (document.pointerLockElement) document.exitPointerLock();
    if (parent !== window) parent.postMessage({ tipo: 'huellas-mundo', evento: 'salir' }, '*');
    else location.href = '../index.html';
  });
  // la ayuda se va sola cuando el jugador empieza a moverse
  const ayuda = document.getElementById('ayuda');
  ayuda.textContent = HP.esTactil
    ? 'Palanca: moverte · Arrastrá a la derecha: mirar · ⤒ saltar · » correr · ✋ usar'
    : 'WASD: moverte · Shift: correr · Espacio: saltar · E: usar · M: mapa · I: mochila · Clic: mirar con el mouse';

  addEventListener('resize', () => {
    camara.aspect = innerWidth / innerHeight; camara.updateProjectionMatrix();
    renderizador.setSize(innerWidth, innerHeight);
  });

  let anterior = performance.now(), cuadros = 0, tFps = anterior, recorrido = 0;
  function cuadro(ahora) {
    requestAnimationFrame(cuadro);
    const dt = Math.min(0.05, (ahora - anterior) / 1000); anterior = ahora;
    const E = HP.leerEntrada();
    jugador.actualizar(dt, E, camaraTP.yaw);
    perro.actualizar(dt, jugador);
    misiones.actualizar(dt, ahora / 1000);
    camaraTP.actualizar(dt, E);
    entorno.seguir(jugador.pos, ahora / 1000);
    streaming.actualizar(dt, jugador.pos);
    renderizador.render(escena, camara);
    HP.gobernarCalidad(ahora, renderizador, entorno.sol, streaming);

    recorrido += Math.hypot(jugador.vel.x, jugador.vel.z) * dt;
    if (recorrido > 6 && !ayuda.classList.contains('oculta')) ayuda.classList.add('oculta');
    if (tCartel > 0 && (tCartel -= dt) <= 0) cartel.classList.remove('visible');
    if ((cuadros & 15) === 0) {
      revisarSector();
      // hacia dónde mira la cámara: 0° = norte (-Z), 90° = este (+X)
      const a = (Math.atan2(-Math.sin(camaraTP.yaw), Math.cos(camaraTP.yaw)) * 180 / Math.PI + 360) % 360;
      coords.textContent = RUMBOS[Math.round(a / 45) % 8] + ' · ' + Math.round(jugador.pos.x) + ', ' + Math.round(jugador.pos.z) + ' · alt ' + Math.round(jugador.pos.y) + ' m';
    }
    cuadros++;
    if (ahora - tFps > 1000) { fpsEl.textContent = Math.round(cuadros * 1000 / (ahora - tFps)) + ' fps · ' + Q.nombre; cuadros = 0; tFps = ahora; }
  }
  requestAnimationFrame(cuadro);
  window.__mundo = { escena, camara, renderizador, jugador, camaraTP, entorno, terreno, streaming, perro, misiones };
})();
