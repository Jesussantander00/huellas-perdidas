# Huellas Perdidas

Juego de plataformas en 3D para el navegador. Un chico con bufanda recorre 10 niveles para encontrar a su perro perdido. Además hay un mundo extra: una carrera en el desierto donde maneja un auto para rescatar al perro de un secuestrador.

- **Enlace para jugar:** https://claude.ai/artifact/KeU8QsKofoWmn9TFoEQr3d
- **Tecnología:** Three.js r128, HTML y JavaScript, sin servidor. Funciona en computadora y en celular (con botones táctiles).
- **Idiomas:** español e inglés.

---

## 1. Historia y objetivo

El perro se perdió. En cada nivel, el personaje corre, salta y esquiva peligros siguiendo sus huellas hasta alcanzarlo en la meta. En el último nivel hay que vencer a un jefe, el **Gran Jabalí**, para liberar el paso hacia el perro.

## 2. Controles

| Acción | Teclado | Celular |
|---|---|---|
| Moverse | ← → (o A / D) | Palanca táctil flotante |
| Saltar (doble salto con el poder) | Espacio, ↑ o W | Botón de salto |
| Dash (impulso) | Shift o K | Botón ⚡ |
| Golpe en picada (en el aire) | ↓ o S | — |
| Ladrido de radar (señala el camino) | B | — |
| Reiniciar nivel | R (pide confirmación) | Menú de pausa |
| Silenciar | M | Botón de sonido |
| Siguiente nivel en la pantalla de victoria | Enter | Botón |
| Guardar punto de control (modo práctica) | C | — |

También funciona con un mando de consola (el botón X hace el dash). Los botones táctiles se pueden mover y cambiar de tamaño.

### Movimiento avanzado
- *Coyote time*: se puede saltar un instante después de dejar el borde.
- El salto se recuerda si apretás un poco antes de tocar el suelo.
- El salto es más alto cuanto más tiempo mantenés el botón.
- Deslizamiento, planeo con la bufanda, salto largo agachado e impulso después del dash.
- Rebote perfecto en los trampolines si saltás justo a tiempo.

## 3. Los 10 niveles

| # | Nombre | Ambiente |
|---|---|---|
| 1 | El Despertar | Pradera verde (tutorial) |
| 2 | Salto de Fe | Pradera y zona rural |
| 3 | Peligro Estático | Otoño |
| 4 | Gancho Emocional | Otoño |
| 5 | La Torre | Atardecer |
| 6 | Ciudad al Atardecer | Montaña nevada / ciudad |
| 7 | Bajo la Tormenta | Ciudad de noche con lluvia |
| 8 | Saltos entre Azoteas | Montaña nevada / azoteas |
| 9 | Noche de Lluvia | Cueva de cristales |
| 10 | La Prueba Final | Jefe: el Gran Jabalí (3 fases, se le pisa la cabeza 3 veces) |

Los niveles se desbloquean en orden. Hay un **mapa del mundo** con un camino en forma de serpiente para elegir nivel.

**Nivel bonus "Fiesta de huesos":** se abre al juntar 30 estrellas. También hay un **final secreto**.

## 4. Elementos del juego

**Para juntar**
- Huesos (con imán de huesos como mejora), hueso dorado, cofres y cajas que se rompen.
- Estrellas: hasta 3 por nivel según el desempeño, más estrellas secretas.

**Poderes**
- Doble salto, escudo, reloj, multiplicador x2 y alas.

**Peligros y enemigos**
- Pinchos (algunos con ritmo), trampas de oso y péndulos.
- Escarabajos y ranas que se pueden pisar, avispas voladoras y cuervos que atacan en picada.
- Plataformas que se caen, superficies de hielo y barro, ráfagas de viento.

**Mecanismos**
- Plataformas móviles, trampolines, rieles, tirolesa y cinta transportadora.
- Cañón de madera que te dispara.
- Interruptor que abre un puente y plataformas rojas y azules que se turnan.
- Puntos de control con bandera en todos los niveles.

