// NATSUKI v7 — assets nuevos:
// 1) Bases fotorrealistas de 2 atuendos nuevos (deportivo, gala) desde el retrato.
// 2) Videos: idle+habla de los 2 atuendos nuevos + idle-b (variante de movimiento)
//    para los 4 atuendos actuales -> se rompe el bucle repetitivo.
// 3) Pósters nuevos + manifest.json con los videos disponibles por atuendo.
// Secuencial con reintentos (la API permite 1 tarea de video a la vez).
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';
import { execSync } from 'child_process';

const PUB = '/home/z/my-project/public/natsuki';
const BASES = '/home/z/my-project/scripts/tmp-v7/bases';
const OUT = '/home/z/my-project/scripts/tmp-v7/videos';
const REF = '/home/z/my-project/upload/Retrato cinematográfico junto a la valla de madera.png';
fs.mkdirSync(OUT, { recursive: true });

const IDENTIDAD =
  'Keep the exact same woman from the photo: same face, golden blonde hair swept over one shoulder, bright blue eyes, fair skin, natural makeup, slim curvy body, sweet confident smile.';
const ESCENA =
  'Photorealistic full-body shot, standing facing the camera, inside an elegant dark gothic lounge with deep violet ambient lighting, soft neon purple glow, blurred arches and candles in the background, cinematic lighting, ultra realistic, 8k detail.';

const NUEVOS = [
  {
    id: 'deportivo',
    ropa: 'She wears: a fitted white athletic crop top with subtle black stripes, high-waisted black sport shorts, an open coral-pink zip-up track jacket, white sporty sneakers with pink accents, and white mid-calf socks. Fresh sporty energy.',
  },
  {
    id: 'gala',
    ropa: 'She wears: an elegant long emerald green satin evening dress with a leg slit and thin straps, delicate gold earrings and a thin gold bracelet, soft glam makeup, and elegant nude heels. Red-carpet elegance.',
  },
];

const IDLE =
  'The woman stands in place, breathing softly, blinking naturally, subtle weight shift on her hips, shoulders relaxed, hair swaying gently, sweet calm smile, eyes looking at the camera. Camera locked static. Photorealistic, natural human motion, seamless loop, no camera movement.';
const HABLA =
  'The woman talks to the camera with lively natural lip movements as if speaking, blinks, tilts her head slightly, small friendly hand gestures while she speaks, warm expressions. Camera locked static. Photorealistic, natural human motion, no camera movement.';

// idle-b: SEGUNDA variante de reposo con movimientos DIFERENTES por atuendo
// (así el loop de calma nunca se siente repetido).
const IDLE_B = {
  denim:
    'The woman giggles warmly, tucks a strand of hair behind her ear, turns her head slightly to the side and back to the camera, shifts her weight hip to hip, playful bright smiles, blinks naturally. Camera locked static. Photorealistic, natural human motion, seamless loop, no camera movement.',
  clasico:
    'The woman laughs softly covering her mouth for a moment, looks over her shoulder toward the ambient light and back to the camera, gently crosses and uncrosses her arms, calm happy smiles, blinks naturally. Camera locked static. Photorealistic, natural human motion, seamless loop, no camera movement.',
  neon:
    'The woman bounces lightly on her feet, puts both hands in her jacket pockets, sways her shoulders to an imaginary beat, playful smirks and glances, blinks naturally. Camera locked static. Photorealistic, natural human motion, seamless loop, no camera movement.',
  lucy:
    'The woman poses confidently: puts her hand on her hip, then slides it down, tosses her hair back over her shoulder, glances down and back up at the camera, soft confident smiles, blinks naturally. Camera locked static. Photorealistic, natural human motion, seamless loop, no camera movement.',
};

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const zai = await ZAI.create();

// ---------- 1) bases de los atuendos nuevos ----------
const src64 = fs.readFileSync(REF).toString('base64');
for (const a of NUEVOS) {
  const out = `${BASES}/${a.id}.png`;
  if (fs.existsSync(out) && fs.statSync(out).size > 30000) {
    log(`skip base ${a.id}`);
    continue;
  }
  for (let i = 0; i < 5; i++) {
    try {
      const r = await zai.images.generations.edit({
        prompt: `${IDENTIDAD} ${a.ropa} ${ESCENA}`,
        images: [{ url: `data:image/png;base64,${src64}` }],
        size: '768x1344',
      });
      const b64 = r?.data?.[0]?.base64;
      if (!b64) throw new Error('sin base64');
      fs.writeFileSync(out, Buffer.from(b64, 'base64'));
      log(`base ${a.id} ok ${fs.statSync(out).size}`);
      break;
    } catch (e) {
      log(`base ${a.id} intento ${i + 1}: ${String(e.message ?? e).slice(0, 90)}`);
      await dormir(8000);
    }
  }
}

