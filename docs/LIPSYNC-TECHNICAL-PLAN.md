# Natsuki — plan técnico de animación humana y lip-sync

## Decisión de arquitectura

Mantener como fuente visual los videos reales aprobados de Natsuki. No volver a usar el VRM anime descartado. La siguiente prueba técnica debe aplicar sincronización labial al video original usando el audio real generado por Edge TTS, sin reemplazar rostro, cuerpo, atuendo ni fondo.

## Tecnología candidata: MuseTalk 1.5

Repositorio oficial: https://github.com/TMElyralab/MuseTalk

Motivos:
- El proyecto declara licencia MIT para el código y uso comercial permitido para sus modelos publicados, sujeto a las condiciones de los datasets y de los componentes de terceros. Revisar el texto vigente de LICENSE/NOTICE antes de distribuir.
- Recibe video y audio y genera sincronización labial sobre la región facial; la región facial de trabajo es 256×256.
- El README recomienda Python 3.10 y CUDA 11.7/11.8 en su entorno de referencia.
- El proyecto informa 30+ FPS en una NVIDIA Tesla V100. En su demo de Windows, una RTX 3050 Ti Laptop de 4 GB tarda aproximadamente cinco minutos en generar ocho segundos en modo fp16. Por tanto, no se debe prometer tiempo real en un PC sin GPU potente.
- Sus propias limitaciones reconocidas incluyen pérdida de algunos detalles de identidad (forma/color de labios) y jitter. Hay que hacer una prueba visual antes de integrarlo.

## Por qué no usar Wav2Lip libre sin más

El README oficial de Wav2Lip limita el código/modelos publicados a investigación, uso personal y no comercial. Para evitar una dependencia con licencia inadecuada, no se añadirá al producto sin una licencia comercial expresa.

Referencia: https://github.com/Rudrabha/Wav2Lip

## Pipeline propuesto

1. El cliente conserva el clip idle del atuendo seleccionado.
2. El endpoint de voz produce el MP3 final (ya corregido el MIME en el reproductor).
3. Un servicio local opcional de MuseTalk recibe el video fuente y el audio MP3/WAV.
4. MuseTalk genera un video temporal con labios sincronizados.
5. El cliente reproduce el resultado y, al terminar, vuelve al clip idle original.
6. Si el servicio no está instalado, no hay GPU compatible o la inferencia falla, Natsuki conserva el comportamiento actual de video y voz, sin bloquear el chat.

## Prueba de concepto obligatoria antes de integrar

- Empezar solo con un atuendo y un clip de habla.
- Usar una frase en español colombiano generada por Salomé Neural.
- Comparar el rostro antes/después: identidad, labios, dientes, ojos, contorno facial, piel y estabilidad entre fotogramas.
- Comprobar audio sincronizado, duración, resolución, FPS y tiempo de generación.
- No habilitarlo por defecto si altera la identidad o produce artefactos visibles.
- Solo después de aprobarlo, preparar los otros cinco atuendos.

## Movimiento corporal, respiración y gestos

MuseTalk resuelve principalmente la boca; no crea nuevos movimientos de cuerpo completo. Para preservar la naturalidad actual, se mantienen los clips idle como movimiento corporal base. Los gestos nuevos deben añadirse mediante clips fuente adicionales de la misma Natsuki, o una técnica de video-a-video validada para preservar su identidad. No se impondrán capas 3D sobre su cuerpo.

## Requisito de hardware pendiente

Antes de descargar modelos (varios GB) o instalar PyTorch/CUDA, ejecutar:

`scripts/diagnostico-natsuki.ps1`

El informe permite decidir entre:
- inferencia local acelerada por GPU NVIDIA;
- generación local lenta/offline;
- servicio externo de lip-sync, solo si se acepta el coste y la política de privacidad;
- mantener voz + videos pregrabados si ninguna opción ofrece calidad/coste aceptables.

## Seguridad y privacidad

El servicio local debe escuchar solo en localhost por defecto. Los audios y videos temporales se borrarán tras la generación. No se enviará voz, video ni imagen de Natsuki a terceros sin una decisión explícita y una revisión de sus condiciones de uso.
