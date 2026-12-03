// Genera los assets de Natsuki con el SDK (image-edit encadenado desde la referencia de Wil).
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';

const OUT = '/tmp/natsuki';
fs.mkdirSync(OUT, { recursive: true });

const ref = fs.readFileSync('/home/z/my-project/upload/pasted_image_1794853420900.png');
const refUrl = `data:image/png;base64,${ref.toString('base64')}`;

const LOCAL = (p) => {
  const b = fs.readFileSync(p);
  return `data:image/png;base64,${b.toString('base64')}`;
};

const BASE = `Full body character sheet of this exact anime girl. Keep her IDENTICAL: same face with large blue eyes, blonde long bob haircut with straight bangs and long side locks, same outfit (black cropped sport jacket with neon yellow-green zipper line and cuffs, black shorts, red thigh straps, black knee-high boots). She stands perfectly straight facing the camera, arms relaxed at her sides, entire body visible from head to boots, symmetrical pose. The background must be a FLAT SOLID PURE MAGENTA color #FF00FF everywhere with no scenery, no shadows, no props. Clean sharp character silhouette edges, crisp anime lineart, high quality.`;

const BLINK = `Same exact anime girl in the same exact standing pose with the same outfit and the same flat solid pure magenta #FF00FF background, but now her EYES ARE CLOSED with gentle closed eyelids and a relaxed expression. Keep everything else identical: same blonde bob hair, same black jacket with neon yellow-green accents, same red thigh straps, same black boots, same full body head-to-boots framing. Clean anime lineart, high quality.`;

const TALK = `Same exact anime girl in the same exact standing pose with the same outfit and the same flat solid pure magenta #FF00FF background, but now her MOUTH IS OPEN as if she is happily talking, showing a natural open smile mid-sentence. Keep everything else identical: same blonde bob hair, same blue eyes open looking forward, same black jacket with neon yellow-green accents, same red thigh straps, same black boots, same full body head-to-boots framing. Clean anime lineart, high quality.`;

const DENIM = `Same exact anime girl, same face (large blue eyes, blonde long bob with straight bangs), same standing pose facing camera with arms relaxed at her sides, full body head to boots, but change her outfit to: cropped blue denim jacket over a plain black fitted top, short blue denim skirt with a gold belt with round buckle, black tights, and brown ankle boots. Same flat solid pure magenta #FF00FF background everywhere, no scenery. Clean sharp silhouette, crisp anime lineart, high quality.`;

const LUCY = `Same exact anime girl, same face (large blue eyes, blonde long bob with straight bangs), same standing pose facing camera with arms relaxed at her sides, full body head to boots, but change her outfit to: glossy black latex catsuit with thin red trim lines, a loose white jacket hanging open off her shoulders, and black high-heeled boots. Same flat solid pure magenta #FF00FF background everywhere, no scenery. Clean sharp silhouette, crisp anime lineart, high quality.`;

const BG = `Cyberpunk night street background with vertical neon light tubes in cyan, yellow, pink, green and purple glowing against dark purple building walls, reflective dark wet floor, empty scene with NO people, NO characters, anime style, moody atmosphere, high quality. Vertical composition.`;

async function edit(zai, prompt, imgSource, outPath, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const t0 = Date.now();
      const r = await zai.images.generations.edit({
        prompt,
        images: [{ url: imgSource }],
        size: '768x1344',
      });
      const b64 = r?.data?.[0]?.base64;
      if (!b64) throw new Error('respuesta sin base64');
      fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
      console.log(`OK ${outPath} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
      return true;
    } catch (e) {
      console.log(`intent ${i} fallo ${outPath}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 2500 * i));
    }
  }
  return false;
}

async function gen(zai, prompt, outPath, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const t0 = Date.now();
      const r = await zai.images.generations.create({ prompt, size: '768x1344' });
      const b64 = r?.data?.[0]?.base64;
      if (!b64) throw new Error('respuesta sin base64');
      fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
      console.log(`OK ${outPath} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
      return true;
    } catch (e) {
      console.log(`intent ${i} fallo ${outPath}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 2500 * i));
    }
  }
  return false;
}

const zai = await ZAI.create();

const base = await edit(zai, BASE, refUrl, `${OUT}/base_raw.png`);
if (!base) { console.log('SIN BASE - abortando'); process.exit(1); }

const baseUrl = LOCAL(`${OUT}/base_raw.png`);

const [blink, talk, denim, lucy, bg] = await Promise.all([
  edit(zai, BLINK, baseUrl, `${OUT}/blink_raw.png`),
  edit(zai, TALK, baseUrl, `${OUT}/talk_raw.png`),
  edit(zai, DENIM, baseUrl, `${OUT}/denim_raw.png`),
  edit(zai, LUCY, baseUrl, `${OUT}/lucy_raw.png`),
  gen(zai, BG, `${OUT}/bg_neon.png`),
]);

console.log('RESUMEN', JSON.stringify({ base, blink, talk, denim, lucy, bg }));
