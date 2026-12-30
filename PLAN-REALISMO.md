# Huellas Perdidas · Plan hacia un mundo abierto realista

Objetivo: que el mundo abierto se sienta como un juego de mundo abierto moderno, **vivo, denso y creíble**: calles con tráfico y gente, autos con peso, personajes que se mueven bien, luz y materiales realistas. El mundo, los personajes y la historia siguen siendo nuestros (Huellas, su perro, Tomás, Don Ramón); tomamos el **tipo de experiencia**, no contenido de otro juego.

## Lo que hay que saber antes

- **Dónde se juega manda.** En computadora se puede llegar mucho más lejos que en un celular. Hoy el juego corre en el navegador (three.js). Propongo: **la computadora como meta de calidad** y el celular con una versión más liviana del mismo mundo, que ya existe gracias al regulador de calidad.
- **El realismo viene sobre todo de tres cosas:** densidad (que haya cosas pasando en todos lados), movimiento (animaciones y física creíbles) y luz y materiales. Los efectos gráficos solos no alcanzan: un mundo vacío con buena luz sigue pareciendo vacío.
- **Modelos y animaciones de verdad.** Para personajes y autos realistas conviene usar modelos 3D y animaciones con licencia libre (CC0 o similar), revisando cada licencia y anotándola en los créditos. Lo que se puede hacer con código (terreno, cielo, agua, texturas, sonido) se sigue haciendo con código.
- **Sin violencia gráfica.** El tono del juego es el rescate de un perro: no hay armas ni persecuciones policiales con disparos.
- Cada fase se cierra igual que hasta ahora: pruebas automáticas, fotos antes y después, medir los cuadros por segundo con la regla de las 50 imágenes por segundo, y **vos jugándolo** antes de pasar a la siguiente.

## Las fases, en el orden que recomiendo

### Fase 1 · Un pueblo de verdad (la base de todo lo demás) — ✅ primera versión hecha
Hecho: San Huellas en el centro del valle (`pueblo.js`), con avenida y dos calles, seis manzanas, plaza con fuente, almacén y veterinaria con interior, panadería, municipalidad, comisaría, estación de servicio, taller, casas, faroles, semáforos, postes con cables, carteles, vecinos que hablan y tres rutas de asfalto. Falta medir en tu computadora y en tu celular.
El mayor salto de realismo: hoy el mundo es campo, granja, montaña y desierto. Falta un lugar con calles.
- **Pueblo de San Huellas** entre la granja y el paso: una calle principal, dos o tres transversales, veredas con cordón, plaza, almacén, estación de servicio, veterinaria, casas con patio y la comisaría del pueblo, solo decorativa.
- Calles con asfalto, líneas pintadas, cordones, alcantarillas, postes de luz con cables, carteles y semáforos.
- Interiores simples en dos o tres lugares (almacén y veterinaria): se entra por la puerta, sin pantalla de carga.
- Edificios con **detalle a distancia (LOD)**: completos de cerca y en versión simple de lejos, para que el pueblo no cueste fluidez.
- **Listo cuando:** se puede recorrer el pueblo a pie y en auto sin bajar de 50 imágenes por segundo en computadora, y la foto de la calle principal se ve como un lugar habitado aunque todavía esté vacío.

### Fase 2 · Tráfico y gente — ✅ primera versión hecha
Hecho (`trafico.js`): autos que circulan por la mano derecha, frenan en el semáforo, guardan distancia, ceden a los peatones y tocan bocina; autos estacionados; peatones que caminan, cruzan con cuidado, miran vidrieras y reaccionan; palomas en la plaza; menos gente de noche. Pendiente para más adelante: perros detrás de las rejas y personajes variados (fase 3).
- **Autos que circulan solos** por las calles y la ruta: respetan los carriles, frenan en los semáforos y en las esquinas, esquivan y tocan bocina si te cruzás.
- **Peatones** por las veredas con rutinas: caminan, esperan para cruzar, entran a los negocios, charlan de a dos y reaccionan si pasás corriendo o con el auto muy cerca.
- **Animales del pueblo:** perros que ladran detrás de las rejas, palomas en la plaza que vuelan cuando llegás.
- La cantidad de gente y autos cambia con la hora: más de día, casi nadie a la madrugada.
- **Listo cuando:** en una prueba automática de 5 minutos no hay choques entre autos, nadie se queda trabado y la fluidez se mantiene.

### Fase 3 · Personajes que se mueven bien — ✅ primera versión hecha
Hecho: el chico camina / trota / corre mezclando por velocidad (animaciones de Mixamo pasadas a su esqueleto), se inclina, apoya los pies con cinemática inversa, mira lo que tiene cerca, asiente y se agacha a acariciar al perro; el perro olfatea cuando esperás; Michelle entre los peatones y todos te miran al pasar. Pendiente: abrir la puerta del auto y sentarse en los bancos.
- Modelos realistas para Huellas, Tomás, Don Ramón y los peatones, con ropa variada.
- **Animaciones mezcladas** (no saltos de una a otra): caminar → trotar → correr según la velocidad, giros con inclinación, arranques y frenadas.
- **Pies que pisan bien el suelo** en lomas y escalones, y cabeza que mira lo que tiene cerca.
- Subir y bajar del auto con animación de abrir la puerta; sentarse en un banco; agacharse para acariciar al perro.
- El perro con más animaciones: olfatear el suelo, seguirte trotando o al galope, sentarse cuando parás.
- **Listo cuando:** en las fotos en secuencia (6 a 8 cuadros seguidos) no se ven pies resbalando ni cortes entre animaciones.

