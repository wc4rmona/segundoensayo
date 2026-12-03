# Natsuki — reconstrucción de presencia humana

Fecha: 2026-12-02

## Diagnóstico confirmado en el código

La implementación anterior no era una asistente audiovisual en tiempo real:
- `avatar-video.tsx` reproducía MP4 en bucle y alternaba clips idle/habla por atuendo.
- `natsuki-app.tsx` estimaba el movimiento de labios por temporizador y generaba pulsos por frase; eso no sincronizaba boca ni cuerpo con el audio.
- `voz.ts` no estaba conectado al avatar.
- La voz del navegador dividía la respuesta en varios `SpeechSynthesisUtterance`, introduciendo pausas artificiales.
- `persona.ts` contenía instrucciones contradictorias: identidad humana hiperrealista y, a la vez, cuerpo anime 3D.
- El armario estaba limitado por el enum `RopaId` y seis vídeos MP4.

## Cambios de esta fase

1. Cerebro portable:
   - `src/app/api/natsuki/chat/route.ts` admite OpenAI API (GPT-6.2 Sol por defecto), Z.ai API y un endpoint OpenAI-compatible.
   - La integración conserva Z.ai SDK como compatibilidad con el sandbox web.
   - Las credenciales solo se leen en el servidor.
2. Voz:
   - `src/app/api/natsuki/voice/route.ts` permite ElevenLabs Flash v2.5 con voz femenina seleccionada por ID.
   - Si ElevenLabs no está configurado o falla, mantiene Microsoft Edge Neural Salomé como respaldo.
   - Aumenta el tamaño del bloque para evitar dividir respuestas normales en varios audios.
   - El fallback del navegador ahora usa una sola utterance y deja de forzar el pitch de forma artificial.
3. Identidad:
   - `persona.ts` ya no mezcla la mujer hiperrealista aprobada con un personaje anime/VRM.
   - Los seis atuendos se describen como presets iniciales, no como límite creativo.
4. Avatar en tiempo real:
   - Se añadió `POST /api/natsuki/liveavatar/token`, que crea un token efímero LITE desde el servidor y nunca expone la API key.
   - Se añadió `.env.local.example` con variables y comentarios, sin secretos reales.

## Decisión técnica para el avatar

La opción más rápida de validar para cuerpo completo, movimiento natural y labios sincronizados es una prueba de concepto con **LiveAvatar de HeyGen en modo LITE**:
- LiveAvatar recibe el audio del agente propio y devuelve un stream audiovisual en tiempo real.
- La documentación del proveedor contempla avatares de cuerpo completo y avatares personalizados desde una imagen o un vídeo continuo de unos dos minutos.
- LITE consume 1 crédito por minuto según la documentación actual.
- El modo LITE permite conservar el cerebro y la voz propios de Natsuki; LiveAvatar se utiliza como capa audiovisual.

Fuentes oficiales consultadas:
- https://docs.liveavatar.com/
- https://help.heygen.com/en/articles/12758866-liveavatar-faq
- https://github.com/heygen-com/liveavatar-web-sdk

## Límites que no se deben ocultar

- La ruta de token está preparada, pero el SDK de navegador y la sesión WebRTC todavía no están conectados al panel.
- Se necesitan `LIVEAVATAR_API_KEY`, `NATSUKI_LIVEAVATAR_AVATAR_ID` y una cuenta/avatar configurados. No se ha probado una sesión real.
- La referencia de Natsuki debe conservarse. El avatar personalizado requiere una fuente de vídeo/imagen de calidad y consentimiento/propiedad de la persona representada.
- LiveAvatar ofrece movimiento y gestos basados en el material del avatar, pero no garantiza control dinámico de cada gesto.
- El armario infinito no queda resuelto por LiveAvatar: un avatar entrenado conserva una apariencia/atuendo. El cambio generativo de ropa sin alterar rostro ni cuerpo requiere un subsistema independiente y pruebas de consistencia de identidad. No afirmar que está implementado.
- El hardware local (Intel Iris Xe) no es adecuado para inferencia pesada de vídeo generativo. El motor visual debe ser alojado o ejecutarse en GPU remota bajo demanda.

