// Arma la entrega v10: natsuki-asistente-codigo.md (resumen + código completo
// de los archivos de Natsuki) y reempaqueta el zip con el proyecto actual.
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const P = '/home/z/my-project';
const ARCHIVOS = [
  ['src/components/natsuki/avatar-canvas.tsx', 'avatar-canvas.tsx — talking-head con labios articulados (canvas, v10)'],
  ['src/components/natsuki/avatar-vivo.tsx', 'avatar-vivo.tsx — conmutador video↔canvas con fundido (v10)'],
  ['src/components/natsuki/avatar-video.tsx', 'avatar-video.tsx — video de reposo ping-pong + zoom a medio cuerpo (v10)'],
  ['src/components/natsuki/natsuki-app.tsx', 'natsuki-app.tsx — la app completa (chat, voz, memoria, ropa)'],
  ['src/app/api/natsuki/voice/route.ts', 'api/natsuki/voice/route.ts — TTS NEURAL Edge de Microsoft (Salome es-CO, v10)'],
  ['src/app/api/natsuki/chat/route.ts', 'api/natsuki/chat/route.ts — el cerebro (glm-4.6, razona siempre)'],
  ['src/lib/natsuki/persona.ts', 'lib/natsuki/persona.ts — personalidad paisa (Wil, sin parcero, sin "pues")'],
  ['src/lib/natsuki/voces-navegador.ts', 'lib/natsuki/voces-navegador.ts — solo voces femeninas del navegador'],
  ['src/lib/natsuki/voz.ts', 'lib/natsuki/voz.ts — analizador de energía (lip-sync real)'],
  ['src/lib/natsuki/emergencia.ts', 'lib/natsuki/emergencia.ts — modo degradado con su tono'],
  ['scripts/genera-bocas.mjs', 'scripts/genera-bocas.mjs — variantes de boca/ojos por atuendo (image-edit)'],
  ['scripts/alinea_bocas.py', 'scripts/alinea_bocas.py — alineación FaceMesh + párpados procedurales'],
  ['scripts/test_edge_tts.mjs', 'scripts/test_edge_tts.mjs — prueba de voces Edge neural'],
];

let md = `# NATSUKI v10 — EN VIVO: voz humana real (Edge neural) + labios que articulan + cuerpo en movimiento

## Qué cambió (sobre v9)

| V9 | V10 (esta entrega) |
|---|---|
| Voz del navegador del PC (podía sonar robot/seria) | **VOZ NEURAL REAL de servidor**: Edge TTS de Microsoft con es-CO-SalomeNeural (colombiana cálida), respaldo Dalia (es-MX) y Elvira (es-ES). Prosodia humana, fluida — probado en vivo: MP3 en ~1.5 s |
| Clips "habla" en loop (la boca movía a su ritmo, no al de la voz; gala ni tenía clip) | **LABIOS QUE ARTICULAN DE VERDAD**: canvas talking-head — overlay de labios abiertos alineado al rostro con FaceMesh y fundido según la ENERGÍA REAL del audio (AnalyserNode). Cada sílaba abre la boca; los silencios la cierran |
| Cuerpo completo: la cara quedaba diminuta y el movimiento no se percibía | **REENCUADRE A MEDIO CUERPO**: video de reposo ampliado 2.12x anclado al rostro y canvas con recorte al pecho — la cara se ve 4-5 veces más grande |
| Parpadeo inexistente en reposo largo | **PARPADEO PROCEDURAL** cada 2.4-6 s (a veces doble) con párpados generados de la piel real de su mejilla (alineación perfecta por landmarks de la propia foto) |
| Gestos genéricos | **GESTOS SEGÚN LA CONVERSACIÓN**: asentir, inclinarse, mirar, énfasis, coqueta y risa disparados por la emoción de cada respuesta (mood) y por cada frase hablada; respiración y balanceo siempre activos |
| — | **Personalidad afinada**: llama Wil, cero "parcero/parce", "pues" máximo una vez, un solo modismo paisa por respuesta y solo si encaja, sin puntos suspensivos (evita pausas del TTS) |

## Cómo está construido el lip-sync (resumen técnico)

1. Cada atuendo tiene 3 imágenes en \`public/natsuki/bases/\`: la base (retrato),
   el overlay \`-boca-overlay.png\` (labios abiertos, alineado al rostro de la
   base con FaceMesh + similitud por puntos estables) y \`-ojos-overlay.png\`
   (párpados cerrados procedurales).
2. Al hablar, el canvas dibuja la base + el overlay de boca con
   \`globalAlpha = energía de la voz\` (AnalizerNode sobre el MP3 de Edge TTS)
   + una caída de mandíbula de hasta 3 px.
3. Si el audio está bloqueado (autocrítica: navegadores estrictos), la boca
   sigue un ritmo visual natural — nunca queda muda mientras "habla".
4. En reposo, el video IA sigue respirando por detrás (ping-pong sin costura).

## Cómo correr

\`\`\`bash
npm install        # incluye msedge-tts (la voz neural)
npm run dev        # http://localhost:3000
\`\`\`

## QA hecho hoy (navegador real, 1440x900 y 390x844)

- Voz: POST /api/natsuki/voice responde \`voz: "edge:es-CO-SalomeNeural"\`,
  formato mp3, sin caer al respaldo (usarNavegador=false).
- Conversación real: saludo + 3 mensajes → respuestas paisa correctas
  (llama "mi amor", un modismo por respuesta, sin "pues" de apertura).
- Boca articulando: medido por diferencia de píxeles en la zona de la boca
  mientras habla (picos de 10-13 vs base 3-4) y captura con la boca abierta.
- Cambio de atuendo: canvas y video se actualizan sin errores; consola limpia.

## Código completo
`;

for (const [ruta, titulo] of ARCHIVOS) {
  const abs = path.join(P, ruta);
  if (!fs.existsSync(abs)) {
    md += `\n### (faltante: ${ruta})\n`;
    continue;
  }
  md += `\n### ${titulo}\n\n\`\`\`\n${fs.readFileSync(abs, 'utf8').trim()}\n\`\`\`\n`;
}

fs.writeFileSync(path.join(P, 'download/natsuki-asistente-codigo.md'), md);
console.log('md listo:', (md.length / 1024).toFixed(0), 'KB');

// zip del proyecto actual (sin node_modules/.next/.git/scripts/tmp-* pesados)
const tmp = '/tmp/natsuki-pack';
execSync(`rm -rf ${tmp} && mkdir -p ${tmp}/natsuki-asistente`);
execSync(
  `rsync -a --exclude node_modules --exclude .next --exclude .git --exclude upload ` +
    `--exclude "scripts/tmp-*" --exclude "scripts/frames-*" --exclude "scripts/voz" ` +
    `--exclude "sakura-patch" --exclude verificacion --exclude examples ` +
    `--exclude "tool-results" --exclude "agent-ctx" --exclude skills --exclude download ` +
    `--exclude "archive-serie-desk" --exclude ".venv" --exclude "*.log" ` +
    `${P}/ ${tmp}/natsuki-asistente/`
);
execSync(
  `cd ${tmp} && rm -f ${P}/download/natsuki-asistente-codigo.zip && zip -qr ${P}/download/natsuki-asistente-codigo.zip natsuki-asistente`
);
const st = fs.statSync(path.join(P, 'download/natsuki-asistente-codigo.zip'));
console.log('zip listo:', (st.size / 1024 / 1024).toFixed(1), 'MB');
