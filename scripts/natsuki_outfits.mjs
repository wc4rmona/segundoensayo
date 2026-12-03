// Genera las bases fotorrealistas de Natsuki (4 atuendos) a partir del retrato.
// Misma identidad: rubia, ojos azules, piel clara. Escena: salón gótico elegante
// con luz violeta (coherente con la UI de la app).
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';

const SRC = '/home/z/my-project/upload/Retrato cinematográfico junto a la valla de madera.png';
const OUT = '/tmp/natsuki/bases';
fs.mkdirSync(OUT, { recursive: true });

const IDENTIDAD =
  'Keep the exact same woman from the photo: same face, golden blonde hair swept over one shoulder, bright blue eyes, fair skin, natural makeup, slim curvy body, sweet confident smile.';

const ESCENA =
  'Photorealistic full-body shot, standing facing the camera, inside an elegant dark gothic lounge with deep violet ambient lighting, soft neon purple glow, blurred arches and candles in the background, cinematic lighting, ultra realistic, 8k detail.';

const ATUENDOS = [
  {
    id: 'vaquera',
    ropa: 'She wears: a sleeveless cropped denim jacket over a black fitted top, a short blue denim miniskirt, a brown leather belt with a vintage metal buckle, black sheer tights, and brown slouchy cowboy boots.',
  },
  {
    id: 'cuero',
    ropa: 'She wears: a glossy black leather corset top with subtle red stitching, tight black leather pants, detached white sheer sleeves on her arms, and black heeled ankle boots.',
  },
  {
    id: 'urbana',
    ropa: 'She wears: an oversized black bomber jacket with neon yellow accents over a black crop top, black shorts, and black chunky sneakers with white soles.',
  },
  {
    id: 'campestre',
    ropa: 'She wears: a white shirt with rolled-up sleeves under a dark blue denim vest, a denim skirt, a brown leather belt with a vintage buckle, and brown boots.',
  },
];

const zai = await ZAI.create();
const src64 = fs.readFileSync(SRC).toString('base64');
const dataUrl = `data:image/png;base64,${src64}`;

for (const a of ATUENDOS) {
  const out = `${OUT}/${a.id}.png`;
  if (fs.existsSync(out) && fs.statSync(out).size > 30000) {
    console.log(`skip ${a.id}`);
    continue;
  }
  try {
    const r = await zai.images.generations.edit({
      prompt: `${IDENTIDAD} ${a.ropa} ${ESCENA}`,
      images: [{ url: dataUrl }],
      size: '768x1344',
    });
    const b64 = r?.data?.[0]?.base64;
    if (!b64) throw new Error('sin base64');
    fs.writeFileSync(out, Buffer.from(b64, 'base64'));
    console.log(`ok ${a.id} ${fs.statSync(out).size}`);
  } catch (e) {
    console.error(`fail ${a.id}: ${e.message}`);
  }
}
console.log('LISTO');
