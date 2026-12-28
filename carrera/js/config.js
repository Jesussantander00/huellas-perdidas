// Ajustes de calidad de cada efecto. El regulador automático de main.js
// los baja en este orden si el juego cae por debajo de 50 imágenes por segundo.
export const CALIDAD = {
  pixelRatioMax: 2,
  escalaAO: 0.5,      // resolución del AO respecto a la pantalla (bajado de 1 a 0,5 en el paso 4)
  muestrasAO: 8,      // bajado de 12 a 8 en el paso 4
  ao: 1,              // 0 = apagado
  mapaSombras: 2048,
  sombraSuave: 1,
  escalaReflejo: 0.5, // resolución de la reflexión del agua
  niebla: 1,
  escalaNiebla: 0.5,  // la niebla se calcula a media resolución
  pasosNiebla: 16,
  bloom: 1,
  escalaBloom: 0.5,
  exposicion: 1.2,
};

// Para pruebas: ?q.escalaAO=0.5&q.ao=0 cambia un ajuste desde la dirección.
for (const [k, v] of new URLSearchParams(location.search)) {
  if (k.startsWith('q.') && k.slice(2) in CALIDAD) CALIDAD[k.slice(2)] = Number(v);
}

// Parámetros del recorrido compartidos por el juego y los shaders.
export const PISTA = {
  medioAncho: 22,        // distancia del centro a la pared del acantilado (m)
  largoTramo: 80,        // largo de cada tramo generado (m)
  tramosDelante: 9,
  tramosDetras: 2,
};

// Centro de la pista en X según la coordenada Z (la carrera avanza hacia -Z).
export function centroX(z) {
  return 18 * Math.sin(z * 0.006) + 9 * Math.sin(z * 0.0157 + 1.3);
}
export function pendienteX(z) {
  return 18 * 0.006 * Math.cos(z * 0.006) + 9 * 0.0157 * Math.cos(z * 0.0157 + 1.3);
}
