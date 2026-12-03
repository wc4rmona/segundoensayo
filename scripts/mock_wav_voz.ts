// WAV de prueba para el mock de TTS en QA: ráfagas de tono con silencios
// entre ellas (imita el ritmo de una voz hablando) → base64 en un .txt
// para pegarlo en el mock de /api/natsuki/voice.
import fs from 'fs';

const RATE = 24000;

function bursta(ms: number, amp: number, hz: number): Buffer {
  const n = Math.floor((ms / 1000) * RATE);
  const pcm = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) {
    const env = Math.min(1, i / 300, (n - i) / 300); // sin clicks
    pcm.writeInt16LE(Math.round(amp * env * Math.sin((2 * Math.PI * hz * i) / RATE)), i * 2);
  }
  return pcm;
}

function silencio(ms: number): Buffer {
  return Buffer.alloc(Math.floor((ms / 1000) * RATE) * 2);
}

function armar(pcm: Buffer): Buffer {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

// patrón tipo frase: 5 ráfagas (palabras) con pausas (respiración)
const partes: Buffer[] = [];
const plan: Array<[number, number, number]> = [
  [260, 9000, 240], [180, 8500, 90], [340, 9500, 220], [150, 8800, 110],
  [300, 9200, 240], [200, 8600, 130], [240, 9000, 210],
];
for (const [ms, amp, hz] of plan) {
  partes.push(bursta(ms, amp, hz), silencio(70 + (ms % 3) * 30));
}
const wav = armar(Buffer.concat(partes));
fs.writeFileSync('/home/z/my-project/scripts/tmp-v8/mock_voz.b64', wav.toString('base64'));
console.log(`mock_voz.b64 listo: ${(wav.length / 1024).toFixed(1)}KB, ${plan.length} ráfagas`);
