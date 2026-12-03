// Sonda: intenta el chat cada 90 s; si sale del 429, genera una voz de
// prueba para ver si el TTS también volvió. Resultados a scripts/sonda.log
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';

const log = (m) => {
  const t = new Date().toLocaleTimeString('es-CO');
  fs.appendFileSync('/home/z/my-project/scripts/sonda.log', `[${t}] ${m}\n`);
  console.log(`[${t}] ${m}`);
};

fs.writeFileSync('/home/z/my-project/scripts/sonda.log', '');
const zai = await ZAI.create();
for (let i = 0; i < 40; i++) {
  try {
    const t0 = Date.now();
    await zai.chat.completions.create({
      messages: [{ role: 'user', content: 'di listo' }],
      thinking: { type: 'disabled' },
    });
    log(`CHAT OK en ${Date.now() - t0}ms — el API recuperó`);
    try {
      const r = await zai.audio.tts.create({
        input: 'Hola mi amor, la señal volvió.',
        voice: 'tongtong',
        speed: 1.12,
        response_format: 'wav',
        stream: false,
      });
      const buf = Buffer.from(new Uint8Array(await r.arrayBuffer()));
      fs.writeFileSync('/home/z/my-project/scripts/tmp-voz/probe-recuperado.wav', buf);
      log(`TTS OK (${buf.length} bytes)`);
    } catch (e) {
      log(`TTS sigue mal: ${String(e.message).slice(0, 60)}`);
    }
    process.exit(0);
  } catch (e) {
    log(`intento ${i + 1}: 429 u otro error — sigue esperando`);
    await new Promise((r) => setTimeout(r, 90000));
  }
}
log('se acabaron los intentos');
