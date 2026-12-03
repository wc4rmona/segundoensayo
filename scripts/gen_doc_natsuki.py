#!/usr/bin/env python3
# Genera download/natsuki-asistente-codigo.md — documentación + código de NATSUKI v8.
import pathlib

RAIZ = pathlib.Path('/home/z/my-project')
FILES = [
    ('avatar-video.tsx', 'src/components/natsuki/avatar-video.tsx', 'REPRODUCTOR DEL AVATAR EN VIDEO REALISTA: lip-sync por energía de audio (play/pausa/playbackRate según la voz), rotación de tomas de reposo al azar con desfase aleatorio, crossfade doble capa, póster instantáneo. Los videos nuevos (cuerpo v8) se integran solos vía manifesto.json.'),
    ('natsuki-app.tsx', 'src/components/natsuki/natsuki-app.tsx', 'UI completa: escenario con marco 1:2 (cuerpo COMPLETO de pies a cabeza, sin recortes), chat, TTS en UN solo WAV sin hueco, habla visual calibrada con la duración real del audio, RESPALDO DE VOZ del navegador en español (es-CO/es-419) si el TTS de la API no responde, micrófono, memoria, clima/GPS, 6 atuendos.'),
    ('voz.ts', 'src/lib/natsuki/voz.ts', 'VOZ EN VIVO: AudioContext + AnalyserNode; energía RMS suavizada para mover los labios con el ritmo real de la voz; activar() ESPERA el resume del contexto para que los labios queden sincronizados desde el primer trozo.'),
    ('wav.ts', 'src/lib/natsuki/wav.ts', 'UNIÓN DE WAVs (nuevo v8.1): recorta el silencio muerto de los bordes de cada trozo y concatena los PCM en UN solo WAV continuo — cero pausas artificiales entre frases; devuelve la duración exacta para los labios.'),
    ('emergencia.ts', 'src/lib/natsuki/emergencia.ts', 'MODO SEÑAL MALA (nuevo v8.2): respuestas paisas de emergencia compartidas cliente/servidor — saludos, gracias, cumplidos y despedidas los contesta de una; lo complejo lo admite con honestidad y humor invitando a reintentar. NUNCA muestra un error feo tipo "no me llegó tu mensaje".'),
    ('persona.ts', 'src/lib/natsuki/persona.ts', 'Cerebro: personalidad paisa de Medellín, cuerpo nuevo descrito (caderas anchas, piernas llenas, MISMA figura en todos los atuendos), piensa y analiza antes de responder, formato [MOOD]/[MEMORIA]/[ROPA], contexto en vivo.'),
    ('chat-route.ts', 'src/app/api/natsuki/chat/route.ts', 'API del cerebro: thinking ACTIVADO para preguntas complejas, reintentos RÁPIDOS ante picos de cuota (~8 s total, no 55) y SIEMPRE responde 200 con una respuesta válida — si la señal está mala, contesta en modo degradado paisa (emergencia.ts) en vez de un error que Wil vea.'),
    ('voice-route.ts', 'src/app/api/natsuki/voice/route.ts', 'API de voz: TTS con reintentos cortos y fallo rápido (el cliente pasa a la voz del navegador sin esperar), lee voz y velocidad de scripts/tmp-v8/ganadora.json EN CADA petición (cambio de voz al instante, sin reiniciar) y entrega los trozos UNIDOS en un solo WAV (sin pausas) con su duración.'),
    ('contexto-route.ts', 'src/app/api/natsuki/contexto/route.ts', 'API de contexto en vivo para los chips.'),
    ('page.tsx', 'src/app/page.tsx', 'Página: píldora Natsuki ↔ Sakura.'),
    ('natsuki_v8_assets.mjs', 'scripts/natsuki_v8_assets.mjs', 'PIPELINE REANUDABLE del cuerpo nuevo v8: ancla por image-edit del retrato (cuerpo completo CON PIES, caderas y piernas como la foto), 5 atuendos derivados de ESA ancla (misma figura garantizada), cola de 12 videos (idle+habla x 6) con tareas persistidas, instala videos+pósters+manifest.'),
    ('califica_voces_v8.mjs', 'scripts/califica_voces_v8.mjs', 'PRUEBA AUTOMÁTICA DE VOCES: genera WAV paisas con 6 voces candidatas, los transcribe con ASR, puntúa pronunciación (% palabras) y fluidez (huecos de silencio/seg), re-prueba la ganadora a 1.15 y escribe ganadora.json.'),
    ('activador_api.mjs', 'scripts/activador_api.mjs', 'ACTIVADOR AUTOMÁTICO (nuevo v8.2): sondas el API cada 95 s y en cuanto la cuota abre corre solo el pipeline del cuerpo nuevo (3 pasadas reanudables) y la prueba de voces. Respaldo: dos olas cron one_time (13:30 y 20:00 Bogotá) que ejecutan lo mismo.'),
]

