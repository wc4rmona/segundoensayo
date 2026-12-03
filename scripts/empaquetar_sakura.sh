#!/bin/bash
# Empaqueta el codigo del dashboard Sakura (Task 11-v3 · estilo TARJETA) en download/
set -e
STAGE=/tmp/pkg/sakura-dashboard
B=/home/z/my-project
OUT=$B/download/sakura-dashboard-codigo.zip

# 0) SIEMPRE reconstruir el stage con el codigo actual (nunca reusar stage viejo)
rm -rf "$STAGE"
mkdir -p "$STAGE/src/components/sakura" "$STAGE/src/lib/sakura" "$STAGE/src/app" "$STAGE/public"
cp "$B"/src/components/sakura/*.tsx "$STAGE/src/components/sakura/"
cp "$B"/src/lib/sakura/*.ts        "$STAGE/src/lib/sakura/"
cp "$B"/src/app/page.tsx "$B"/src/app/layout.tsx "$B"/src/app/globals.css "$STAGE/src/app/"
for f in package.json tailwind.config.ts tsconfig.json next.config.ts postcss.config.mjs; do
  [ -f "$B/$f" ] && cp "$B/$f" "$STAGE/"
done
[ -f "$B/public/logo.svg" ] && cp "$B/public/logo.svg" "$STAGE/public/" || true

cat > "$STAGE/README-SAKURA.md" << 'EOF'
# Sakura Dashboard — codigo fuente (Task 11-v5 · dos temas claro/oscuro + vista Resumen)

Dashboard Sakura clonando el dashboard de referencia con DOS temas conmutables con un
clic (píldora sol/luna en la topbar, persistente en localStorage, sin parpadeo al cargar):

- MODO OSCURO (dashboard 7.mp4, "Amplo"): página #000, contenedor flotante #0A0A0E
  radio 24, cards #121217 radio 16, bloques anidados #17171D, nav en píldora con ítem
  activo azul #3E7BFA, verde #2FD576, rojo #F4506A, ámbar #F5B93E, rosa #F472B6.
- MODO CLARO (dashboard 6.mp4): página crema #E8E4DB, cards #FBF9F3 con sombras suaves,
  topbar-píldora oscura #1C1917 con píldora activa blanca, botones negros #1C1917,
  verde #0E9F6E, rojo #E5484D.

Todo el color vive en variables CSS (--sk-*) en globals.css (bloque :root = claro,
.dark = oscuro). La vista RESUMEN replica la composición del dashboard de referencia:
hero con saludo, wallet-card con donut, gráfico con rango, tabla "on air" y card de
vencimiento con tiles de muros.
Stack: Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 + framer-motion + shadcn/ui.

## Estructura

```
src/components/sakura/
  anim.tsx          Sistema de animacion: Stagger/Item (revelados escalonados),
                    AnimatedNumber (contadores con spring), LiveValue (flash
                    verde/rojo con vars de tema), PulseDot, Logo Sakura SVG
  theme.tsx         ThemeProvider + toggle: clase .dark en <html>, localStorage
                    'sakura-theme', transición global de 420 ms (.sk-theming)
  chrome.tsx        Topbar: logo con tile degradado + nav en píldora (layoutId),
                    búsqueda ⌘K, toggle sol/luna animado (AnimatePresence), campana,
                    badge Market-closed con reloj ET, avatar; saludo por hora
  charts.tsx        DrawnLine (lineas que se dibujan con pathLength + punto final
                    HTML), NetPremiumChart, DonutChart, GexHeatmap (color-mix),
                    GexLadder, LegBars, SplitBar — todo con vars de tema
  shell.tsx         Shell principal + navegacion fluida (AnimatePresence)
  view-resumen.tsx  RESUMEN: composición del dashboard de referencia — wallet-card
                    premium neto con donut calls/puts/multi, gráfico net premium
                    con rango Hoy/Semana/Mes/Año, tabla señales en vivo (En curso/
                    Todas) y card SPY Mapa de muros con tiles CW/PW/Imán/Max Pain
  view-midask.tsx   MIDASK: wallet del gap (KPIs + toggle BE + donut estado), señales
                    ganadas, feed de señales en vivo cada 11s, countdown, anatomía
                    SVG, 4 reglas de la casa y protocolo 4 capas
  view-muros.tsx    Analisis Multisesion: MAPA DE MUROS por sectores con barras
                    premium divididas (calls/puts)
  view-terminal.tsx Terminal 3x2: stock list con sparkline, Net Premium,
                    Trade Condition single-leg, GEX Heatmap, GEX Ladder,
                    Premium Split + conmutador 2x2 / 3x2
  view-soon.tsx     Placeholder elegante para modulos futuros

src/lib/sakura/
  data.ts           Datos mock coherentes con la sesion real (AMZN/SPY) +
                    generador determinista de series (mulberry32)
  fmt.ts            Formateo compacto $K / $M / $B y utilidades numericas

src app/            page.tsx (ThemeProvider), layout.tsx (script anti-parpadeo),
                    globals.css (tokens de ambos temas + sistema sk-*)
```

## Como correrlo

1. Crea un proyecto Next.js 16 con Tailwind 4 + shadcn/ui (o usa tu base actual).
2. Copia:
   - src/components/sakura/*  -> tu src/components/sakura/
   - src/lib/sakura/*         -> tu src/lib/sakura/
   - page.tsx / layout.tsx / globals.css -> tu src/app/
   - logo.svg                 -> tu public/
3. Instala framer-motion si no lo tienes:  bun add framer-motion
4. Arranca:  bun run dev  (solo la ruta / es visible)

## Enchufar datos reales

Todo el contenido vive en src/lib/sakura/data.ts. Cada vista consume objetos
tipados de ahi; para pasar a datos reales basta sustituir los mock por la
respuesta de tu API (los componentes ya aceptan props tipadas).

## Notas de diseno

- Dos temas por variables CSS: `:root` (claro, crema cálido) y `.dark` (oscuro, negro).
  Nunca colores fijos en componentes: `var(--sk-*)` para todo (texto, bordes, chips,
  pills, tracks, flashes). Alphas por semántica con `color-mix(in srgb, ...)`.
- El toggle añade `.sk-theming` a <html> durante 520 ms para transicionar fondo, borde,
  color, fill y stroke en bloque, y luego lo retira (60fps sin coste permanente).
- layout.tsx incluye un script inline que lee localStorage ANTES del primer paint:
  sin flash blanco en oscuro ni flash negro en claro.
- Tipografia: Inter (sans) + JetBrains Mono (numeros/labels), tabular-nums.
- Movimiento: solo transform/opacity (60fps); respeta prefers-reduced-motion.
- Movil: todo apila en una columna; el nav scrollea y centra la píldora elegida.
EOF

cd "$STAGE" && rm -f "$OUT" && zip -r -q "$OUT" . && echo "OK: $OUT" && unzip -l "$OUT" | tail -3
