// Prueba si el TTS responde ahora y qué voces existen.
import ZAI from 'z-ai-web-dev-sdk';

const zai = await ZAI.create();
const VOCES = ['tongtong', 'tara', 'alicia', 'sophia', 'luna', 'camila', 'luciana', 'isabella', 'sofia', 'jenny', 'nova'];
console.log('=== prueba de TTS (texto español corto) ===');
for (const v of VOCES) {
  const t0 = Date.now();
  try {
    const r = await zai.audio.tts.create({
      input: 'Hola, quiero oír esta voz en español.',
      voice: v,
      speed: 1.1,
      response_format: 'wav',
      stream: false,
    });
    const buf = Buffer.from(new Uint8Array(await r.arrayBuffer()));
    console.log(`OK  ${v}  ${(Date.now() - t0)}ms  ${buf.length} bytes`);
    const fs = await import('fs');
    fs.writeFileSync(`/home/z/my-project/scripts/tmp-voz/${v}.wav`, buf);
  } catch (e) {
    console.log(`ERR ${v}  ${(Date.now() - t0)}ms  -> ${String(e.message ?? e).slice(0, 100)}`);
  }
}
