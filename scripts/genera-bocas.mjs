// Genera variantes de boca/ojos de Natsuki (mismo rostro, pose idéntica):
//   <outfit>-boca.png  → boca abierta hablando (labios articulados en canvas)
//   <outfit>-ojos.png  → ojos cerrados (parpadeo en canvas)
// Reanudable: salta los que ya existen. Uso: node scripts/genera-bocas.mjs [soloOutfit]
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';
import path from 'path';

const BASES = '/home/z/my-project/public/natsuki/bases';
const OUTFITS = ['denim', 'clasico', 'neon', 'lucy', 'deportivo', 'gala'];

const PROMPTS = {
  boca: 'Same exact photo, same woman, same pose, same face, same hair, same lighting, same background, same camera framing, pixel-identical to the input except one change: her mouth is OPEN mid-speech, lips parted saying a vowel, upper teeth slightly visible, relaxed natural talking expression. Only the mouth region changes; everything else stays absolutely identical.',
  ojos: 'Same exact photo, same woman, same pose, same face, same hair, same lighting, same background, same camera framing, pixel-identical to the input except one change: her eyes are gently CLOSED, eyelids down in a natural mid-blink. Only the eye region changes; everything else stays absolutely identical.',
};

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function editar(zai, entrada, prompt, salida, size = '768x1344') {
  const b64 = fs.readFileSync(entrada).toString('base64');
  const res = await zai.images.generations.edit({
    prompt,
    images: [{ url: `data:image/png;base64,${b64}` }],
    size,
  });
  const out = res?.data?.[0]?.base64;
  if (!out) throw new Error('respuesta sin imagen');
  fs.writeFileSync(salida, Buffer.from(out, 'base64'));
}

const filtro = process.argv[2];
let hechos = 0;
for (const outfit of OUTFITS) {
  if (filtro && outfit !== filtro) continue;
  const base = path.join(BASES, `${outfit}.png`);
  for (const tipo of ['boca', 'ojos']) {
    const salida = path.join(BASES, `${outfit}-${tipo}.png`);
    if (fs.existsSync(salida) && fs.statSync(salida).size > 30000) {
      console.log(`skip ${outfit}-${tipo} (ya existe)`);
      continue;
    }
    for (let intento = 1; intento <= 3; intento++) {
      try {
        const t0 = Date.now();
        const zai = await ZAI.create();
        await editar(zai, base, PROMPTS[tipo], salida);
        console.log(`OK ${outfit}-${tipo} en ${((Date.now() - t0) / 1000).toFixed(1)}s`);
        hechos++;
        break;
      } catch (e) {
        console.log(`intento ${intento} ${outfit}-${tipo}: ${String(e).slice(0, 120)}`);
        if (intento < 3) await dormir(1800 + Math.random() * 2200);
      }
    }
  }
}
console.log(`LISTO, generadas: ${hechos}`);
