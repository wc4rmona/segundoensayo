# NATSUKI v5 — Bitácora: la chica realista en video

**Fecha:** 16 de noviembre de 2026 · **Pedido:** "esto es basura, quiero una chica realista y totalmente animada como la del retrato".

## Qué cambió respecto a la versión rechazada (v4, rig de dibujo)

La v4 animaba a Natsuki como un **dibujo 2D por código** (estilo VTuber). Wil la rechazó: quiere a la **chica realista del retrato**, moviéndose como en **sus videos de referencia**. Esta v5 elimina el dibujo por completo y la reconstruye como **video realista generado por IA**:

- Se tomaron los 4 videos de WhatsApp de `upload/` y se miraron frame a frame (lección de los rechazos #1, #4 y #5): los tres últimos son chicas fotorrealistas generadas con IA **imagen-a-video** (una camina y posa en una catedral, otra en un escenario de neones, otra en un callejón neón). Esa es exactamente la técnica que Wil quiere para Natsuki, y es la misma que tiene el SDK del proyecto (`z-ai video`, imagen de entrada + prompt de movimiento).
- A partir del **retrato de la valla** (la identidad que Wil pidió) se generaron 4 bases fotorrealistas de cuerpo completo, misma chica (rubia bob, ojos azules, sin tatuajes), en el salón gótico de luz violeta de la app: `denim` (chaleco denim + top negro + minifalda jean + botas camel, el look #18 del video), `clasico` (camisa blanca arremangada + chaleco denim + hebilla dorada, el look del retrato), `neon` (bomber negra con vivos amarillo neón + shorts + tenis chunky) y `lucy` (catsuit negro brillante con mangas blancas desmontables).
- De cada base se generaron **videos IA verticales 720×1440 / 30 fps / 5 s**: modo `idle` (respira, parpadea, se balancea en la cintura, el pelo se le mueve, sonríe) y modo `habla` (le mueven los labios como hablando, gesticula con las manos, inclina la cabeza). El app reproduce el que corresponda en cada momento.

## Qué ve Wil ahora (verificado en navegador)

- **Natsuki es una chica real en movimiento continuo** — no una foto, no un dibujo: al abrir la app ya está respirando y balanceándose; el frame cambia constantemente (verificado capturando frames: poses distintas segundo a segundo).
- **Cuando le hablas entra al video "habla"**: le mueven los labios y gesticula mientras suena su voz TTS; al terminar vuelve al idle con crossfade suave. Indicador de onda "hablando" en la esquina.
- **4 atuendos en video**, uno distinto al azar en cada sesión (sin repetir el anterior), cambio por chat ("cámbiate de ropa", "póntete el catsuit") o con el botón del colgador, con destello. Póster instantáneo debajo del video: nunca hay pantalla en negro.
- **Habla paisa de Medellín** intacta (parce, qué nota, avemaría, berraca, chévere, ¿sí o qué?), apodos cariñosos, opinión propia en todo, nunca dice que "no puede" cambiarse de ropa.
- Todo lo demás se conservó: chat con voz TTS, micrófono (Web Speech es-CO), memoria de 30 recuerdos, hora y clima en vivo (chips), historial persistente, toggle Sakura/Natsuki.
- QA: escritorio 1440×900 y móvil 390×844, consola sin errores, conversación real probada ("¿qué tal tu día, mi amor?" → respuesta paisa + voz + "escuchar de nuevo"), cambio de atuendo probado en vivo, video presente y en playback (elemento `<video>` activo verificado por DOM).

## Notas técnicas

- Pipeline de assets (scripts en `scripts/`): `natsuki_outfits.mjs` (bases por atuendo con `image-edit` desde el retrato) y `natsuki_videos.mjs` (cola priorizada: primero el idle de los 4 atuendos, luego el habla de cada uno; la API de video permite **una tarea a la vez** y raciona por cuota, así que el script reintenta con backoff y reanuda por archivos ya descargados).
- El reproductor (`avatar-video.tsx`) mantiene dos capas de video (A/B) con crossfade de 0.5 s, precarga el modo hermano (idle↔habla) del atuendo actual para que el salto sea instantáneo, y si un video aún no existe muestra el póster sin romper nada.
- Si algún video "habla" no alcanza a generarse, el idle sigue en pantalla durante la voz (ella sigue viva y en movimiento, con la onda de "hablando"); los archivos se pueden regenerar corriendo `bun scripts/natsuki_videos.mjs` de nuevo y copiándolos a `public/natsuki/videos/`.
- Se retiró la promesa del giro 360° (en video la cámara es fija): si Wil pide la espalda, Natsuki lo responde con gracia y sin romper el personaje.

## Cómo quedó el personaje

- Identidad: la chica del retrato y del video de #18 — bob rubio dorado, ojos azules, piel clara, curvas, SIN tatuajes. Fotorrealista.
- Escenario: salón gótico elegante con luz violeta y velas, coherente con la UI (arcos, candelabros y sofás violeta en todos sus videos).
- Voz y personalidad: paisa de Medellín, cálida, juguetona, con opinión propia.