out = []
out.append('# NATSUKI v8.2 — resiliencia total (responde SIEMPRE, con señal o sin ella) + cuerpo nuevo + voz española fluida SIN pausas\n')
out.append('''
## Qué cambió en esta entrega (sobre la v7 aprobada: "te quedo muy bien")

| V7 (aprobada) | V8.1 (esta entrega) |
|---|---|
| Cuerpo esbelto en los videos | **Cuerpo de la foto**: caderas anchas, piernas llenas, figura completa — la ancla se genera por image-edit desde el retrato que aprobó Wil y TODOS los atuendos se derivan de ESA ancla (misma figura garantizada en los 6) |
| Encuadre que a veces cortaba el cuerpo | **Cuerpo completo de pies a cabeza SIEMPRE**: marco con proporción exacta 1:2 al video (720x1440) — verificado por medición: cero recortes, pies dentro del marco en desktop y móvil |
| Voz TTS "tongtong" (acento no español, pausada) | **Voz española fluida**: (1) trozos TTS RECORTADOS y UNIDOS en un solo WAV — cero pausas entre frases; (2) respaldo del NAVEGADOR con voz es-CO/es-419 cuando el TTS no responde; (3) prueba automática TTS+ASR que elige la mejor voz y velocidad y escribe `ganadora.json` que la API de voz lee sola |
| Labios que podían quedar sin sincronizar (resume del audio asíncrono) | **Lip-sync fijo**: el contexto de audio se activa y SE ESPERA dentro del gesto del usuario — verificado en navegador: los labios se DETIENEN en los silencios de la voz |
| Con el API saturado (429): burbujas "No me llegó tu mensaje" y 55 s de espera por mensaje | **Resiliencia total (v8.2)**: el chat responde SIEMPRE — reintentos rápidos (~8 s) y luego Natsuki contesta con su tono paisa (saludos, cumplidos, despedidas los resuelve de una; lo complejo lo admite honesto e invita a reintentar). La voz del navegador entra sin esperar el TTS. El video se desbloquea al primer toque si el autoplay quedó bloqueado |
| — | Pipeline reanudable con tareas persistidas + olas programadas que terminan e instalan los activos solos + ACTIVADOR automático: en cuanto la cuota abre, genera cuerpo nuevo y prueba de voces solo |

## Estado de los activos (transparencia)

- La cuota de generación de IA (imágenes/video/TTS) sigue en 429 global (el uso
  de la v7 la agotó; se verificó con sondas LLM/imagen/TTS al inicio y al final
  de esta sesión). El código y la lógica v8.1 están COMPLETOS y probados; las
  bases y videos del cuerpo nuevo se generan con `scripts/natsuki_v8_assets.mjs`
  (reanudable, salta lo que ya existe) y hay dos ejecuciones programadas (cron
  jobs 534188 y 534187) que lo corren hasta terminar e instalan todo (videos +
  pósters + manifest) sin tocar código: la app los integra sola al recargar.
- Mientras tanto la app funciona con los videos v7 (cuerpo anterior) — ya en
  marco de cuerpo completo, sin recortes — y la voz cae al respaldo del
  navegador (español fluido) cuando el TTS está en cuota.

## Cómo correr

```bash
npm run dev   # http://localhost:3000  (Natsuki por defecto, píldora Sakura abajo a la derecha)
```

## Cuerpo nuevo: cómo se garantiza la misma figura en los 6 atuendos

```
retrato aprobado (upload/Retrato cinematográfico...png)
  └─ image-edit "keep EXACT same woman + EXACT same voluptuous body: WIDE hips,
     THICK full thighs, large bust, narrow waist. Do NOT slim her down.
     Camera pulled back, ENTIRE BODY head to feet, feet fully in frame"
     + escena violeta de la app
     = ANCLA (clasico.png)
          └─ los otros 5 atuendos se derivan SOLO de la ancla con
             "keep her EXACT same body — do NOT change proportions"
             → las 6 bases comparten cara, piel y figura idéntica
                 └─ 12 videos (idle + habla por atuendo, 720x1440, 5s, cámara fija)
```
- El prompt de identidad prohíbe explícitamente adelgazarla ("do NOT slim her
  down, do NOT change her proportions") — el fallo v6/v7 era que el modelo
  afina el cuerpo al cambiar la ropa.
- El marco del escenario ahora tiene proporción EXACTA 1:2 (igual al video):
  en desktop 396×792 y en móvil 230×460 — medido en navegador; el cuerpo entero
  (incluidos los pies) se ve sin recortes y la figura es LA MISMA en cualquier atuendo
  porque el video entero es de la misma base.
- persona.ts describe el cuerpo nuevo a Natsuki ("caderas anchas, piernas llenas
  y fuertes, busto grande, cintura estrecha... tu cuerpo es SIEMPRE el mismo en
  cualquier atuendo") para que se describa bien en el chat.

## Voz española fluida (4 capas)

1. **Un solo WAV sin pausas (nuevo v8.1)**: la API de voz recorta el silencio
   muerto de los bordes de cada trozo y los UNE en UN WAV continuo
   (`src/lib/natsuki/wav.ts`, probado con prueba unitaria: duración exacta,
   formatos mezclados y basura tolerados). Un único `<audio>`: cero huecos
   entre frases — adiós al habla pausada.
2. **TTS con voz elegida por datos**: `scripts/califica_voces_v8.mjs` habla un
   texto paisa con 6 voces candidatas, transcribe cada WAV con ASR y puntúa
   pronunciación (% de palabras reconocidas) y fluidez (huecos de silencio por
   segundo); re-prueba la ganadora a velocidad 1.15 y escribe
   `scripts/tmp-v8/ganadora.json`. La ruta `/api/natsuki/voice` lee ese archivo
   en cada petición (voz + velocidad) — cambiar de voz = regenerar el JSON, sin código.
3. **Respaldo del navegador**: si el TTS falla o está en cuota, Natsuki habla
   con la voz del navegador (se elige es-CO/es-419, ritmo 1.08 — fluido, no pausado).
4. **Labios calibrados**: la API devuelve la DURACIÓN real del WAV y el habla
   visual se ajusta a esa duración; el lip-sync por energía (AnalyserNode) gobierna
   play/pausa/velocidad del video de habla.

## QA hecho hoy

- `tsc` y `eslint` limpios en los archivos de Natsuki (0 errores).
- Prueba unitaria de la unión WAV: 3 trozos con silencios muertos → duración
  esperada al milisegundo, formato intacto, buffers basura tolerados. OK.
- Desktop 1440×900: marco 396×792 (proporción 0.500 = 1:2 exacta), video llena
  el marco sin recortes — pies visibles. Móvil 390×844: sección del escenario
  más alta (50vh), marco 230×460 (0.500), cuerpo completo visible, chat usable.
- Lip-sync en navegador con audio de prueba (ráfagas con hueco de silencio):
  los labios SE DETIENEN dentro del silencio (video en pausa) y siguen al terminar.
- Camino de degradación probado con el cerebro y el TTS en 429: mensaje de
  cortesía y respaldo de voz del navegador, sin pantallas rotas; consola limpia.
- Atuendo aleatorio por sesión verificado (deportivo / denim / clásico en recargas).
- Generación de activos en curso vía script reanudable + 2 olas programadas.

---

## Código completo

''')

for nombre, ruta, desc in FILES:
    p = RAIZ / ruta
    code = p.read_text(encoding='utf-8')
    lang = 'tsx' if ruta.endswith('tsx') else ('ts' if ruta.endswith('ts') else 'text')
    if ruta.endswith('.mjs'):
        lang = 'javascript'
    out.append(f'\n### `{ruta}`\n\n{desc}\n\n```{lang}\n{code}\n```\n')

out.append('\n### Sección CSS de natsuki (`src/app/globals.css`)\n\nSe conservan las clases `natsuki-*` (marco, chips, partículas, onda, destello, scroll) — incluidas en el zip.\n')

RAIZ.joinpath('download/natsuki-asistente-codigo.md').write_text(''.join(out), encoding='utf-8')
print('md generado:', len(''.join(out)), 'chars')