// ---------- 2) cola de videos (se puede desactivar con V7_SIN_VIDEOS=1) ----------
if (process.env.V7_SIN_VIDEOS === '1') {
  log('videos desactivados por V7_SIN_VIDEOS');
} else {
const COLA = [
  { id: 'deportivo', modo: 'idle', base: 'deportivo' },
  { id: 'deportivo', modo: 'habla', base: 'deportivo' },
  { id: 'gala', modo: 'idle', base: 'gala' },
  { id: 'gala', modo: 'habla', base: 'gala' },
  { id: 'denim', modo: 'idle-b', base: 'vaquera' },
  { id: 'clasico', modo: 'idle-b', base: 'campestre' },
  { id: 'neon', modo: 'idle-b', base: 'urbana' },
  { id: 'lucy', modo: 'idle-b', base: 'cuero' },
];

// tareas en vuelo persistidas: si el proceso muere, el próximo run retoma
// el polling en vez de crear otra tarea (no desperdicia cuota).
const TAREAS = '/home/z/my-project/scripts/tmp-v7/tareas.json';
const tareas = fs.existsSync(TAREAS)
  ? JSON.parse(fs.readFileSync(TAREAS, 'utf8'))
  : {};
const guardarTareas = () => fs.writeFileSync(TAREAS, JSON.stringify(tareas, null, 2));

for (const item of COLA) {
  const clave = `${item.id}-${item.modo}`;
  const outPath = `${OUT}/${clave}.mp4`;
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 200000) {
    log(`skip ${clave}`);
    continue;
  }
  let img;
  try {
    img = fs.readFileSync(`${BASES}/${item.base}.png`).toString('base64');
  } catch {
    log(`SIN BASE ${item.base} — ${clave} se omite`);
    continue;
  }
  const prompt =
    item.modo === 'habla' ? HABLA : item.modo === 'idle' ? IDLE : IDLE_B[item.id] ?? IDLE;

  let idTarea = tareas[clave] ?? null;
  if (idTarea) log(`retomando tarea ${clave}: ${idTarea}`);
  for (let i = 0; !idTarea && i < 40; i++) {
    try {
      const r = await zai.video.generations.create({
        prompt,
        image_url: `data:image/png;base64,${img}`,
        quality: 'quality',
        size: '720x1440',
        fps: 30,
        duration: 5,
      });
      idTarea = r.id;
      tareas[clave] = idTarea;
      guardarTareas();
      log(`tarea ${clave}: ${r.id}`);
    } catch (e) {
      const msg = String(e.message ?? e);
      log(`crear ${clave} intento ${i + 1}: ${msg.slice(0, 90)}`);
      await dormir(/429|Too many/i.test(msg) ? 75000 + Math.random() * 15000 : 8000);
    }
  }
  if (!idTarea) continue;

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
        log(`FAIL ${clave}`);
        break;
      }
    } catch (e) {
      log(`poll ${clave}: ${String(e.message ?? e).slice(0, 80)}`);
    }
  }
  if (!url) continue;
  try {
    const r = await fetch(url);
    const buf = Buffer.from(await r.arrayBuffer());
    fs.writeFileSync(outPath, buf);
    log(`descargado ${clave} ${buf.length}`);
  } catch (e) {
    log(`descarga ${clave}: ${e.message}`);
  }
}
} // fin else (cola de videos)

// ---------- 3) instalar videos + pósters + manifest ----------
// instala TODO video generado en /tmp (independiente de la cola de este run)
for (const f of fs.readdirSync(OUT)) {
  if (!/^.+-(idle|idle-b|habla)\.mp4$/.test(f)) continue;
  const src = `${OUT}/${f}`;
  const dst = `${PUB}/videos/${f}`;
  if (fs.statSync(src).size > 200000 && (!fs.existsSync(dst) || fs.statSync(dst).size !== fs.statSync(src).size)) {
    fs.copyFileSync(src, dst);
    log(`instalado ${f}`);
  }
}

// pósters de los atuendos nuevos (frame 0.6s del idle; si no hay video, la base)
for (const a of NUEVOS) {
  const poster = `${PUB}/posters/${a.id}.png`;
  if (fs.existsSync(poster)) continue;
  const idle = `${PUB}/videos/${a.id}-idle.mp4`;
  try {
    if (fs.existsSync(idle)) {
      execSync(`ffmpeg -y -v error -ss 0.6 -i "${idle}" -frames:v 1 "${poster}"`);
    } else {
      fs.copyFileSync(`${BASES}/${a.id}.png`, poster);
    }
    log(`poster ${a.id}`);
  } catch (e) {
    log(`poster ${a.id}: ${e.message}`);
  }
}

// manifest: qué videos existen por atuendo
const manifest = {};
for (const f of fs.readdirSync(`${PUB}/videos`)) {
  const m = f.match(/^(.+)-(idle|idle-b|habla)\.mp4$/);
  if (!m) continue;
  (manifest[m[1]] ??= []);
  if (!manifest[m[1]].includes(m[2])) manifest[m[1]].push(m[2]);
}
fs.writeFileSync(`${PUB}/videos/manifesto.json`, JSON.stringify(manifest, null, 2));
log(`manifest: ${JSON.stringify(manifest)}`);
log('FIN v7');