### Fase 4 · Autos con peso — ✅ primera versión hecha
Hecho: agarre por suelo, derrape (freno de mano), marcas y polvo, frenada real, suspensión con resortes, cinco marchas con tacómetro, abolladuras y parabrisas rajado, tres vistas (con la de adentro y su tablero) y radio con dos emisoras y locutor.
- Física de verdad: suspensión que se hunde al frenar y se levanta al acelerar, transferencia de peso en las curvas, derrape controlable en tierra, distinto agarre en asfalto, tierra, pasto y arena.
- Motor que suena según las revoluciones, con cambios de marcha.
- Raspones, abolladuras y vidrios rajados al chocar, solo estéticos.
- Varias vistas: atrás, más lejos y desde adentro con el tablero.
- Una **radio** con música libre de derechos y un locutor del pueblo.
- **Listo cuando:** manejar el mismo tramo en asfalto y en tierra se siente distinto, y la prueba del piloto automático mide la diferencia de tiempos.

### Fase 5 · Luz y materiales realistas — ✅ primera versión hecha
Hecho (`luz.js`): cielos HDR reales según la hora para la luz y los reflejos, pintura con laca, relieve real en asfalto, veredas y paredes, calle mojada con charcos y reflejos de luces, y niebla de madrugada. Las texturas de fotos de superficies no se pudieron bajar desde acá (Poly Haven no está permitido): siguen dibujadas con código, ahora con relieve real.
- Materiales con fotos reales de superficies (las texturas de Poly Haven que ya están en el proyecto, con licencia CC0) para asfalto, ladrillo, madera, metal y tierra.
- Cielo con imagen real de 360° que cambia con la hora, sombras más largas y suaves, sombra de contacto debajo de cada objeto, niebla con volumen al amanecer y haces de luz entre los árboles.
- **Calles mojadas** cuando llueve, con reflejos de las luces de los autos y los faroles.
- Reflejos en la carrocería y los vidrios de los autos.
- Luces de noche que importan: faroles, vidrieras iluminadas y luces de casas que se prenden al atardecer.
- **Listo cuando:** la foto del pueblo de noche con lluvia, en calidad alta, se ve creíble al lado de la versión de ahora, y el celular sigue jugable en calidad baja.

### Fase 6 · Sonido de mundo real — ✅ primera versión hecha
Hecho (`audio-mundo.js`): pasos, golpes y puertas grabados (Kenney, CC0), ambiente por zona que se mezcla al caminar, autos del tráfico que se oyen, y eco en locales, pueblo y cañón. Motores, murmullo, grillos y viento siguen hechos con código: no hay grabaciones libres de esos sonidos en los sitios a los que se puede entrar desde acá.
- Grabaciones libres de derechos en lugar de solo sonidos sintéticos: pasos según el suelo, puertas, motores, gente hablando a lo lejos, perros y pájaros reales.
- Ambiente por zona: el pueblo con tráfico y murmullo, el campo con viento e insectos, el desierto con silencio y viento fuerte.
- Eco bajo los puentes y en los interiores.
- **Listo cuando:** con los ojos cerrados se puede decir en qué zona estás.

### Fase 7 · Misiones con escenas — ✅ primera versión hecha
Hecho (`cine.js`, `telefono.js`, `misiones-pueblo.js`): teléfono con mensajes, misiones y GPS por las calles; escenas de película al empezar y terminar; misiones de carteles (veterinaria), mandados contra reloj (almacén) y seguir al auto negro. La carrera de reparto es a pie o en auto: no hay bicicleta en el juego.
- Escenas cortas con cámara de película al empezar y terminar cada misión (sin perder el control por mucho tiempo).
- Un **teléfono** dentro del juego: mensajes de Tomás y de Don Ramón, mapa con GPS que marca la ruta por las calles y la lista de misiones.
- Misiones nuevas en el pueblo, todas alrededor de la historia: buscar carteles de «perro perdido», seguir al auto negro por las calles, la veterinaria que pide ayuda, carreras de reparto en bicicleta.
- **Listo cuando:** la historia completa se puede jugar de punta a punta en una prueba automática, igual que ahora.