## 5. Modos de juego

- **Normal**
- **Relajado**: más fácil.
- **Contrarreloj**, con un fantasma de tu mejor carrera.
- **Reto / desafío diario**, con misiones y racha diaria.
- **Infinito**: niveles que se generan sin fin.
- **Práctica**: guardás tus propios puntos de control con la tecla C.
- **Modo Espejo**: los niveles invertidos.
- **Sin HUD**: sin la información en pantalla.

## 6. Progreso y extras

- Récords, rangos de D a S y estadísticas.
- Logros y un bestiario de los enemigos.
- **Tienda de huesos**: colores de bufanda, estelas, efectos de victoria y mejoras del dash.
- Bufanda en 5 colores (roja, azul, verde, amarilla y violeta).
- Modo foto, tarjeta para compartir y copia de seguridad del progreso.
- El progreso se guarda solo en el navegador.

### Accesibilidad y ajustes
- Calidad gráfica automática o manual (baja, media, alta).
- Volumen de música y de efectos por separado, subtítulos, vibración y pantalla completa.
- Pausa automática al cambiar de pestaña.

## 7. Mundo extra: Cañón del desierto 🏜️

Se abre con el botón **"🏜️ Mundo extra: Cañón del desierto"** en la pantalla de inicio.

- **Qué es:** una carrera en 3D por un cañón del desierto contra 5 rivales.
- **Historia:** el personaje maneja un auto descapotable con jaula antivuelco. Un secuestrador en un auto negro lleva al perro. Hay que alcanzarlo y quedarse a su lado un segundo: el perro salta al asiento del acompañante.
- **Controles:** flechas en el teclado, o botones de izquierda, derecha, freno y acelerador en el celular.
- **Pantalla:** barra de progreso 🚗 → 🐶 → 🏁, posición abajo a la izquierda y km/h abajo a la derecha.
- **Final:** tarjeta de victoria o de derrota, con opción de reintentar. Cada rescate suma una marca ✓ en el botón del menú.

**Gráficos de la carrera:** arena con ruido procedural, rocas con relieve, autos con pintura, cromo y óxido, sombras suaves, charcos con reflejo, polvo volumétrico, fuego del escape con bloom y color ACES.

## 7b. Mundo abierto (prueba): Valle del Despertar 🌄

El nuevo rumbo del juego: una aventura 3D de mundo abierto, con realismo cinematográfico, para PC y celular. Se construye por sectores. Se abre desde el menú con **"🌄 Mundo abierto (prueba)"** y vive en `mundo-abierto/`, separado de los 10 niveles clásicos y de la carrera.

**Hecho (pasos 1 a 3 del plan):**
- Estructura nueva en módulos: `calidad-grafica.js`, `mundo-abierto.js` (mapa y terreno), `entorno-3d.js` (cielo, sol, luz HDRI y niebla), `controles.js`, `jugador-3d.js`, `camara-3d.js` y `main.js`.
- Movimiento libre en X y Z relativo a la cámara: caminar (4,2 m/s), correr con Shift (8,5 m/s) y saltar (1,1 m). No se pueden trepar pendientes de más de ~47° ni salir del valle.
- Cámara de tercera persona amortiguada: mouse (clic para bloquearlo, Esc lo suelta) o dedo, rueda para zoom, vuelve sola detrás del jugador y se acerca si una loma lo tapa.
- Terreno de unos 1,9 km de lado, más denso cerca del valle: pradera, colina del mirador (41 m), anillo de montañas con nieve en las cumbres y un camino de tierra que une los 5 sectores (pradera → bosque → zona rural → colina → zona de búsqueda). También tiene campos arados y lugares ya aplanados para la casa, la granja, el mirador y el claro de búsqueda.
- Suelo con texturas reales de Poly Haven mezcladas a dos escalas, más roca en lo empinado, suelo de hojas en el bosque y camino pintado.
- Al entrar a cada sector aparece su nombre. Arriba se ven la brújula y las coordenadas.
- Calidad alta (PC) o media (celular), o forzada con `?calidad=alta|media|baja`. Si los fps caen, baja sola la nitidez y después las sombras.
- Controles táctiles: palanca, arrastrar para mirar, botones de saltar y correr.

