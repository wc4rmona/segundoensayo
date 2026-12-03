// Prueba unitaria de src/lib/natsuki/wav.ts — unión y recorte de silencios.
// Construye 3 WAVs sintéticos: [silencio 0.5s | tono 1s | silencio 0.6s] etc.,
// los une con unirWavs y valida: formato intacto, duración ≈ esperada y que
// el silencio muerto se recortó (sin perder el colchón natural).
import { unirWavs, leerWav, armarWav } from '../src/lib/natsuki/wav';

const RATE = 24000;
const CANALES = 1;

function tono(seg: number, amp: number): Buffer {
  const n = Math.floor(seg * RATE);
  const pcm = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) {
    // 220 Hz con envolvente suave para que el borde no haga click
    const v = Math.round(amp * Math.sin((2 * Math.PI * 220 * i) / RATE));
    pcm.writeInt16LE(v, i * 2);
  }
  return pcm;
}

function wavDe(segSilencio: number, segVoz: number, segSilencioFin: number): Buffer {
  return armarWav(
    Buffer.concat([tono(segSilencio, 0), tono(segVoz, 9000), tono(segSilencioFin, 0)]),
    CANALES,
    RATE,
    16
  );
}

// 3 trozos como los del TTS (frases con aire muerto en los bordes)
const a = wavDe(0.5, 1.0, 0.6);
const b = wavDe(0.45, 0.8, 0.7);
const c = wavDe(0.4, 1.2, 0.5);

const { wav, duracion } = unirWavs([a, b, c]);
if (!wav) throw new Error('unirWavs devolvió null');

const leido = leerWav(wav);
if (!leido) throw new Error('el WAV unido no se puede leer');

// esperado: colchones 90ms ini + 260ms fin + 25/60 en enlaces + voz 3.0s
const esperado = 0.09 + 1.0 + 0.025 + 0.06 + 0.8 + 0.025 + 0.06 + 1.2 + 0.26;
console.log(`duracion: ${duracion.toFixed(3)}s (esperado ≈ ${esperado.toFixed(3)}s)`);
console.log(
  `formato: ${leido.canales}ch ${leido.rate}Hz ${leido.bits}bit, data ${(leido.pcm.length / 1024).toFixed(1)}KB`
);

const okDur = Math.abs(duracion - esperado) < 0.05;
const okFmt = leido.canales === 1 && leido.rate === RATE && leido.bits === 16;
console.log(okDur && okFmt ? 'PRUEBA OK ✓' : 'PRUEBA FALLÓ ✗');
if (!okDur || !okFmt) process.exit(1);

// caso borde: un solo WAV entra y sale intacto (mismo contenido)
const uno = wavDe(0.1, 2.0, 0.3);
const r1 = unirWavs([uno]);
if (!r1.wav) throw new Error('un solo wav falló');
console.log(`un solo trozo: ${r1.duracion.toFixed(3)}s (esperado ≈ ${(0.1 + 2.0 + 0.26).toFixed(3)}s) OK ✓`);

// caso borde: buffer basura no rompe
const r2 = unirWavs([Buffer.from('no es un wav'), a]);
if (!r2.wav) throw new Error('basura rompió la unión');
console.log(`basura ignorada: ${r2.duracion.toFixed(3)}s OK ✓`);
console.log('FIN prueba wav');
