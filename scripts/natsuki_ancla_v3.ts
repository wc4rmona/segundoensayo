// Ancla v3 de Natsuki: 3 candidatas FIELES a la chica del video de referencia
// (bob platino shaggy con flequillo callejón, ojos ámbar, pecas) sobre la
// composición de ds-056 (cuerpo completo con curvas, suéter blanco hombros
// descubiertos, shorts negros, cuarto al atardecer violeta). Sin tatuajes.
// Uso: bun scripts/natsuki_ancla_v3.ts
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';

const OUT = '/tmp/natsuki_gen';
const SIZE = '768x1344' as const;

const PROMPT = `Ultra realistic full body photograph, head to toe, of a beautiful 23 year old woman standing in her cozy bedroom at dusk, waving warmly at the camera with one raised hand, gentle happy smile.

HER IDENTITY (must match exactly): platinum silver-white shaggy layered bob haircut, chin length, with choppy wispy bangs covering her forehead. Warm amber hazel eyes. Natural freckles scattered across her nose and cheeks. Full rosy pink lips. Fair skin. Small silver ear piercings with one dangling rectangle earring.

HER BODY: hourglass curvy figure, wide hips, thick thighs. She wears a fitted cream ribbed knit off-shoulder cropped sweater and high-waisted black denim shorts, barefoot, standing naturally with legs crossed.

HER ROOM: bed with white sheets on the right side, wooden nightstand with a lit candle on the left, large window behind her showing a deep blue dusk city sky, warm violet and golden candlelight ambient, soft cinematic lighting.

Completely clean skin, NO tattoos anywhere on her face, neck, chest, arms, hands or legs. Photorealistic skin texture, 85mm lens, shallow depth of field, high detail.`;

async function main() {
  const zai = await ZAI.create();
  for (let i = 1; i <= 3; i++) {
    const out = `${OUT}/ancla_v3_${i}.png`;
    let ok = false;
    for (let a = 1; a <= 2 && !ok; a++) {
      try {
        const r = await zai.images.generations.create({ prompt: PROMPT, size: SIZE });
        const b64 = r?.data?.[0]?.base64;
        if (!b64) throw new Error('respuesta sin imagen');
        fs.writeFileSync(out, Buffer.from(b64, 'base64'));
        console.log('OK', out, fs.statSync(out).size);
        ok = true;
      } catch (e) {
        console.error(`FALLO candidata ${i} intento ${a}:`, e instanceof Error ? e.message : e);
        if (a === 1) await new Promise((r) => setTimeout(r, 4000));
      }
    }
  }
}
main();