**Hecho (pasos 4 a 9):**
- **Vegetación y rocas** (`entorno-3d.js`, `streaming-mundo.js`): unas 16.900 plantas y rocas del paquete de naturaleza (2.000 árboles, 265 rocas, 400 arbustos y 14.000 matas de pasto), repartidas según la zona: bosque espeso, árboles sueltos en la pradera, rocas en la colina y nada sobre el camino ni los campos. Se dibujan con instancias y se cargan por trozos alrededor del jugador. Los árboles lejanos pasan a siluetas simples, así el valle se ve lleno hasta las montañas.
- **Construcciones** (`construcciones.js`): la casa con la casita del perro, el granero rojo con galpón, fardos y bebedero, cercas en los campos y el corral (se pueden saltar), el mirador de la colina con catalejo, el campamento abandonado (carpa, fogón y tronco) y carteles en los cruces.
- **Colisiones** contra árboles, rocas, paredes y cercas, con altura: lo bajo se salta.
- **El niño y el perro** (`jugador-3d.js`, `perro-3d.js`): el jugador es el niño del juego con sus animaciones (corre más lento al caminar, salta, cae y aterriza). El Shiba Inu empieza perdido en el campamento: olfatea, mira y come. Al encontrarlo salta de alegría y después te sigue caminando o galopando, y se queda mirándote cuando parás.
- **Primera misión, "Huellas en el valle"** (`misiones.js`): 1) revisar la casita del perro (plato lleno), 2) seguir sus huellas hasta el collar en el bosque, 3) seguirlas hasta la pelota en el granero, 4) mirar por el catalejo del mirador (la cámara gira sola hacia el campamento) y 5) llegar al campamento y encontrarlo. Una columna de luz y una flecha marcan el objetivo y muestran la distancia. Al terminar aparece un cartel y el perro queda como compañero.
- **12 huesos escondidos** por el valle, con contador arriba a la derecha.
- **Mochila** (I o 🎒) con lo que encontraste, **mapa** (M o 🗺️) dibujado del terreno real con sectores, camino, objetivo ⭐, huesos y perro, y **guardado automático** (cada 5 s y en cada logro). "Empezar de nuevo" está en el mapa.
- **Celular:** palanca, arrastrar para mirar, dos dedos para zoom, botones de saltar, correr, usar ✋, mapa y mochila. Ajustado para pantallas bajas en horizontal.
- **Rendimiento:** pantalla de carga (mientras carga no se dibuja nada, así los modelos se leen sin competir con el dibujado: de ~18 s a ~1,3 s en la prueba), compilación previa de materiales (sin tirones la primera vez que aparece cada árbol), sombras solo cerca y un ajuste automático que, si bajan los fps, baja primero la nitidez, después acerca el detalle de la vegetación y por último achica las sombras. Medido: alta ≈ 1,3 M triángulos y 390 dibujos, media ≈ 0,8 M y 270, baja ≈ 0,75 M y 240.

- **Clima** (`clima.js`): el tiempo cambia solo (sol → nublado → lluvia → tormenta → nublado). Las nubes tapan el sol y bajan las sombras, llueve alrededor del jugador, el suelo se moja (más oscuro, con brillo y charcos en el camino) y se seca despacio, la niebla se cierra y en tormenta hay relámpagos con trueno. El ícono del tiempo aparece junto a la brújula. Para fijarlo: `?clima=despejado|nublado|lluvia|tormenta`.
- **Viento:** el pasto, las flores y las copas de los árboles se mueven, más fuerte con mal tiempo y en ráfagas.
- **Sonido** (`sonido.js`, sintetizado, sin archivos): viento, lluvia, pájaros cuando hay sol (más en el bosque), pasos distintos en pasto, tierra, charcos y madera, aterrizaje, truenos, sonidos al juntar huesos y objetos y una música corta al final. **El perro perdido ladra cada tanto: si estás cerca lo escuchás**, y suena más fuerte cuanto más cerca está. Botón 🔊 para silenciar (se recuerda).

