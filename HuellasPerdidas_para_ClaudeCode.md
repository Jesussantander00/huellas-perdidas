# Huellas Perdidas — traspaso para Claude Code

> **Nota (30/12/2026):** las carpetas `respaldos/` y `codigo-por-version/` que se nombran acá se borraron. Siguen en el historial de git, en el commit `fa03c05`.

> Pega este archivo en Claude Code (o guárdalo como `CLAUDE.md` en la carpeta del proyecto) y pídele que continúe.
> Responde siempre en español. Quien lo usa es principiante.

## 1. El proyecto
Juego de plataformas 3D "Huellas Perdidas": un niño (modelo Mixamo) busca a su perro a lo largo de 10 niveles.
- Un solo archivo `index.html` con Three.js r128 (global) y un único `<script>` grande.
- Los nodos de tres.js y GLTFLoader se cargan por CDN. El personaje es el modelo 3D de Mixamo: **nunca** cambiarlo por bloques ni dejar que cambie al iniciar.
- Estética limpia y low-poly. **Nada de partículas "sucias" flotando.**

## 2. Estado de los archivos (importante)
- La versión más reciente es **v31 "puzzles y espejo"**, entregada como `index_v31.html` (≈2,7 MB, incluye el modelo embebido).
- El `index.html` que ya estaba en la carpeta del PC es **viejo (≈91 KB)**. No contiene los niveles nuevos ni nada de lo de abajo.
- Para quedarte con la última: haz una copia de seguridad del `index.html` viejo y renombra `index_v31.html` a `index.html`.

## 3. Cómo está hecho el código
- Variables globales de nivel: `plataformas`, `obstaculos`, `huesos`, `huesosRecogidosIds`, `huesosTotal`, `enemigos`, `avispas`, `trampolines`, `meta`, `personaje`, `camara`, `escena`.
- Ayudantes: `agregarMejora(obj)` (se limpia solo al cambiar de nivel), `agregarDecorado`, `aviso(txt)`, `tono(...)`, `crearChispas(x,y,color)`, objeto compartido `G`, `cargar()/guardar()` (localStorage, clave `hp_v10`).
- Los bloques nuevos se insertan antes de `cargarNivel(0); bucleDelJuego();` y **envuelven** funciones existentes reasignándolas (`alIniciarNivel`, `actualizarMejoras5`, `cargarNivel`, `decorarNivel`, `dibujarGrillaDeNiveles`…). Sigue ese patrón.
- Formato de nivel: `{tema, inicioPersonaje:{x,y}, plataformas:[{x,y,ancho,alto}], obstaculos:[...], poderes:[...], checkpoints:[...], meta:{x,y}}`.
- Niveles 1–10 = índices 0–9. Índice 10 = reto diario, 11 = modo infinito, 12 = nivel bonus.
- Física: gravedad -0.01, salto 0.22, velocidad ≈0.085, apex del doble salto ≈3.1. Las plataformas son de un solo sentido (solo se aterriza desde arriba). Una plataforma "apagada" se logra con `p.y = -999`.
- Los ids de huesos extra usan rangos fijos para no chocar al reiniciar: 1000+ (escalera rojo/azul), 1100+ (puente), 1200+ (bonus).

## 4. Qué ya está hecho (resumen)
- 10 niveles + reto diario + modo infinito + **Nivel Bonus "Fiesta de huesos"** (se abre con 30 ⭐).
- Final secreto (10 estrellas secretas + terminar el nivel 10).
- **Biomas:** Otoño (niveles 3–4), Montaña nevada (6 y 8), Cueva de cristales (9, sin lluvia).
- **Puzzles:** interruptor + puente (niveles 1, 3, 9), plataformas rojo/azul que se alternan cada 2,8 s (niveles 3, 4, 6, 7, 9).
- **Modo espejo:** botón en la pantalla de inicio; voltea x de todos los niveles sin cambiar los controles (la roca rodante ya persigue en la dirección correcta).
- Además: doble salto, deslizar, planear, cañón, tirolesa, cajas, jefe del nivel 10, tienda, misiones, rangos, mapa, idioma ES/EN (parcial), calidad adaptable, ajustes de progreso (exportar/importar/copia).

## 5. Lo que NO se ha probado (decláralo siempre)
- Todo el audio, la vibración y el rendimiento en un celular real.
- Que los niveles espejados se puedan terminar jugando completos (incluido el jefe) y cómo se siente la roca en espejo.
- Final secreto (mensaje y melodía), equilibrio del jefe, tiempos de pinchos retráctiles/péndulo/cuervo.
- Traducción EN incompleta (faltan los avisos de los biomas y los de puzzles).

