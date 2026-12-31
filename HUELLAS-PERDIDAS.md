# Huellas Perdidas

Aventura en 3D para el navegador, para computadora y celular. Una tormenta abre una grieta en el valle y un chico encuentra a Brasa, el último tigre. El juego tiene tres partes:

1. **Mundo abierto: Valle del Despertar** 🌄 (el juego principal). Explorás libremente un valle en 3D con la historia de Brasa y los cuatro sellos, clima y sonido.
2. **Niveles clásicos** 🐾. Los 10 niveles de plataformas originales, con jefe final.
3. **Mundo extra: Cañón del desierto** 🏜️. Una carrera en auto para rescatar al perro de un secuestrador.

- **Tecnología:** Three.js r128, HTML y JavaScript, sin servidor propio. Funciona con teclado, mouse, mando y pantalla táctil.
- **Idiomas:** español e inglés.
- **Repositorio:** `Jesussantander00/huellas-perdidas`, rama `claude/mundo-carrera-y-graficos`.

---

## 0. Cómo abrir el juego

**En tu PC** (carpeta `C:\Users\USUARIO\Desktop\PROYECTOS JESUS SANTANDER\huellas-perdidas`):

1. Abrí una terminal en esa carpeta y prendé el servidor local. Tiene que quedar abierto mientras jugás:
   ```
   npx http-server -p 8055 -c-1
   ```
2. Entrá en el navegador a `http://localhost:8055/index.html`.
3. Si ya estaba abierto, recargá con **Ctrl+F5** para ver los últimos cambios.

El juego no se puede abrir con doble clic en `index.html`: el navegador bloquea los modelos y las texturas si no pasan por un servidor.

**Menú de inicio:**

| Botón | Qué abre |
|---|---|
| **Jugar ▶** (amarillo, arriba) | El mundo abierto, Valle del Despertar |
| **🐾 Niveles clásicos ▶** | Los 10 niveles de plataformas, desde el nivel 1 |
| **🗺️ Elegir nivel** | Un nivel clásico a elección |
| **🏜️ Mundo extra: Cañón del desierto** | La carrera |

Las opciones de dificultad y el color de la bufanda que están en el menú son de los niveles clásicos.

---

## 1. Niveles clásicos: historia y objetivo

El perro se perdió. En cada nivel, el personaje corre, salta y esquiva peligros siguiendo sus huellas hasta alcanzarlo en la meta. En el último nivel hay que vencer a un jefe, el **Gran Jabalí**, para liberar el paso hacia el perro.

## 2. Controles de los niveles clásicos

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

## 7b. Mundo abierto: Valle del Despertar 🌄 (juego principal)

Es el nuevo rumbo del juego: una aventura 3D de mundo abierto, con aspecto cinematográfico, para PC y celular. Se abre con **"Jugar ▶"** y vive en la carpeta `mundo-abierto/`, separado de los niveles clásicos y de la carrera. Con **"← Menú"** se vuelve al inicio.

### Historia: "Rugido del valle" (prólogo y acto 1)

Una flecha dorada y una columna de luz marcan cada objetivo y muestran la distancia. Cada nivel anota el tiempo y las caídas: tres estrellas sin caerte, dos con una o dos caídas, una con más. Se ven en el teléfono y al terminar el acto. Las escenas se saltean con E o tocando.

| Nivel | Qué pasa |
|---|---|
| **0 · La tormenta** | De noche y con lluvia, un rayo cae en las **ruinas del cerro** y se abre una grieta. Corrés hasta ahí, sacás tres piedras y liberás al cachorro. Llega Don Ramón con un farol, te da la **espada de madera** y te enseña a pegar, esquivar y bloquear. Defendés al cachorro de dos grupos de monstruos. La grieta se cierra, el tigre se duerme y le ponés **Brasa** |
| **1 · La moto del abuelo** | A la mañana, Don Ramón cuenta la leyenda y presta la camioneta. Hay que juntar **cuatro piezas**, marcadas con 🔧: bujía (granero), cadena (bosque), faro (mirador) y rueda (campamento). Dos están cuidadas por monstruos. En el taller Ruedas arreglás la moto y aparecen **Los Cuervos**: los perseguís y sueltan un cristal gris |
| **2 · Cañón de las Trampas I** | Se despierta el **portal 1**. Adentro, tres focos con monstruos y trampas tranquilas |
| **3 · Cañón de las Trampas II** | El templo cambia: trampas más bravas y rápidas. Juntás **tres sellos** ✴️ en las puntas de los senderos y se abre el centro: **El Bruto**. Al vencerlo se cierra el primer sello y **Brasa aprende a rugir** |

- Al terminar el acto se abren el **buggy**, la **carrera de Mica** (que ya es el nivel 4) y la misión del auto negro (hasta el nivel 7).
- **Partidas de antes:** conservan a Brasa como estaba, las gemas, los portales y lo del pueblo, y empiezan la historia nueva desde la tormenta.
- **Si perdés**, volvés a la fogata y seguís en el mismo paso. Si cerrás el juego, sigue donde estabas (los sellos juntados quedan).
- **Código:** la lista de pasos está en `misiones.js` y lo que pasa en cada uno, en `historia.js` (prólogo y acto 1) e `historia-2.js` (los demás).

### Actos 2, 3 y 4 (niveles 4 a 12)

| Nivel | Qué pasa | Premio |
|---|---|---|
| 4 · La carrera de Mica | Hay que ganarle. Cada vez que perdés, Mica y los Cuervos aflojan un poco | Los guantes |
| 5 y 6 · La mina abandonada | Portal 2: tres focos; después cambia de forma, juntás tres cristales grises 💎 y peleás con el **Rey Hongo** | Brasa crece y aprende a **rastrear** |
| 7 · El rescate de Brasa | El Coleccionista se la lleva en el auto negro. Lo perseguís en moto y lo chocás cuatro veces; Mica cambia de bando y te ayuda con dos Cuervos. Si se escapa, se empieza de nuevo desde la salida | Mica es tu amiga |
| 8 y 9 · Las ruinas de la isla | Portal 3: tres focos, tres páginas del diario del Coleccionista 📖 y el **Yeti del lago** | Brasa ya es grande y **se monta** |
| 10 · La noche de San Huellas | Tres oleadas van por la fuente de la plaza. Tomás, Don Ramón y Mica tiran piedras. Si la fuente cae, se repite esa oleada | |
| 11 · El cráter | Portal 4: tres focos | |
| 12 · El Dragón | Fuego, zarpazo y coletazo, todo marcado antes en el piso; cuando descansa, se le pega. Dos veces sale a volar: con 4 piedras de la honda se cae. Llama monstruos | La grieta grande sellada y el collar de Trueno |

- **El final:** Brasa y el espíritu de Trueno, el tigre perdido del Coleccionista, rugen juntos y cierran la grieta. El Coleccionista se queda arreglando motos en el taller Ruedas.
- **Volver a jugar:** teléfono → ⭐ Niveles. Se guarda la mejor vez de cada nivel. Al terminar o al tocar «Dejar de repetir», todo vuelve a como estaba.
- **El Dragón** (`dragon.js`) está hecho por código: cuerpo con huesos, alas, escamas y grietas de fuego. No usa modelos de afuera, así que no suma peso ni créditos.
- **De noche** la luna alumbra menos y el cielo más: antes quemaba las paredes claras.

Además hay **12 huesos escondidos** por el valle, con contador arriba a la derecha.

### Controles del mundo abierto

| Acción | Teclado y mouse | Celular |
|---|---|---|
| Moverse | WASD o flechas | Palanca (lado izquierdo) |
| Correr | Shift | Botón » |
| Saltar | Espacio | Botón ⤒ |
| Mirar alrededor | Clic en la imagen y mover el mouse (Esc lo suelta) | Arrastrar el dedo en el lado derecho |
| Acercar o alejar la cámara | Rueda del mouse | Dos dedos |
| Usar o recoger | E | Botón ✋ (aparece cuando hay algo cerca) |
| Mapa | M | Botón 🗺️ |
| Mochila | I o Tab | Botón 🎒 |
| Silenciar | Botón 🔊 | Botón 🔊 |
| Subir o bajar de un vehículo | E (cerca de la puerta) | Botón ✋ |
| Manejar | W/S acelerar, frenar y marcha atrás · A/D doblar | Palanca |
| Freno de mano (autos) | Espacio | Botón ⤒ |
| Moto: saltar | Espacio | Botón ⤒ |
| Moto: caballito | Shift | Botón » |

### El valle

