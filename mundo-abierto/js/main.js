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

  // terreno: baldosas finas alrededor del jugador + una malla de fondo para lo lejano
  const terreno = HP.crearTerrenoMundo(escena, renderizador, Q);

  // inicio: en la pradera, frente al camino, mirando al norte
  const inicio = { x: -4, z: 66, rumbo: Math.PI };
  if (params.get('x')) { inicio.x = +params.get('x'); inicio.z = +params.get('z') || 0; }
  if (params.get('rumbo')) inicio.rumbo = +params.get('rumbo');
  // si hay una partida guardada, se sigue donde quedaste
  const guardadoJ = HP.guardado.datos.jugador;
  if (guardadoJ && HP.guardado.datos.misiones.rugido.paso > 0 && !params.get('x')) Object.assign(inicio, { x: guardadoJ.x, z: guardadoJ.z, rumbo: guardadoJ.rumbo || inicio.rumbo });
  terreno.actualizar(new THREE.Vector3(inicio.x, 0, inicio.z), 999); // las baldosas de alrededor, ya
  const antesConstr = new Set(escena.children);
  HP.crearConstrucciones(escena, renderizador);
  { let menos = 0; for (const o of [...escena.children]) if (!antesConstr.has(o) && o.isGroup) menos += HP.fusionar(o); HP.fusionadas = (HP.fusionadas || 0) + menos; }
  const jugador = HP.crearJugador(escena, inicio);
  // vegetación y rocas: se cargan aparte (el valle ya se puede recorrer mientras tanto)
  const streaming = HP.crearStreaming();
  // mientras carga no se dibuja nada (la pantalla de carga lo tapa): si se dibujara,
  // el navegador repartiría su tiempo entre dibujar y leer los modelos, y tardaría mucho más
  let cargando = true;
  const terminarCarga = () => {
    if (!cargando) return; cargando = false;
    const c = document.getElementById('carga'); if (!c) return;
    // con la pantalla de carga todavía puesta se dibujan una vez los monstruos que ya pueden salir (si no, el primero de cada tipo traba el juego)
    const listos = HP.combate && HP.combate.precalentar ? HP.combate.precalentar(HP.combate.posibles()) : Promise.resolve();
    Promise.race([listos, new Promise((ok) => setTimeout(ok, 6000))]).then(() => { c.classList.add('oculta'); setTimeout(() => c.remove(), 900); });
  };
  setTimeout(terminarCarga, 15000); // por las dudas: nunca más de 15 s de pantalla de carga
  const pasto = HP.crearPasto(escena, jugador, Q);
  HP.crearVegetacion(escena, streaming, Q, renderizador)
    .then((r) => {
      console.info('[vegetacion] ' + r.cantidad + ' plantas y rocas ' + JSON.stringify(r.porCapa));
      streaming.actualizar(0, jugador.pos, true);
      // compila todos los materiales ahora (si no, el primer árbol de cada tipo traba un cuadro)
      const vis = []; escena.traverse((o) => { if (o.isMesh && !o.visible) { vis.push(o); o.visible = true; } });
      try { renderizador.compile(escena, camara); } catch (e) {}
      vis.forEach((o) => { o.visible = false; }); streaming.actualizar(0, jugador.pos, true);
    })
    .catch((e) => console.warn('[vegetacion] no se pudo cargar', e))
    .finally(terminarCarga);
  const camaraTP = HP.crearCamara(camara, jugador, renderizador);
  const perro = HP.sinPerro(); // el perro ya no está: tu compañero es Brasa (tigre.js)
  const misiones = HP.crearMisiones(escena, jugador, perro, camaraTP);
  const vehiculos = HP.vehiculos = HP.crearVehiculos(escena, jugador, perro, camaraTP);
  HP.camaraTP = camaraTP;
  const vivo = HP.vivo = HP.crearMundoVivo(escena, jugador, perro, misiones);
  const pueblo = HP.crearPueblo(escena, jugador, vivo, misiones);
  const trafico = HP.crearTrafico(escena, jugador, pueblo, HP.vehiculos);
  const luz = HP.crearLuz(escena, renderizador, camara, jugador, pueblo);
  HP.queMirar = (p) => {
    let mejor = null, dm = 7.5;
    const ver = (x, y, z, alcance = 7.5) => { const d = Math.hypot(x - p.x, z - p.z); if (d > 0.9 && d < Math.min(dm, alcance)) { dm = d; mejor = { x, y, z }; } };
    for (const o of trafico.gente) ver(o.x, o.g.position.y + 1.55, o.z);
    for (const v of pueblo.vecinos) ver(v.x, v.g.position.y + 1.6, v.z);
    for (const n of [vivo.tomas, vivo.ramon]) if (n && n.g.visible) ver(n.g.position.x, n.g.position.y + 1.6, n.g.position.z);
    for (const a of trafico.autos) if (a.v > 2) ver(a.x, a.g.position.y + 1, a.z, 11);
    return mejor;
  };
  const agua = HP.crearAgua(escena, entorno);

  // ---- posprocesado (brillo, color, antialias) y ajustes ⚙️ ----
  const post = HP.post = HP.crearPosprocesado(renderizador, escena, camara, Q.post);
  HP.bajarEfectos = () => post.bajar();
  (function ajustes() {
    const AJ = HP.ajustes, panel = document.getElementById('panel-ajustes');
    if (!AJ.calidad) AJ.calidad = 'auto'; if (!AJ.efectos) AJ.efectos = 'auto'; if (!AJ.fps) AJ.fps = 'si'; if (!AJ.dificultad) AJ.dificultad = 'normal';
    const fpsEl = document.getElementById('fps');
    function pintar() {
      for (const g of panel.querySelectorAll('[data-aj]')) for (const b of g.children) b.classList.toggle('activo', AJ[g.dataset.aj] === b.dataset.v);
      fpsEl.style.display = AJ.fps === 'no' ? 'none' : '';
      document.getElementById('aj-estado').textContent = 'Ahora: calidad ' + (Q.ultra ? 'ultra' : Q.nombre) + ' · brillo y color: ' + post.nombre + ' · nitidez ' + renderizador.getPixelRatio().toFixed(2) +
        (HP.cambiosCalidad.length ? '\nBajado solo: ' + HP.cambiosCalidad.join(' · ') : '');
    }
    for (const g of panel.querySelectorAll('[data-aj]')) for (const b of g.children) b.addEventListener('click', () => {
      const k = g.dataset.aj, antes = AJ[k]; AJ[k] = b.dataset.v; HP.guardarAjustes();
      if (k === 'efectos') post.poner(AJ.efectos === 'no' ? 0 : AJ.efectos === 'si' ? Math.max(2, Q.post) : Q.post);
      if (k === 'calidad' && antes !== AJ.calidad) { HP.guardado.guardar(); const u = new URL(location.href); u.searchParams.delete('calidad'); u.searchParams.delete('x'); u.searchParams.delete('z'); u.searchParams.delete('rumbo'); location.replace(u.href); return; }
      pintar();
    });
    // volúmenes: cada barra mueve una parte del sonido
    AJ.vol = Object.assign({ efectos: 1, motores: 1, ambiente: 1, musica: 1 }, AJ.vol);
    for (const b of panel.querySelectorAll('[data-vol]')) { b.value = AJ.vol[b.dataset.vol]; b.addEventListener('input', () => { AJ.vol[b.dataset.vol] = +b.value; HP.guardarAjustes(); if (HP.sonido) HP.sonido.volumenes(); }); }
    const cajaMM = panel.querySelector('[data-ajuste="menosMovimiento"]');
    const ponerMM = () => { cajaMM.checked = HP.menosMovimiento; document.body.classList.toggle('calma', HP.menosMovimiento); };
    cajaMM.addEventListener('change', () => { HP.menosMovimiento = AJ.menosMovimiento = cajaMM.checked; HP.guardarAjustes(); ponerMM(); });
    ponerMM();
    document.getElementById('b-ajustes').addEventListener('click', () => { panel.hidden = !panel.hidden; if (!panel.hidden) { pintar(); if (document.pointerLockElement) document.exitPointerLock(); } });
    pintar();
  })();

  // ---- clima y sonido ----
  const diaNoche = HP.diaNoche = HP.crearDiaNoche(entorno, escena);
  const clima = HP.clima = HP.crearClima(escena, entorno, renderizador, Q);
  const sonido = HP.sonido = HP.crearSonido();
  const audioMundo = HP.crearAudioMundo(jugador, pueblo, vehiculos, trafico);
  const cine = HP.crearCine(camara);
  const telefono = HP.crearTelefono(escena, jugador, misiones);
  const misPueblo = HP.crearMisionesPueblo(escena, jugador, misiones, pueblo, vivo, telefono, trafico, cine);
  const cuervos = HP.crearCuervos(escena, jugador, misiones, trafico, telefono, cine);
  const rendimiento = HP.crearRendimiento(escena, camara, renderizador, jugador, Q, cine);
  const rajaduras = HP.crearRajaduras(escena, camaraTP);
  const combate = HP.crearCombate(escena, camara, jugador, camaraTP, cine);
  const tigre = HP.crearTigre(escena, jugador, camaraTP, combate);
  const grietas = HP.crearGrietas(escena, jugador, camaraTP, { combate, vivo, misiones, terreno, streaming, tigre });
  const trampas = HP.crearTrampas(escena, jugador, { combate, grietas, misiones });
  const dragon = HP.crearDragon(escena, jugador, { combate, cine });
  const historia = HP.crearHistoria(escena, jugador, { misiones, combate, tigre, grietas, vivo, telefono, cine, clima, cuervos, camaraTP, vehiculos });
  const sinFin = HP.crearSinFin(escena, jugador, { combate, grietas, trampas, tigre, telefono, misiones, vehiculos, vivo, camaraTP });
  // en calidad baja, lo chico (menos de 35 cm) no proyecta sombra: casi no se nota y cada sombra es un dibujo más
  if (Q.nombre === 'baja') {
    const esc = new THREE.Vector3(); let sinSombra = 0;
    escena.updateMatrixWorld(true);
    escena.traverse((o) => {
      if (!o.isMesh || !o.castShadow || o.isSkinnedMesh || o.isInstancedMesh || !o.geometry) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      o.getWorldScale(esc);
      if (o.geometry.boundingSphere.radius * Math.max(esc.x, esc.y, esc.z) < 0.35) { o.castShadow = false; sinSombra++; }
    });
    HP.sinSombraChicas = sinSombra;
  }
  // la radio del auto: tecla R o el botón 📻; la vista: tecla C o el botón 🎥 (solo manejando)
  const radio = HP.radio = HP.crearRadio();
  const bVista = document.getElementById('b-vista'), bRadio = document.getElementById('b-radio');
  bVista.addEventListener('click', () => vehiculos.cambiarVista());
  bRadio.addEventListener('click', () => radio.siguiente());
  addEventListener('keydown', (e) => { if (e.code === 'KeyR' && vehiculos.conduciendo) radio.siguiente(); });
  clima.alTrueno = (f) => sonido.trueno(f);
  let distPaso = 0, enSueloAntes = true, vyAntes = 0;
  const BOSQUE = HP.mundo.SECTORES[1];
  function superficie() {
    const p = jugador.pos;
    const W = HP.mundo, mojado = HP.climaU.uMojado.value;
    if (pueblo.interiorEn(p.x, p.z, p.y + 1)) return 'madera'; // piso de los locales
    if (W.enManzana(p.x, p.z) || W.enCalle(p.x, p.z) || W.pesoPueblo(p.x, p.z) > 0.97) return mojado > 0.4 ? 'charco' : 'cemento'; // veredas, calles y plaza
    if (p.y - W.alturaEn(p.x, p.z) > 0.15) return 'madera'; // piso de la casa o del mirador
    if (W.mascaraDesierto(p.x, p.z) > 0.6) return 'arena';
    const m = HP.mundo.leerMapa(p.x, p.z);
    if (m[0] > 0.35 && HP.climaU.uMojado.value > 0.4) return 'charco';
    return m[0] > 0.35 || m[1] > 0.3 ? 'tierra' : 'pasto';
  }
  function sonidos(dt) {
    // pasos según lo recorrido; al correr suenan más fuerte (manejando suena el motor, no los pasos)
    const v = Math.hypot(jugador.vel.x, jugador.vel.z);
    if (jugador.enSuelo && v > 0.8 && !vehiculos.conduciendo) {
      distPaso += v * dt;
      if (distPaso > (v > 6 ? 1.25 : 0.75)) { distPaso = 0; sonido.paso(superficie(), v > 6 ? 1.3 : 1); }
    }
    if (jugador.enSuelo && !enSueloAntes && vyAntes < -4) sonido.aterrizar(Math.min(1, -vyAntes / 14));
    enSueloAntes = jugador.enSuelo; vyAntes = jugador.vel.y;
    const enBosque = Math.hypot(jugador.pos.x - BOSQUE.x, jugador.pos.z - BOSQUE.z) < BOSQUE.r;
    sonido.ambiente(dt, clima, enBosque, jugador.pos.y);
    audioMundo.actualizar(dt);
  }

  // ---- HUD: nombre del sector al entrar ----
  const cartel = document.getElementById('cartel'), coords = document.getElementById('coords'), fpsEl = document.getElementById('fps');
  let sectorActual = null, tCartel = 0;
  HP.mostrarCartel = mostrarCartel;
  function mostrarCartel(s) {
    cartel.querySelector('b').textContent = s.nombre;
    cartel.querySelector('span').textContent = s.aviso;
    cartel.classList.add('visible'); tCartel = 4.5;
  }
  // regiones: la primera vez que entrás a una aparece su nombre en grande
  const regiones = HP.crearRegiones(jugador, (r) => mostrarCartel(r));
  HP.guardado.registrar((d) => { d.jugador = { x: +jugador.pos.x.toFixed(1), z: +jugador.pos.z.toFixed(1), rumbo: +jugador.rumbo.toFixed(2) }; });
  function revisarSector() {
    if (regiones.actualizar() || tCartel > 0) return; // el cartel de la región va primero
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
  let detenido = false, sim = null, tSim = 0;
  function cuadro(ahora) {
    requestAnimationFrame(cuadro);
    const dt = Math.min(0.05, Math.max(0.0005, (ahora - anterior) / 1000)); anterior = ahora; // (nunca negativo: haría saltar todo lo que se mueve suave)
    if (cargando || HP.pausado || detenido) return;
    paso(dt, ahora);
  }
  // entrada simulada por el puente de prueba (x, y: -1..1; saltar, correr, usar)
  function leer() {
    const E0 = HP.leerEntrada();
    const E = cine.activa ? Object.assign({}, E0, { mx: 0, mz: 0, correr: false, saltar: false, adelante: 0, atras: 0, izq: 0, der: 0 }) : E0;
    if (!sim || cine.activa) return E;
    if (sim.usar) { sim.usar = false; misiones.usar && misiones.usar(); }
    return Object.assign({}, E, { mx: sim.x || 0, mz: -(sim.y || 0), correr: !!sim.correr, saltar: !!sim.saltar });
  }
  let cuadroSombra = false;
  function paso(dt, ahora, simulado = false) {
    const E = combate.antes(leer(), dt); // mientras pega, bloquea o rueda se mueve menos
    jugador.actualizar(dt, E, camaraTP.yawMov);
    combate.actualizar(dt); rajaduras.actualizar(dt, ahora / 1000);
    tigre.actualizar(dt, E);
    grietas.actualizar(dt, ahora / 1000);
    trampas.actualizar(dt, ahora / 1000); dragon.actualizar(dt);
    misiones.actualizar(dt, ahora / 1000);
    vehiculos.actualizar(dt, E);
    vivo.actualizar(dt, ahora / 1000);
    pueblo.actualizar(dt);
    trafico.actualizar(dt);
    luz.actualizar(dt, ahora / 1000);
    { const maneja = !!vehiculos.conduciendo; radio.actualizar(dt, maneja); if (bVista.hidden === maneja) { bVista.hidden = bRadio.hidden = !maneja; } }
    agua.actualizar(dt, ahora / 1000, jugador);
    camaraTP.actualizar(dt, E);
    combate.despuesCamara(dt);
    cine.actualizar(dt);
    camara.updateMatrixWorld(); streaming.recortar(camara); if (pasto.recortar) pasto.recortar(camara);
    rendimiento.actualizar(dt);
    telefono.actualizar(dt, ahora / 1000);
    misPueblo.actualizar(dt, ahora / 1000);
    cuervos.actualizar(dt, ahora / 1000);
    historia.actualizar(dt, ahora / 1000); sinFin.actualizar(dt, ahora / 1000);
    entorno.seguir(jugador.pos, ahora / 1000);
    diaNoche.actualizar(dt);
    clima.actualizar(dt, ahora / 1000, camara.position);
    sonidos(dt);
    streaming.actualizar(dt, jugador.pos);
    terreno.actualizar(jugador.pos); pasto.actualizar(dt, jugador.pos);
    // las sombras se rehacen cuadro por medio (no se nota y ahorra cientos de dibujos); en el celular lo maneja rendimiento.js
    if (!HP.esTactil) { renderizador.shadowMap.autoUpdate = false; renderizador.shadowMap.needsUpdate = (cuadroSombra = !cuadroSombra); }
    if (!simulado) post.render();
    if (!simulado) HP.gobernarCalidad(ahora, renderizador, entorno.sol, streaming);

    recorrido += Math.hypot(jugador.vel.x, jugador.vel.z) * dt;
    if (recorrido > 6 && !ayuda.classList.contains('oculta')) ayuda.classList.add('oculta');
    if (tCartel > 0 && (tCartel -= dt) <= 0) cartel.classList.remove('visible');
    if ((cuadros & 15) === 0) {
      revisarSector();
      // hacia dónde mira la cámara: 0° = norte (-Z), 90° = este (+X)
      const a = (Math.atan2(-Math.sin(camaraTP.yaw), Math.cos(camaraTP.yaw)) * 180 / Math.PI + 360) % 360;
      coords.textContent = (diaNoche.esNoche && clima.nombre === 'despejado' ? '🌙' : clima.icono) + ' ' + diaNoche.texto() + ' · ' + RUMBOS[Math.round(a / 45) % 8] + ' · ' + Math.round(jugador.pos.x) + ', ' + Math.round(jugador.pos.z) + ' · alt ' + Math.round(jugador.pos.y) + ' m';
    }
    cuadros++;
    if (ahora - tFps > 1000) { fpsEl.textContent = Math.round(cuadros * 1000 / (ahora - tFps)) + ' fps · ' + (Q.ultra ? 'ultra' : Q.nombre); cuadros = 0; tFps = ahora; }
  }
  // ---------- puente de prueba: un script juega con el reloj fijo, sin depender de la computadora ----------
  globalThis.__juego = { version: 1, semilla: 1, mundo: { scene: escena, camera: camara, renderer: renderizador },
    detener() { detenido = true; }, seguir() { detenido = false; anterior = performance.now(); },
    avanzar(segundos, dibujar = true) { const h = 1 / 30, n = Math.max(1, Math.round(segundos / h)); for (let i = 0; i < n; i++) { tSim += h; paso(h, tSim * 1000, true); } if (dibujar) post.render(); return this.estado(); },
    dibujar: () => post.render(),
    estado: () => ({ x: +jugador.pos.x.toFixed(2), y: +jugador.pos.y.toFixed(2), z: +jugador.pos.z.toFixed(2), paso: misiones.estado.paso, id: HP.historia.id, hora: +diaNoche.hora.toFixed(2), maneja: vehiculos.conduciendo ? vehiculos.conduciendo.id : null, cargando, pausado: !!HP.pausado }),
    entrada: (a) => { sim = a ? Object.assign({}, a) : null; },
    reiniciar(s = 1) { this.semilla = s; sim = null; return this.estado(); },
    info: () => ({ llamadas: renderizador.info.render.calls, triangulos: renderizador.info.render.triangles, geometrias: renderizador.info.memory.geometries, texturas: renderizador.info.memory.textures, nivel: Q.nombre, ancho: innerWidth, alto: innerHeight }) };
  tSim = performance.now() / 1000;
  requestAnimationFrame(cuadro);
  window.__mundo = { sinFin, historia, cuervos, pasto, trampas, grietas, tigre, combate, rendimiento, cine, telefono, misPueblo, audioMundo, luz, trafico, pueblo, escena, camara, renderizador, jugador, camaraTP, entorno, terreno, streaming, perro, misiones, clima, sonido, regiones, vehiculos, diaNoche, vivo, agua, post };
})();
