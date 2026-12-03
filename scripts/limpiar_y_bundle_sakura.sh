#!/bin/bash
# Limpia download/ (solo dashboard Sakura arriba) y genera codigo unico copiable
set -e
DL=/home/z/my-project/download
ARC="$DL/archivo-serie-desk"

# 1) Archivar entregables antiguos (no se borran)
mkdir -p "$ARC"
cd "$DL"
for f in *; do
  case "$f" in
    sakura-dashboard-codigo.zip|sakura-dashboard-codigo.md|sakura-dashboard-vista.png|archivo-serie-desk) ;;
    *) mv -f "$f" "$ARC"/ 2>/dev/null || true ;;
  esac
done

# 2) Generar bundle unico de codigo para ver/copiar
OUT="$DL/sakura-dashboard-codigo.md"
B=/home/z/my-project
{
echo "# Sakura Dashboard — codigo completo (Task 11-v5 · dos temas claro/oscuro + Resumen)"
echo
echo "Stack: Next.js 16 (App Router) + TypeScript + Tailwind 4 + framer-motion + shadcn/ui."
echo "Diseno: clon del dashboard de referencia con DOS temas conmutables (píldora sol/luna):"
echo "- OSCURO (dashboard 7.mp4): página #000, contenedor #0A0A0E r24, cards #121217 r16,"
echo "  nav en píldora con ítem activo azul #3E7BFA, verde #2FD576, rojo #F4506A, ámbar #F5B93E."
echo "- CLARO (dashboard 6.mp4): página crema #E8E4DB, cards #FBF9F3 con sombras suaves,"
echo "  topbar-píldora oscura #1C1917 con píldora activa blanca, botones negros."
echo "Todo el color vive en variables CSS (--sk-*) en globals.css; el toggle persiste en"
echo "localStorage y el layout fija la clase .dark antes del primer paint (sin parpadeo)."
echo "Para correrlo: proyecto Next 16 con Tailwind 4 + shadcn, copia los archivos a sus rutas,"
echo "instala framer-motion (\`bun add framer-motion\`) y arranca \`bun run dev\` (ruta /)."
echo
echo "Rutas destino:"
echo "- \`src-components-sakura/anim.tsx\` -> \`src/components/sakura/anim.tsx\` (idem resto)"
echo "- \`src-lib-sakura/data.ts\` -> \`src/lib/sakura/data.ts\` (idem fmt.ts)"
echo "- \`page.tsx\` / \`layout.tsx\` / \`globals.css\` -> \`src/app/\`"
echo "- \`logo.svg\` -> \`public/\`"
echo
for f in \
  "src/components/sakura/anim.tsx" \
  "src/components/sakura/theme.tsx" \
  "src/components/sakura/chrome.tsx" \
  "src/components/sakura/charts.tsx" \
  "src/components/sakura/shell.tsx" \
  "src/components/sakura/view-resumen.tsx" \
  "src/components/sakura/view-midask.tsx" \
  "src/components/sakura/view-muros.tsx" \
  "src/components/sakura/view-terminal.tsx" \
  "src/components/sakura/view-soon.tsx" \
  "src/lib/sakura/data.ts" \
  "src/lib/sakura/fmt.ts" \
  "src/app/page.tsx" \
  "src/app/layout.tsx" \
  "src/app/globals.css" \
  "package.json" \
  "tailwind.config.ts" \
  "tsconfig.json" \
  "next.config.ts" \
  "postcss.config.mjs" \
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

echo "== download/ arriba =="
ls -la "$DL" | grep -v "^total\|^d.*\.$"
echo
echo "== archivo =="
ls "$ARC" | head -30
echo
echo "== bundle =="
wc -c "$OUT"
