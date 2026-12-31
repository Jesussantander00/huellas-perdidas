# Plan de mejora «Gráficos ultra»

Elegido por Jesús: **gráficos ultra · cámara tipo GTA · prioridad gráficos · computadora y celular**.

## Reglas

- Se mejora **este** juego. No se empieza de nuevo ni se hace otro mundo.
- No se saca nada: historia, misiones, personajes, coleccionables, niveles clásicos, modo carrera y partidas guardadas.
- **El compañero sigue siendo Brasa, el tigre.** El plan pegado hablaba de «la búsqueda del perro»; Jesús ya la había cambiado por Brasa. Las huellas del comienzo pasan a ser las del cachorro de tigre.
- Una fase por vez. Al terminar cada una: se juega, se sacan fotos de antes y después del mismo lugar a la misma hora y se mide la fluidez.
- Metas: 60 imágenes por segundo en computadora con placa buena, 50 con placa integrada, 30 en celular.
- No se sube nada (Vercel, artifact ni GitHub) sin el sí de Jesús.

## Qué pedía el plan y cómo está

| Pedido | Estado |
|---|---|
| Perfiles de calidad (ultra, alta, media, baja) | ✅ hecho. Se elige solo según la placa y se puede cambiar en ⚙️ |
| Bajar calidad solo si va lento (resolución variable) | ✅ hecho |
| Sombra en los rincones, rayos de sol, nitidez | ✅ hecho (solo en ultra) |
| Texturas de más resolución con relieve | ✅ suelo, casas y calles a 1024. Falta: 2048 cerca |
| Día y noche, nubes, lluvia, niebla, viento, relámpagos | ✅ ya estaba; se corrigieron nubes quemadas y noches demasiado claras |
| Vegetación por distancia, dibujada en grupo | ✅ ya estaba; en ultra llega más lejos |
| Cámara tipo GTA, con choques y distancia | ✅ ya estaba (fase 1). Falta: elegir la distancia en ⚙️ |
| Choques realistas | ✅ hecho: peso, giro, abolladuras, vidrio, humo |
| Reflejos en agua, charcos y autos | 🟡 charcos y autos reflejan el cielo, no las casas |
| Pueblo con vida: carteles, vidrieras, manchas, cables, basura | 🟡 falta (fase 3) |
| Escena de presentación | 🟡 hay escenas de historia; falta la entrada aérea (fase 5) |
| Texturas comprimidas para la placa | ⬜ falta (fase 6) |
| Actualizar el motor gráfico (Three.js) | ⬜ al final y en una copia aparte: cambia toda la luz y puede romper cosas |

## Fases

1. **Base ultra — hecha.** Modo ultra, texturas nítidas, luz corregida, bordes de calles, árboles lejanos y charcos.
2. **Brasa.** Que parezca un tigre de verdad: primero buscar un modelo libre con animaciones y mostrar 2 o 3 opciones con licencia y peso; si ninguno sirve, rehacerlo. Conserva edades, ataque, rugido, montura y colores.
3. **Pueblo y paisaje.** Manchas y desgaste en paredes, vidrieras, carteles, tachos, macetas y toldos; montañas y cañón sin rayas; rocas y troncos fundidos con el suelo; texturas de 2048.
4. **Celular.** «Esquivar» no tapa «usar», «rastrear» no tapa «fijar»; en la pelea se esconden los carteles que estorban. Probar en 844×390 y 667×375.
5. **Presentación de cine.** Vuelo sobre el valle → casa de Nico → la tormenta → la primera huella → la cámara baja y queda detrás de Nico sin corte. Se puede saltar.
6. **Reflejos y rendimiento.** Reflejo del entorno en lago, charcos y autos (ultra); texturas comprimidas; medir memoria.
7. **Cierre.** Jugar toda la historia con el robot, armar las dos versiones, fotos finales y publicar con el sí de Jesús.

## Hasta dónde se puede llegar

GTA V o Red Dead 2 son juegos de decenas de gigas hechos por cientos de personas; un juego que abre en el navegador no llega a eso. La meta realista es un **mundo abierto independiente con buena luz, materiales reales y movimientos naturales**, que ande en un celular.

## Mediciones de la fase 1 (1920×1080)

| Placa | Casa | Pueblo | Bosque | Granja |
|---|---|---|---|---|
| NVIDIA GTX 1650, ultra | 73 | 74 | 68 | 81 |
| AMD integrada, alta | 42 | 39 | 32 | 46 |
| AMD integrada, alta, con el ajuste automático de tamaño (75 %) | 54 | 53 | 42 | 61 |

El bosque con la placa integrada todavía queda debajo de 50; ahí el juego sigue bajando detalle solo.
Celular: solo se probó en una pantalla simulada de 844×390; falta un celular de verdad.