**Sin probar todavía:** los fps reales en una PC y en un celular (las pruebas se hicieron en un navegador sin placa de video), y el tacto en un teléfono de verdad.

**Nota:** el niño y el perro se cargan desde los datos del juego principal, así que se ven cuando el mundo se abre desde el menú. Si se abre `mundo-abierto/index.html` suelto, el perro se carga del archivo `modelos/` y el jugador queda como muñeco de cajas.

**Siguiente:** nuevas zonas y más misiones.

## 8. Gráficos de los niveles: los 12 pasos

Están en el archivo `graficos.js`, que se carga encima del juego sin cambiar la cámara, los niveles ni los controles.

| Paso | Efecto | Detalle |
|---|---|---|
| 1 | Suelo procedural | Ruido en 3 escalas (manchas, matas y grano) calculado con la posición en el mundo, sin repetirse |
| 2 | Relieve en rocas y paredes | Capas de sedimento, grietas y desconchones, con proyección triplanar |
| 3 | Metal PBR | Cromo (rugosidad 0,15–0,2), pintura (0,5–0,6) y óxido (0,9) con mapa de entorno |
| 4 | Oclusión ambiental (SSAO) | Radio corto (0,45 m), sin halos negros, más antialias FXAA |
| 5 | Sombras suaves | Sol bajo a 22°, mapa de 2048 o más que sigue al personaje, 16 muestras Poisson |
| 6 | Tela translúcida | La luz atraviesa las banderas de control |
| 7 | Charcos con reflejo | Reflejo plano con ondas de lluvia en los niveles de tormenta |
| 8 | Cáusticas | Líneas de luz animadas en el fondo de los charcos |
| 9 | Luz de borde Fresnel | Contorno del personaje y del perro cuando están a la sombra |
| 10 | Niebla volumétrica | Más densa abajo y a lo lejos, con rayos de sol; el personaje queda nítido |
| 11 | Luces y bloom | Farolas, cristales y sol en HDR; las farolas iluminan el suelo; bloom con umbral alto |
| 12 | Color ACES + sRGB | Exposición 0,62, más saturación y exposición extra en los niveles oscuros |

**Calidad automática:** si el juego baja de 50 imágenes por segundo, recorta los efectos en este orden: rayos de sol a 8 pasos → oclusión a ¼ de resolución → reflejo a ⅕ → bloom a ¼ → rayos apagados → oclusión apagada.

**Opciones en la dirección:**
- `?graf=N` deja activos solo los pasos 1 a N, para comparar.
- `?calidadFija` desactiva los recortes automáticos.

## 9. Archivos del proyecto

```
huellas-perdidas/
├── index.html        Juego completo (incluye el modelo 3D del personaje)
├── graficos.js       Los 12 pasos gráficos
├── huellas.html      Versión en un solo archivo (sin la carrera)
├── carrera/          Mundo extra "Cañón del desierto"
│   ├── index.html
│   └── js/           main.js, materiales.js, luces.js, posprocesado.js, config.js, ruido.js
├── modelos/          Animación y texturas del personaje
├── captura.mjs       Script de capturas para pruebas
└── prueba.mjs        Prueba de abrir y cerrar la carrera desde el menú
```

## 10. Pendiente

- Probar el juego en un celular real para confirmar los 50 imágenes por segundo. Las pruebas se hicieron en un navegador sin tarjeta gráfica, que no sirve para medir eso.
- El botón de guardar foto no descarga nada dentro del visor de Claude. Funcionaría con el permiso de descargas del visor.
