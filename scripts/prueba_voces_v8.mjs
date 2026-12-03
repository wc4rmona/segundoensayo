// NATSUKI v8 — prueba objetiva de voces TTS con español paisa.
// Métricas: duración, caracteres/segundo (ritmo), huecos de silencio internos
// (fluidez: menos y más cortos = mejor). Genera WAVs para ASR si hace falta.
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';
import { execSync } from 'child_process';

const OUT = '/home/z/my-project/scripts/tmp-v8/voz';
fs.mkdirSync(OUT, { recursive: true });

const TEXTO =
  '¡Qué más pues, mi amor! Ay, qué nota verte otra vez por aquí, parce. ' +
  'Yo estoy parchando tranquila en el salón, pendiente de vos como siempre. ' +
  'Hágale pues: cuénteme qué hubo de nuevo. ¿Una vaca para el finde, sí o qué?';

const VOCES = process.argv[2]
  ? [process.argv[2]]
  : ['tongtong', 'chuichui', 'douji', 'kazi', 'luodo', 'xiaochen', 'jam'];
const VELOCIDAD = Number(process.argv[3] ?? 1.0);

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const zai = await ZAI.create();

for (const v of VOCES) {
  const f = `${OUT}/${v}-${VELOCIDAD}.wav`;
  let ok = false;
  for (let i = 0; i < 8 && !ok; i++) {
    try {
      const r = await zai.audio.tts.create({
        input: TEXTO,
        voice: v,
        speed: VELOCIDAD,
        response_format: 'wav',
        stream: false,
      });
      const buf = Buffer.from(new Uint8Array(await r.arrayBuffer()));
      if (buf.length < 1000) throw new Error('wav vacío');
      fs.writeFileSync(f, buf);
      ok = true;
      const dur = Number(
        execSync(
          `ffprobe -v error -show_entries format=duration -of csv=p=0 "${f}"`
        ).toString().trim()
      );
      const sil = execSync(
        `ffmpeg -i "${f}" -af silencedetect=noise=-35dB:d=0.28 -f null - 2>&1 | grep -c silence_start || true`
      ).toString().trim();
      const silTotal = execSync(
        `ffmpeg -i "${f}" -af silencedetect=noise=-35dB:d=0.28 -f null - 2>&1 | grep -oP 'silence_duration: \\K[0-9.]+' | awk '{s+=$1} END {printf "%.1f", s}'`
      ).toString().trim();
      const cps = (TEXTO.length / dur).toFixed(1);
      console.log(
        `${v.padEnd(9)} sp=${VELOCIDAD} dur=${dur.toFixed(1)}s cps=${cps} huecos=${sil} silencio=${Number(silTotal || 0).toFixed(1)}s size=${(buf.length / 1024).toFixed(0)}KB`
      );
    } catch (e) {
      console.log(`${v} intento ${i + 1} FAIL: ${String(e.message ?? e).slice(0, 80)}`);
      await dormir(/429/.test(String(e.message ?? e)) ? 50000 : 9000);
    }
  }
}
console.log('TEXTO_BASE:', TEXTO);
console.log('FIN prueba voces');