## 6. Pendiente (en este orden)
1. **Editor de niveles con códigos para compartir** (lo último; hacerlo cuando todo esté probado en el celular).
2. Otros de la lista: modo cooperativo/compañero, viñetas de intro, álbum, modo turbo, fantasma de récord, modo coleccionista, ascenso vertical, PWA, carga diferida, tabla de récords con iniciales, modo foto, modo daltónico, más skins y accesorios del perro.

## 7. Reglas de trabajo
- Entregar siempre **un solo `index.html`** completo (el usuario reemplaza el archivo entero).
- Avanzar en pasos grandes, con libertad para mejorar.
- Probar uno mismo (Playwright con Chromium) y corregir errores antes de entregar.
- Al terminar, decir qué se probó y qué no, y ofrecer los siguientes pasos.

---

## 8. Prompt para instalar los conectores MCP (Perplexity, Firecrawl, PostHog, Playwright, Composio)
Pégalo en Claude Code en tu PC:

```
Instala estos conectores MCP en Claude Code, con alcance de usuario (--scope user) para que funcionen en todos mis proyectos: Perplexity, Firecrawl, PostHog, Playwright y Composio.

Reglas:
1. Primero comprueba que Node.js está instalado. Si no lo está, dime cómo instalarlo y espera.
2. Para cada conector, consulta su documentación oficial y usa el comando de instalación vigente (puede haber cambiado).
3. Hazlo de uno en uno y no pases al siguiente hasta comprobar que el anterior funciona.
4. Cuando necesites una API key, pídemela una a la vez y dime en qué página oficial se consigue. No la guardes en archivos del proyecto ni la repitas en el chat.
5. Si no tengo cuenta en un servicio, sáltalo y sigue con el siguiente.
6. Al terminar, ejecuta `claude mcp list` y muéstrame una tabla con cada conector, su estado y una prueba rápida de que responde.

Responde en español y explícame cada paso de forma sencilla, soy principiante.
```

9. v32 "perro 3D" (30/11/2026)

* `index.html` ya es la versión v31 + el perro nuevo (v32). Respaldo del viejo: `index_viejo_respaldo.html`.
* El perro meta es un modelo low-poly hecho en Blender, embebido en `window.PERRO_GLB`. El bloque "v32 · Perro 3D" envuelve `crearPerro` y `animarPerro`: la cola (objeto `cola`) se menea y las 4 patas (`pata_del_izq`, `pata_del_der`, `pata_tra_izq`, `pata_tra_der`) trotan al ganar. Si el modelo falla, se ve el perro de bloques.
* Fuente del modelo: `modelos/perro.glb` y el script `modelos/crear_perro_blender.py` (`blender -b -P crear_perro_blender.py -- salida.glb preview.png`).
* Blender 5.3 instalado, complemento "MCP for Blender" activado y conector `blender` en Claude Code (alcance usuario). 94 skills de Blender en `.claude/skills/`.
* Probado en Chromium: carga en niveles 1, 4 (espejo), 9 y 10; patas y cola animadas; sin errores nuevos en consola. No probado en celular.

10. v33 "huesos y estrellas 3D" (30/11/2026)

* Hueso y estrella secreta low-poly hechos en Blender, embebidos en `window.HUESO_GLB` y `window.ESTRELLA_GLB`. El bloque "v33" envuelve `crearHuesoMalla` y `crearEstrellaSecreta` (se conservan el aura, el giro y el brillo). Si fallan, se ven las formas viejas.
* Fuente: `modelos/hueso.glb`, `modelos/estrella.glb` y `modelos/crear_hueso_estrella_blender.py`.
* Probado en el navegador: los 6 huesos y la estrella del nivel 2 cargan el modelo nuevo, sin errores en consola. No probado en celular.

11. v34 "avispa y jefe 3D" (30/11/2026) — el usuario pidió MÁS REALISMO

* Avispa (`window.AVISPA_GLB`) y Gran Jabalí (`window.JABALI_GLB`) con más detalle y sombreado suave: rayas, ojos compuestos, antenas, 6 patas, alas transparentes; jabalí con crin, colmillos curvos, pezuñas.
* El bloque "v34" envuelve `crearAvispa` y `crearJabali`. Las alas (`ala_izq`/`ala_der`) baten igual que antes; las patas (`pata_0..3`) trotan; `userData.cuerpo` = mallas del cuerpo (destello rojo antes de embestir). Si fallan, se ven los de bloques.
* Fuente: `modelos/avispa.glb`, `modelos/jabali.glb`, `modelos/crear_avispa_jabali_blender.py`.
* Probado: nivel 10 con jefe y avispa vestidos, sin errores. No probado: destello rojo visible, celular.

12. v35 "luz y ambiente" (30/11/2026)

