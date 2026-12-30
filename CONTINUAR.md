# Para seguir en la computadora (nota de traspaso)

> Escrita al pasar el trabajo de la sesión en la nube a una sesión de Claude Code en la computadora de Jesús.
> Leela entera antes de empezar.

## Hacia dónde va el juego (decisiones de Jesús)

Leé estos documentos antes de tocar nada: `PLAN-JUEGO.md` (el plan), `HISTORIA.md` (la historia), `HUELLAS-PERDIDAS.md` (lo construido) y `PLAN-REALISMO.md` (realismo y ajustes pendientes).

- **El juego nuevo:** «Rugido del Valle» (nombre provisorio; se puede cambiar). El protagonista es **Nico**, el chico de la gorra.
- **El compañero:** **Brasa**, un tigre que crece en 3 etapas, pelea con vos, ruge, rastrea y se monta de adulto. **Reemplaza al perro.**
- **La búsqueda del perro ya se sacó** (fase 6). La historia es la de `HISTORIA.md`:
  - una tormenta abre grietas y salen monstruos;
  - hay **4 sellos/portales** que llevan a **zonas del mismo mundo abierto** (no a niveles aparte), con obstáculos, trampas y un jefe; **ya hechas en `grietas.js`: zonas abiertas, focos, monstruos y jefe; trampas y torres de saltos en `trampas.js`**;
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
  | 3 | Monstruos | ✅ |
  | 4 | Motos y autos | ✅ |
  | 5 | Zonas por piezas | ✅ |
  | 6 | Historia: prólogo y acto 1 | ✅ |
  | 7 | Historia: actos 2, 3 y 4 | ✅ |
  | 8 | Bucle sin fin | ✅ |
  | 9 | Pulido | hecho y probado con el robot; se cierra cuando Jesús lo juegue y diga que sí |

- **Ajustes pendientes para el final:** están en `PLAN-REALISMO.md` («Ajustes para el final»): récord de la carrera, tablero, peatones nuevos, volúmenes, etc.

## Dónde quedamos

- **Plan del juego:** `PLAN-JUEGO.md`. La historia está en `HISTORIA.md` y todo lo construido en `HUELLAS-PERDIDAS.md`.
- **Fase 1 (pelear)** y **Fase 2 (Brasa, el tigre)** están hechas y probadas. Las guarda el commit `cf3d84d` en la rama `claude/mundo-carrera-y-graficos`.
- **Fase 3 (monstruos)** está **hecha y probada** en la computadora de Jesús, en la carpeta de la rama `claude/fase3-monstruos-en-curso`: 9 monstruos de Mixamo × 5 esencias, noche, oleadas y jefe. El detalle está en `HUELLAS-PERDIDAS.md` («Monstruos»).

- **Fase 4 (motos y autos)** está **hecha y probada**: la moto, los autos estacionados, Los Cuervos y la carrera de Mica. El detalle está en `HUELLAS-PERDIDAS.md` («Motos, Los Cuervos y la carrera»).

- **Fase 5 (zonas por piezas)** está **hecha y probada**: cada zona de los portales se sortea con una semilla. El detalle está en `HUELLAS-PERDIDAS.md` («Zonas por piezas»).

- **Fase 6 (prólogo y acto 1)** está **hecha y probada**: niveles 0 a 3 de punta a punta. El detalle está en `HUELLAS-PERDIDAS.md` («Historia: Rugido del valle»).

- **Fase 7 (actos 2, 3 y 4)** está **hecha y probada** con el robot: niveles 4 a 12, el Dragón, el final y repetir niveles desde el teléfono. El detalle está en `HUELLAS-PERDIDAS.md` («Actos 2, 3 y 4»). Falta probarla en un celular de verdad.

## Lo próximo

1. **Fase 9 (pulido):** está hecha (detalle en `HUELLAS-PERDIDAS.md`, «Pulido»). Falta que Jesús la juegue: dificultad, sonido con parlantes y celular de verdad. Del bucle (fase 8, `mundo-abierto/js/sin-fin.js`) quedaron afuera, a propósito, el dragón como jefe al azar, los eventos fijos (carrera de los sábados, luna llena, monstruo raro) y las 50 huellas doradas.
2. **Peso:** el juego armado va comprimido (`bundle-completo.py`) y pesa unos 31 MB; el artifact acepta hasta 32 MB por archivo. Antes de sumar modelos, mirar cuánto queda.
3. **Fluidez en calidad alta** (computadora de Jesús, placa AMD integrada, 1280×720): casa 63, pueblo 57, granja 57 y bosque 46 imágenes por segundo. El bosque es lo más pesado; ahí el juego baja la calidad solo.

## Herramientas de prueba (`herramientas/`)

- **`mundo.mjs`**: abre el mundo en Chromium (Playwright) y corre acciones: `["eval", js]`, `["espera", ms]`, `["foto", nombre]` y teclas.
  - Variables de entorno: `HTML` (página a abrir), `ESPERA` (ms antes de empezar) y `MOVIL=1` (pantalla de celular).
  - Ejemplo: `HTML=mundo-abierto/__con-nino.html ESPERA=22000 node mundo.mjs nombre "nuevo&calidad=baja&x=-25&z=110" "$(cat acciones.json)"`.
- **`armar.py`**: arma el JSON de acciones (`eval:@archivo.js`, `espera:ms`, `foto:nombre`, `Tecla:ms`).
- **`connino.sh`**: arma `mundo-abierto/__con-nino.html` (el mundo con los modelos del chico adentro, como en el juego completo).
- **`bundle-completo.py`**: arma `capturas/huellas-perdidas.html`, el juego entero en un solo archivo, que es lo que se sube al artifact.
- **`?paso=fin`** en la dirección empieza con toda la historia terminada (`?paso=carrera`, con el acto 1 terminado). Las pruebas de pelea, tigre, zonas y carrera lo necesitan: al principio de la historia no hay arma ni tigre.
- **`pruebas/armar.mjs`** + **`pruebas/robot.js`**: un robot que camina, pelea y maneja con el reloj simulado. `acto2.txt` (`?paso=carrera`), `acto3.txt` (`?paso=rapto`), `acto4.txt` (`?paso=noche0`), `repetir.txt` y `celular.txt` (`?paso=fin`; el último con `MOVIL=1`).
- **`pruebas/`**: los guiones de cada prueba (`historia-*.json` juega los niveles 0 a 3; pelea, defensa, tigre, misiones, historia, carrera, tráfico, rendimiento).
- **En Windows:** correr `npm install` una vez en `herramientas/` y usar `py` en lugar de `python3`. Las pruebas usan el Edge de la computadora; con `GPU=1` usan la placa de video.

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
