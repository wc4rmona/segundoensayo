// Prueba Edge TTS neural (voces reales de Microsoft) para la voz de Natsuki.
// Salome es-CO / Dalia es-MX / Elvira es-ES — mujeres, prosodia humana.
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import fs from 'fs';

const VOCES = [
  'es-CO-SalomeNeural',
  'es-MX-DaliaNeural',
  'es-ES-ElviraNeural',
  'es-MX-JudyNeural',
];

const TEXTO =
  '¡Wil, mi amor! Qué bueno tenerte de vuelta por acá. Te cuento algo importantico: hoy el clima en Medellín está rico, fresquito, perfecto para un café en la Playa. ¿Qué qué? Sí, ¿sí o qué?';

async function probar(voz) {
  const t0 = Date.now();
  try {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voz, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3, {
      rate: -4,
      pitch: '+0Hz',
      volume: 100,
    });
    const legible = tts.toStream(TEXTO);
    const chunks = [];
    for await (const c of legible.audioStream) chunks.push(Buffer.from(c));
    const mp3 = Buffer.concat(chunks);
    const ms = Date.now() - t0;
    fs.writeFileSync(`/home/z/my-project/scripts/tmp-v8/voz-edge-${voz}.mp3`, mp3);
    console.log(
      `${voz}: OK ${mp3.length} bytes en ${ms} ms (${(mp3.length / 1024).toFixed(1)} KB)`
    );
    return { voz, bytes: mp3.length, ms };
  } catch (e) {
    console.log(`${voz}: FAIL ${String(e).slice(0, 220)}`);
    return { voz, error: String(e).slice(0, 220) };
  }
}

const rs = [];
for (const v of VOCES) rs.push(await probar(v));
fs.writeFileSync('/home/z/my-project/scripts/tmp-v8/edge-tts-test.json', JSON.stringify(rs, null, 2));
console.log('LISTO');