* Postproceso con EffectComposer (CDN three@0.128.0 examples/js: CopyShader, LuminosityHighPassShader, EffectComposer, RenderPass, ShaderPass, UnrealBloomPass). `renderizador.render` está envuelto: solo la escena del juego pasa por la "cámara de cine".
* Pases: resplandor suave (umbral 0.96, fuerza 0.22; solo calidad alta y no en táctil) + corrección de color (curva en S 0.3, saturación 1.1, sombras frías/luces cálidas, viñeta 0.18). Render target multisample (4) para conservar el antialias.
* Luz: hemisferio 0.36 / ambiental 0.12 (cueva 0.6 / 0.2).
* Interruptor en la pausa "🌅 Ambiente: realista/clásico" (localStorage `hp_ambiente`). Calidad baja = sin postproceso.
* OJO: una primera versión con curva ACES y bloom umbral 0.82 lavaba toda la imagen; no volver a esos valores.
* Probado: niveles 1 y 9 (cueva), sin errores. No probado: rendimiento en celular.

13. v36 "árboles y rocas 3D" (30/11/2026)

* `window.VEGETACION_GLB` (Blender): roble_1/2, pino_1/2, arbusto_1/2, roca_1/2/3. El bloque "v36" envuelve `crearArbol`, `crearArbusto` y `crearRocaDecorada`; cambia colores por bioma (normal, seco, otoño, nieve).
* Según la estación: en otoño solo robles; en la nieve solo pinos nevados (pedido del usuario: "un pino en otoño se ve raro").
* ARREGLO: había dos funciones `crearRoca` (decorativa y roca rodante); la segunda anulaba a la primera y las rocas decorativas nunca salían. La decorativa ahora se llama `crearRocaDecorada`.
* `limpiarDecorado` saca las copias antes de borrar (comparten geometría). `recolorar29` ignora los modelos nuevos.
* Fuente: `modelos/vegetacion.glb`, `modelos/crear_vegetacion_blender.py`.

14. v37 "espada y perreros" (30/11/2026) — pedido: enemigos humanos que impiden encontrar al perro + pelear

* Espada de madera (`window.ESPADA_GLB`): en la mano derecha (hueso `mixamorig_RightHand`, giro -2.203/-0.63/-0.267) y una segunda copia para el golpe (`pivGolpe`, arco de 1.0 a -2.35 rad con estela). Teclas J o F, botón táctil ⚔️ (right:170px). Golpe 280 ms, recarga 430 ms.
* La espada pega a perreros, escarabajos, avispas y al Gran Jabalí (solo si está aturdido).
* Perreros (`window.PERRERO_GLB`, piezas `perrero_cuerpo`, `pierna_izq/der`, `brazo_izq/der` con la red): niveles 2–10, 1 (niveles 2–5) o 2 (6–10), en tramos de suelo por delante del inicio (>7) y lejos de la meta (>5), nunca en la plataforma del jefe. Estados: patrulla → persigue → prepara (levanta la red 0.5 s) → golpe → recupera. 3 vidas (barra roja), pisotón en la cabeza también vale. Atrapar = `morir('perrero')` con su propio mensaje.
* Probado en el navegador: aparecen, persiguen, atacan y atrapan; 3 espadazos los derrotan; sin errores. NO probado: botón ⚔️ en celular, equilibrio de dificultad, modo espejo, nivel 10 completo.

15. v38 "animaciones del niño" (30/11/2026)

* Capa de animación por huesos encima de "Running" (bloque "v38", `animarNino38` en `actualizarMejoras5`). `girar38(hueso, eje, ángulo)` gira en ejes del PERSONAJE: +X adelante, +Y arriba, +Z su derecha.
* Poses: quieto (respira, mira alrededor), correr (se inclina), subir (rodillas recogidas, brazos adelante), caer (brazos abiertos), planear (brazos en cruz), aterrizar (flexiona), doble salto (voltereta de 0.42 s del contenedor del modelo), espadazo (el brazo derecho sigue a la espada y el torso gira), celebrar al ganar (brazos arriba).
* Si el mixer no escribió en un fotograma, se restaura la pose base antes de sumar giros (no se acumulan).
* `G.forzar38 = 'quieto'|'corre'|'sube'|'cae'|'planea'|'celebra'` fuerza una pose para probar.
* La espada del golpe (`pivGolpe`) ahora sale desde el hombro real.
* Probado: poses de salto, caída, planeo, celebración, espadazo y voltereta; sin errores. No probado en celular.

16. v39 "sonidos reales" (30/11/2026)

