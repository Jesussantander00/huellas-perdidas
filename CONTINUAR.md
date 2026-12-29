# Para seguir en la computadora (nota de traspaso)

> Escrita al pasar el trabajo de la sesión en la nube a una sesión de Claude Code en la computadora de Jesús.
> Leela entera antes de empezar.

## Hacia dónde va el juego (decisiones de Jesús)

Leé estos documentos antes de tocar nada: `PLAN-JUEGO.md` (el plan), `HISTORIA.md` (la historia), `HUELLAS-PERDIDAS.md` (lo construido) y `PLAN-REALISMO.md` (realismo y ajustes pendientes).

- **El juego nuevo:** «Rugido del Valle» (nombre provisorio; se puede cambiar). El protagonista es **Nico**, el chico de la gorra.
- **El compañero:** **Brasa**, un tigre que crece en 3 etapas, pelea con vos, ruge, rastrea y se monta de adulto. **Reemplaza al perro.**
- **La búsqueda del perro se saca.** La historia nueva es la de `HISTORIA.md`:
  - una tormenta abre grietas y salen monstruos;
  - hay **4 sellos/portales** que llevan a **zonas del mismo mundo abierto** (no a niveles aparte), con obstáculos, trampas y un jefe;
  - la banda de motoqueros se llama **Los Cuervos**;
  - el villano es **el Coleccionista**, el del auto negro: un ex guardián que al final se arrepiente.
- **Se pueden usar motos y autos.** Las motos son una fase propia.
- **Niveles:** **12 niveles de historia** y después un **bucle sin fin («Las Grietas»)**, para que el juego no se termine:
  - cada semana del juego se abre una grieta nueva, con rango que sube;
  - las zonas se arman por piezas;
  - hay enemigos con esencias (fuego, hielo, veneno, sombra);
  - los jefes se arman al azar;
  - hay premios y mejoras.
- **Estilo:** quiere **realismo de mundo abierto** (tipo GTA). **No** quiere monstruos de dibujo animado: los enemigos tienen que ser de buena calidad, como el chico (Mixamo).
- **Plataformas:** juega en **computadora y celular**. Todo tiene que andar fluido en los dos.
- **Fases (`PLAN-JUEGO.md`):**

  | Fase | Qué | Estado |
  |---|---|---|
  | 1 | Pelear | ✅ |
  | 2 | Brasa | ✅ |
  | 3 | Monstruos | en curso |
  | 4 | Motos y autos | |
  | 5 | Zonas por piezas | |
  | 6 y 7 | Historia nueva | |
  | 8 | Bucle sin fin | |
  | 9 | Pulido | |

- **Ajustes pendientes para el final:** están en `PLAN-REALISMO.md` («Ajustes para el final»): récord de la carrera, tablero, peatones nuevos, volúmenes, etc.

## Dónde quedamos

- **Plan del juego:** `PLAN-JUEGO.md`. La historia está en `HISTORIA.md` y todo lo construido en `HUELLAS-PERDIDAS.md`.
- **Fase 1 (pelear)** y **Fase 2 (Brasa, el tigre)** están hechas y probadas. Las guarda el commit `cf3d84d` en la rama `claude/mundo-carrera-y-graficos`.
- **Fase 3 (monstruos)** está **en curso**, en la rama `claude/fase3-monstruos-en-curso`:
  - El **sistema** está escrito en `mundo-abierto/js/combate.js`, pero **todavía no se probó**:
    - 9 familias y 5 formas de atacar: salto, golpe, carga, picada y embiste;
    - 5 esencias: normal, fuego, hielo, veneno y sombra;
    - efectos en el jugador (frío, veneno, zonas de fuego y esporas);
    - monstruos de noche con las fogatas como lugares seguros;
    - oleadas del claro con más familias.
  - Los **modelos** de `monstruos-datos.js` son de Quaternius (dibujo animado) y **a Jesús no le gustan**: quiere enemigos de **buena calidad, realistas**, del estilo del chico (que es de Mixamo).
  - La decisión es usar **monstruos de Mixamo**. La lista de qué bajar está en `mixamo/LEEME-QUE-BAJAR.md` (en la computadora; no está en git).

## Lo próximo

