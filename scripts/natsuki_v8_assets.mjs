// NATSUKI v8 — cuerpo nuevo (caderas y piernas como el retrato, cuerpo completo
// con pies) IGUAL en los 6 atuendos + videos idle/habla por atuendo.
// Pipeline reanudable: salta lo que ya existe y persiste tareas de video.
//   Fase 1: ancla = clasico (zoom-out del retrato, cuerpo completo con pies)
//   Fase 2: 5 bases derivadas de ESA ancla (misma identidad y MISMO cuerpo)
//   Fase 3: cola de 12 videos (idle + habla x 6) -> instala pósters + manifest
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';
import { execSync } from 'child_process';

const PUB = '/home/z/my-project/public/natsuki';
const TMP = '/home/z/my-project/scripts/tmp-v8';
const BASES = `${TMP}/bases`;
const OUT = `${TMP}/videos`;
const REF = '/home/z/my-project/upload/Retrato cinematográfico junto a la valla de madera.png';
fs.mkdirSync(BASES, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

// Identidad + CUERPO (la clave de v8: caderas y piernas como la foto, nunca flaca)
const IDENTIDAD =
  'Keep the EXACT same woman from the photo: same face, same golden blonde bob hair with bangs swept over one shoulder, bright blue eyes, fair skin, soft natural makeup, delicate necklace and small hoop earrings, sweet confident expression. ' +
  'Keep her EXACT same voluptuous hourglass body from the photo: WIDE hips, THICK full thighs, curvy bottom, large bust, narrow waist, soft arms. Do NOT slim her down, do NOT make her thinner, do NOT change her proportions.';
const ESCENA =
  'She stands facing the camera in the center, weight on one hip, warm smile. Full body shot: camera pulled back, ENTIRE BODY visible from head to feet, both feet fully in frame standing on the dark floor. Setting: elegant dark gothic lounge with deep violet ambient lighting, purple neon arches, candles, velvet sofas. Photorealistic, cinematic lighting, ultra realistic, 8k detail.';

const OUTFITS = [
  {
    id: 'clasico',
    ropa: 'She wears the SAME outfit as the photo: white button-up shirt with sleeves rolled up under a fitted blue denim vest with gold buttons, tight blue denim mini skirt, brown leather belt with ornate gold oval buckle, black chain shoulder bag.',
  },
  {
    id: 'denim',
    ropa: 'She wears: black fitted bodysuit top under a cropped blue denim vest, tight blue denim mini skirt, brown belt with gold oval buckle, sheer black tights and camel slouchy western boots, small black chain bag.',
  },
  {
    id: 'neon',
    ropa: 'She wears: black bomber jacket with neon yellow stripe details worn open, black crop top, high-waisted black shorts, chunky black platform boots with red leg strap, small crossbody bag.',
  },
  {
    id: 'lucy',
    ropa: 'She wears: glossy black latex catsuit hugging her curves, detachable long white sleeves, red gem choker at her throat, barefoot-look heeled sandals.',
  },
  {
    id: 'deportivo',
    ropa: 'She wears: fitted white athletic crop top with subtle black stripes, high-waisted black sport shorts, open coral-pink zip-up track jacket, white sporty sneakers with pink accents and white mid-calf socks.',
  },
  {
    id: 'gala',
    ropa: 'She wears: elegant long emerald green satin evening dress with a leg slit and thin straps that hugs her curves, delicate gold earrings, thin gold bracelet and nude heels.',
  },
];

const IDLE =
  'The woman stands in place, breathing softly, blinking naturally, subtle weight shift hip to hip on her curvy body, shoulders relaxed, hair swaying gently, sweet calm smile, eyes looking at the camera. Camera locked static, full body visible head to feet. Photorealistic, natural human motion, seamless loop, no camera movement.';
const HABLA =
  'The woman talks to the camera with lively natural lip movements as if speaking Spanish, blinks, tilts her head slightly, small friendly hand gestures while she speaks, warm expressions, her curvy body sways gently. Camera locked static, full body visible head to feet. Photorealistic, natural human motion, no camera movement.';

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
// log con escritura directa al archivo: visible al instante aunque el stdout
// de bun vaya bufferizado en segundo plano
const LOGF = `${TMP}/progreso.txt`;
const log = (...a) => {
  const linea = `[${new Date().toISOString().slice(11, 19)}] ${a.join(' ')}`;
  console.log(linea);
  try {
    fs.appendFileSync(LOGF, `${linea}\n`);
  } catch {}
};
const solo429 = (m) => /429|Too many/i.test(m);

const zai = await ZAI.create();
const src64 = fs.readFileSync(REF).toString('base64');

// ---------- Fase 1+2: ancla (clasico) y bases derivadas ----------
const PEDIDO = [
  { id: 'clasico', desde: 'ref' }, // ancla: sale directo del retrato
  ...OUTFITS.filter((o) => o.id !== 'clasico').map((o) => ({ id: o.id, desde: 'clasico' })),
];

for (const p of PEDIDO) {
  const out = `${BASES}/${p.id}.png`;
  if (fs.existsSync(out) && fs.statSync(out).size > 30000) {
    log(`skip base ${p.id}`);
    continue;
  }
  let img64 = src64;
  if (p.desde !== 'ref') {
    // SIEMPRE deriva de la ancla clasico -> mismo cuerpo garantizado
    img64 = fs.readFileSync(`${BASES}/clasico.png`).toString('base64');
  }
  const ropa = OUTFITS.find((o) => o.id === p.id).ropa;
  // reintenta hasta 60 veces (la ventana de cuota se abre en minutos); sin
  // abandonar la base: sin ella no hay video de ese atuendo
  for (let i = 0; i < 60; i++) {
    try {
      const r = await zai.images.generations.edit({
        prompt: `${IDENTIDAD} ${ropa} ${ESCENA}`,
        images: [{ url: `data:image/png;base64,${img64}` }],
        size: '768x1344',
      });
      const b64 = r?.data?.[0]?.base64;
      if (!b64) throw new Error('sin base64');
      fs.writeFileSync(out, Buffer.from(b64, 'base64'));
      log(`base ${p.id} ok ${(fs.statSync(out).size / 1024).toFixed(0)}KB`);
      break;
    } catch (e) {
      const msg = String(e.message ?? e);
      log(`base ${p.id} intento ${i + 1}: ${msg.slice(0, 90)}`);
      await dormir(solo429(msg) ? 50000 + Math.random() * 15000 : 12000);
    }
  }
}

// ---------- Fase 3: cola de videos ----------
const COLA = [];
for (const o of OUTFITS) {
  COLA.push({ id: o.id, modo: 'idle' });
  COLA.push({ id: o.id, modo: 'habla' });
}

const TAREAS = `${TMP}/tareas.json`;
const tareas = fs.existsSync(TAREAS) ? JSON.parse(fs.readFileSync(TAREAS, 'utf8')) : {};
const guardarTareas = () => fs.writeFileSync(TAREAS, JSON.stringify(tareas, null, 2));

for (const item of COLA) {
  const clave = `${item.id}-${item.modo}`;
  const outPath = `${OUT}/${clave}.mp4`;
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 200000) {
    log(`skip ${clave}`);
    continue;
  }
  const baseFile = `${BASES}/${item.id}.png`;
  if (!fs.existsSync(baseFile) || fs.statSync(baseFile).size < 30000) {
    log(`SIN BASE ${item.id} — ${clave} se omite`);
    continue;
  }
  const img = fs.readFileSync(baseFile).toString('base64');
  const prompt = item.modo === 'habla' ? HABLA : IDLE;

  let idTarea = tareas[clave] ?? null;
  if (idTarea) log(`retomando tarea ${clave}: ${idTarea}`);
  for (let i = 0; !idTarea && i < 60; i++) {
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
      await dormir(solo429(msg) ? 75000 + Math.random() * 20000 : 9000);
    }
  }
  if (!idTarea) continue;

  let url = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 11 * 60 * 1000) {
    await dormir(6000);
    try {
      const st = await zai.async.result.query(idTarea);
      if (st.task_status === 'SUCCESS') {
        url = st.video_result?.[0]?.url ?? st.video_url ?? st.url ?? st.video;
        break;
      }
      if (st.task_status === 'FAIL') {
        log(`FAIL ${clave}`);
        delete tareas[clave];
        guardarTareas();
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
    log(`descargado ${clave} ${(buf.length / 1e6).toFixed(1)}MB`);
  } catch (e) {
    log(`descarga ${clave}: ${e.message}`);
  }
}

// ---------- Fase 4: instalar videos + pósters + manifest ----------
for (const f of fs.readdirSync(OUT)) {
  if (!/^.+-(idle|habla)\.mp4$/.test(f)) continue;
  const src = `${OUT}/${f}`;
  const dst = `${PUB}/videos/${f}`;
  if (fs.statSync(src).size > 200000 && (!fs.existsSync(dst) || fs.statSync(dst).size !== fs.statSync(src).size)) {
    fs.copyFileSync(src, dst);
    log(`instalado ${f}`);
  }
}

// pósters nuevos SIEMPRE desde el idle nuevo (o la base si falta el video)
for (const o of OUTFITS) {
  const poster = `${PUB}/posters/${o.id}.png`;
  const idle = `${PUB}/videos/${o.id}-idle.mp4`;
  try {
    if (fs.existsSync(idle) && fs.statSync(idle).size > 200000) {
      execSync(`ffmpeg -y -v error -ss 0.6 -i "${idle}" -frames:v 1 "${poster}"`);
    } else if (fs.existsSync(`${BASES}/${o.id}.png`)) {
      fs.copyFileSync(`${BASES}/${o.id}.png`, poster);
    }
    log(`poster ${o.id}`);
  } catch (e) {
    log(`poster ${o.id}: ${e.message}`);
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
log('FIN v8');