* 35 sonidos de Kenney (CC0, sin atribución obligatoria) embebidos en `window.SONIDOS_KENNEY` (~0,4 MB). Originales y licencias en `sonidos-kenney/` (Impact Sounds, RPG Audio, Music Jingles).
* `sonar39(grupo, vol, variación)` reproduce uno al azar del grupo por el bus de efectos (respeta el deslizador 🔊 Efectos). Grupos: pasto, nieve, madera, cemento (pasos), caida, golpe, golpeFuerte, maderaGolpe, maderaFuerte, corte (espada), tela (salto / red), victoria, derrotaPerrero.
* Pasos según el suelo (`suelo39`): nieve/cueva/ciudad por bioma; plataformas finas (alto < 1) = madera; resto pasto.
* `sonidoPaso`, `sonidoAterrizaje` y `sonidoClang` pasaron de `const` a `let` para poder cambiarlos. Si un sonido no se decodifica (p. ej. Safari viejo sin Ogg), suena el sintetizado de antes.
* Probado: los 35 se decodifican y suenan sin errores en Chromium. NO escuchado por una persona; no probado en iPhone (Ogg en Safari).

17. v40 "texturas reales" (30/11/2026)

* 7 texturas de Poly Haven (CC0) en `window.TEXTURAS_PH` (~0,7 MB): forest_ground_04, dry_ground_01, weathered_brown_planks, concrete_floor_02, leafy_grass, snow_02, forest_leaves_02; color a 512 px y relieve (normal GL) a 256 px. Originales en `texturas-polyhaven/originales`, versión del juego en `texturas-polyhaven/juego`, script `achicar_texturas_blender.py` (OJO: forzar view_transform "Standard" o Blender altera los colores).
* Una textura compartida por tipo; el tamaño se ajusta en las UV de cada caja/plano (`uvCaja40`, `uvPlano40`), no con `repeat`.
* Se aplica al final de `alIniciarNivel` (después de los colores de bioma): plataformas creadas con `crearPlataforma` (las de colores de los puzzles no se tocan), capa de pasto de arriba (`crearCapasDeSuelo`, con bordes) y suelo de fondo (`crearSueloDecorado`). Por bioma: nieve = snow (las plataformas chicas siguen de hielo), otoño = hojas, cueva = sin cambios.
* Probado: niveles 1, 3, 6 y 10, sin errores. Archivo total ≈ 4,6 MB. No probado en celular.

18. v41 "animaciones reales de Mixamo" (30/11/2026)

* 5 animaciones de Mixamo del mismo personaje (AJ), descargadas "Without Skin" a 30 fps: Breathing Idle, Jump, Stable Sword Outward Slash, Victory Idle ("Aj Victory Idle") y Hit Reaction. FBX originales en `animaciones-mixamo/`. Licencia de Mixamo: uso gratis en juegos (no repartir los FBX sueltos).
* El esqueleto coincide exactamente con el del niño (mismos huesos y medidas en cm): las rotaciones se aplican directo. Conversión con Node + three 0.128 FBXLoader (script `convertir.mjs` en el scratchpad de la sesión): sin dedos, sin escalas, cadera solo en "position"; idle a 15 fps, victoria a 20, el resto a 30. Embebido en `window.ANIM_MIXAMO` (~300 KB).
* Bloque "v41" (`animarMixamo41`): mezcla por pesos con "correr": quieto (en el suelo y casi sin velocidad), salto (desde el despegue hasta el punto más alto, y ahí se queda mientras está en el aire), espada (al atacar, timeScale 2.6), golpe (al morir por enemigo/pinchos) y victoria (al completar el nivel). Cadera "en el sitio" (x/z fijos; en el salto también y).
* Cambios en lo anterior: con `G.mix41` se apagan las poses de código de quieto, aire, espadazo y celebración (v38); se mantienen planear, aterrizar, inclinarse al correr y la voltereta. La espada queda en la mano durante el corte (sin la copia que giraba) y se mantiene la estela. `ATQ.dur` = 650 ms, `ATQ.cd` = 600 ms, el impacto se calcula en k > 0.6 (cuando la espada pasa por delante). `huesosPierna` se vacía (la pose quieta ahora es "respirar").
* El corte es horizontal: desde la cámara lateral la espada pasa en parte detrás del cuerpo. Si se quiere más claro, cambiar por un corte vertical de Mixamo (p. ej. "Sword And Shield Slash").
* Probado: los 5 clips cargan y toman peso 1 en su momento; sin errores. No probado en celular ni jugando de corrido.

## 19. v42 · Corte vertical (Mixamo "Sword And Shield Downward Slash")

