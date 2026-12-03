// Unión de WAVs para la voz de Natsuki — FLUIDEZ.
// El TTS entrega trozos; aquí se recorta el silencio muerto de sus bordes y
// se concatenan los PCM en UN solo WAV continuo: un único <audio> sin huecos
// entre frases (adiós al habla pausada) y lip-sync conectado una sola vez.

export type WavPCM = {
  canales: number;
  rate: number;
  bits: number;
  pcm: Buffer; // solo el chunk de datos
};

// Lee un WAV (PCM 16-bit little-endian) y separa cabecera de datos.
export function leerWav(buf: Buffer): WavPCM | null {
  try {
    if (
      buf.length < 44 ||
      buf.toString('ascii', 0, 4) !== 'RIFF' ||
      buf.toString('ascii', 8, 12) !== 'WAVE'
    ) {
      return null;
    }
    let off = 12;
    let canales = 0;
    let rate = 0;
    let bits = 0;
    let pcm: Buffer | null = null;
    while (off + 8 <= buf.length) {
      const id = buf.toString('ascii', off, off + 4);
      const size = buf.readUInt32LE(off + 4);
      const cuerpo = buf.subarray(off + 8, Math.min(off + 8 + size, buf.length));
      if (id === 'fmt ' && cuerpo.length >= 16) {
        canales = cuerpo.readUInt16LE(2);
        rate = cuerpo.readUInt32LE(4);
        bits = cuerpo.readUInt16LE(14);
      } else if (id === 'data') {
        pcm = Buffer.from(cuerpo); // copia propia para poder recortar seguro
      }
      off += 8 + size + (size % 2); // los chunks van alineados a palabra
    }
    if (!pcm || !canales || !rate || bits !== 16) return null;
    return { canales, rate, bits, pcm };
  } catch {
    return null;
  }
}

// Recorta silencio muerto (umbral ≈ -34 dB) dejando un colchón para que las
// palabras no se sientan cortadas.
export function recortarSilencio(
  pcm: Buffer,
  canales: number,
  msInicial: number,
  msFinal: number,
  rate: number
): Buffer {
  const paso = canales * 2; // bytes por frame (16-bit × canales)
  const nFrames = Math.floor(pcm.length / paso);
  if (nFrames < 8) return pcm;
  const UMBRAL = 640; // ≈ 640/32767 ≈ 2% de amplitud
  const vivos: boolean[] = new Array(nFrames);
  for (let f = 0; f < nFrames; f++) {
    const base = f * paso;
    let max = 0;
    for (let c = 0; c < canales; c++) {
      const v = Math.abs(pcm.readInt16LE(base + c * 2));
      if (v > max) max = v;
    }
    vivos[f] = max > UMBRAL;
  }
  let ini = 0;
  while (ini < nFrames - 1 && !vivos[ini]) ini++;
  let fin = nFrames - 1;
  while (fin > ini && !vivos[fin]) fin--;
  const colchonIni = Math.min(ini, Math.round((msInicial / 1000) * rate));
  const colchonFin = Math.min(nFrames - 1 - fin, Math.round((msFinal / 1000) * rate));
  const desde = Math.max(0, ini - colchonIni) * paso;
  const hasta = Math.min(nFrames, fin + 1 + colchonFin) * paso;
  return pcm.subarray(desde, hasta);
}

// Construye un WAV PCM16 válido desde PCM crudo.
export function armarWav(pcm: Buffer, canales: number, rate: number, bits: number): Buffer {
  const byteRate = (rate * canales * bits) / 8;
  const align = (canales * bits) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(canales, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(align, 32);
  header.writeUInt16LE(bits, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

// Une varios WAV del mismo formato en UNO continuo: recorta el silencio de los
// bordes (el inicial del primer trozo y el final del último, más holgados) y
// casi nada entre trozos, para que la frase fluya sin pausas artificiales.
// Devuelve también la duración total en segundos (para los labios).
export function unirWavs(buffers: Buffer[]): { wav: Buffer | null; duracion: number } {
  const partes: WavPCM[] = [];
  for (const b of buffers) {
    const w = leerWav(b);
    if (w) partes.push(w);
  }
  if (partes.length === 0) return { wav: null, duracion: 0 };
  const { canales, rate, bits } = partes[0];
  const mismos = partes.every((p) => p.canales === canales && p.rate === rate && p.bits === bits);
  if (!mismos) {
    // formatos distintos (no debería pasar): entrega el primero intacto
    const p0 = partes[0];
    return {
      wav: armarWav(p0.pcm, canales, rate, bits),
      duracion: p0.pcm.length / ((canales * bits) / 8) / rate,
    };
  }
  const pedazos = partes.map((p, i) =>
    recortarSilencio(
      p.pcm,
      canales,
      i === 0 ? 90 : 25, // el arranque conserva su aire natural
      i === partes.length - 1 ? 260 : 60, // el final respira, los enlaces no
      rate
    )
  );
  const pcm = Buffer.concat(pedazos);
  const duracion = pcm.length / ((canales * bits) / 8) / rate;
  return { wav: armarWav(pcm, canales, rate, bits), duracion };
}
