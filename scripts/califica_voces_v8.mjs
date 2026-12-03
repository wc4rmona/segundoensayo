// NATSUKI v8 — prueba + calificación automática de voces TTS con español paisa.
// 1) Genera WAV por voz candidata (speed 1.0) — reutiliza los que ya existen.
// 2) ASR cada WAV y compara con el texto original (% de palabras reconocidas).
// 3) Fluidez: huecos de silencio ≥0.28 s por segundo (menor = más fluida).
// 4) Score = 0.65·match + 0.35·fluidez (si el ASR distingue, si no: fluidez).
// 5) A la ganadora la re-prueba a speed 1.15 y compara huecos/segundo.
// 6) Escribe scripts/tmp-v8/ganadora.json { voz, speed } — la ruta de voz la lee.
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';
import { execSync } from 'child_process';

const OUT = '/home/z/my-project/scripts/tmp-v8/voz';
const GANADORA = '/home/z/my-project/scripts/tmp-v8/ganadora.json';
fs.mkdirSync(OUT, { recursive: true });

const TEXTO =
  '¡Qué más pues, mi amor! Ay, qué nota verte otra vez por aquí, parce. ' +
  'Yo estoy parchando tranquila en el salón, pendiente de vos como siempre. ' +
  'Hágale pues: cuénteme qué hubo de nuevo. ¿Una vaca para el finde, sí o qué?';

const VOCES = ['tongtong', 'chuichui', 'douji', 'kazi', 'luodo', 'xiaochen'];

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const es429 = (m) => /429|Too many/i.test(m);
const normalizar = (t) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-zñ\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

const zai = await ZAI.create();

async function generar(voice, speed) {
  const f = `${OUT}/${voice}-${speed}.wav`;
  if (fs.existsSync(f) && fs.statSync(f).size > 50000) return f;
  for (let i = 0; i < 6; i++) {
    try {
      const r = await zai.audio.tts.create({
        input: TEXTO,
        voice,
        speed,
        response_format: 'wav',
        stream: false,
      });
      const buf = Buffer.from(new Uint8Array(await r.arrayBuffer()));
      if (buf.length < 5000) throw new Error('wav vacío');
      fs.writeFileSync(f, buf);
      return f;
    } catch (e) {
      console.log(`gen ${voice}@${speed} intento ${i + 1}: ${String(e.message ?? e).slice(0, 70)}`);
      await dormir(es429(String(e.message ?? e)) ? 50000 : 9000);
    }
  }
  return null;
}

async function asr(f) {
  const b64 = fs.readFileSync(f).toString('base64');
  for (let i = 0; i < 3; i++) {
    try {
      const r = await zai.audio.asr.create({ file_base64: b64 });
      return String(r.text ?? '');
    } catch (e) {
      const m = String(e.message ?? e);
      console.log(`asr ${f.split('/').pop()} intento ${i + 1}: ${m.slice(0, 70)}`);
      await dormir(es429(m) ? 50000 : 6000);
    }
  }
  return '';
}

function metricas(f) {
  const dur = Number(
    execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${f}"`)
      .toString()
      .trim()
  );
  const out = execSync(
    `ffmpeg -i "${f}" -af silencedetect=noise=-35dB:d=0.28 -f null - 2>&1 || true`
  ).toString();
  const huecos = (out.match(/silence_start/g) ?? []).length;
  const gapRate = huecos / Math.max(dur, 1);
  const cps = TEXTO.length / Math.max(dur, 1);
  return { dur, huecos, gapRate, cps };
}

function matchPct(transcripcion) {
  const orig = normalizar(TEXTO);
  const tran = new Set(normalizar(transcripcion));
  if (tran.size === 0) return 0;
  const ok = orig.filter((w) => tran.has(w)).length;
  return ok / orig.length;
}

// ---- 1) generar y calificar cada voz a speed 1.0 ----
const detalle = [];
for (const v of VOCES) {
  const f = await generar(v, 1.0);
  if (!f) {
    detalle.push({ voz: v, error: 'sin audio' });
    continue;
  }
  const m = metricas(f);
  const t = await asr(f);
  const match = matchPct(t);
  detalle.push({ voz: v, ...m, match, asr: t.slice(0, 120) });
  console.log(
    `${v.padEnd(9)} dur=${m.dur.toFixed(1)}s cps=${m.cps.toFixed(1)} huecos/s=${m.gapRate.toFixed(2)} match=${(match * 100).toFixed(0)}% asr="${t.slice(0, 60)}"`
  );
}

// ---- 2) score ----
const valido = detalle.filter((d) => !d.error);
const asrSirve = valido.some((d) => d.match > 0.15);
const puntuar = (d) =>
  asrSirve ? 0.65 * d.match + 0.35 * Math.max(0, 1 - d.gapRate * 1.8) : Math.max(0, 1 - d.gapRate * 1.8);
valido.forEach((d) => (d.score = puntuar(d)));
valido.sort((a, b) => b.score - a.score);
const mejor = valido[0];
if (!mejor) {
  console.log('NINGUNA voz disponible; no se escribe ganadora.json');
  process.exit(0);
}
console.log(`ganadora inicial: ${mejor.voz} (score ${mejor.score.toFixed(2)}, asrSirve=${asrSirve})`);

// ---- 3) re-prueba de la ganadora a 1.15 (más paísa: más rápida) ----
let speedFinal = 1.0;
const f15 = await generar(mejor.voz, 1.15);
if (f15) {
  const m15 = metricas(f15);
  const t15 = await asr(f15);
  const match15 = matchPct(t15);
  console.log(
    `${mejor.voz}@1.15 dur=${m15.dur.toFixed(1)}s huecos/s=${m15.gapRate.toFixed(2)} match=${(match15 * 100).toFixed(0)}%`
  );
  // si a 1.15 el ASR sigue reconociendo igual de bien y hay menos huecos por
  // segundo, se queda la rápida (más fluida para el oído paisa)
  if (match15 >= mejor.match - 0.08 && m15.gapRate <= mejor.gapRate * 1.05) speedFinal = 1.15;
}

fs.writeFileSync(
  GANADORA,
  JSON.stringify({ voz: mejor.voz, speed: speedFinal, asrSirve, detalle }, null, 2)
);
console.log(`ganadora.json: ${mejor.voz} @ ${speedFinal}`);
console.log('FIN califica voces');