* El clip `espada` de `window.ANIM_MIXAMO` ahora es un corte de arriba abajo (archivo `animaciones-mixamo/Sword_Downward_Slash.fbx`, AJ, sin malla, 30 fps, 1,5 s). El corte horizontal anterior (`Stable_Sword_Outward_Slash.fbx`) queda guardado por si se quiere volver. En `convertir.mjs` el mapa usa `'Sword_Downward_Slash': 'espada'`.
* Tiempos medidos en la mano derecha: sube hasta encima de la cabeza (clip 0–0,45 s), baja de golpe (0,5–0,67 s) y vuelve. Con `timeScale` 2.2 y `ATQ.dur` 650 ms: la estela aparece desde k = 0.33 (empieza la bajada), el impacto es en k > 0.44 (~290 ms) y la estela se apaga hacia k = 0.78.
* Probado en Chromium: la mano llega arriba (0,82 sobre los pies) y abajo en el impacto; un escarabajo delante muere a los 291 ms; sin errores en consola. No probado en celular ni contra perreros/jefe con el nuevo tiempo (la función de impacto no cambió).

## 20. Orden de carpetas (1/12/2026)

* `respaldos/`: versiones viejas del juego (`index_v31.html`, `index_viejo_respaldo.html`, `index_respaldo_antes_del_modelo.html`, `index_v41.html`). El juego que vale es siempre `index.html` en la carpeta principal.
* `codigo-por-version/`: el código de cada bloque añadido (v32–v41, `bloque_*.js`), ya incluido en `index.html`; sirve para leerlo o copiarlo.
* `herramientas/`: `convertir.mjs` y `package.json` para convertir FBX de Mixamo a JSON (`npm install` y luego `node convertir.mjs <carpeta_fbx> salida.json`).
* `modelos/vistas-previas/`: imágenes de cómo quedó cada modelo hecho en Blender.
* `animaciones-mixamo/`: además de las 6 animaciones usadas, `Running.fbx` y `Standing Torch Light Torch.fbx` (bajadas en agosto, con malla).

## 21. v43 · Botones táctiles destapados

* Fallo encontrado probando en celular (Chromium con pantalla táctil, 844×390): la franja `#controles-tactiles` (ancho 100 %, z-index 10) quedaba encima de ⚡ (`#boton-dash`, z 9), de ⚔️ (`#boton-espada`, z 9) y de la parte baja de la zona de la palanca (z 9), y se tragaba los toques. Arreglo: `#controles-tactiles{pointer-events:none}` y solo sus botones y su grupo de flechas reciben toques; además ⚔️ pasa a z-index 11.
* En celulares horizontales bajos (alto ≤ 500 px) la barra de progreso estaba a 106 px del borde y cruzaba al niño: ahora va a 16 px y más angosta (`min(340px,38vw)`), entre las flechas y los botones.
* Probado: los 9 botones visibles en celular reciben el toque (ninguno tapado), tocar ⚔️ ataca, en computador la J sigue atacando y no hay errores. Respaldo anterior: `respaldos/index_v42.html`.
* No probado en un celular real (la prueba headless va a 1 fps: no sirve para medir tiempos).

## 22. v44 · Perro animado (Shiba Inu de Quaternius, CC0)

* Modelo `modelos/perro_shiba.glb` (566 KB, embebido como `window.SHIBA_GLB`), limpiado en Blender con `modelos/quaternius/preparar_shiba_blender.py`: el original traía cada animación dos veces; quedan 8 (Idle, Idle_2, Idle_2_HeadLow, Walk, Gallop, Gallop_Jump, Jump_ToIdle, Eating). Original y vistas en `modelos/quaternius/`.
* Necesita `SkeletonUtils.js` (CDN r128) para clonar figuras con esqueleto. Bloque "v44": `vestirShiba44` reemplaza al perro de v32 (oculta los hijos y marca `userData.vestido` para que v32 no se aplique encima). El tamaño se mide con la piel puesta sobre el esqueleto (`cajaPiel44`, usa `boneTransform`): la figura sin esqueleto viene en otra escala y el perro salía diminuto.
* Collar rojo con chapita en el hueso `Neck2`, alineado entre Neck2 y Neck3 (radio 0,122, ovalado 1,22).
* Conducta (`animarPerro`): lejos olfatea/mira alrededor (Idle_2_HeadLow → Idle → Idle_2); a menos de 14 te mira; a menos de 7 salta de alegría (Jump_ToIdle); al ganar galopa hacia ti (Gallop) y luego salta. Ya no flota (se fija `position.y = yBase`; el saltito de v-perro emocionado se salta si hay Shiba). El giro lo hace un pivote suavizado.
* Colores: los glTF traen colores lineales y el juego dibuja sin corrección (`outputEncoding` lineal) → se aplica `color.convertLinearToSRGB()` al cargar (si no, salen muy oscuros).

## 23. v45 · Perreros con cuerpo de persona (Granjero de Quaternius, CC0)

