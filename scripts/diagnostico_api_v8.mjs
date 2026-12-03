// Diagnóstico: ¿qué pools de la API están en 429?
import ZAI from 'z-ai-web-dev-sdk';

const intenta = async (nombre, fn) => {
  try {
    const r = await fn();
    console.log(`${nombre}: OK ${String(r).slice(0, 60).replace(/\n/g, ' ')}`);
    return true;
  } catch (e) {
    console.log(`${nombre}: FAIL ${String(e.message ?? e).slice(0, 90)}`);
    return false;
  }
};

const zai = await ZAI.create();

await intenta('LLM   ', async () => {
  const r = await zai.chat.completions.create({
    messages: [{ role: 'user', content: 'Di solo: hola' }],
    max_tokens: 10,
  });
  return r.choices?.[0]?.message?.content;
});

await intenta('IMGGEN', async () => {
  const r = await zai.images.generations.create({
    prompt: 'a red apple on a table, simple photo',
    size: '512x512',
  });
  return r?.data?.[0]?.base64 ? `base64 ${(r.data[0].base64.length / 1024).toFixed(0)}KB` : 'sin datos';
});

await intenta('TTS   ', async () => {
  const r = await zai.audio.tts.create({
    input: 'hola',
    voice: 'tongtong',
    speed: 1.0,
    response_format: 'wav',
    stream: false,
  });
  const buf = Buffer.from(new Uint8Array(await r.arrayBuffer()));
  return `wav ${(buf.length / 1024).toFixed(0)}KB`;
});
console.log('FIN diagnostico');
