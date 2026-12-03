// Genera los 8 videos realistas de Natsuki (idle + hablando por cada atuendo)
// SECUENCIALMENTE (la API permite 1 tarea de video a la vez) con reintentos.
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';

const BASES = '/tmp/natsuki/bases';
const OUT = '/tmp/natsuki/videos';
fs.mkdirSync(OUT, { recursive: true });

const IDLE =
  'The woman stands in place, breathing softly, blinking naturally, subtle weight shift on her hips, shoulders relaxed, hair swaying gently, sweet calm smile, eyes looking at the camera. Camera locked static. Photorealistic, natural human motion, seamless loop, no camera movement.';
const HABLA =
  'The woman talks to the camera with lively natural lip movements as if speaking, blinks, tilts her head slightly, small friendly hand gestures while she speaks, warm expressions. Camera locked static. Photorealistic, natural human motion, no camera movement.';

const PLANOS = [
  { id: 'denim', base: 'vaquera' },
  { id: 'clasico', base: 'campestre' },
  { id: 'neon', base: 'urbana' },
  { id: 'lucy', base: 'cuero' },
];

// cola priorizada: primero el idle de cada atuendo (garantiza que todos tengan
// calma), luego el de hablando de cada uno.
const COLA = [];
for (const modo of ['idle', 'habla']) {
  for (const p of PLANOS) COLA.push({ id: p.id, base: p.base, modo });
}

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function crearConReintento(zai, body, clave) {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await zai.video.generations.create(body);
      console.log(`tarea ${clave}: ${r.id}`);
      return r.id;
    } catch (e) {
      const msg = String(e.message ?? e);
      console.error(`crear ${clave} intento ${i + 1}: ${msg.slice(0, 90)}`);
      if (/429|Too many/i.test(msg)) await dormir(40000);
      else await dormir(8000);
    }
  }
  return null;
}

const zai = await ZAI.create();
let ok = 0;
const total = COLA.length;

for (const item of COLA) {
  const clave = `${item.id}-${item.modo}`;
  const outPath = `${OUT}/${clave}.mp4`;
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 200000) {
    console.log(`skip ${clave}`);
    ok++;
    continue;
  }
  const img = fs.readFileSync(`${BASES}/${item.base}.png`).toString('base64');
  const idTarea = await crearConReintento(zai, {
    prompt: item.modo === 'idle' ? IDLE : HABLA,
    image_url: `data:image/png;base64,${img}`,
    quality: 'quality',
    size: '720x1440',
    fps: 30,
    duration: 5,
  }, clave);
  if (!idTarea) continue;

    // poll hasta terminar
    let url = null;
    const t0 = Date.now();
    while (Date.now() - t0 < 12 * 60 * 1000) {
      await dormir(6000);
      try {
        const st = await zai.async.result.query(idTarea);
        if (st.task_status === 'SUCCESS') {
          url = st.video_result?.[0]?.url ?? st.video_url ?? st.url ?? st.video;
          break;
        }
        if (st.task_status === 'FAIL') {
          console.error(`FAIL ${clave}`);
          break;
        }
      } catch (e) {
        console.error(`poll ${clave}: ${String(e.message ?? e).slice(0, 80)}`);
      }
    }
    if (!url) continue;
    try {
      const r = await fetch(url);
      const buf = Buffer.from(await r.arrayBuffer());
      fs.writeFileSync(outPath, buf);
      console.log(`descargado ${clave} ${buf.length}`);
      ok++;
    } catch (e) {
      console.error(`descarga ${clave}: ${e.message}`);
    }
}
console.log(`FIN: ${ok}/${total}`);