* `modelos/perrero_granjero.glb` (954 KB, `window.GRANJERO_GLB`), limpiado con `preparar_granjero_blender.py`: 7 animaciones (Idle, Walk, Run, Idle_Sword, Sword_Slash, HitRecieve, Death).
* La lógica de v37 no cambia; `animarGranjeros45` elige la animación por estado: patrulla=Walk, persigue=Run (o Idle_Sword cerca), prepara/golpe/recupera = Sword_Slash sincronizado (sube hasta `PR45.slash.arriba`, baja hasta `impacto` en 0,12 s; medidos en la mano al cargar), aturdido=HitRecieve, derrotado=Death.
* La red se arma con código (palo, aro rojo, bolsa de malla) y va en el hueso `WristR`, orientada en el instante del golpe para caer hacia adelante y abajo. Destello rojo al recibir golpe en los materiales del granjero.
* Probado: 3 espadazos → HitRecieve, HitRecieve, Death; si no te mueves te atrapa ('perrero').

## 24. v46 · Luz de cielo real (HDRI Poly Haven, CC0)

* "Kloofendal 48d Partly Cloudy" 1K achicado a 256×128 con `texturas-polyhaven/hdri/achicar_hdri_blender.py` (105 KB, `window.HDRI_CIELO`). `RGBELoader` + `PMREMGenerator` → `escena.environment`.
* `envMapIntensity` por bioma (normal 0,6, otoño 0,55, nieve 0,65, cueva 0,12) y luz de hemisferio/ambiental más bajas para no lavar los colores. Se apaga con "🌅 Ambiente: clásico" y en calidad 3.
* Se probó SAO (sombra de contacto): ensuciaba nubes, sprites y montañas con bloques negros → descartado. No se cambió el cielo: el degradado tiene ciclo de color por nivel.

## 25. v47 · Naturaleza viva

* El pasto (`pastitos`, no los grandes) se aparta al pasar el niño y vuelve lento (`doblez47`).
* Huellas del niño en nieve (y barro si llueve), máx. 40, se borran a los 5–8 s. Polvo/nieve/hojitas al correr según el suelo (`suelo39`), pool de 40 partículas.
* Pajaritos en el suelo (usa `crearPajaro` de las bandadas): 1–2 grupos por nivel (no en nieve/cueva), picotean y salen volando si te acercas a menos de 3,2.
* Nota: la velocidad normal de carrera es ~56 % de `velocidadMaxima` (el máximo es con dash): los umbrales son 25 % (huellas) y 40 % (polvo).

## 26. v48 · Sonido de ambiente

* `window.AMBIENTE_SND` (MP3, sirven en iPhone; convertidos con `sonidos-ambiente/achicar_audio_blender.py`): campo = "Forest Ambience" de TinyWorlds (OpenGameArt, CC0); cueva = "Dripping water loop" de qubodup (OpenGameArt, CC0). Nieve: viento helado sintetizado (ruido + filtro con LFO). Se descartó "Wind Loop" por ser CC-BY.
* Volúmenes: normal 0,22, otoño 0,16, ciudad 0,08, nieve viento 0,1, cueva 0,4. Fundido de ~2 s, se apaga en pausa y menú. Pasa por "🔊 Efectos".
* Arreglo en el parche de volumen (sección 92 del juego): `AudioNode.connect` pasaba siempre 3 argumentos y fallaba al conectar a un `AudioParam`; ahora pasa solo los que llegan.

## 27. Rendimiento tras v44–v48

* Se midió una caída (v43 ~90–110 fps → ~70 fps) por las mallas con esqueleto: todas proyectaban sombra y no se recortaban por cámara. Arreglo: solo las mallas grandes (>400 vértices) dan sombra y se deja el recorte normal. Medido después: v48 80–105 fps, v43 82–106 fps (navegador del panel, computador). No medido en celular.
* Respaldos: `respaldos/index_v43.html`, `index_v45.html`. Código de cada bloque en `codigo-por-version/` (perro_animado, perrero_animado, luz_hdri, naturaleza, sonido_ambiente).

## 28. v49 · Naturaleza de calidad (Stylized Nature MegaKit de Quaternius, CC0)

* 43 modelos bajados de poly.pizza a `modelos/naturaleza-quaternius/` (68 MB: cada uno repetía texturas de 1K). `armar_naturaleza_blender.py` junta 24 en `modelos/naturaleza.glb` (2,8 MB, `window.NATURALEZA_GLB`): texturas compartidas, 256 px (hojas/flores/pasto 512 px), sin mapas de relieve, árboles pesados simplificados (Decimate). 28.410 triángulos en total.
* Bloque "v49": envuelve `registrar36`/`vestirDeco36` de v36. Mapa: roble → Tree_1/2/3/5 (seco: a veces Dead_1/2; normal: a veces Twisted_1), pino → Pine_1/2/3, arbusto → Bush/BushFlowers/Fern/PlantBig_1/Plant_1, roca → RockMedium_1/2/3. El alto se iguala al modelo viejo (árboles ×1,12). Al pie de 70 % de los árboles: flores/trébol/hongos (no en nieve).
* Hojas: `alphaTest 0.3` + `alphaToCoverage` (bordes suaves con el MSAA). Tintes por estación cacheados (`tinte49`); en otoño y nieve el tinte usa solo la luminancia de la textura (onBeforeCompile) porque multiplicar verde × naranja daba marrón.
* Pasto en el borde delantero (z≈0,9) de las plataformas de tierra con `InstancedMesh` (TallGrass, GrassWispy_1, Clover_1); no en nieve, cueva ni ciudad.

