// POST /api/natsuki/voice — LA VOZ DE NATSUKI (v10: NEURAL REAL).
// Edge TTS de Microsoft (el motor de lectura de Edge, gratis y server-side):
// voces NEURONALES femeninas con prosodia humana — nada de robot, nada de voz
// de hombre. Orden de preferencia:
//   1. es-CO-SalomeNeural  (colombiana, cálida — el acento de Medellín)
//   2. es-MX-DaliaNeural   (latina dulce, respaldo)
//   3. es-ES-ElviraNeural  (española, respaldo final)
// Devuelve audio MP3 en base64. El cliente reproduce el archivo con el MIME
// correcto y mantiene un fallback a las voces femeninas del navegador.
// El MP3 no genera por sí solo sincronización fonética en los videos existentes.

import { NextRequest, NextResponse } from 'next/server';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export const runtime = 'nodejs';
export const maxDuration = 60;

const VOCES = ['es-CO-SalomeNeural', 'es-MX-DaliaNeural', 'es-ES-ElviraNeural'];
const MAX = 3000; // evita dividir una respuesta normal y crear pausas entre archivos

// XML-escape: la voz puede citar texto con <, &, comillas — el SSML se rompe.
function escXml(t: string): string {
  return t
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function trozos(texto: string): string[] {
  const limpio = texto
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/[*_#`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!limpio) return [];
  if (limpio.length <= MAX) return [limpio];
  const partes: string[] = [];
  const frases = limpio.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) ?? [limpio];
  let cur = '';
  for (const f of frases) {
    if ((cur + f).length <= MAX) {
      cur += f;
    } else {
      if (cur.trim()) partes.push(cur.trim());
      cur = f.length > MAX ? f.slice(0, MAX) : f;
    }
  }
  if (cur.trim()) partes.push(cur.trim());
  return partes.slice(0, 4);
}

const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));


async function sintetizaElevenLabs(input: string): Promise<{ mp3: Buffer; voz: string } | null> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = process.env.ELEVENLABS_VOICE_ID;
  if (!apiKey || !voiceId) return null;

  const model = process.env.ELEVENLABS_MODEL_ID ?? 'eleven_flash_v2_5';
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text: input,
        model_id: model,
        voice_settings: {
          stability: 0.42,
          similarity_boost: 0.78,
          style: 0.28,
          use_speaker_boost: true,
        },
      }),
      signal: AbortSignal.timeout(25000),
    }
  );
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(`ElevenLabs ${response.status}: ${detail}`);
  }
  const mp3 = Buffer.from(await response.arrayBuffer());
  if (mp3.length < 800) throw new Error('ElevenLabs devolvió audio vacío');
  return { mp3, voz: `elevenlabs:${model}` };
}

// Sintetiza un trozo probando las voces en orden (con 1 reintento corto).
async function sintetiza(input: string): Promise<{ mp3: Buffer; voz: string } | null> {
  const limpio = escXml(input);
  for (let i = 0; i < VOCES.length; i++) {
    for (let intento = 0; intento < 2; intento++) {
      try {
        const tts = new MsEdgeTTS();
        await tts.setMetadata(VOCES[i], OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
        const legible = tts.toStream(limpio);
        const partes: Buffer[] = [];
        for await (const c of legible.audioStream) partes.push(Buffer.from(c));
        const mp3 = Buffer.concat(partes);
        if (mp3.length > 800) return { mp3, voz: VOCES[i] };
        throw new Error('audio vacío');
      } catch (e) {
        const msg = String(e instanceof Error ? e.message : e);
        // voz caída o red mala: pasa a la siguiente; pico de red: reintenta
        if (intento === 0 && /timeout|fetch|ECONN|closed/i.test(msg)) {
          await dormir(700 + Math.random() * 500);
          continue;
        }
        break;
      }
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { texto?: unknown };
    const texto = typeof body.texto === 'string' ? body.texto : '';
    if (!texto.trim()) {
      return NextResponse.json({ error: 'sin texto' }, { status: 400 });
    }
    if (texto.length > 3400) {
      return NextResponse.json(
        { error: 'texto demasiado largo para sintetizar en una sola respuesta' },
        { status: 413 }
      );
    }

    const partes = trozos(texto);
    if (partes.length === 0) return NextResponse.json({ chunks: [], duracion: 0 });

    const chunks: string[] = [];
    let vozUsada = '';
    for (const p of partes) {
      let r: { mp3: Buffer; voz: string } | null = null;
      try {
        r = await sintetizaElevenLabs(p);
      } catch (error) {
        console.error('[natsuki/voice] ElevenLabs fallback:', error instanceof Error ? error.message : error);
      }
      if (!r) r = await sintetiza(p);
      if (!r) {
        // Edge sin red ahora mismo: el navegador de Wil toma la palabra
        // (voz femenina es-* de su PC) — mejor que colgar la conversación.
        return NextResponse.json({ chunks: [], usarNavegador: true, voz: 'navegador' });
      }
      chunks.push(r.mp3.toString('base64'));
      vozUsada = r.voz;
    }

    // duración estimada (24kHz 96kbps ≈ 12 KB/s de mp3)
    const bytes = chunks.reduce((a, c) => a + (c.length * 3) / 4, 0);
    const duracion = bytes / 12000 + 0.35;

    return NextResponse.json({
      chunks,
      duracion: Number(duracion.toFixed(2)),
      voz: vozUsada,
      formato: 'mp3',
    });
  } catch (err) {
    console.error('[natsuki/voice]', err instanceof Error ? err.message : err);
    return NextResponse.json({ chunks: [], usarNavegador: true, voz: 'navegador' });
  }
}