## Configuración local

Copiar `.env.local.example` a `.env.local` y completar únicamente los secretos del proveedor elegido. Nunca subir `.env.local` a Git.

Para el cerebro:
- OpenAI: `NATSUKI_LLM_PROVIDER=openai`, `OPENAI_API_KEY`, modelo `gpt-6.2-sol` (o `gpt-6.2-astra` si se desea mayor razonamiento/costo).
- Z.ai: `NATSUKI_LLM_PROVIDER=zai`, `ZAI_API_KEY`, modelo `glm-4.6`.
- Proveedor compatible: `NATSUKI_LLM_PROVIDER=custom`, `NATSUKI_LLM_BASE_URL`, `NATSUKI_LLM_API_KEY`, `NATSUKI_LLM_MODEL`.

Para voz:
- ElevenLabs: `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, modelo `eleven_flash_v2_5`.
- Sin esos valores, fallback Edge TTS Salomé Neural.

## Validación pendiente obligatoria

En Windows, desde la rama `feature/natsuki-human-presence`:
1. `npm.cmd install`
2. `npm.cmd run typecheck`
3. `npm.cmd run lint`
4. `npm.cmd run build`
5. Ejecutar el panel y probar chat, voz, errores sin credenciales y endpoint de token.
6. Con credenciales LiveAvatar, instalar el SDK oficial, conectar la sesión LITE al escenario y probar WebRTC, audio, interrupción y reconexión.
7. Solo después de validar la identidad facial y el cuerpo completo se retira el MP4 de pasarela como vista principal.

No declarar terminada la reconstrucción hasta completar la verificación audiovisual real.


## Auditoría adicional — 3 de diciembre de 2026

Se aplicaron tres correcciones verificables en el código:
- La URL del proveedor LLM ahora elimina correctamente una barra final con `base.replace(/\\/$/, '')`.
- Si no hay API key ni proveedor explícito, la aplicación ya no intenta asumir que el SDK del sandbox Z.ai tiene credenciales locales. Devuelve un mensaje claro de configuración pendiente.
- El escenario de Natsuki ahora tiene un fondo propio y el retrato usa `object-contain` para evitar recortar los pies. Esto depende de que los propios archivos fuente incluyan el cuerpo completo.

### Bloqueo técnico detectado en LiveAvatar LITE

No conectar a ciegas `repeatAudio()` para la combinación LITE + avatar custom de vídeo: el repositorio oficial mantiene abierto el issue #92, que documenta ausencia de audio/lip-sync en avatares custom de vídeo; el issue relacionado #103 registra una corrección de codificación base64 propuesta. Debe probarse la versión exacta del SDK y el tipo de avatar contra una sesión real antes de adoptar esta ruta.

Referencias:
- https://github.com/heygen-com/liveavatar-web-sdk/issues/92
- https://github.com/heygen-com/liveavatar-web-sdk/issues/103
- https://www.npmjs.com/package/@heygen/liveavatar-web-sdk

Por tanto, la integración audiovisual se mantiene pendiente de una prueba de concepto real. Si el defecto persiste, evaluar FULL mode con configuración de agente propia o un proveedor alternativo que admita BYO TTS de forma comprobada. No enviar audio a una ruta que no garantice sincronización.

### Próximas dependencias externas

- API key válida para el proveedor LLM elegido.
- ElevenLabs API key y Voice ID de voz femenina seleccionada, si se desea activar esa voz premium.
- Cuenta LiveAvatar, API key, avatar_id y material original aprobado de Natsuki.
- Validación de cuerpo entero, labios, audio, reconexión y costes reales en navegador.
- El armario generativo de atuendos requiere un subsistema independiente; no forma parte de LiveAvatar por defecto.