## 29. v50 · Sombras de nubes

* Parche global a `THREE.ShaderChunk` (`lights_pars_begin` + `lights_fragment_end`): baja la luz directa del sol con un ruido que se mueve (posición de mundo reconstruida desde `vViewPosition` y `viewMatrix`, vale en WebGL1). Uniformes compartidos vía `Material.prototype.onBeforeCompile` (NUBE50: fuerza 0,3, nieve 0,2, cueva 0; escala 0,11). Los materiales con su propio onBeforeCompile (tintes v49) no reciben la sombra de nube.
* Se probó desenfocar el fondo con la profundidad: el lienzo MSAA de r128 no entrega `depthTexture` → descartado para no perder el antialias.

## 30. v51 · Enemigos más reales

* Escarabajo: mariquita nueva hecha en Blender (`modelos/crear_escarabajo_blender.py` → `escarabajo.glb`, 104 KB, 2.904 triángulos, `window.ESCARABAJO_GLB`) con `pata_0..5` (pivote en la cadera), `antena_0/1`, `cuerpo`. Marcha en trípode (0,4,2 vs 3,1,5) y antenas que se mueven.
* Avispa: "Wasp" de poly.pizza (CC0, `modelos/enemigos-cc0/avispa.glb`, `window.AVISPA2_GLB`) con Flying/Attack/Death. Ataca si estás a < 2,2; muere con su animación. Tamaño medido con `Box3.setFromObject` (con la piel puesta daba NaN). El modelo ya mira a +X.
* No hay escarabajo ni jabalí animados CC0 que mejoren los actuales (los jabalíes encontrados son CC-BY y los cerdos de Quaternius son de cubitos): el Gran Jabalí mantiene su modelo y gana movimiento por código (trote en diagonal, galope de a pares con lomo que sube y baja, cabeza gacha y vapor al avisar, polvo al embestir, respiración).
* Arreglos que salieron al probar: (1) `color.convertLinearToSRGB()` se aplicaba una vez por malla y varias mallas comparten material → colores lavados (patas blancas); ahora se marca `userData.srgb` y se convierte una sola vez (también en perro, perrero y naturaleza). (2) Las mallas con esqueleto vuelven a `frustumCulled = false`: con el recorte activo, al perrero se le borraba el torso.

## 31. Estado tras v49–v51

* Probado en Chromium: niveles 1, 3, 5, 6, 8, 9 y 10 sin errores; árboles/arbustos/rocas nuevos donde hay decorado; escarabajos y avispas nuevos en todos los niveles donde aparecen; avispa ataca y muere; jabalí embiste con polvo; perrero completo.
* Rendimiento (computador, panel del navegador): v51 76–94 fps contra v48 86–98 fps. El archivo pesa 12,6 MB (tarda más en cargar en celular). No medido en celular.
* Pendiente: animaciones Mixamo extra del niño (aterrizar, planear, dash, voltereta, empujar): la sesión de Mixamo estaba cerrada.

## 32. v52 · Más animaciones Mixamo del niño

* Bajadas con la sesión del usuario (AJ, sin malla, FBX 2019, 30 fps) a `animaciones-mixamo/`: `Falling_Idle.fbx` (cae), `Falling.fbx` (planea), `Falling_To_Landing.fbx` (aterriza), `Front_Flip.fbx` (voltereta), `Fast_Run.fbx` (dash). Mixamo limita las exportaciones seguidas (error 429): pedir con ~12 s de pausa. Los enlaces de S3 vencen a los 5 minutos.
* Convertidas con `herramientas/convertir.mjs` (mapa actualizado con los 10 clips) y fusionadas en `window.ANIM_MIXAMO` con estos recortes: voltereta solo 0,6–1,47 s y sin `Hips.quaternion`/`Hips.position` (el giro de 360° lo sigue haciendo v38: el clip da la pose recogida y su tiempo sigue a `A38.vueltaT`); aterriza desde 0,27 s, con la cadera desplazada para terminar a la altura de "quieto"; cae y planea con la cadera a altura fija.
* Bloque "v52": reemplaza `animarMixamo41` (misma mezcla por pesos más 5 estados). Prioridad: golpe > victoria > espada > voltereta > dash > aire (planea si `A38.planeo > 0,5`, cae si `velocidadY < -0,06`, si no salto) > aterriza (0,42 s tras caer con vy < -0,12) > quieto. Se apagaron las poses de código de v38 para planear y aterrizar (`G.mix52`).
* No había nada que "empujar" en el juego (solo viento), así que no se bajó esa animación.
* Probado: en juego real salto, cae, voltereta, planea, dash y aterriza llegan a peso ~1; vistas fijas de planea (pose de paracaidista), voltereta (recogido), aterriza (agachado) y cae; sin errores. No probado en celular.

