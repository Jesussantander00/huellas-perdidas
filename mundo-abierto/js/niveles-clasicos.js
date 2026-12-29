// Huellas Perdidas · mundo abierto · los 10 niveles clásicos, como datos.
// Copia exacta de configuracionNiveles del juego clásico (index.html): plataformas, obstáculos,
// poderes, puntos de control y meta en unidades del nivel 2D (x hacia la meta, y hacia arriba).
// desafios-3d.js los arma en 3D dentro del mundo, junto a cada piedra de desafío.
(function () {
  const HP = (window.HP = window.HP || {});
  HP.NIVELES_CLASICOS = [
    // NIVEL 1 — diseñado en 5 secciones con progresión de dificultad:
    // 1) Zona Segura: plataforma larga y plana, sin nada, para probar controles.
    // 2) El Salto de Fe: un pozo angosto y fácil de saltar.
    // 3) El Peligro Estático: plataforma amplia con un obstáculo quieto en el medio.
    // 4) El Gancho Emocional: un escalón más alto, desde donde ya se ve al perro.
    // 5) La Prueba Final: un patrullero justo antes de la meta.
    // NIVEL 1 EXTENDIDO — ahora con 6 tramos:
    // 1) Zona Segura        4) El Descubrimiento (power-up de Doble Salto)
    // 2) El Salto de Fe     5) La Transición (trigger en x=29 → zona rural)
    // 3) Peligro Estático   6) El Reto Final (abismos grandes + trampas de oso)
    { tema: 'pasto', inicioPersonaje: { x: -6, y: 3 },
      transicion: { x: 29, temaDestino: 'rural' }, // NUEVO: al cruzar x=29, el cielo/niebla vira a atardecer rural
      plataformas: [
        { x: -2, y: -1, ancho: 16, alto: 1 },  // 1) Zona Segura: -10 a 6
        { x: 15, y: -1, ancho: 14, alto: 1 },  // 2)+3) Salto de fe + Peligro estático: 8 a 22
        { x: 25, y: 0.5, ancho: 4, alto: 1 },  // 4) Escalón del Descubrimiento (acá está el power-up): 23 a 27
        { x: 34, y: -1, ancho: 10, alto: 1 },  // 5) Ya cruzando la transición, con un patrullero: 29 a 39
        { x: 48, y: -1, ancho: 8, alto: 1 },   // 6) Reto Final, primer tramo: 44 a 52 (abismo de 5 unidades para llegar, el doble que antes)
        { x: 62, y: -1, ancho: 14, alto: 1 },  // 6) Tramo final con la meta: 55 a 69
      ],
      obstaculos: [
        { x: 15, y: 0.5, ancho: 1, alto: 1 },                                              // 3) Peligro estático (pinchos)
        { x: 32, y: 0.5, ancho: 1, alto: 1, mueve: true, rango: 2, tipo: 'trampa' },        // 5) Patrullero, recién entrando a la zona rural
        { x: 48, y: 0.5, ancho: 1, alto: 1, tipo: 'trampa' },                               // 6) Trampa de oso quieta, en pleno abismo doble
        { x: 61, y: 0.5, ancho: 1, alto: 1, mueve: true, rango: 2.5, tipo: 'trampa' },      // 6) Última trampa, justo antes de llegar al perro
      ],
      poderes: [
        { x: 25, y: 1.6, tipo: 'dobleSalto' }, // 4) El power-up, flotando sobre el escalón del Descubrimiento
      ],
      checkpoints: [ { x: 36, y: 0 } ], // bandera de punto de control en la zona rural
      meta: { x: 65, y: 3.5 } },
    { tema: 'pasto', inicioPersonaje: { x: -5, y: 3 },
      plataformas: [ { x: 0, y: -1, ancho: 40, alto: 1 }, { x: -3, y: 2, ancho: 3, alto: 0.5 },
        { x: 4, y: 3.5, ancho: 3, alto: 0.5 }, { x: 11, y: 2, ancho: 3, alto: 0.5 } ],
      obstaculos: [ { x: 7, y: 0.5, ancho: 1, alto: 1 }, { x: 14, y: 0.5, ancho: 1, alto: 1 } ], meta: { x: 18, y: 4 } },
    { tema: 'pasto', inicioPersonaje: { x: -5, y: 3 },
      plataformas: [ { x: -3, y: -1, ancho: 10, alto: 1 }, { x: 14, y: -1, ancho: 16, alto: 1 },
        { x: 2, y: 1, ancho: 2, alto: 0.5 }, { x: 9, y: 2.5, ancho: 3, alto: 0.5 } ],
      obstaculos: [ { x: 12, y: 0.5, ancho: 1, alto: 1 }, { x: 18, y: 0.5, ancho: 1, alto: 1 } ], meta: { x: 21, y: 4 } },
    { tema: 'pasto', inicioPersonaje: { x: -5, y: 3 },
      plataformas: [ { x: -3, y: -1, ancho: 8, alto: 1 }, { x: 4, y: 1, ancho: 2, alto: 0.5 },
        { x: 9, y: 2, ancho: 2, alto: 0.5 }, { x: 14, y: 1, ancho: 2, alto: 0.5 }, { x: 19, y: -1, ancho: 10, alto: 1 } ],
      obstaculos: [ { x: 9, y: 3, ancho: 1, alto: 1, mueve: true, rango: 1.2 }, { x: 19, y: 0.5, ancho: 1, alto: 1 } ], meta: { x: 22, y: 4 } },
    { tema: 'pasto', inicioPersonaje: { x: 0, y: 1 },
      plataformas: [ { x: 0, y: -1, ancho: 6, alto: 1 }, { x: 2, y: 1, ancho: 2, alto: 0.5 },
        { x: -1, y: 3, ancho: 2, alto: 0.5 }, { x: 2, y: 5, ancho: 2, alto: 0.5 }, { x: -1, y: 7, ancho: 2, alto: 0.5 } ],
      obstaculos: [ { x: 2, y: 2.5, ancho: 1, alto: 1 }, { x: -1, y: 4.5, ancho: 1, alto: 1 } ], meta: { x: -1, y: 8 } },
    { tema: 'ciudad', inicioPersonaje: { x: -6, y: 3 },
      plataformas: [ { x: -6, y: -1, ancho: 6, alto: 1 }, { x: 2, y: -1, ancho: 6, alto: 1 },
        { x: 10, y: -1, ancho: 6, alto: 1 }, { x: 18, y: -1, ancho: 10, alto: 1 },
        { x: -1, y: 1.5, ancho: 2, alto: 0.5 }, { x: 6, y: 1.5, ancho: 2, alto: 0.5 } ],
      obstaculos: [ { x: 14, y: 0.5, ancho: 1, alto: 1 }, { x: 20, y: 0.5, ancho: 1, alto: 1 } ], meta: { x: 23, y: 4 } },
    { tema: 'ciudad', inicioPersonaje: { x: -5, y: 3 },
      plataformas: [ { x: 10, y: -1, ancho: 40, alto: 1 }, { x: -2, y: 1.5, ancho: 2, alto: 0.5 } ],
      obstaculos: [ { x: 3, y: 0.5, ancho: 1, alto: 1 }, { x: 6, y: 0.5, ancho: 1, alto: 1, mueve: true, rango: 1 },
        { x: 9, y: 0.5, ancho: 1, alto: 1 }, { x: 16, y: 0.5, ancho: 1, alto: 1, mueve: true, rango: 1.5 } ], meta: { x: 24, y: 4 } },
    { tema: 'ciudad', inicioPersonaje: { x: -6, y: 3 },
      plataformas: [ { x: -6, y: -1, ancho: 6, alto: 1 }, { x: -1, y: 1, ancho: 1.5, alto: 0.5 },
        { x: 3, y: 2.5, ancho: 1.5, alto: 0.5 }, { x: 7, y: 4, ancho: 1.5, alto: 0.5 },
        { x: 11, y: 2.5, ancho: 1.5, alto: 0.5 }, { x: 15, y: 1, ancho: 1.5, alto: 0.5 }, { x: 19, y: -1, ancho: 10, alto: 1 } ],
      obstaculos: [ { x: 7, y: 5, ancho: 1, alto: 1 } ], meta: { x: 22, y: 4 } },
    { tema: 'ciudad', inicioPersonaje: { x: -6, y: 3 },
      plataformas: [ { x: -6, y: -1, ancho: 6, alto: 1 }, { x: 3, y: -1, ancho: 6, alto: 1 },
        { x: 12, y: -1, ancho: 6, alto: 1 }, { x: 21, y: -1, ancho: 6, alto: 1 }, { x: 30, y: -1, ancho: 10, alto: 1 },
        { x: 0, y: 1.5, ancho: 2, alto: 0.5 }, { x: 9, y: 1.5, ancho: 2, alto: 0.5 }, { x: 18, y: 1.5, ancho: 2, alto: 0.5 } ],
      obstaculos: [ { x: 6, y: 0.5, ancho: 1, alto: 1 }, { x: 15, y: 0.5, ancho: 1, alto: 1, mueve: true, rango: 1.8 },
        { x: 24, y: 0.5, ancho: 1, alto: 1 }, { x: 27, y: 0.5, ancho: 1, alto: 1, mueve: true, rango: 1.2 } ], meta: { x: 34, y: 4 } },
    { tema: 'ciudad', inicioPersonaje: { x: -6, y: 3 },
      plataformas: [ { x: -6, y: -1, ancho: 6, alto: 1 }, { x: 4, y: -1, ancho: 4, alto: 1 },
        { x: -1, y: 1.5, ancho: 1.5, alto: 0.5 }, { x: 3, y: 3, ancho: 1.5, alto: 0.5 },
        { x: 7, y: 4.5, ancho: 1.5, alto: 0.5 }, { x: 11, y: 3, ancho: 1.5, alto: 0.5 }, { x: 15, y: -1, ancho: 14, alto: 1 } ],
      obstaculos: [ { x: 6, y: 0.5, ancho: 1, alto: 1 }, { x: 7, y: 5.5, ancho: 1, alto: 1 },
        { x: 18, y: 0.5, ancho: 1, alto: 1 }, { x: 21, y: 0.5, ancho: 1, alto: 1 } ], meta: { x: 24, y: 4 } },
  ];
})();
