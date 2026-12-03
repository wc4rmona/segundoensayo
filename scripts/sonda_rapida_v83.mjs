// Sonda rápida v83: TTS + imagen, escribe en carpetas que sí existen
import fs from 'node:fs';
import path from 'node:path';
import ZAI from 'z-ai-web-dev-sdk';

const dir = path.join(process.cwd(), 'scripts', 'tmp-v83');
fs.mkdirSync(dir, { recursive: true });

const zai = await ZAI.create();

// 1) TTS
try {
  const t0 = Date.now();
  const r = await zai.audio.tts.create({
    input: 'Hola mi amor, qué más, la señal volvió y estoyContenta.',
    voice: 'tongtong',
    speed: 1.12,
    response_format: 'wav',
    stream: false,
  });
  const buf = Buffer.from(new Uint8Array(await r.arrayBuffer()));
  const p = path.join(dir, 'tts-probe.wav');
  fs.writeFileSync(p, buf);
  console.log(`TTS OK en ${Date.now() - t0}ms — ${buf.length} bytes -> ${p}`);
} catch (e) {
  console.log('TTS FALLO:', String(e.message).slice(0, 200));
}

// 2) Imagen (generación pequeña)
try {
  const t0 = Date.now();
  const r = await zai.images.generations.create({
    prompt: 'mini test, cuadrado azul',
    size: '1024x1024',
  });
  const b64 = r.data?.[0]?.b64_json || r.data?.[0]?.url || '';
  const len = typeof b64 === 'string' ? b64.length : 0;
  console.log(`IMAGEN OK en ${Date.now() - t0}ms — payload ${len} chars (${len ? 'HAY DATOS' : 'VACIO'})`);
} catch (e) {
  console.log('IMAGEN FALLO:', String(e.message).slice(0, 200));
}
