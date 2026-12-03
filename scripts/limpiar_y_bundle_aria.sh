#!/bin/bash
# Empaqueta ARIA: limpia download/, genera codigo.md copiable + zip con proyecto
set -e
DL=/home/z/my-project/download
ARC="$DL/archivo-serie-desk"
B=/home/z/my-project

# 1) Archivar entregables anteriores (no se borran)
mkdir -p "$ARC"
cd "$DL"
for f in *; do
  case "$f" in
    aria-asistente-codigo.zip|aria-asistente-codigo.md|aria-asistente-vista.png|archivo-serie-desk) ;;
    *) mv -f "$f" "$ARC"/ 2>/dev/null || true ;;
  esac
done

# 2) codigo.md unico copiable
OUT="$DL/aria-asistente-codigo.md"
{
echo "# ARIA — asistente virtual personal de Wil (chica realista + cerebro IA + voz)"
echo
echo "Stack: Next.js 16 (App Router) + TypeScript + Tailwind 4 + framer-motion."
echo
echo "QUE HACE:"
echo "- Retrato realista con 4 expresiones (base, risa, guino, seria) que cambian segun su animo."
echo "- Cerebro IA con personalidad propia: carinosa, juguetona, humor rapido, coquetería suave;"
echo "  responde TODO (cultura, calculos, ideas), habla espanol latino, tiene opinion propia."
echo "- Voz: te HABLA (TTS, voz tongtong) y puedes hablarle por microfono (Web Speech API)."
echo "- Contexto en vivo: hora local, GEOLOCALIZACION (con permiso del navegador) y CLIMA real"
echo "  (Open-Meteo, sin API key; ciudad por BigDataCloud; fallback por zona horaria)."
echo "- Memoria persistente (localStorage): guarda datos que le cuentas y los recuerda entre visitas;"
echo "  panel de recuerdos con opcion de olvidar."
echo "- Pildora flotante para alternar entre ARIA y el desk Sakura (incluido en el mismo proyecto)."
echo
echo "COMO CORRERLO: proyecto Next 16 + Tailwind 4. Copia los archivos a sus rutas, copia la carpeta"
echo "public/aria (4 retratos), instala framer-motion (\`bun add framer-motion\`), y \`bun run dev\`."
echo "Nota: page.tsx alterna Aria/Sakura; si solo quieres Aria, borra el bloque Sakura del page.tsx"
echo "y las carpetas src/components/sakura + src/lib/sakura."
echo
echo "Rutas destino (los nombres con guiones se reemplazan por /):"
echo "- \`src-lib-aria-persona.ts\` -> \`src/lib/aria/persona.ts\`"
echo "- \`src-components-aria-aria-app.tsx\` -> \`src/components/aria/aria-app.tsx\`"
echo "- \`src-app-api-aria-chat-route.ts\` -> \`src/app/api/aria/chat/route.ts\`"
echo "- \`src-app-api-aria-voice-route.ts\` -> \`src/app/api/aria/voice/route.ts\`"
echo "- \`page.tsx\` / \`layout.tsx\` / \`globals.css\` -> \`src/app/\`"
echo "- \`aria-*.png\` -> \`public/aria/\`"
echo
for f in \
  "src/lib/aria/persona.ts" \
  "src/components/aria/aria-app.tsx" \
  "src/app/api/aria/chat/route.ts" \
  "src/app/api/aria/voice/route.ts" \
  "src/app/page.tsx" \
  "src/app/layout.tsx" \
  "src/app/globals.css" \
  "package.json" \
; do
  if [ -f "$B/$f" ]; then
    echo "---"
    echo
    echo "## \`$f\`"
    echo
    case "$f" in
      *.tsx) lang=tsx ;;
      *.ts)  lang=ts ;;
      *.css) lang=css ;;
      *.json) lang=json ;;
      *) lang="" ;;
    esac
    echo "\`\`\`\`$lang"
    cat "$B/$f"
    echo "\`\`\`\`"
    echo
  fi
done
} > "$OUT"

# 3) zip con estructura de proyecto (incluye los 4 retratos)
ST=/tmp/aria_bundle
rm -rf "$ST" && mkdir -p "$ST/aria-asistente"
cd "$B"
for f in \
  "src/lib/aria/persona.ts" \
  "src/components/aria/aria-app.tsx" \
  "src/app/api/aria/chat/route.ts" \
  "src/app/api/aria/voice/route.ts" \
  "src/app/page.tsx" \
  "src/app/layout.tsx" \
  "src/app/globals.css" \
  "package.json" \
  "tsconfig.json" \
  "next.config.ts" \
  "postcss.config.mjs" \
  "public/aria/aria-base.png" \
  "public/aria/aria-risa.png" \
  "public/aria/aria-guino.png" \
  "public/aria/aria-seria.png" \
; do
  if [ -f "$f" ]; then
    mkdir -p "$ST/aria-asistente/$(dirname "$f")"
    cp "$f" "$ST/aria-asistente/$f"
  fi
done
cat > "$ST/aria-asistente/README-ARIA.md" <<'EOF'
# ARIA — asistente virtual personal de Wil

1. Proyecto Next.js 16 + Tailwind 4 (`bun create next` o usa tu proyecto).
2. Copia las carpetas `src/` y `public/aria/` tal cual sobre tu proyecto.
3. `bun add framer-motion` (el resto son deps estandar del create).
4. `bun run dev` y abre `/`.
5. En el navegador, acepta el permiso de ubicacion para que Aria sepa donde estan,
   la hora y el clima (Open-Meteo, sin API key). Si lo niegas, usa tu zona horaria.
6. El boton flotante Sakura cambia al desk de trading; para dejar solo Aria,
   borra el bloque Sakura de `src/app/page.tsx`.

Voz: Aria habla con TTS (boton de silencio en el chat) y escucha por microfono
en navegadores con Web Speech API (Chrome/Edge).
EOF
cd "$ST" && zip -rq "$DL/aria-asistente-codigo.zip" aria-asistente

echo "== download/ =="
ls -la "$DL" | grep -v "^total\|\s\.\{1,2\}$"
echo "== bundle =="
wc -c "$OUT" "$DL/aria-asistente-codigo.zip"