### Fase 8 · Rendimiento y aparato real — ✅ primera versión hecha (falta medir en tus aparatos)
Hecho (`rendimiento.js`, `HP.fusionar`, recorte en `streaming-mundo.js`): en el celular se dibuja la mitad que antes (de 592–806 a unos 320–375 dibujos por cuadro). La prueba de fluidez está en ⚙️ Ajustes. Lo que falta es correrla en tu computadora y tu celular, porque desde acá no hay tarjeta de video.
- Medir en tu computadora y en un celular de verdad (desde acá solo se puede simular).
- Bajar el costo de lo que más pese: agrupar objetos iguales, versiones simples a distancia, cargar el mundo por partes a medida que te movés (ya está para el valle; se amplía al pueblo).
- **Listo cuando:** computadora a 60 imágenes por segundo en calidad alta y celular a 30 en calidad baja, medidos en el aparato.

## Por dónde empezar

Recomiendo **Fase 1 (el pueblo)** primero: es lo que más cambia la sensación de mundo abierto y es la base que necesitan el tráfico, la gente, las calles mojadas y las misiones nuevas. Después 2 y 3 juntas (gente que se mueve bien), luego 4, 5, 6 y 7. La 8 se hace un poco en cada fase y una revisión grande al final.

Cada fase se hace en pasos chicos: después de cada paso te mando el juego para que lo pruebes, y no se pasa a la siguiente fase sin tu «sí».

## Lo que necesito que decidas

1. ¿Dónde lo vas a jugar principalmente: computadora o celular? Define hasta dónde puede llegar la calidad.
2. ¿Te parece bien usar modelos y animaciones con licencia libre para los personajes y los autos? Si preferís todo hecho con código, se puede, pero el realismo de los personajes va a tener un techo más bajo.

## Ajustes para el final (los vamos anotando y los hacemos todos juntos al terminar las fases)

- ✅ (0:26, fase 9) **Carrera del cañón:** con la física nueva (menos agarre en tierra, frenada real) hay que volver a medir el récord del sobrino de Don Ramón (hoy 0:21).
- ✅ (fase 9) **Tirón al ver un monstruo por primera vez:** se traba unos 0,3 segundos (carga sus texturas); prepararlo durante el remolino del portal.
- **Entrada de las ruinas:** es el lugar más pesado de las zonas (entre 48 y 71 imágenes por segundo); ya se bajó el pasto.
- **Persecución de Los Cuervos:** la dificultad se ajustó con un piloto automático; volver a medirla cuando la juegue Jesús.
- **Vista desde adentro:** los relojes del tablero casi no se ven; la camioneta es maciza por dentro (no tiene hueco de cabina), así que la vista es desde arriba del tablero.
- **Abolladuras:** se ven poco desde atrás; quizás marcarlas más.
- ✅ (fase 9) **Estatua del perro en la plaza:** de espaldas parece un muñeco de nieve; darle más forma de perro.
- **Peatones:** todavía hay solo dos modelos (el granjero y Michelle).
- **Calle mojada de noche:** los reflejos de los faroles y los faros se notan poco con la cámara alta; hacerlos más marcados.
- **Sombras:** siguen como antes; en la fase 5 no se tocaron (se pueden hacer más suaves y largas al atardecer).
- (hay una barra de volumen por cada parte, fase 9) **Escuchar el sonido de verdad:** desde acá solo se puede medir qué capas suenan, no oírlas; ajustar volúmenes después de que lo escuches con auriculares.
- **Murmullo de gente:** está hecho con ruido filtrado; puede sonar más a viento que a voces.
- ✅ (30 s, fase 9) **Mandados:** el tiempo (55 s) está pensado sin haberlo corrido de verdad; ajustarlo cuando lo juegues.
- **Bicicleta:** el plan decía carreras de reparto en bici; se hicieron a pie o en auto. Si querés bici, es un vehículo nuevo.
- ✅ (fase 9) **El auto negro estacionado** frente al taller desaparece al recargar el juego.
- **Distancia de dibujo:** si en el celular se nota que los autos o la gente aparecen de golpe a 70 m, se puede estirar (cuesta un poco de fluidez).
- **Fluidez real:** ✅ medida en la computadora (fase 9); falta el celular.

## Paisaje más natural (29 de diciembre de 2026) — ✅ primera versión hecha
- Hecho: pasto tupido, suelo con relieve y manchones, piedra con grano y musgo, copas con luz de volumen, árboles lejanos con fotos, árboles del valle también en el pueblo, nubes con sombra y noches de luna que se ven. También la ropa del chico (estaba puesta al revés y por eso se veía negro) y las rayas de Brasa (no salían).
- Para no bajar de 50 imágenes por segundo: el suelo hace mucho menos cálculo, las sombras se rehacen cuadro por medio y los árboles con todo el detalle se dibujan más cerca. Prueba: `herramientas/pruebas/paisaje-fluidez.js`.
- **Segunda vuelta, hecha el mismo día:** árboles, piedras, helechos, arbustos, troncos y tocones de Poly Haven (ver `realista.js`).
- **Tercera vuelta, hecha el mismo día:** casas con materiales de Poly Haven y autos de Daniel Zhabotinsky (ver `autos-reales.js`).
- **Lo que falta para que parezca una foto:** el buggy, las flores, los árboles secos y los personajes siguen siendo modelos de dibujo. En el archivo único quedan unos 0,17 MB libres: antes de sumar algo hay que hacer lugar.