## 33. v53 · El camino es parte del paisaje

* Problema: el camino (cajas de 2 de fondo, pasto verde intenso) y el campo de atrás (`crearSueloDecorado`, plano a y = -1,2 que empieza en z = -1,2, pasto aclarado y estirado ×5) se veían como dos piezas, con un corte recto y vacío celeste bajo cada tramo.
* Bloque "v53" (`codigo-por-version/bloque_terreno.js`), solo decorado (no toca colisiones):
  1. El campo usa el mismo material que la capa de pasto del camino (`PASTO53`: leafy_grass 0x9fd88a, dry_ground_01, forest_leaves_02 o snow_02 según bioma; UV a 2,2 unidades como el camino).
  2. Ladera trasera por tramo de suelo (`geoLadera53`): curva suave de (z=-1, y=top) a (z=-1-L, y=campo), L = 1,6 + 1,3·altura (entre 2,2 y 9), con matas de pasto/trébol/flores encima (InstancedMesh con las piezas de v49).
  3. Cada tramo de suelo sigue hacia abajo hasta y = -26 con su mismo material (se pierde en la niebla).
  4. Pozos y bordes del nivel: pared de tierra oscura (material del tramo ×0,55) en z = -1,15, para que se lean como zanjas.
* Se arma al final de `alIniciarNivel`, esperando a que carguen las texturas (`tex40Listas`). En ciudad y cueva solo se ponen la tierra hacia abajo y las paredes de zanja.
* Probado en Chromium: niveles 1, 3, 6 y 10 sin errores; 144 fps igual que v52 (tope de la pantalla).
* Ajuste (pedido: "aún se ven las separaciones y una línea"): (a) camino, ladera y campo usan el mismo material y UV según la posición del mundo (x/2,2, -z/2,2) → el pasto sigue sin cortes (`uvMundo53`); (b) la ladera empieza 0,45 sobre la capa del camino a la misma altura (top + 0,041), con `polygonOffset`, para que no quede a la vista el borde trasero de la capa; (c) la ladera también baja hacia los costados (rejilla con 6 columnas) en vez de terminar en seco; (d) los rodillos de los costados de la capa ya no son más oscuros.

## 34. v54 · Música de juego y efectos agradables

* Pedido: "quiero sonidos que den ganas de jugar, eso se escucha feo". Causa: 46 efectos eran pitidos sintetizados (`tono`) y la "música" eran acordes sintéticos muy bajos cada 3,2 s.
* Música (OpenGameArt, todas CC0, originales en `musica-cc0/originales/`, MP3 56 kbps con `sonidos-ambiente/achicar_audio_blender.py`, `window.MUSICA_JUEGO`, ~2,2 MB): campo = "Happy Adventure (Loop)" (TinyWorlds); otoño = "Meadow Thoughts" (Écrivain, arpa); nieve = "Icy Heights" (Écrivain); cueva = "Dark Shrine Loop" (qubodup); jefe = "Fast fight / battle music (looped)" (XCVG), cuando el niño está a menos de 16 del Gran Jabalí vivo.
* Volúmenes (`volumen54`): menú 0,32, juego 0,42, jefe 0,5, pausa 0,12, nivel completado 0,15 (deja oír la fanfarria), muriendo 0,25. Fundidos de ~1,5 s al cambiar. Va por el bus de música (`__musica`) → deslizador "🎵 Música". Los acordes viejos (sección 79) se callan si `MU54.actual`.
* Efectos: Kenney "Interface Sounds" (CC0, zip en `sonidos-kenney/zips/`, 20 pasados a MP3 en `sonidos-kenney/interface-mp3/`, `window.EFECTOS_KENNEY`). `tono` se reemplazó: según si el pitido sube, baja, es agudo o grave elige maximize/minimize/glass/pluck/select/bong/drop con el ritmo ajustado al tono original; si no cargó, suena el pitido de antes. No se repite el mismo efecto en menos de 45 ms.
* Probado en Chromium: las 5 músicas y 20 efectos decodifican; campo/otoño/nieve/cueva/jefe cambian solos; sin errores. No escuchado por una persona; no probado en celular.
