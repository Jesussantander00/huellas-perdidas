// ============================================================
// Mundo abierto · guardado general del juego
// ============================================================
// Un solo lugar para todo el progreso: dónde está el jugador, el perro, la
// mochila, los huesos de cada región, el paso de cada misión, las regiones
// descubiertas y los desafíos clásicos completados. Se guarda en el navegador
// (localStorage). Si había una partida del formato anterior, se pasa a este.
(function () {
  const HP = window.HP = window.HP || {};
  const CLAVE = 'hp_juego_v2', VIEJA = 'hp_mundo_v1';

  const nueva = () => ({
    version: 2,
    jugador: null,                       // { x, z, rumbo }
    perro: { sigue: false },             // true cuando ya te acompaña
    inventario: [],                      // ids de objetos (plato, collar, pelota…)
    huesos: { valle: [] },               // por región: índices de los huesos juntados
    misiones: { 'huellas-valle': { paso: 0 }, rugido: { paso: 0 } }, // rugido: la historia (historia.js); huellas-valle: la vieja búsqueda del perro
    regiones: { descubiertas: [] },
    clasicos: { completados: [] },       // niveles clásicos jugados como desafío
    secundarias: {},                     // misiones secundarias (gallinas, carrera del cañón)
    hora: null,                          // hora del día (ciclo de día y noche)
    tiempoJugado: 0,                     // segundos
  });

  // completa lo que falte (por si una partida vieja no tiene algún campo nuevo)
  function completar(d) {
    const n = nueva();
    for (const k in n) if (d[k] === undefined) d[k] = n[k];
    for (const k in n.huesos) if (!d.huesos[k]) d.huesos[k] = [];
    for (const k in n.misiones) if (!d.misiones[k]) d.misiones[k] = n.misiones[k];
    return d;
  }

  function leer() {
    if (new URLSearchParams(location.search).has('nuevo')) return nueva();
    try {
      const d = JSON.parse(localStorage.getItem(CLAVE) || 'null');
      if (d && d.version === 2) return completar(d);
      // partida del formato anterior (pasos 7 a 9 del mundo abierto)
      const v = JSON.parse(localStorage.getItem(VIEJA) || 'null');
      if (v) {
        const d2 = nueva();
        d2.misiones['huellas-valle'].paso = v.paso || 0;
        d2.inventario = v.items || [];
        d2.huesos.valle = v.huesos || [];
        d2.perro.sigue = !!v.perro;
        if (v.pos) d2.jugador = { x: v.pos.x, z: v.pos.z, rumbo: 0 };
        return d2;
      }
    } catch (e) {}
    return nueva();
  }

  const datos = leer();
  const antes = [];   // funciones que actualizan los datos justo antes de guardar
  let inicio = performance.now();

  HP.guardado = {
    datos,
    // registrar(fn): fn se llama antes de cada guardado (p. ej. para anotar la posición)
    registrar(fn) { antes.push(fn); },
    guardar() {
      for (const fn of antes) { try { fn(datos); } catch (e) {} }
      const ahora = performance.now(); datos.tiempoJugado += (ahora - inicio) / 1000; inicio = ahora;
      try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) {}
    },
    // borra la partida y vuelve a empezar desde cero
    reiniciar() {
      try { localStorage.removeItem(CLAVE); localStorage.removeItem(VIEJA); } catch (e) {}
      location.replace(location.pathname);
    },
  };
  addEventListener('pagehide', () => HP.guardado.guardar());
})();
