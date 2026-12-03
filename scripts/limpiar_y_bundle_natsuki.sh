#!/bin/bash
# Empaqueta el código del asistente NATSUKI v8 (cuerpo nuevo con caderas y
# piernas como el retrato, cuerpo completo con pies, misma figura en los 6
# atuendos, voz española fluida) en un ZIP limpio para entrega.
set -e
cd /home/z/my-project

STAGE=$(mktemp -d)
trap 'rm -rf "$STAGE"' EXIT

# código fuente + configs + assets propios
mkdir -p "$STAGE/natsuki-asistente/src" "$STAGE/natsuki-asistente/public"
cp -r src/app src/components src/hooks src/lib "$STAGE/natsuki-asistente/src/"
cp -r public/natsuki "$STAGE/natsuki-asistente/public/"
cp package.json next.config.ts tsconfig.json tailwind.config.ts postcss.config.mjs components.json eslint.config.mjs "$STAGE/natsuki-asistente/" 2>/dev/null || true

# nota de instalación
cat > "$STAGE/natsuki-asistente/LEEME.txt" <<'EOF'
NATSUKI v8.2 — resiliencia total (responde SIEMPRE, con señal o sin ella),
cuerpo nuevo (caderas y piernas como el retrato, cuerpo completo con pies,
MISMA figura en todos los atuendos) y voz española fluida.

Qué es:
  Una chica realista (fotorrealista, generada con IA imagen-a-video) que
  habla con voz sincronizada (sus labios siguen la energía del audio).
  V8: la ancla del cuerpo se genera por image-edit desde el retrato que
  aprobó Wil — caderas anchas, piernas llenas, cuerpo completo CON PIES —
  y TODOS los atuendos se derivan de esa misma ancla, así la figura nunca
  cambia de un atuendo a otro. La voz tiene 3 capas: TTS con la voz elegida
  automáticamente por una prueba TTS+ASR (scripts/califica_voces_v8.mjs
  escribe ganadora.json y la API la lee EN CADA petición, sin reiniciar),
  respaldo del NAVEGADOR en español (es-CO/es-419, ritmo fluido) si el TTS
  no responde, y chunks precargados que encadenan sin hueco entre frases.
  V8.2: Natsuki ya NO se queda muda ni muestra errores cuando el API está
  saturado (429): el chat reintenta rápido (~8 s) y luego contesta con su
  tono paisa (src/lib/natsuki/emergencia.ts: saludos, cumplidos y
  despedidas de una; lo complejo, honesto e invitando a reintentar), la
  voz del navegador entra directa, y el video se desbloquea al primer
  toque si el autoplay quedó bloqueado. El activador automático
  (scripts/activador_api.mjs) genera el cuerpo nuevo y elige la voz en
  cuanto la cuota abre; hay dos olas cron de respaldo.

Instalar:
  1) npm install
  2) npm run dev   (o npm run build && npm start)
  3) Abrir http://localhost:3000

Generar/terminar los activos IA (idempotente, salta lo que ya existe):
  bun scripts/natsuki_v8_assets.mjs     # bases + 12 videos + posters + manifest
  bun scripts/califica_voces_v8.mjs     # prueba de voces -> ganadora.json
  (con cuota en 429 el script espera y reintenta; reanudable)

Probar con ella:
  · "Hola" → habla en español fluido (TTS o voz del navegador); labios
    pegados al sonido y quietos en los silencios entre frases.
  · "cámbiate de ropa" / "póntete el vestido de gala" / "el deportivo" /
    "el denim" / "la bomber" / "el catsuit" / "el look clásico" → la figura
    se ve IGUAL en cualquier atuendo.
  · Pregúntale algo de análisis o cálculo → razona antes de contestar.

Estructura clave:
  scripts/natsuki_v8_assets.mjs           — pipeline reanudable del cuerpo v8
                                            (ancla -> 6 bases -> 12 videos ->
                                            posters + manifest, todo instala solo)
  scripts/califica_voces_v8.mjs           — prueba TTS+ASR -> ganadora.json
  src/components/natsuki/avatar-video.tsx — video realista + lip-sync + rotación
  src/lib/natsuki/voz.ts                  — AudioContext + AnalyserNode
  public/natsuki/videos/manifesto.json    — tomas disponibles por atuendo
  public/natsuki/videos/*.mp4             — videos IA por atuendo y estado
  public/natsuki/posters/*.png            — póster instantáneo por atuendo
  src/components/natsuki/natsuki-app.tsx  — chat, voz con respaldo navegador,
                                            memoria, clima, ropa
  src/lib/natsuki/persona.ts              — personalidad paisa y etiquetas
  src/app/api/natsuki/chat                — cerebro LLM (thinking dinámico)
  src/app/api/natsuki/voice               — voz TTS; lee ganadora.json
  src/app/api/natsuki/contexto            — hora, clima y lugar en vivo
EOF

OUT="/home/z/my-project/download/natsuki-asistente-codigo.zip"
rm -f "$OUT"
cd "$STAGE" && zip -qr "$OUT" natsuki-asistente
echo "OK -> $OUT"
