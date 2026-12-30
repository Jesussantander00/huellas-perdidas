# Rugido del Valle · plan completo del juego

> Basado en `HISTORIA.md`, que ya aprobaste. Nombres provisorios, se pueden cambiar cuando quieras: **Rugido del Valle** (el juego), **Nico** (el chico) y **Brasa** (el tigre). El villano es el Coleccionista que se arrepiente.

## 1. Qué tiene el juego

- **Mundo abierto** (el que ya existe), con **motos y autos**: la moto del abuelo, la camioneta, el buggy y también los autos estacionados del pueblo. Te subís a cualquiera, como en los juegos de mundo abierto.
- **Pelear junto al tigre**: golpes, esquive, bloqueo, honda y los poderes de Brasa.
- **12 niveles de historia** en 4 actos, más un prólogo.
- **Un bucle sin fin**: después de la historia, el juego sigue con **grietas nuevas cada semana del juego**, cada vez más difíciles, con enemigos y jefes que cambian.

## 2. Los niveles de la historia

| # | Nivel | Tipo | Dónde |
|---|---|---|---|
| 0 | **La tormenta** (prólogo) | Aprender a pelear, encontrar a Brasa | Ruinas del cerro |
| 1 | **La moto del abuelo** | Juntar piezas por el valle y arreglar la moto | Valle y taller |
| 2 | **Cañón de las Trampas I** | Obstáculos y trampas | Portal 1 |
| 3 | **Cañón de las Trampas II** | Trampas más difíciles y jefe: **Orco Bruto** | Portal 1 |
| 4 | **Carrera contra Mica** | Carrera de motos por el cañón | Desierto |
| 5 | **La mina I** | Vagonetas, puentes colgantes, pasillos oscuros | Portal 2 |
| 6 | **La mina II** | Gas, pisos que se rompen y jefe: **Rey Hongo** | Portal 2 |
| 7 | **Rescatar a Brasa** | Persecución del auto negro en moto | Ruta del paso |
| 8 | **Las islas I** | Saltar entre islotes, plataformas que se hunden | Portal 3 |
| 9 | **Las islas II** | Chorros de agua, columnas que giran y jefe: **Yeti del lago** | Portal 3 |
| 10 | **La noche del pueblo** | Defender San Huellas de oleadas de monstruos | Pueblo |
| 11 | **El cráter** | Lava, rocas flotantes, montando a Brasa | Portal 4 |
| 12 | **El Dragón de la Hondonada** | Jefe final | Cráter |

Cada nivel se puede **volver a jugar** desde el teléfono, buscando mejor tiempo y más estrellas (1 a 3).

## 3. El bucle sin fin: «Las Grietas»

Al terminar la historia el juego **no se acaba**. Cada semana del juego (unos 40 minutos de juego real) pasa esto:

1. **Se abre una grieta nueva** en un lugar distinto del mundo: el bosque, la granja, una calle del pueblo, el desierto, el lago… Te avisan por el teléfono y aparece en el mapa.
2. **La grieta tiene un rango** (1, 2, 3… sin límite). Cada grieta que cerrás sube el rango de la siguiente.
3. **Adentro hay una zona armada con piezas**: tramos de obstáculos y trampas que se combinan distinto cada vez (puentes, pinchos, troncos, plataformas, lava), así nunca es igual.
4. **Enemigos que cambian**. Cada monstruo tiene una **familia** y una **esencia**:
   - **Familias (9):** parásito, zombi, calabaza podrida, esqueleto, mutante, bruja de la noche, vampiro, warrok y maw.
   - **Esencias (5):** normal, fuego (deja el piso quemando), hielo (te pone lento), veneno (te saca vida de a poco) y sombra (se vuelve invisible un rato).
   - 9 familias × 5 esencias = **45 enemigos distintos**. Las esencias nuevas aparecen a medida que sube el rango.
