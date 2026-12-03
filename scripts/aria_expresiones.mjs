// Genera las 3 expresiones de Aria editando el retrato base (misma cara).
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';

const BASE = 'public/aria/aria-base.png';
const SIZE = '768x1344';

const edits = [
  {
    out: 'public/aria/e-risa.png',
    prompt:
      'Keep the exact same woman, same face, same platinum bob hair, same freckles, same tattoos, same black off-shoulder top, same lighting and dark background. Change ONLY her expression: she is laughing joyfully, eyes slightly squinted, genuine open smile showing her teeth, head tilted slightly.',
  },
  {
    out: 'public/aria/e-guino.png',
    prompt:
      'Keep the exact same woman, same face, same platinum bob hair, same freckles, same tattoos, same black off-shoulder top, same lighting and dark background. Change ONLY her expression: she winks with one eye closed, mischievous flirty half smile, eyebrows playfully raised.',
  },
  {
    out: 'public/aria/e-seria.png',
    prompt:
      'Keep the exact same woman, same face, same platinum bob hair, same freckles, same tattoos, same black off-shoulder top, same lighting and dark background. Change ONLY her expression and pose: thoughtful caring pensive look, lips gently closed, head resting softly on her hand.',
  },
];

const dataUrl = `data:image/png;base64,${fs.readFileSync(BASE).toString('base64')}`;
const zai = await ZAI.create();

for (const e of edits) {
  let ok = false;
  for (let a = 1; a <= 3 && !ok; a++) {
    try {
      const r = await zai.images.generations.edit({
        prompt: e.prompt,
        images: [{ url: dataUrl }],
        size: SIZE,
      });
      const b64 = r?.data?.[0]?.base64;
      if (!b64) throw new Error('respuesta sin base64');
      fs.writeFileSync(e.out, Buffer.from(b64, 'base64'));
      console.log('OK', e.out);
      ok = true;
    } catch (err) {
      console.error(`fallo ${e.out} intento ${a}:`, err.message);
      if (a < 3) await new Promise((r) => setTimeout(r, 1500 * a));
    }
  }
  if (!ok) process.exitCode = 1;
}
