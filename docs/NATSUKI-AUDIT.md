# Natsuki — auditoría técnica y mantenimiento

Fecha: 2026-12-02  
Rama de mantenimiento: `maintenance/natsuki-windows-portable`

## Cambios aplicados en esta rama

- Los comandos `dev`, `build` y `start` ya no dependen de `tee`, `cp` ni de la asignación de variables estilo Bash.
- El paso posterior a `next build` copia `public/` y `.next/static/` al directorio standalone mediante Node.js, compatible con Windows, macOS y Linux.
- El arranque de producción usa Node.js directamente y escucha en `127.0.0.1:3000` por defecto. Para permitir acceso desde otros equipos de la red, se puede establecer `HOSTNAME=0.0.0.0`.
- Se agregó `npm run typecheck` para ejecutar TypeScript de forma explícita.
- Se corrigió el tipo MIME del audio: el servicio devuelve MP3 y el navegador ahora lo reproduce como `audio/mpeg` (antes se declaraba incorrectamente como WAV).
- Se corrigió el mapeo del historial: los mensajes de Natsuki ahora se envían al backend con el rol `assistant`, no con el rol interno `natsuki` que el backend descartaba.
- Se añadió validación de tipo y longitud al endpoint de voz para no truncar respuestas extensas silenciosamente.
- Las transiciones de video del avatar ahora se actualizan en un efecto de React, no durante el render.
- Se corrigió el prompt de Natsuki para describir su identidad humana hiperrealista aprobada y no atribuirle capacidades visuales 3D o movimientos en tiempo real que el avatar actual no ofrece.

## Estado real del avatar y la voz

- El componente activo es `src/components/natsuki/avatar-video.tsx`.
- La representación visual usa clips MP4 por atuendo: video idle y, cuando existe, video de habla. El cambio de clip usa fundido entre dos capas.
- El servicio de voz intenta Edge TTS con Salomé Neural (es-CO), luego otras voces configuradas; si falla, el cliente recurre a la voz del navegador.
- `src/lib/natsuki/labios.ts` contiene un sistema de visemas, pero el componente de video actual no lo consume. Los visemas no pueden deformar los labios de un MP4 ya renderizado.
- `src/lib/natsuki/voz.ts` contenía un analizador de energía que se conectaba al audio pero no alimentaba ninguna animación visible. Se retiró esa conexión engañosa del reproductor hasta que exista un avatar o una capa facial capaz de consumirla.
- No se ha reintroducido el avatar VRM/Three.js. La identidad visual aprobada no debe sustituirse por un modelo anime.

## Verificaciones pendientes

Se agregó un flujo de integración continua para ejecutar instalación, chequeo TypeScript, ESLint y compilación tanto en Ubuntu como en Windows. El resultado de esos trabajos será la primera validación reproducible fuera del PC local.

Esta rama todavía necesita ejecutarse en el PC de desarrollo:

1. `npm ci`
2. `npm run typecheck`
3. `npm run lint`
4. `npm run build`
5. `npm run start` y comprobar `http://127.0.0.1:3000`
6. Verificar en navegador los seis atuendos, el fallback de voz, los clips de habla disponibles y las rutas API.

La configuración actual de Next.js tiene `typescript.ignoreBuildErrors: true`. No se ha retirado todavía porque primero debe ejecutarse el chequeo real y corregirse cualquier error detectado; ocultar errores de tipos no es una solución.

## Seguridad y secretos

- No se deben subir `.env`, `.env.local`, claves API, tokens ni credenciales.
- La configuración de Prisma declara SQLite mediante `DATABASE_URL`; verificar si la base de datos se usa realmente antes de cambiarla.
- No se han modificado dependencias ni archivos multimedia en esta auditoría.

## Limitación importante

El lip-sync real, con formas de boca que sigan los fonemas del audio generado, requiere un avatar renderizado en vivo o una tecnología de video/audio que admita esa deformación. No se puede conseguir de forma fiable superponiendo visemas a los MP4 actuales. La siguiente fase debe resolverlo sin cambiar el rostro, el cuerpo ni la identidad visual aprobada.