5. **Un jefe armado al azar**: un jefe base (orco, yeti, rey hongo, dragón…) con una esencia y **2 rasgos** de una lista (furioso, con escudo, que invoca ayudantes, que se divide, gigante, rápido, que se cura…). Tiene nombre propio, por ejemplo: **«Yeti de Fuego, el Furioso»**.
6. **Modificadores de la semana**: luna roja (más jefes), tormenta (monstruos más rápidos), niebla (ves menos), eclipse (todo de noche)…
7. **Premios**:
   - **gemas** para mejorar las armas;
   - **piezas** para la moto y los autos;
   - **pieles nuevas para Brasa** (blanco, negro, dorado…);
   - poderes nuevos.
   - Los premios raros solo salen en rangos altos.

**Además del bucle hay:**
- **Eventos fijos**:
  - carreras de motos los sábados del juego;
  - defensa del pueblo con luna llena;
  - un monstruo raro con tormenta.
- **Coleccionables:** 50 huellas doradas.
- **Récords**: el rango más alto que alcanzaste y tus mejores tiempos.

Así siempre hay algo nuevo para hacer, como en los juegos que siguen y siguen.

## 4. Plan de trabajo por fases

Cada fase se prueba jugando (con pruebas automáticas que ganan y pierden) y se actualiza el artifact al terminar.

| Fase | Qué se construye | Listo cuando |
|---|---|---|
| **1 · Pelear** ✅ | Vida y aguante, combo de golpes, golpe fuerte, esquive, bloqueo, fijar al enemigo, honda; perder y reaparecer en la fogata | Se gana y se pierde una pelea contra slimes, en compu y en celular |
| **2 · Brasa, el tigre** ✅ | Modelo del tigre (base libre, un gato grande con rayas), que crece en 3 tamaños; te sigue, ataca a quien marcás, ruge, rastrea; al final se monta. Reemplaza al perro | Brasa gana sola una pelea chica y se lo puede montar |
| **3 · Monstruos** ✅ | Las 9 familias con su forma de atacar (aviso antes del golpe) y las 5 esencias; monstruos de noche en el valle; gemas | Una prueba automática pelea contra las 45 combinaciones |
| **4 · Motos y autos** ✅ | La moto (se inclina en las curvas, hace caballito y salta) con la física de los autos; subirse a cualquier auto estacionado; Los Cuervos en moto; carreras y persecuciones | Se gana una carrera y una persecución |
| **5 · Zonas por piezas** | (Adelantado: los 4 portales ya llevan a zonas abiertas con focos, monstruos y jefe; también tienen trampas y una torre de saltos cada una; falta que se armen distinto con cada semilla.) Bloques de obstáculos y trampas que se arman en tramos (sirven para los niveles y para el bucle), fogatas para guardar, portales que te llevan a esas zonas dentro del mundo | Se arma una zona distinta con cada semilla y siempre se puede terminar |
| **6 · Historia: prólogo y acto 1** | Niveles 0 a 3, con escenas, el Orco Bruto y la moto del abuelo | Se juega del 0 al 3 de punta a punta |
| **7 · Actos 2, 3 y 4** | Niveles 4 a 12, Mica, la mina, las islas, la defensa del pueblo, el cráter y el dragón | Se juega toda la historia en una prueba automática |
| **8 · El bucle sin fin** | Grietas semanales con rango, jefes armados al azar, modificadores, premios, pieles de Brasa, mejoras en el taller y la herrería, récords | Una prueba juega 10 grietas seguidas y la dificultad sube bien |
| **9 · Pulido** | Equilibrio de dificultad, sonido de peleas y motos, fluidez en tu compu y tu celular, y los ajustes que quedaron pendientes | Lo jugás vos y decís «sí» |

**Qué pasa con lo de ahora:** la búsqueda del perro se reemplaza en la fase 6. Hasta entonces el juego actual sigue andando, y cada fase suma cosas sin romper lo que ya está.

## 5. Recursos libres que vamos a usar

Todo de dominio público (CC0), con créditos en el documento del juego:

- **Monstruos de Mixamo (Adobe):** los 9 de la fase 3, gratuitos para usar dentro del juego (no son CC0: no se reparten sueltos). Los de Quaternius se descartaron por ser de dibujo animado.
- **Gato animado:** base para Brasa, con rayas de tigre pintadas.
- **Armas:** espada, hacha y espada grande.
- **Motos y karts:** de Kenney o Quaternius.
- **Personas de Quaternius:** para Los Cuervos y peatones nuevos.