- **Terreno** de unos 1,9 km de lado, con 5 sectores unidos por un camino de tierra: **pradera inicial** (la casa), **el bosque**, **zona rural** (granja), **la colina** (mirador, 41 m) y **zona de búsqueda** (campamento). Lo rodea un anillo de montañas con nieve en las cumbres. Al entrar a cada sector aparece su nombre.
- **Suelo** con texturas reales de Poly Haven: pasto, hojas en el bosque, campos arados, camino, roca en lo empinado y nieve.
- **Vegetación:** unas 9.000 plantas y rocas (2.200 árboles, 800 rocas, arbustos y flores) repartidas según la zona, más el **pasto tupido** alrededor tuyo (`naturaleza.js`): hasta 300 matas por cada cuadradito de 8 m, que se arman a medida que caminás, se mueven con el viento y se aplastan donde pisás.
- **Árboles lejanos:** al empezar se le saca una "foto" a cada tipo de árbol, y de lejos se dibuja esa foto (antes eran conos).
- **Árboles, piedras y plantas realistas** (`realista.js`, `modelos/realista.glb`, 2 MB): 9 modelos de [Poly Haven](https://polyhaven.com) (CC0): Fir Sapling Medium, Island Tree 02, Rock Moss Set 01 y 02, Boulder 01, Fern 02, Shrub 03, Dead Tree Trunk y Tree Stump 01 (el Rock Moss Set 02 se bajó pero no se usa). Reemplazan a los de dibujo con el mismo tamaño y en el mismo lugar.
  - Los originales pesan 145 MB (un abeto trae 685.000 triángulos) y quedan en `modelos/polyhaven-originales/`, fuera del repositorio. `modelos/crear_realista_blender.py` los achica: junta las ramitas en grupos y convierte cada grupo en dos fotos cruzadas. El abeto queda en unos 2.000 triángulos.
  - Las sombras de las copas tienen la forma de las hojas.
- **Casas con materiales reales** (`pueblo.js`, `construcciones.js`, `casas-datos.js`): tejas, ladrillo, revoque, puertas de madera, veredas y asfalto con fotos de [Poly Haven](https://polyhaven.com) (CC0): Clay Roof Tiles 02, Brick Wall 02, White Stucco 02, Rough Pine Door, Concrete Pavers 02 y Asphalt 03. Tienen aleros, canaletas, chimeneas, postigos, rejas, canteros y tanques de agua. `modelos/crear_casas_blender.py` achica las fotos.
- **Autos realistas** (`autos-reales.js`, `modelos/autos.glb`, 0,8 MB): cinco modelos de **Daniel Zhabotinsky** ([Sketchfab](https://sketchfab.com/DanielZhabotinsky)), licencia **CC BY 4.0** (hay que nombrarlo siempre; el crédito también está en Ajustes, dentro del juego). Se achicaron, y se les cambió la pintura y la patente.
  - [Kiri 86](https://sketchfab.com/3d-models/kiri-86-low-poly-model-5c17c582ef9549798f694b660feea42a) (auto común), [Ukrainer 79](https://sketchfab.com/3d-models/ukrainer-79-low-poly-model-7129af29b710479ca62cd5376fbc4aa4) (chico), [Fairheaven SW 84](https://sketchfab.com/3d-models/fairheaven-sw-84-low-poly-model-aa0becb6e854422596cac6b21bf79787) (familiar), [Shvan 92](https://sketchfab.com/3d-models/shvan-92-low-poly-model-09d718c9cf72401b8534d265a06a803f) (furgón; en negro, el que seguís por el pueblo) y [Conquer 89](https://sketchfab.com/3d-models/conquer-89-pickup-low-poly-model-6c48c94be8974dc7a5932f697c0ba68f) (tu camioneta y, en negro y con jaula, la que se lleva al perro).
  - La pintura es un color liso, así cada auto sale de cualquier color. Los originales (67 MB) quedan en `modelos/autos-originales/`, fuera del repositorio; `modelos/crear_autos_blender.py` los achica. Si el modelo no carga, el juego usa los autos de antes.
- **Piedra de los portales y las zonas:** columnas y el arco de los portales tienen grano, vetas y musgo, con una textura que ya estaba en el proyecto (Poly Haven, CC0).
- **Suelo con relieve**, manchones secos y peladas de tierra. En la Hondonada la tierra rajada aparece solo a manchones.
- **Construcciones:** la casa con la casita del perro, el granero rojo con galpón, fardos y bebedero, cercas en los campos y el corral, el mirador con catalejo, el campamento (carpa, fogón y tronco) y carteles en los cruces.
- **Colisiones** con árboles, rocas, paredes y cercas. Lo bajo, como las cercas, se puede saltar. No se pueden trepar pendientes de más de unos 47°. Del valle se sale solo por la carretera del este.

### Paso de la Montaña y Cañón del desierto

- **Carretera** de tierra de unos 945 m. Sale del camino del valle cerca de la granja, sube al **Paso de la Montaña** (24 m de alto) por un corte en las montañas y baja al desierto. La pendiente más fuerte es del 30 %.
- **Cañón del desierto:** llanura de arena con médanos, mesetas de roca rojiza con vetas y, desde x ≈ 560, la carretera corre por un cañón con paredes de unos 35 m. Tiene cactus (709, de tres formas), rocas rojizas y árboles secos.
- Las dos regiones se recorren a pie. Al entrar a cada una aparece su nombre.

### Personajes

- **El niño:** el mismo modelo del juego, con animaciones de correr (más lento al caminar), quieto, salto, caída y aterrizaje. Camina a 4,2 m/s, corre a 8,5 m/s y salta 1,1 m.
- **Brasa, el tigre:** ver «Brasa». El perro ya no está en el mundo abierto (sigue en los niveles clásicos y en la carrera).
- **Cámara** en tercera persona, suave: vuelve sola detrás del jugador al caminar y se acerca si una loma lo tapa.

### Día y noche

- **Un día dura unos 13 minutos** (40 s por hora de día y 20 s por hora de noche). El sol sale por el este a las 6 y se pone por el oeste a las 19:30, con una tarde dorada larga. Arriba, junto a la brújula, se ve la hora (☀️ o 🌙).
- **Atardecer naranja** del lado del sol, con nubes doradas. **De noche:** cielo azul muy oscuro con estrellas y luna, luz azulada de luna (se ve el camino sin linterna) y luciérnagas en el valle.
- **Faros:** de noche se prenden los faros del vehículo que manejás y alumbran el camino.
- La hora se guarda con la partida. Con `?hora=21` se fija la hora para probar.

### Mundo vivo: Don Ramón, animales y misiones secundarias

- **Tomás, el vecino**, está en la pradera desde el principio, junto al camino. Da pistas según por dónde vas de la historia (el rayo, Don Ramón, las piezas de la moto, el portal) y, al final, te cuenta de la laguna y las piedras de desafío. En el mapa: 🧑‍🌾.
- **Don Ramón**, el granjero, aparece en las ruinas la noche de la tormenta y después está siempre en la granja. Hablás con él con E o ✋: te orienta y, al terminar el acto 1, te da misiones y después charla de lo que hiciste (tu récord, los desafíos que llevás, la noche). En el mapa: 👨‍🌾.
- **Gallinas** que picotean en el patio, junto a su gallinero, y se corren si las pisás. De noche se meten solas en el gallinero.
- **Jabalíes** en el bosque y en la zona de búsqueda: pasean y salen corriendo si te acercás (de más lejos si vas manejando).
- **Pájaros** que cruzan el cielo en bandada durante el día.
- **Misión «Las gallinas de Don Ramón»:** se le escaparon seis gallinas por la granja (🐔 en el mapa). Te acercás a cada una y vuelve corriendo al gallinero: en línea recta si se puede y, si hay cercas en el medio, por el camino de tierra. Cuando están todas, Don Ramón te da una docena de huevos 🥚.
- **Misión «Carrera del cañón»:** una bandera a cuadros 🏁 en la bajada al desierto, junto al buggy, después de la historia. Con E (o llegando con un vehículo) aparecen 14 aros por la carretera, del desierto al final del cañón. El reloj arranca en el primer aro. Medalla 🥇 si bajás de 0:40 (el récord del sobrino de Don Ramón), 🥈 hasta 0:50 y si no 🥉. Se guarda tu mejor tiempo. Si te bajás o te alejás mucho de los aros, se cancela.

### El pueblo de San Huellas (plan de realismo, fase 1)

En el centro del valle, rodeado por la pradera, el bosque, la granja, la colina y la zona de búsqueda.

- **Calles:** la avenida del Perro Fiel (este–oeste) y dos transversales, la calle Las Huellas y la del Molino. Son de asfalto, con línea amarilla cortada en el medio, sendas peatonales en los cruces, cordón y veredas de baldosas 15 cm más arriba. Hay seis manzanas.
- **Tres rutas de asfalto** salen del pueblo hacia el bosque, la zona de búsqueda y la pradera. Siguen el terreno, tienen banquina de tierra y un cartel de «Bienvenidos a San Huellas».
- **Plaza:** baldosas, árboles, ocho bancos alrededor de una fuente con un perro de piedra («Al perro que siempre vuelve a casa») y faroles en las esquinas.
- **Edificios:**
  - **Almacén Don Pepe** y **Veterinaria Patitas**, con interior: entrás por la puerta, sin pantalla de carga. Adentro hay mostrador, estanterías llenas de productos, una heladera, una camilla y cuchas.
  - **Panadería La Espiga**, **Municipalidad de San Huellas** (con columnas y escalinata), **Comisaría** (solo decorativa), **Servicentro El Valle** (techo sobre los surtidores y cartel de precios) y **Taller Mecánico Ruedas**, con su persiana.
  - Casas de colores con techo de tejas, ventanas con cortinas y puertas de madera.
- **Vecinos con los que se puede hablar:**
  - **Don Pepe**, el almacenero, cuenta que unos motoqueros preguntan por un tigre.
  - **El doctor Martín**, el veterinario, revisa a Brasa y da consejos.
  - Los dos dicen cosas distintas según el momento de la historia.
- **Calle:** faroles, semáforos que cambian solos (verde, amarillo y rojo, alternando la avenida y las transversales), postes de madera con cables, carteles con el nombre de cada calle, árboles en las veredas y tachos de basura.
- **De noche:** se prenden los faroles, con su charco de luz en el piso y un halo alrededor del foco. Las ventanas brillan con luz cálida detrás de las cortinas y los carteles se iluminan.
- **Cámara al correr:** gira sola para mostrar hacia dónde va el chico. Si corre hacia la pantalla (o de costado, con teclas) da la vuelta y él sigue derecho. Con un monstruo encima no da la vuelta, porque ahí retroceder es esquivar.
- **Árboles sin saltos:** al acercarte, cada árbol, arbusto y piedra gana detalle de a poco, sin cambiar de golpe. Los de lejos reciben la misma luz que los de cerca a cualquier hora.
- **Luz de película:** atardecer cálido y noche azul, donde se destacan faroles, ventanas y fogatas. Las nubes aclaran las sombras solo de día; de noche oscurecen.
- **Sombras de contacto:** una mancha suave bajo la gente, los autos, los monstruos, Brasa y los troncos, para que no parezca que flotan.
- **Cámara en las peleas:** se corre a un costado y se acerca, para que Nico no tape al monstruo. Con uno fijado (Q) mira al punto entre los dos, y si ese costado está tapado cruza al otro.
- **Cámara y obstáculos:** troncos, postes, autos y casas la acercan. Las hojas, la gente, las motos, Brasa y los monstruos que se cruzan se vuelven transparentes de a poco.
- **Cámara con velocidad:** al correr y al manejar se abre un poco la vista, y en las curvas se inclina apenas. Con «menos movimiento» no lo hace.
- **Cámara:** no atraviesa las paredes; si una casa tapa al chico, la cámara se acerca o sube. Adentro de un local se queda adentro.
- **Mapa:** muestra el pueblo con sus calles, manzanas, plaza y edificios. Los que tienen interior van de otro color.
- **Texturas:** las superficies se dibujaron con código (asfalto, baldosas, revoque, ladrillo, tejas, chapa, madera y ventanas). Cada una se repite según los metros de lo que cubre, así nada se ve estirado.
- **Rendimiento:**
  - Todo lo que comparte material se junta en una sola pieza: 47 piezas y unos 19 000 triángulos para todo el pueblo.
  - Parado en la avenida se hacen 327 llamadas de dibujo, contra 771 que había antes ahí con el bosque.
  - El pueblo tarda 0,04 ms por cuadro.
  - Los carteles y los vecinos se dejan de dibujar lejos.
- **Terreno:** está aplanado a 5 m con un borde largo, para que no quede arriba de un terraplén. Ahí no crecen árboles ni hay lomitas (`PUEBLO` en `mundo-abierto.js`).

### Tráfico y gente en San Huellas (plan de realismo, fase 2)

- **Autos que circulan:**
  - Sedanes, hatchbacks y furgonetas en diez colores, con ruedas que giran, sombra y la carrocería que se inclina en las subidas.
  - Van por la mano derecha y entran y salen del pueblo por las tres rutas. Hacen seis recorridos: este–oeste, este–pradera y oeste–pradera, en los dos sentidos. Las esquinas son curvas suaves.
  - **Frenan con el semáforo en rojo** (y con el amarillo si todavía están lejos), guardan distancia con el de adelante, no se meten en un cruce ocupado y frenan por la gente que cruza.
  - Si te parás adelante, frenan y te tocan **bocina**.
  - De noche prenden los faros, y las luces de atrás se encienden al frenar.
  - Si estás a pie no te atraviesan. Si los chocás con tu auto, rebotan y suena el golpe.
- **Autos estacionados** en la calle Las Huellas, frente al taller y en la estación de servicio.
- **Peatones:**
  - Caminan por las veredas y doblan en las esquinas.
  - **Para cruzar** esperan a que no venga ningún auto y, cerca de los semáforos, a que los autos tengan rojo. Cruzan apurados.
  - A veces se paran a **mirar una vidriera**.
  - Si pasás corriendo al lado, **te miran**. Si venís rápido con el auto, **se corren** corriendo.
  - Ropa, piel y altura distintas para cada uno. Por ahora todos usan el modelo del granjero; personajes más variados llegan en la fase 3.
- **Palomas** en la plaza: caminan y picotean. Si te acercás salen volando con un aleteo y bajan en otro lugar.
- **Según la hora:** hasta 8 autos y 12 personas de día, y cerca de un tercio de noche. En el celular, la mitad.
- **Rendimiento:**
  - Los autos aparecen y se van en las puntas de las rutas, lejos tuyo.
  - Las personas aparecen de a una, para no trabar mientras se cargan.
  - Lejos del pueblo, todo se detiene.
  - Cuesta 0,22 ms por cuadro.
- **Comprobado:** 3 minutos de pueblo simulado sin un solo choque entre autos, sin ninguno que pase en rojo, sin peatones cruzando con un auto encima y sin nadie trabado. La espera más larga fue de 17,7 s, lo que dura el rojo.

### Personajes que se mueven bien (plan de realismo, fase 3)

- **El chico camina, trota y corre**, como en los juegos de mundo abierto:
  - Con la palanca apenas empujada **camina**, normal **trota** y con Shift o » **corre**.
  - Las tres animaciones se mezclan de a poco según la velocidad. Cada una va a su ritmo para que los pies no patinen, y los pasos quedan sincronizados mientras se mezclan.
  - Antes caminaba con la animación de correr, más lenta.
- **Se inclina**: hacia adentro en las curvas y un poco hacia adelante al acelerar o al correr.
- **Pies que pisan el suelo**:
  - En lomas, cordones y escalones cada pie baja o sube hasta el piso de verdad, y la cadera acompaña. Es cinemática inversa de dos huesos (muslo y pierna).
  - Medido parado de costado en una loma: antes un pie quedaba 4,6 cm más arriba que el otro; ahora los dos quedan a la misma altura.
- **La cabeza mira** lo interesante que tiene cerca: el perro, la gente, los vecinos o un auto que pasa.
- **Gestos:**
  - Quieto un rato, cambia el peso de pierna.
  - Cuando alguien le habla, **asiente**.
  - Al lado de Brasa, «E · **Acariciar a Brasa**»: el chico se agacha y salen corazones.
- **Gente del pueblo más variada:**
  - Cerca de la mitad de los peatones es **Michelle**, una mujer con ropa y peinado propios, de distintas alturas, que camina y se queda quieta con animaciones de verdad.
  - Los demás usan el granjero con ropa distinta.
  - Todos **giran la cabeza para mirarte** cuando pasás cerca.
- **Cómo se hizo:**
  - Las animaciones nuevas (caminar, trotar, quieto, asentir y agachado) son de **X Bot** (Mixamo).
  - Se pasaron al esqueleto del chico y al de Michelle copiando el giro de cada hueso respecto de su pose de reposo. Copiar las rotaciones tal cual dejaba los brazos en posiciones raras.
  - A Michelle se le sacaron las animaciones originales que no se usan y se le achicaron las texturas: 1,1 MB en lugar de 3,2 MB.
- **Créditos:** X Bot y Michelle son de **Mixamo** (Adobe), gratuitos para usar en juegos; vienen de los ejemplos de three.js. El granjero, el perro, el jabalí y la naturaleza son de **Quaternius** (CC0).
- **Pendiente para más adelante:** abrir la puerta del auto al subir y sentarse en los bancos (falta una animación de sentarse).

### Autos con peso (plan de realismo, fase 4)

- **Cada suelo agarra distinto**: asfalto (calles y rutas del pueblo), tierra (caminos y la carretera), pasto, arena (desierto) y agua (laguna).
  - Misma maniobra, mismo lugar, solo cambia el suelo. A los 2,5 s de acelerar a fondo la camioneta va a 65 km/h en asfalto, 63 en tierra, 58 en pasto y 55 en arena. Doblando a fondo 1,5 s gira 45° en asfalto y 30° en arena.
  - **Frenada real** (antes frenaba casi 3 veces más fuerte que un auto de verdad): de 76 km/h a 0 en 28,8 m sobre asfalto, de 72 km/h en 31 m sobre tierra, y en arena tarda 3,7 s.
- **Derrape**:
  - El auto guarda su velocidad hacia adelante y hacia el costado. El agarre del suelo frena el deslizamiento: con buen agarre va hacia donde apunta, y si doblás fuerte o en tierra o arena, la cola se va.
  - Con el **freno de mano** (Espacio o ⤒) la cola derrapa: hasta 11 m/s de costado en asfalto.
  - Al derrapar quedan **marcas negras** en el asfalto, sale **polvo** en tierra, pasto o arena, y suenan las **gomas** en el asfalto.
- **Suspensión**: la carrocería se hunde de trompa al frenar, se levanta al acelerar, se inclina hacia afuera en las curvas y rebota al caer de un salto. Son resortes con amortiguación.
- **Motor con cambios**:
  - Cinco marchas que suben y bajan solas. Al cambiar se corta un instante la fuerza y el motor hace un respiro.
  - Al lado de los km/h se ve la marcha (1ª a 5ª, o R) y una barra con las vueltas del motor. El sonido sigue las vueltas.
- **Daño estético**: donde chocás la carrocería **se abolla** y la pintura se opaca. Un golpe fuerte de frente **raja el parabrisas**.
- **Tres vistas** (tecla **C** o botón 🎥): cerca, lejos y **desde adentro**. Desde adentro se ve el tablero, la cabeza se inclina con el auto y se puede mirar alrededor con el mouse o el dedo.
- **Radio** (tecla **R** o botón 📻, solo manejando), con música hecha por código:
  - **FM Valle 98.5**: folk tranquilo, con guitarra punteada, bajo y percusión suave.
  - **Radio Ruta 104.3**: rock, con acordes con distorsión y batería.
  - Suena por un filtro de parlante de auto. Al cambiar de emisora, el **locutor** la anuncia con la voz del navegador (si hay una en español) y cada tanto dice la hora.
- **Persecución**: el auto negro de la historia agarra y frena un poco más, para que no cambie.

### Brasa, el tigre (plan del juego, fase 2)

- **Cómo se ve**:
  - El lobo de Quaternius (CC0) pintado de tigre: naranja con rayas negras onduladas, y panza, patas y hocico crema.
  - Las rayas se dibujan en la tarjeta de video con la forma del cuerpo en reposo, así que siguen a la piel cuando se mueve.
  - Tiene las orejas más chicas, la cabeza más grande y la cola más fina que el lobo.
- **Crece en 3 etapas** con los monstruos que derrotan juntos:

  | Etapa | Cuándo | Daño | Rugido (radio) | Poderes |
  |---|---|---|---|---|
  | Cachorro | Al empezar | 0,5 | 5 m | Pelea y ruge |
  | Joven | 12 monstruos | 1 | 7 m | + rastreo |
  | Adulto | 35 monstruos | 1,5 | 9 m | + se lo puede montar |

- **Te sigue** atrás y al costado, al paso o al galope.
  - Si quedás a más de 45 m, aparece a tu lado con humo.
  - Cuando manejás va «en la caja» y aparece al bajar.
- **Pelea con vos**: ataca al enemigo fijado o al que se te acerca (a menos de 9 m).
- **Rugido** (R caminando / 🐯): aturde a los monstruos cercanos 1,4 s, con una onda naranja y sacudón. Después tarda 8 s en volver a rugir.
- **Rastreo** (H / 🐾, desde joven): Brasa olfatea y aparecen huellas celestes que brillan en el piso, hasta 70 m. Van hacia el monstruo más cercano o, si no hay, hacia el objetivo del GPS, siguiendo las calles.
- **Montarlo** (adulto, E cerca y quieto):
  - Corre (unos 50 km/h al galope), salta y da **zarpazos** con el botón de golpe.
  - Ir sentado en el lomo, siguiendo el galope.
  - Se baja con E o ✋.
- **El rugido** se aprende al final del acto 1. **Acariciarlo:** al lado de Brasa, quieto, con E o ✋ (cachorro y joven).
- `?tigre=1|2|3` en la dirección fija la etapa (para probar).

### Pelear (plan del juego, fase 1)

- **Controles**:

  | Acción | Computadora | Celular |
  |---|---|---|
  | Golpe (combo de 3: barrido a la izquierda, a la derecha y de arriba hacia abajo) | clic (con el mouse ya tomado) o **J** | ⚔️ |
  | Golpe fuerte (rompe la guardia, gasta aguante) | mantener clic o **J** | mantener ⚔️ |
  | Esquivar (voltereta) | **K** o Ctrl | ↪ |
  | Bloquear | clic derecho o **L** | 🛡️ |
  | Fijar al enemigo | **Q** | 🎯 |
  | Honda (piedras de lejos) | **F** | 🪨 |

  En el celular, los botones de pelea aparecen solo cuando hay monstruos cerca.
- **Defenderse**:
  - **Bloqueo justo** (apretarlo justo antes del golpe): contraataque. El monstruo queda aturdido y le pegás doble.
  - **Bloqueo normal**: frena el golpe y gasta aguante; si se acaba el aguante, se rompe la guardia.
  - **Esquive perfecto** (voltereta justo cuando salta): cámara lenta para los monstruos.
- **Vida y aguante**:
  - 6 corazones, que se pierden de a medio. Arriba a la izquierda, al lado de «Menú».
  - El aguante se recupera solo cuando no lo usás.
- **Si perdés**: «Te desmayaste…» y reaparecés en la última fogata donde descansaste (o en la más cercana), con la vida llena.
- **Fogatas** (descansar = curarse y guardar dónde reaparecés): en el claro de práctica, en tu casa y en San Huellas.
- **Claro de práctica** (−25, 114):
  - En el cartel llamás oleadas de monstruos, cada vez más grandes (oleada N: 2+N monstruos, hasta 7 en la computadora y 5 en el celular). Desde la 2 se suman familias nuevas, desde la 4 aparecen esencias y cada 5 oleadas viene el jefe, Maw.
  - Durante una oleada la fogata no te protege. Atacan de a 3; los demás te rodean y esperan su turno.
  - Si te alejás, la oleada se termina.
- **Monstruos**: ver «Monstruos» acá abajo.
- **Animación**: el chico no tiene animaciones de pelea, así que los golpes, el bloqueo y la voltereta mueven sus huesos con código, encima de la animación de caminar. Lleva una espada de madera (cruzada en la espalda; la saca solo para pelear), que va en la mano.

### Monstruos (plan del juego, fase 3)

Archivos: `mundo-abierto/js/combate.js` (cómo pelean) y `mundo-abierto/js/monstruos-datos.js` (los modelos).

- **9 familias**, con personajes realistas:

  | Monstruo | Cómo ataca | Vida | Daño (medios corazones) |
  |---|---|---|---|
  | Parásito | se te tira encima | 3 | 1 |
  | Zombi | lento, pega de cerca; de noche andan de a 2 | 6 | 1 |
  | Calabaza podrida | pega de cerca; al morir deja esporas venenosas | 6 | 1 |
  | Esqueleto | rápido y pega fuerte | 7 | 2 |
  | Mutante | te rodea, salta de lejos y escapa; de noche andan de a 2 | 6 | 1 |
  | Bruja de la noche | te embiste | 6 | 1 |
  | Vampiro | se hace humo y aparece detrás tuyo | 8 | 2 |
  | Warrok | grandote: ruge al verte y los golpes comunes no lo frenan | 14 | 3 |
  | Maw, el devorador | jefe: como Warrok, más grande y con barra dorada | 20 | 3 |

- **5 esencias**: normal, fuego (deja el piso quemando), hielo (te pone lento), veneno (te saca vida de a poco) y sombra (se vuelve casi invisible a ratos). En total, 45 combinaciones.
- **Avisan antes de atacar**: toman impulso y brillan rojo; después quedan quietos un momento, que es cuando conviene pegarles.
- **No se los puede trabar a golpes**: después de dos golpes seguidos aguantan y contestan. El golpe fuerte y el contraataque los frenan siempre.
- Al golpearlos hay destello, estrellitas, una pausa cortita y sacudón de cámara. Al morir caen, hacen humo y sueltan **gemas** 💎.
- **De noche** salen por el valle, más variados cuantos más derrotaste. Las fogatas son lugares seguros.
- **Fluidez**: solo los 3 más cercanos tienen sombra y los lejanos se animan cuadro por medio.
- **Créditos**: los 9 monstruos y sus animaciones son de **Mixamo** (Adobe), gratuitos para usar dentro de un juego; no se pueden repartir sueltos. Brasa usa el lobo de **Quaternius** (CC0).
- **Cómo se convierten**: `mixamo/convertir_blender.py` les pasa las 8 animaciones y los achica; `herramientas/conversion/monstruos.sh` hace todo junto y `armar_monstruos.mjs` los mete en el juego.
- **Pruebas**: `herramientas/pruebas/monstruos-pelea.js` (gana y pierde contra las 45 combinaciones), `monstruos-galeria.js` y `monstruos-fotos.js` (fotos), y `monstruos-fluidez.json`.

### Motos, Los Cuervos y la carrera (plan del juego, fase 4)

- **«Los Cuervos en San Huellas»**: tres motoqueros en la avenida preguntan por un tigre y escapan. Se los persigue con la moto o con un auto por un circuito de 718 m (pueblo, bosque, granja) y se los voltea tocándolos: 2, 3 y 2 toques. Después de un toque tambalean y van más lento. Se levantan solos: nadie se lastima. Si se alejan demasiado, se escapan y vuelven a la avenida. Premio: un cristal gris.
- **«La carrera de Mica»**: 869 m desde la salida de la granja, por el paso y el cañón, con cuatro rampas de madera y tres rivales. Premio: los guantes de Mica. Guarda tu mejor tiempo y se puede repetir.
- **Tránsito:** los autos frenan si dejás un vehículo en la calle y, si llegan al final del camino con vos cerca, pegan la vuelta (antes quedaban tapando el paso). El choque usa el tamaño real de cada auto.
- **Prueba automática (29 de diciembre de 2026):** un piloto automático ganó la carrera (34 s) y la perdió quedándose quieto (Mica llegó a los 44 s, y la revancha arranca bien). Ganó la persecución en 154 y 177 s con varias caídas; una persona debería tardar menos.
- **Código:** `moto.js` (la moto, la postura del que maneja y los cascos) y `cuervos.js` (la banda, la persecución y la carrera).

### Rendimiento y prueba de fluidez (plan de realismo, fase 8)

- **Qué pesaba**:
  - El cálculo es liviano: menos de 0,8 ms por cuadro en el peor lugar.
  - Lo pesado es lo que se dibuja: los «dibujos» (draw calls) que el juego le pide a la tarjeta de video en cada cuadro, y las sombras.
- **Qué se hizo**:
  - **Piezas juntas** (`HP.fusionar`): las piezas quietas que comparten material se dibujan como una sola. Se aplica a la granja y lo construido, a la camioneta y al buggy (ruedas y cuerpo, menos la carrocería que se abolla), a los huesos y a los autos del tráfico. Son 185 dibujos menos y la camioneta pasa de 57 piezas a 25.
  - **Distancia de dibujo** (`rendimiento.js`): lo chico deja de dibujarse lejos (70 m en baja, 110 en media, 150 en alta) y lo mediano un poco más allá. Lo grande, como edificios y el terreno, siempre se ve.
  - **Recorte por cámara de la vegetación**: los trozos de árboles, rocas y pasto que quedan detrás de la cámara no se dibujan.
  - **Sombras**:
    - En calidad baja, los árboles dan sombra hasta 18 m y las rocas y arbustos no dan sombra.
    - En calidad media, los árboles dan sombra hasta 30 m, las rocas hasta 15 m y los arbustos no.
    - En calidad baja, lo que mide menos de 35 cm no da sombra y la sombra se recalcula 15 veces por segundo.
- **Medido** (dibujos por cuadro, con sombra):

  | Lugar | Celular (baja) antes | Celular (baja) ahora | Computadora (alta) antes | Computadora (alta) ahora |
  |---|---|---|---|---|
  | Pueblo de noche con lluvia | 743 | 487 | 779 | 616 |
  | Bosque | 592 | 397 | 770 | 601 |
  | Valle | 806 | 441 | 966 | 714 |
  | Desierto | 163 | 133 | 256 | 221 |

  En el celular, con la sombra a 15 por segundo, el promedio queda en unos 320 a 375 dibujos por cuadro: es la mitad que antes.
- **Prueba de fluidez** (⚙️ Ajustes → «▶ Medir fluidez (45 s)»):
  - Recorre el pueblo, el bosque, la granja y el desierto con la cámara girando y mide las imágenes por segundo reales del aparato: el promedio, el peor 1 % y el porcentaje de tirones.
  - Al final muestra el resultado con la tarjeta de video y un texto para copiar y mandar.
  - La meta es 60 fps en computadora y 30 en celular.
  - Se cancela tocando la pantalla o con E y deja al jugador donde estaba.

### Misiones con escenas, teléfono y GPS (plan de realismo, fase 7)

- **Teléfono** (botón 📱 o tecla **T**; en el celular está arriba a la derecha). Tiene tres pantallas:
  - **💬 Mensajes:** escriben Tomás, Don Ramón, Don Pepe y el Dr. Martín según cómo vas en la historia. Llegan con un aviso arriba y un globito rojo con los que no leíste.
  - **📋 Misiones:** la historia y las misiones del pueblo; tocás una y el GPS la sigue.
  - **🗺️ GPS:** el pueblo de cerca con la ruta marcada.
- **GPS**:
  - Arma la ruta **por las calles** del pueblo, sin atravesar manzanas, y la dibuja en el piso con flechas celestes.
  - La ruta también aparece en el mapa (M).
  - Fuera del pueblo va derecho al objetivo.
- **Escenas de película**:
  - Al empezar y al terminar cada misión aparecen barras negras arriba y abajo, la cámara se mueve sola y abajo salen los subtítulos.
  - Duran pocos segundos y se saltean con E, Espacio o tocando la pantalla.
  - La historia tiene sus propias escenas (`historia.js`).
- **Misiones del pueblo**:

  | Misión | Quién la da | Qué hay que hacer | Premio |
  |---|---|---|---|
  | 📄 Carteles «Se busca» | Dr. Martín, veterinaria | Pegar 4 carteles en faroles del pueblo. Son de Pelusa, la gata de la señora Rosa | 🏷️ chapita con tu teléfono |
  | 📦 Mandados de Don Pepe | Don Pepe, almacén | 3 repartos (panadería, servicentro, comisaría) en 30 segundos, a pie o en auto. Se repite y guarda tu mejor tiempo | 🪙 propina |
  | 🚗 Seguí al auto negro | Tomás, por mensaje, al terminar la historia | Esperarlo en la entrada oeste y seguirlo sin que te vea. A menos de 9 m (12 m si está parado) te ve; a más de 55 m durante 6 s lo perdés. Para en el almacén y termina en el Taller Mecánico Ruedas | 🔖 patente del auto negro |

- **En el mundo**: un «!» amarillo arriba de donde empieza cada misión y un aro amarillo en el piso donde hay que ir. Una línea arriba de la pantalla dice qué falta: el tiempo, los carteles pegados o la distancia y la sospecha del auto negro.

### Sonido de mundo real (plan de realismo, fase 6)

- **Pasos grabados según el suelo**:

  | Suelo | Dónde |
  |---|---|
  | Cemento | veredas, calles y plaza |
  | Madera | adentro de los locales, en la casa y en el mirador |
  | Pasto | campo |
  | Tierra | caminos |
  | Arena | desierto |
  | Charco | con lluvia, en el pueblo y en la tierra |

- **Golpes y puertas grabados**:
  - Los choques del auto suenan a metal: fuerte o leve, según el golpe.
  - La puerta del auto hace un clic metálico.
  - Las puertas de los locales se abren y se cierran.
- **Ambiente por zona**, que se mezcla mientras caminás:

  | Zona | Ambiente |
  |---|---|
  | Campo y bosque | pájaros de día (más en el bosque) y grillos de noche |
  | Pueblo | rumor de tránsito, murmullo de gente de día y, cada tanto, un perro o una puerta a lo lejos |
  | Desierto | viento fuerte que sube y baja |

  Con lluvia se callan los pájaros y los grillos.
- **Autos del tráfico**: los tres más cercanos se oyen, con el motor y las gomas según la velocidad, del lado de donde vienen.
- **Eco**:
  - **Adentro de un local**: eco de habitación chica; lo de afuera se escucha apagado.
  - **Entre las casas del pueblo**: un rebote corto.
  - **En el cañón**: un eco largo con tres rebotes.
- **Rendimiento**: 0,018 ms por cuadro. El sonido arranca con la primera tecla o el primer toque, como pide el navegador.
- **Créditos**:
  - Pasos, golpes y puertas: Kenney, «Impact Sounds» y «RPG Audio» (CC0).
  - Pájaros: «Forest Ambience» de TinyWorlds (CC0).
  - Lo demás está hecho con código.

### Luz y materiales realistas (plan de realismo, fase 5)

- **Cielo real según la hora**:
  - Cuatro cielos HDR de 360° (amanecer, día, atardecer y noche) dan la luz ambiente y los **reflejos** en autos, vidrios y calles.
  - El juego elige el de la hora: amanecer de 5 a 7:36, día hasta las 17:36, atardecer hasta las 20:12 y noche el resto.
  - En calidad baja queda el cielo de antes, que es más liviano.
- **Pintura de auto con laca** (calidad media y alta): reflejos brillantes sobre el color, como un auto de verdad.
- **Relieve real** (mapas de relieve) en el asfalto granulado, las veredas y la plaza de cemento, el revoque de las paredes y los pisos de madera.
- **Calle mojada**:
  - Cuando llueve, el asfalto, las veredas y la plaza se oscurecen y brillan.
  - Aparecen **charcos** que reflejan el cielo.
  - De noche, cada **farol**, cada **faro** y cada **luz trasera** de los autos deja un reflejo alargado en la calle, estirado hacia la cámara.
- **Niebla de madrugada**: entre las 5 y las 9, y un rato después de la lluvia, se forman bancos de niebla baja en el valle.
- **Rendimiento**: 0,14 ms por cuadro. Los reflejos y los charcos solo se dibujan cerca del pueblo, de noche y con la calle mojada.
- **Créditos**: cielos y relieves del paquete @pmndrs/assets (CC0, dominio público), que los toma de Poly Haven.

### Zonas por piezas (plan del juego, fase 5)

- **Cada zona se sortea con una semilla.** Mientras no la selles es siempre la misma, así la podés aprender. Al sellarla sube el rango y la próxima vez es otra.
- **Seis senderos** salen del claro del centro. El sorteo decide en qué puntas van los **3 focos**, el **refugio** y los **2 cofres chicos**, y qué guardianes hay.
- **15 obstáculos por zona**, de 12 clases y sin dos iguales seguidos: pinchos, roca que rueda, gas, vagoneta, columna que gira, chorro, lava, rocas que caen, **péndulos**, **prensas**, **charco ardiente** con piedras para saltar y **puente colgante** con tablas que se caen (los cuatro últimos son nuevos). Cada zona tiene los suyos y con el rango se mezclan los de otras y van más rápido.
- **Torre de saltos:** también cambia: gira para un lado o para el otro y sortea qué plataformas se mueven.
- **Refugio 🔥:** una fogata segura adentro de la zona. Si descansás ahí, al perder volvés a ese lugar.
- **Siempre se puede terminar:** todo obstáculo se pasa esperando, saltando o dando la vuelta.
- **Prueba automática (30 de diciembre de 2026):** 60 sorteos en cada zona (240 en total), todos distintos y con camino libre a los focos, el refugio, los cofres, la torre y el centro. Además un piloto automático cruzó cada obstáculo y selló las cuatro grietas de punta a punta. Se repite con `herramientas/pruebas/piezas.json`.
- **Código:** el sorteo está en `grietas.js` y las piezas en `trampas.js` (`HP.trampas.armar(zona, semilla, receta)`: con una receta se arma un nivel fijo).

### Portales: las cuatro grietas de la Hondonada

- **Cuatro portales** (los sellos de los guardianes, ver `HISTORIA.md`): en la pradera, el bosque, el camino del oeste y la colina. Los va abriendo la historia.
- **Se entra caminando** por el remolino y se llega a **otra zona abierta de este mismo mundo**: ya no se cambia de juego ni se recarga nada. Adentro siempre hay buena luz, aunque en el valle sea de noche o llueva; cada zona tiene su cielo, con la gran grieta abierta hacia el norte.
- **Zonas:** Cañón de las Trampas (jefe: El Bruto), La mina abandonada (El Rey Podrido), Ruinas de la isla (El Yeti de las ruinas) y Cráter de la grieta (Maw, el devorador). Son valles redondos de unos 260 m de lado a lado, cerrados por paredes de roca.
- **Qué se hace:** hay **3 focos** (rajaduras con un rayo de luz que se ve de lejos), cada uno con sus guardianes. Con los tres cerrados se abre la grieta grande del centro y sale el **jefe**. Al ganarle, la grieta queda sellada: gemas y portal siguiente abierto.
- **Pelea libre:** siempre andan monstruos sueltos, también después de sellar. Se puede volver a entrar: cada vez que la sellás sube el **rango** (más vida, más esencias y más premio).
- **Si perdés**, reaparecés en la fogata de la entrada y los focos que cerraste siguen cerrados. Para volver al valle hay un portal verde (🏡) detrás de la entrada. Si salís sin sellar, los focos empiezan de nuevo.
- Arriba se ve el objetivo con una flecha y la distancia; el mapa (M) muestra la zona, los focos y el portal de vuelta.
- Si cerrás el juego adentro, al volver seguís en esa zona.
- Los **10 niveles clásicos** se siguen jugando desde el menú; ya no se entra a ellos desde el mundo.
- **Código:** `grietas.js` (lo que pasa adentro), `mundo-abierto.js` (terreno y suelo), `entorno-3d.js` (cielo y plantas), `clima.js` y `dia-noche.js` (luz fija). **Pruebas:** `herramientas/pruebas/grietas-*`.
- **Trampas** (`trampas.js`): siete por zona, sobre los senderos. Siempre avisan, se pueden esperar, saltar o rodear, y también lastiman a los monstruos (no a los jefes). Cañón: pinchos y rocas que ruedan; mina: gas y vagonetas; ruinas: columnas que giran y chorros de agua que te lanzan (no lastiman); cráter: lava y rocas que caen.
- **Los monstruos salen de las grietas** (`rajadura.js`): el aire se rasga, salen caminando de a uno y la grieta se cierra detrás. Vale para los guardianes, el jefe y los sueltos de cada zona, los de la noche en el valle y las oleadas de la arena.
- **La grieta de la tormenta** se ve en el cielo del valle, hacia el norte: suave de día y encendida de noche. Se va apagando a medida que sellás las cuatro.
- **Torre de saltos:** en cada zona, un caracol de 15 plataformas hasta un cofre (🎁 en el mapa) con gemas y la vida llena. Una de cada tres es especial: se cae, se mueve, se hunde o sube y baja. El cofre se vuelve a llenar cada vez que sellás la grieta. **Pruebas:** `herramientas/pruebas/trampas-*`.
- **Falta** (fase 5 de `PLAN-JUEGO.md`): que las piezas se armen distinto cada vez.

### Agua, brillo y color

- **Laguna de la pradera**, al este de la casa: agua con olas que se mueven con el viento, reflejo del cielo (casi espejo mirando de costado, transparente mirando hacia abajo), brillo del sol o de la luna, color según la profundidad, espuma en la orilla y gotas cuando llueve. Tiene unos 75 cm de fondo: se puede entrar caminando (más lento) o con un vehículo (frena mucho). Al moverte adentro se abren anillos y suena el chapoteo. En el mapa se ve en azul.
- **Brillo y color** (posprocesado, inspirado en los pasos de `graficos.js`): lo muy claro (el sol, su reflejo en el agua, los faros, las luciérnagas) tiene un halo suave; colores un poco más vivos, sombras apenas frías y luces apenas cálidas, y una viñeta suave. Con antialias de 4 muestras (alta) o FXAA (media).
- **Ajustes ⚙️:** calidad (automática, alta, media o baja), brillo y color (automático, sí o no) y mostrar los fps. Abajo dice qué está activo y qué bajó el juego solo. La calidad se aplica al recargar el mundo; lo demás, al instante.

### Clima, viento y sonido

- **Clima que cambia solo:** sol (unos 2,5 min) → nublado → lluvia → tormenta → lluvia → nublado. Con nubes se apaga el sol y las sombras se suavizan. Con lluvia el suelo se moja (más oscuro, con brillo y charcos en el camino) y se seca despacio, y la niebla se cierra. En tormenta hay relámpagos y, unos segundos después, el trueno. El ícono del tiempo (☀️ ⛅ 🌧️ ⛈️) aparece junto a la brújula.
- **Viento:** el pasto, las flores y las copas de los árboles se mueven en ráfagas, más fuerte con mal tiempo.
- **Sonido** sintetizado, sin archivos: viento, lluvia, pájaros cuando hay sol (más en el bosque), pasos distintos en pasto, tierra, charcos y madera, aterrizaje, truenos, ladridos, sonidos al juntar huesos y objetos y una melodía al final. Empieza con el primer clic o tecla.

### Vehículos

- **La camioneta** está estacionada en la granja, junto al camino. Se puede manejar desde que Don Ramón te la presta (nivel 1). Es azul, con cabina cerrada y caja de carga atrás. Llega a unos 94 km/h.
- **El buggy** es el coche de la carrera, abierto y con jaula. Está a la entrada del desierto, al bajar del paso, y llega a unos 119 km/h. El niño se ve al volante. Tiene candado hasta que terminás el acto 1 (paso `carrera`).
- **La moto del abuelo** está en la vereda del taller Ruedas, sin una rueda: anda cuando le llevás las cuatro piezas (nivel 1). Se inclina en las curvas, hace caballito, salta y llega a unos 111 km/h. Si chocás fuerte de frente te caés: la levantás y seguís. El perro viaja en el cajón de atrás.
- **Los autos estacionados del pueblo** (sedán, compacto, familiar y furgón) se pueden manejar todos. No se guardan: si los dejás lejos, vuelven a su lugar.
- **El auto negro** es el del secuestrador: camioneta negra con una jaula en la caja. Lo maneja un piloto automático que sigue el camino. No se puede manejar.
- **Manejo:** acelera, frena, va marcha atrás y tiene freno de mano. Sube y baja lomas, y la pendiente lo ayuda o lo frena. Fuera del camino va más lento (la camioneta más que el buggy) y en las crestas de los médanos puede saltar. Choca con árboles, rocas, casas, cercas y el otro vehículo, y no sube paredes muy empinadas.
- Para bajar hay que ir a menos de 15 km/h. Manejando, la cámara va más lejos y más alta y se pone sola detrás del vehículo. Abajo a la derecha se ve la velocidad y suena el motor.
- En el mapa aparecen los vehículos 🛻 y se guarda dónde los dejaste.

### Mapa, mochila y guardado

- **Mapa** dibujado del terreno real, con sectores, camino, objetivo ⭐, huesos que faltan, piezas 🔧, sellos ✴️ y tu posición. Tiene dos vistas: **el valle** y **el mundo** (valle, paso y desierto, con niebla sobre lo que todavía no descubriste). Muestra la vista de donde estás; tocando el mapa se cambia. Abajo tiene el botón **"Empezar de nuevo"**.
- **Mochila** con lo que encontraste (plato, collar, pelota) y los huesos.
- **Guardado automático** cada 5 segundos y en cada logro: al volver seguís donde estabas.

### Calidad y rendimiento

- Calidad **alta** en PC y **media** en celular. El brillo y color arranca prendido en PC y apagado en celular (se prende en ⚙️).
- **Si los fps bajan de 50 (30 en celular)**, el juego baja solo, un escalón cada 3 s y en este orden: primero el brillo y color (antialias ×4 → FXAA → apagado), después la nitidez, el detalle de la vegetación y las sombras. Lo que bajó se ve en ⚙️ y en la consola.
- **Lo que cuesta cada parte** (medido en la prueba, sin contar la placa de video): toda la lógica del mundo usa unos 0,75 ms por imagen; lo más caro es el niño (0,37 ms) y el mundo vivo (0,17 ms). Las baldosas nuevas de terreno tardan 2 a 4 ms, una por imagen. Bajar la luz del cielo de noche revisa los materiales cada 2 s (0,4 ms).
- **Carga rápida:** mientras está la pantalla de carga no se dibuja nada, así los modelos se leen sin competir con el dibujado. En la prueba pasó de ~18 s a ~1,3 s.
- Sombras solo cerca del jugador y materiales preparados de antemano, para que no haya tirones.
- Medido en la prueba: alta ≈ 1,3 millones de triángulos y 390 dibujos por imagen, media ≈ 0,8 M y 270, baja ≈ 0,75 M y 240.

### Opciones en la dirección (para probar)

| Opción | Qué hace |
|---|---|
| `?calidad=alta`, `media` o `baja` | Fija la calidad |
| `?clima=despejado`, `nublado`, `lluvia` o `tormenta` | Fija el tiempo |
| `?nuevo` | Empieza la misión de cero, sin el guardado |
| `?x=…&z=…&rumbo=…` | Empieza en otra posición (por ejemplo `x=330&z=-176` es el paso y `x=640&z=-243` el cañón) |
| `?paso=piezas` | Empieza en ese paso de la historia: `rayo`, `golpe`, `leyenda`, `piezas`, `taller`, `cuervos`, `portal`, `canon1`, `canon2`, `carrera`, `mina0`, `mina1`, `mina2`, `rapto`, `rescate`, `islas0`, `islas1`, `islas2`, `noche0`, `noche`, `crater0`, `crater1`, `dragon` o `fin` |
| `?hora=21` | Fija la hora del día (de 0 a 24) |
| `?post=0`, `1` o `2` | Brillo y color: apagado, FXAA + brillo, o antialias ×4 + brillo |

Ejemplo: `http://localhost:8055/mundo-abierto/index.html?clima=lluvia&nuevo`. Si el mundo se abre así, suelto, carga el niño y el tigre desde la carpeta `modelos/`.

### Módulos (`mundo-abierto/js/`)

| Archivo | Qué hace |
|---|---|
| `calidad-grafica.js` | Calidades y ajuste automático por fps |
| `dia-noche.js` | Ciclo de día y noche: sol, luna, estrellas, atardecer y luz |
| `clima.js` | Ciclo del tiempo, lluvia, suelo mojado, viento y relámpagos |
| `recursos.js` | Carga los modelos 3D desde el juego principal o desde `modelos/` |
| `guardado.js` | Guardado general de toda la partida |
| `regiones.js` | Regiones del mapa y cuáles descubriste |
| `mundo-abierto.js` | Diseño del mundo (valle, carretera, desierto), alturas, suelo y colisiones |
| `terreno-3d.js` | Terreno por baldosas alrededor del jugador y malla de fondo para lo lejano |
| `streaming-mundo.js` | Carga y descarga por trozos alrededor del jugador |
| `entorno-3d.js` | Cielo, sol, luz HDRI, niebla y vegetación |
| `construcciones.js` | Casa, granja, cercas, mirador, campamento y carteles |
| `controles.js` | Teclado, mouse, palanca y botones táctiles |
| `jugador-3d.js` | Movimiento, física y animaciones del niño |
| `vehiculos.js` | La camioneta y el buggy: modelos, manejo, subir y bajar |
| `mundo-vivo.js` | Don Ramón, gallinas, jabalíes, pájaros, luciérnagas, misiones secundarias y portales |
| `trampas.js` | Trampas de las grietas, plataformas y torres de saltos con cofre |
| `realista.js` | Pone los árboles, piedras y plantas de Poly Haven en lugar de los de dibujo |
| `autos-reales.js` | Autos realistas: carga los modelos, la pintura y las luces |
| `casas-datos.js` | Fotos de los materiales de las casas |
| `naturaleza.js` | Pasto tupido, piedra con grano, copas redondeadas y fotos de los árboles lejanos |
| `rajadura.js` | Las grietas que se abren para que salgan los monstruos |
| `grietas.js` | Las cuatro zonas de la Hondonada: focos, jefes, monstruos sueltos, rango y portal de vuelta |
| `pueblo.js` | El pueblo de San Huellas: calles, veredas, edificios, interiores, plaza, faroles, semáforos y vecinos |
| `trafico.js` | Autos que circulan y estacionados, peatones que cruzan con el semáforo y palomas en la plaza |
| `agua.js` | Superficie de la laguna, anillos y chapoteo |
| `posprocesado.js` | Brillo, corrección de color, viñeta y antialias |
| `camara-3d.js` | Cámara en tercera persona |
| `misiones.js` | Pasos de la historia, objetivo, huesos, mochila y mapa |
| `historia.js` | Prólogo y acto 1: escenas, monstruos, piezas de la moto, sellos y estrellas |
| `historia-2.js` | Actos 2, 3 y 4: rapto y persecución, noche del pueblo, Dragón, final y repetir niveles |
| `dragon.js` | El Dragón: cuerpo, piel y cómo pelea |
| `sonido.js` | Ambiente y efectos de sonido |
| `main.js` | Arranque, pantalla de carga, interfaz y bucle principal |

## 7c. Plan: un solo mundo abierto conectado

La meta: que Huellas Perdidas sea **un solo juego 3D de mundo abierto**, con un mapa grande y continuo, exploración a pie y en vehículo, misiones principales y secundarias, y una historia (al principio, rescatar al perro; desde la fase 6 del plan, la de Brasa). La idea de libertad viene de los juegos de mundo abierto como GTA, pero con personajes, lugares e historia propios de Huellas Perdidas.

**Cómo se integra lo que ya existe:**
- **Valle del Despertar:** es la base y la región principal.
- **Cañón del desierto:** se traslada al mapa como otra región, unida por carretera, con sus autos, rivales y secuestrador. Los autos se pasan a la misma versión de Three.js que el valle (r128).
- **Primera construcción 3D (niveles clásicos):** se conserva entera. Sus 10 niveles se vuelven desafíos que se abren desde puntos del mundo. Su niño y sus animaciones ya se usan en el valle, y sus efectos gráficos (`graficos.js`) se suman al final.

**Historia nueva:** en el valle seguís las pistas, pero en el campamento el perro ya no está: hay marcas de un auto negro. En la granja te prestan una camioneta, cruzás el Paso de la Montaña y en el Cañón del desierto alcanzás al secuestrador y rescatás al perro. Después queda la exploración libre.

| Etapa | Qué se hace | Estado |
|---|---|---|
| 1. Base unificada | El mundo carga sus modelos solo, guardado general, sistema de regiones y mapa de regiones | ✅ Hecha |
| 2. Mapa continuo | Terreno por baldosas, Paso de la Montaña, carretera y región del Cañón del desierto | ✅ Hecha |
| 3. Vehículos | Subir y bajar, manejar por todo el mapa, choques, cámara de manejo y el perro de acompañante | ✅ Hecha |
| 4. Historia completa | Secuestro, viaje al cañón, persecución y rescate | ✅ Hecha |
| 5. Mundo vivo | Día y noche, personajes, animales, misiones secundarias y niveles clásicos como desafíos | ✅ Hecha |
| 6. Pulido | Efectos de `graficos.js`, agua y rendimiento en PC y celular reales | ✅ Hecha (falta medir en equipos reales) |

**Etapa 1, lo que cambió:**
- **El mundo carga sus modelos solo.** El niño, sus texturas y sus animaciones ahora también están como archivos en `modelos/` (`nino.glb`, `nino_textura_0.jpg`, `nino_textura_1.jpg` y `nino_animaciones.json`). Si el mundo se abre suelto (`mundo-abierto/index.html`), ya no aparece el muñeco de cajas.
- **Guardado general** (`guardado.js`): un solo registro con la posición y la dirección del jugador, el perro, la mochila, los huesos de cada región, el paso de cada misión, las regiones descubiertas, los desafíos clásicos completados y el tiempo jugado. Las partidas del formato anterior se pasan solas al nuevo. Al volver, seguís en el mismo lugar y mirando hacia el mismo lado. "Empezar de nuevo" ahora pide confirmación.
- **Regiones** (`regiones.js`): Valle del Despertar, Paso de la Montaña y Cañón del desierto, estos dos al este de la granja. La primera vez que entrás a una región aparece su nombre en grande. En el mapa, la próxima región por descubrir se marca con una flecha en el borde, y abajo dice cuántas regiones descubriste.

**Etapa 2, lo que cambió:**
- **Terreno por baldosas** (`terreno-3d.js`): alrededor del jugador hay baldosas de 96 × 96 m con un punto cada 2 m (2,4 m en media y 3 m en baja). Se arma una por imagen, empezando por las más cercanas, y las lejanas se borran. Lo lejano lo muestra una sola malla de fondo de 3,4 km de lado, que no se dibuja donde ya hay baldosas. Cada baldosa tarda 2 a 4 ms en armarse.
- **La física pisa exactamente lo que se ve:** la altura del jugador sale de la misma grilla que las baldosas (en la prueba, diferencia 0,0000 m).
- **Carretera y Paso de la Montaña:** la carretera corta la montaña o rellena los pozos con taludes, como un camino de verdad.
- **Cañón del desierto:** arena, roca con vetas, mesetas, paredes del cañón, cactus, rocas y árboles secos. El borde del desierto es irregular y se mezcla con las montañas.
- **Límite del mundo:** ya no es un círculo alrededor del valle. Se puede andar por el valle, la carretera (con sus banquinas) y el desierto. Si chocás con el borde, te deslizás a lo largo.
- **Mapa del mundo** con niebla sobre lo no descubierto, y las tres regiones se pueden descubrir.

**Etapa 3, lo que cambió:**
- **Vehículos** (`vehiculos.js`): el coche de la carrera usaba otra versión de three.js, así que se rehízo con las mismas formas (carrocería de una pieza con pasos de rueda, neumáticos, llantas con rayos, paragolpes cromados, jaula y fuego en los escapes). Con esas piezas se armó también la camioneta de la granja.
- **Manejo de arcade** pasado de la carrera y adaptado al terreno: las cuatro ruedas siguen el suelo, la carrocería se inclina y puede saltar. En la prueba, un piloto automático recorrió la carretera entera, de la granja al final del cañón, en 39 s sin chocar.
- **Subir y bajar** con E o ✋, con el niño y el perro en sus asientos. Cámara de manejo, velocímetro y sonido del motor, golpes y puertas.
- Probado también en un celular simulado: subir con ✋, manejar con la palanca y bajar.

**Etapa 4, lo que cambió:**
- **La historia completa** de 11 pasos (sección 7b): las pistas del valle, el secuestro en el campamento, la camioneta prestada, el paso, la persecución en el cañón y el rescate.
- **Auto negro con jaula**, con piloto automático que sigue una ruta: huye del campamento por el camino y en el cañón se escapa por la carretera, ajustando la velocidad para que se lo pueda alcanzar.
- **Marcas de ruedas** por toda la carretera, de la granja al cañón, mientras dura el viaje.
- **Vehículos con llave:** la camioneta se abre con la nota y el buggy al terminar la historia. Si te acercás antes, se puede mirar y te dice por qué no podés.
- En la prueba, una partida automática hizo la historia entera (pistas, nota, manejo, persecución de unos 14 s y rescate) sin errores.

**Etapa 5, lo que cambió:**
- **Día y noche** (`dia-noche.js`): sol que cruza el cielo, atardecer, noche con luna y estrellas, faros. De noche también se baja la luz del cielo (HDRI) en todos los materiales, para que la noche sea oscura de verdad.
- **Mundo vivo** (`mundo-vivo.js`): Don Ramón (el modelo del granjero del juego clásico), gallinas y gallinero, jabalíes (el modelo del juego clásico, con las patas animadas), pájaros y luciérnagas.
- **Misiones secundarias:** las gallinas de Don Ramón y la carrera del cañón con aros y récord.
- **Desafíos:** los 10 niveles clásicos se juegan desde piedras en el mundo y volvés al mismo lugar. El juego principal (`index.html`) ahora escucha el pedido del mundo, carga el nivel, y al llegar a la meta avisa al mundo en vez de pasar al nivel siguiente.
- **Puntos para usar:** además del paso de la historia, ahora cualquier cosa del mundo puede tener su «E · …» (hablar, jugar un desafío, largar una carrera). El de la historia tiene prioridad.
- **Pruebas (etapa 5):** la historia entera sigue pasando; Don Ramón, las seis gallinas, los huevos y la carrera se probaron con una partida automática; en el juego completo se abrió el desafío 1, se llegó a la meta, se volvió al mismo lugar con el desafío guardado, y «Volver al mundo» sale sin terminarlo.

**Etapa 6, lo que cambió:**
- **Agua** (`agua.js`): la Laguna de la pradera, con el terreno cavado en forma de cuenco. El nivel del agua se calcula solo, un poco por debajo del punto más bajo de la orilla, así nunca se derrama. Caminar y manejar adentro es más lento.
- **Posprocesado** (`posprocesado.js`): la escena se dibuja en una textura y después pasa por el brillo (a 1/4 y 1/8 de la resolución), la corrección de color, la viñeta y el antialias. Tiene tres niveles y se apaga del todo si hace falta.
- **Rendimiento:** el gobernador de calidad baja primero el posprocesado y guarda lo que fue cambiando. Panel de ajustes ⚙️ para elegir a mano. En celular el ⚙️ va arriba a la derecha, lejos de la palanca.
- **Pruebas:** historia completa, misiones de Don Ramón y carrera, celular simulado y menú sin errores. Se simuló un equipo lento (20 fps) y el juego bajó en el orden esperado.
- **Falta:** medir los fps en tu PC y en un celular de verdad. El navegador de prueba no tiene placa de video y dibuja a ~1 fps, así que no sirve para eso.

**Mejoras después de la partida de prueba:**
- Los mensajes ya no se enciman con el cartel grande de la región: esperan a que se vaya. El primer aviso sale cuando ya se puede jugar, no durante la carga.
- Tomás, el vecino de la pradera, con pistas desde el principio.
- El mapa no muestra los desafíos de regiones sin descubrir.
- Tarde más larga (el sol se pone a las 19:30) y noche más clara.
- Las gallinas ya no se traban en las cercas: en la prueba, las seis volvieron solas al gallinero.
- La laguna tiene orilla de verdad: juncos con totoras (algunos con los pies en el agua), piedras y camalotes flotando, y la tierra llega apenas hasta el borde.
- Sonidos de animales y agua: las gallinas cacarean, los jabalíes gruñen, se oye el agua de la orilla y, de noche, las ranas. Todo suena más fuerte cuanto más cerca, y del lado de donde viene.
- El perro reacciona al mundo: corre a plantarse delante de un jabalí y le ladra, le dan curiosidad las gallinas del patio (las sueltas no, para no arruinarte la misión) y se sacude al salir del agua.
- Carrera del cañón: el récord del sobrino de Don Ramón ahora es 0:26 (se volvió a medir en la fase 9 con la física nueva: a fondo y perfecto 23,1 s; normal, 26,9 s; con cuidado, 31,9 s).
- El Cañón del desierto viejo (la carrera contra el auto negro) ahora también abre dentro del juego en un solo archivo.
- **Pedido del día de Tomás** (después de la historia): cada día de juego Tomás pierde algo (canasta, farol, regadera, sombrero o bufanda) en algún lugar del valle. Te dice por qué zona fue, lo marca con ⭐ en el mapa, lo recogés con E y se lo devolvés. Cada pedido suma un favor; al tercero te da la **Medalla del buen vecino** 🏅. Los favores quedan guardados.
- El campamento abandonado tiene lo que dejaron al irse: bolsa de dormir, mochila, linterna y latas.
- En el mapa, los nombres de las zonas van arriba de su punto, con fondo, y ya no tapan la estrella, la flecha ni los íconos.
- **Menos movimiento** (⚙️): si lo prendés vos, la cámara deja de girar sola detrás del chico (manejando sí sigue al auto) y no se anima nada en pantalla. Se prende solo si la computadora o el celular ya piden menos movimiento.
- Puente de prueba `window.__juego` (avanzar, entrada, estado, info): con él las herramientas de prueba de Game Architect juegan el mundo con el reloj fijo.
- Segunda partida de prueba: la cámara ya no se pega al chico en las subidas (primero se eleva para ver por encima de la loma y solo se acerca si no alcanza), y los objetos mates que reflejaban el cielo de más (la carpa del campamento, las piedras y los juncos) ya no se ven blancos al sol.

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
├── index.html              Juego completo: menú, niveles clásicos y los modelos 3D
├── graficos.js             Los 12 pasos gráficos de los niveles clásicos
├── HUELLAS-PERDIDAS.md     Este documento
├── mundo-abierto/          Juego principal: Valle del Despertar
│   ├── index.html
│   └── js/                 Los 22 módulos de la sección 7b
├── carrera/                Mundo extra "Cañón del desierto"
│   ├── index.html
│   └── js/                 main.js, materiales.js, luces.js, posprocesado.js, config.js, ruido.js
├── modelos/                Personaje, perro, granjero, jabalí, naturaleza, hueso y estrella
├── texturas-polyhaven/     Texturas del suelo y luz del cielo (HDRI)
└── herramientas/           Conversor de modelos
```

## 10. Historial de versiones recientes

| Versión | Qué agregó |
|---|---|
| v54 | Juego base con los 10 niveles clásicos |
| v55 | Cañón del desierto y los 12 pasos gráficos |
| v56 | Mundo abierto, pasos 1 a 3: terreno, movimiento libre y cámara |
| Pasos 4 a 9 | Vegetación, construcciones, niño y perro, misión, huesos, mapa, mochila, guardado, controles de celular y rendimiento |
| Clima y sonido | Clima que cambia, lluvia, viento en las plantas y sonido |
| Carga rápida | De ~18 s a ~1,3 s en la prueba |
| Menú nuevo | "Jugar ▶" abre el mundo abierto; los niveles clásicos van aparte |
| Etapa 1 del mundo unificado | El mundo carga sus modelos solo, guardado general y regiones |
| Etapa 2 del mundo unificado | Terreno por baldosas, carretera, Paso de la Montaña, Cañón del desierto y mapa del mundo |
| Etapa 3 del mundo unificado | Camioneta y buggy para manejar, con el perro de acompañante |
| Etapa 4 del mundo unificado | Historia completa: secuestro, camioneta prestada, persecución en el cañón y rescate |
| Etapa 5 del mundo unificado | Día y noche, Don Ramón, animales, misiones secundarias y los niveles clásicos como desafíos |
| Rendimiento | Fase 8: piezas quietas juntas, distancia de dibujo, recorte por cámara de la vegetación, menos sombras en baja y media, prueba de fluidez en Ajustes |
| Misiones con escenas | Fase 7: teléfono (mensajes, misiones y GPS), ruta por las calles con flechas en el piso, escenas de película, misiones de carteles, mandados y seguir al auto negro |
| Sonido de mundo real | Fase 6: pasos grabados según el suelo, golpes y puertas reales, ambiente por zona (pájaros, grillos, pueblo, viento), autos del tráfico que se oyen y eco en locales, pueblo y cañón |
| Luz y materiales | Fase 5: cielos HDR reales según la hora, pintura con laca, relieve real, calle mojada con charcos y reflejos de luces, niebla de madrugada |
| Autos con peso | Fase 4: agarre por suelo, derrape con marcas y polvo, frenada real, suspensión, cinco marchas, abolladuras, vista desde adentro y radio con dos emisoras |
| Personajes que se mueven bien | Fase 3: el chico camina, trota y corre con mezcla por velocidad, se inclina, apoya los pies en las lomas y mira alrededor; acariciar al perro; Michelle entre los peatones |
| Tráfico y gente | Fase 2: autos que respetan los semáforos y tocan bocina, estacionados, peatones que cruzan con cuidado y palomas que vuelan |
| Pueblo de San Huellas | Fase 1 del plan de realismo: pueblo en el centro del valle, con calles de asfalto, plaza, almacén y veterinaria con interior, vecinos, faroles, semáforos y rutas |
| Portales | Las piedras de desafío ahora son portales: entrás caminando, un remolino de luz te lleva al nivel clásico completo y al terminar salís por el mismo portal |
| Grietas | Los portales llevan a cuatro zonas abiertas de este mismo mundo, con focos, monstruos sueltos y jefe; los niveles clásicos quedan en el menú |
| Con Game Architect | Pedido del día de Tomás, campamento con detalles, mapa sin nombres encimados, menos movimiento y puente de prueba |
| Segunda prueba | Cámara en las subidas y objetos que se veían blancos al sol |
| Mejoras 6 a 10 | Orilla de la laguna, sonidos de animales y agua, perro que reacciona, récord de la carrera en 0:21 y Cañón del desierto dentro del juego en un archivo |
| Mejoras 1 a 5 | Textos sin encimarse, Tomás el vecino, mapa sin spoilers, noche más clara y gallinas sin trabarse |
| Etapa 6 del mundo unificado | Laguna con agua, brillo y corrección de color, ajustes ⚙️ y gobernador de calidad que baja primero los efectos |

## 11. Pendiente

**Sin probar todavía:**
- Los fps reales en una PC y en un celular. Las pruebas se hicieron en un navegador sin placa de video, que no sirve para medir eso.
- El tacto en un teléfono de verdad (se probó con un celular simulado).
- El sonido con parlantes de verdad (se comprobó que funciona sin errores, pero no se escuchó).

**Ideas para seguir:**
- Más cosas para hacer con el perro (que busque huesos, jugar con la pelota).

**Otros:**
- El botón de guardar foto de los niveles clásicos no descarga nada dentro del visor de Claude. Funcionaría con el permiso de descargas del visor.

## Las grietas sin fin (fase 8)

Archivo: `mundo-abierto/js/sin-fin.js`. Empieza al terminar la historia.

- **Cada semana del juego** (3 días, unos 40 minutos) se abre una grieta en un lugar distinto del valle. Mica avisa por el teléfono y el GPS la marca. Si no la cerrás, a la semana siguiente cambia de lugar y de forma (nunca mientras estás adentro). Con 10 gemas, Brasa busca otra en el momento.
- **Rango:** sube uno por cada grieta cerrada, sin límite. Suben la vida, el daño, la velocidad, la cantidad de monstruos y las esencias. Todo sale de una semilla.
- **Cambio de la semana** (desde el rango 2): luna roja (dos jefes), tormenta, niebla, eclipse o lluvia de gemas.
- **Jefe al azar:** 7 bases × 5 esencias, con 2 de 7 rasgos (uno solo en el rango 1): furioso, blindado, invocador, doble, gigante, veloz y sanador.
- **Premios:** gemas, piezas, pieles de Brasa (rangos 2, 4, 7, 10 y 14) y poderes (rangos 3, 6 y 9).
- **Mejoras y récords:** teléfono → 🌀 Grietas, o en el taller Ruedas. Se guarda en `sinFin`.
- **Pruebas:** `herramientas/pruebas/sin-fin.txt` (300 sorteos y 10 grietas seguidas) y `sin-fin-2.txt` (caer, repetir un nivel adentro, cambio de semana, escudo), las dos con `?paso=fin`.

## Pulido (fase 9)

- **Dificultad:** ⚙️ → Fácil, Normal o Difícil (`HP.dificultad()` en `calidad-grafica.js`). Cambia cuánto pegan los monstruos, cuánto descansan y cuánto avisan. Al caer tres veces en ocho minutos el juego avisa que existe Fácil; no cambia nada solo. Medido con el robot, sin curas (caídas contra el Bruto, el Rey Hongo y el Yeti): Fácil 0, 1 y 1; Normal 1, 1 y 1; Difícil 2, 3 y 6.
- **Sonido de pelea** (`combate.js`, `SON`): golpes en capas que crecen con el daño, una voz por monstruo (`garganta`), pisadas de los grandes. `SON.en(monstruo).golpe()` suena desde donde está: lado y distancia.
- **Motores** (`sonido.js`): una fila de explosiones que se acelera con las vueltas; la moto y los autos tienen la suya, también los del tráfico y Los Cuervos. La moto petardea al soltar el acelerador.
- **Volúmenes:** ⚙️ tiene una barra para golpes y pasos, motores, ambiente y radio. Un tope evita que sature con muchos sonidos juntos.
- **Fluidez:** cada persona del pueblo pasó de 12 dibujos a 1 (`HP.juntarPersona`); lo que no se ve no recalcula su posición (`rendimiento.js`); los monstruos se preparan en la pantalla de carga y en el remolino del portal (`combate.precalentar`); con placa integrada arranca con el suavizado de bordes liviano. Antes → después: casa 43 → 63, pueblo 44 → 57, granja 52 → 57, bosque 39 → 46.
- **Arreglos:** récord del cañón 0:26, mandados en 30 s, el auto negro sigue estacionado al volver a abrir el juego, la estatua parece un perro, la plaza no se quema al sol y la fuente tiene agua.
- **Pruebas:** `dificultad.txt`, `fluidez.txt`, `perfil.txt`, `sonido.txt` y `tiempos.txt` en `herramientas/pruebas/`, todas con `?paso=fin`.
- **Sin probar:** un celular de verdad y el sonido escuchado por una persona (se midió que suena, el lado, la distancia y que no satura).

## Pelea y movimientos, choques y modo ultra

- **Movimientos** (`jugador-3d.js`, `combate.js`, `impacto.js`): los pies ya no patinan, arranque y frenada con peso, golpes que empujan y subida a motos y autos con animación.
- **Monstruos:** antes iban en un solo archivo de 8,4 MB y, si fallaba la descarga, no aparecían. Ahora se reintenta, en la web van separados y de noche llevan un borde de luz.
- **Choques** (`choques.js`): cada vehículo tiene masa y gira según dónde recibe el golpe; la chapa se abolla en ese lugar, se raja el parabrisas, saltan chispas y vidrios, y sale humo. Los autos del tránsito patinan y después vuelven a su camino.
- **Modo ultra** (`calidad-grafica.js`, `posprocesado.js`): sombra en los rincones, rayos de sol, nitidez, sombras de 4096 y más pasto. Se prende solo con placas de video dedicadas; `?calidad=ultra` lo fuerza.
- **Texturas nítidas** (`nitidez.js`, `herramientas/texturas-web.mjs`): 1024 puntos en `texturas-polyhaven/web` (Poly Haven, CC0). El archivo único sigue con las chicas por el límite de 32 MB.
- **Luz:** pasto, tierra y hojas ya no brillan blanco a contraluz (`HP.sinReflejo`); nubes sin quemar; noches nubladas menos claras.
- **Calles:** el pasto no asoma en el cordón, la pintura está gastada, las rutas terminan rotas en la tierra y las manzanas tienen muro de contención.
- **Pruebas:** `choques.txt`, `ultra.txt`, `subirse.txt`, `gente.txt`. `NVIDIA=1` usa la placa dedicada.
