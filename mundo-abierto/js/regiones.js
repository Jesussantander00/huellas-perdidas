// ============================================================
// Mundo abierto · regiones del mapa
// ============================================================
// El mundo se arma por regiones conectadas. Cada región tiene un centro, un
// radio y un texto. Al entrar por primera vez a una región se "descubre": se
// anota en el guardado y aparece su nombre en grande.
// Por ahora solo el Valle se puede recorrer; el Paso de la Montaña y el Cañón
// del desierto ya están ubicados para las etapas siguientes (al este del valle,
// pasando la granja) y en el mapa se ven como "sin descubrir".
(function () {
  const HP = window.HP = window.HP || {};

  HP.REGIONES = [
    { id: 'valle', nombre: 'Valle del Despertar', x: -10, z: -75, r: 255, disponible: true,
      aviso: 'Región descubierta' },
    { id: 'paso', nombre: 'Paso de la Montaña', x: 330, z: -175, r: 90, disponible: false,
      aviso: 'Región descubierta · el camino al desierto' },
    { id: 'canon', nombre: 'Cañón del desierto', x: 720, z: -260, r: 320, disponible: false,
      aviso: 'Región descubierta · aquí se llevaron a tu perro' },
  ];

  HP.crearRegiones = function (jugador, alDescubrir) {
    const D = HP.guardado.datos.regiones;
    let actual = null;
    function buscar(x, z) {
      let mejor = null, dMejor = Infinity;
      for (const r of HP.REGIONES) {
        const d = Math.hypot(x - r.x, z - r.z) / r.r;
        if (d < 1 && d < dMejor) { mejor = r; dMejor = d; }
      }
      return mejor;
    }
    return {
      get actual() { return actual; },
      descubierta: (id) => D.descubiertas.includes(id),
      buscar,
      // devuelve true si en este cuadro se descubrió una región nueva
      actualizar() {
        const r = buscar(jugador.pos.x, jugador.pos.z);
        if (r) actual = r;
        if (r && !D.descubiertas.includes(r.id)) {
          D.descubiertas.push(r.id);
          HP.guardado.guardar();
          if (alDescubrir) alDescubrir(r);
          return true;
        }
        return false;
      },
    };
  };
})();