1. **Bajar de mixamo.com** (con Claude en Chrome; Jesús inicia sesión con su cuenta de Adobe) los 9 personajes y las 8 animaciones de `mixamo/LEEME-QUE-BAJAR.md`.
   - Personajes en FBX Binary, T-pose.
   - Animaciones en FBX Binary, Without Skin, 30 fps, In Place si aparece.
   - Pueden caer en `D:\Users\USUARIO\Downloads`; hay que moverlos a `mixamo\`.
2. **Convertir** cada personaje con Blender 5.3 (`C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`) y el script `mixamo/convertir_blender.py`:
   - mete las animaciones como pistas NLA llamadas Idle, Walk, Run, Attack, AttackHeavy, Hit, Death y Scream;
   - baja los triángulos a ~12.000 y las texturas a 1024 px;
   - exporta a GLB.
   - El script **no está probado**: puede necesitar ajustes para la API de Blender 5.
3. **Meter los GLB en el juego**:
   - Reemplazar las entradas de `HP.MONSTRUOS_GLB`: ver `herramientas/conversion/armar_monstruos.py`, que arma `monstruos-datos.js` como data URLs.
   - Ajustar `FAMILIAS` en `combate.js`: nombres de las animaciones (`animAt`, tabla `ROLES`) y altura (`alto`).
   - Propuesta de qué monstruo va en cada familia:

     | Monstruo de Mixamo | Familia |
     |---|---|
     | Zombiegirl | zombi |
     | Skeletonzombie | ninja/espadachín |
     | Mutant | diablillo rápido |
     | Vampire | sombra |
     | Parasite | salto |
     | Warrok | bruto que aguanta (el «orco») |
     | Maw | jefe |
     | Nightshade | fantasma/embiste |
     | Pumpkinhulk | hongo con esporas |

   - Los slimes y el murciélago también se pueden reemplazar si Jesús quiere todo realista.
4. **Probar jugando**: ganar y perder contra cada familia y cada esencia, mirar fotos, y correr las pruebas de siempre: historia, celular, carrera, tráfico, misiones, pelea y tigre.
5. Seguir con las **Fases 4 a 9** de `PLAN-JUEGO.md`.

## Herramientas de prueba (`herramientas/`)

- **`mundo.mjs`**: abre el mundo en Chromium (Playwright) y corre acciones: `["eval", js]`, `["espera", ms]`, `["foto", nombre]` y teclas.
  - Variables de entorno: `HTML` (página a abrir), `ESPERA` (ms antes de empezar) y `MOVIL=1` (pantalla de celular).
  - Ejemplo: `HTML=mundo-abierto/__con-nino.html ESPERA=22000 node mundo.mjs nombre "nuevo&calidad=baja&x=-25&z=110" "$(cat acciones.json)"`.
- **`armar.py`**: arma el JSON de acciones (`eval:@archivo.js`, `espera:ms`, `foto:nombre`, `Tecla:ms`).
- **`connino.sh`**: arma `mundo-abierto/__con-nino.html` (el mundo con los modelos del chico adentro, como en el juego completo).
- **`bundle-completo.py`**: arma `capturas/huellas-perdidas.html`, el juego entero en un solo archivo, que es lo que se sube al artifact.
- **`pruebas/`**: los guiones de cada prueba (pelea, defensa, tigre, misiones, historia, carrera, tráfico, rendimiento).
- **Rutas:** las herramientas tienen rutas de la nube (`/tmp/claude-0/...`). En Windows hay que cambiarlas por rutas de la carpeta del proyecto.

## Cómo trabaja Jesús

- Escribirle en **español rioplatense** (vos), claro y sin palabras técnicas.
- No preguntarle a cada paso: avanzar y contarle al final qué cambió, con fotos.
- Después de cada cambio grande:
  - armar el juego completo;
  - actualizar el artifact de claude.ai «Huellas Perdidas» (slug `96ffbbc4-1b81-47ea-b4f2-8ea55bf02524`);
  - decirle «actualicé el artifact».
- **Calidad gráfica:**
  - si un efecto baja de 50 imágenes por segundo, bajarle la calidad y contarle qué se cambió;
  - quiere realismo estilo mundo abierto, no dibujo animado.
- Todo lo de afuera tiene que ser **gratis y con licencia libre**, con créditos en `HUELLAS-PERDIDAS.md`.
