// Prueba qué modelos de chat responden AHORA (diagnóstico del 429).
import ZAI from 'z-ai-web-dev-sdk';

const MODELOS = [
  undefined, // el que usa el SDK por defecto
  'glm-4.5-air',
  'glm-4.6',
  'glm-4-flash',
  'glm-4-flash-250414',
  'glm-4.5-flash',
];

const zai = await ZAI.create();
console.log('=== prueba de modelos de chat ===');
for (const model of MODELOS) {
  const t0 = Date.now();
  try {
    const r = await zai.chat.completions.create({
      ...(model ? { model } : {}),
      messages: [{ role: 'user', content: 'Responde solo: listo' }],
      thinking: { type: 'disabled' },
    });
    const txt = r.choices?.[0]?.message?.content ?? '(sin contenido)';
    console.log(
      `OK  ${model ?? '(default)'}  ${(Date.now() - t0)}ms  -> ${String(txt).slice(0, 60).replace(/\n/g, ' ')}`
    );
  } catch (e) {
    console.log(`ERR ${model ?? '(default)'}  ${(Date.now() - t0)}ms  -> ${String(e.message ?? e).slice(0, 90)}`);
  }
}
