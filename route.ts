// POST /api/natsuki/chat — el cerebro de Natsuki.
// Body: { mensaje: string | null (null = saludo de bienvenida), historial, memoria, contexto }
// Responde: { reply, mood, memoria } (memoria ya aplicada server-side, el cliente la guarda).
//
// RESILIENCIA (v8.2): cuando el API está saturado (429 global) NO se cuelga
// 55 segundos ni devuelve un error que Wil vea como "no me llegó tu mensaje":
// 1) reintenta RÁPIDO (pestañeo, no eternidad) y
// 2) si la señal sigue mala, responde con su tono paisa de forma honesta
//    (modo degradado, src/lib/natsuki/emergencia.ts) — siempre HTTP 200 con
//    una respuesta válida y degradada: true.

import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';
import {
  type NatsukiContext,
  type ChatMsg,
  buildSystemPrompt,
  parseNatsukiReply,
  applyMemoria,
  resolverContexto,
} from '@/lib/natsuki/persona';
import { saludoEmergencia, respuestaEmergencia } from '@/lib/natsuki/emergencia';

export const maxDuration = 30;

const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Reintentos CORTOS con jitter: si es un pico pasajero de cuota, recupera;
// si es saturación larga, entrega el modo degradado sin hacer esperar a Wil.
async function chatConReintento(zai: Awaited<ReturnType<typeof ZAI.create>>, params: {
  model?: string;
  messages: { role: string; content: string }[];
  thinking: { type: 'enabled' | 'disabled' };
}) {
  let ultimo: unknown = null;
  const esperas = [0, 2200, 3800, 5500];
  for (let i = 0; i < esperas.length; i++) {
    if (esperas[i] > 0) await dormir(esperas[i] + Math.random() * 700);
    try {
      return await zai.chat.completions.create({
        ...params,
        messages: params.messages as never,
      });
    } catch (e) {
      ultimo = e;
      const msg = String(e instanceof Error ? e.message : e);
      if (!/429|Too many|5\d\d|fetch failed|timeout/i.test(msg)) throw e;
    }
  }
  throw ultimo;
}

type Body = {
  mensaje: string | null;
  saludo?: boolean;
  historial?: ChatMsg[];
  memoria?: string[];
  contexto?: {
    hora?: string;
    lugar?: string;
    lat?: number;
    lon?: number;
    fuente?: 'gps' | 'zona';
    tz?: string;
  };
};

// Heurística: ¿la pregunta merece razonar antes de contestar? (cálculos,
// análisis, comparaciones, multi-parte, temática). Para eso se activa el
// pensamiento del modelo; la charla corta queda rápida sin thinking.
const RE_COMPLEJA =
  /(por qu[eé]|c[oó]mo|hago|explica|expl[ií]came|analiza|anal[íí]za|calcula|cu[áa]nto|cu[áa]ntos|cu[áa]ntas|compara|diferencia|opin|piensas|crees que|recomienda|resuelve|si invierto|qué pasa si|ventaja|desventaja|mejor opci[oó]n|resumen|res[uú]me|traduce|paso a paso|estrategia|plan)/i;

function esCompleja(msg: string): boolean {
  const t = msg.trim();
  if (t.length > 110) return true;
  const signos = (t.match(/\?/g) ?? []).length;
  if (signos >= 2) return true;
  if (/\d+\s*[+\-*/x×÷%]\s*\d+/.test(t)) return true;
  return RE_COMPLEJA.test(t);
}

export async function POST(req: NextRequest) {
  try {
    const b = (await req.json()) as Body;

    if (b.saludo !== true && (!b.mensaje || !b.mensaje.trim())) {
      return NextResponse.json({ error: 'mensaje vacío' }, { status: 400 });
    }

    const ctx = await resolverContexto(b.contexto ?? {});
    const memoria = Array.isArray(b.memoria) ? b.memoria.slice(-30) : [];
    const historial = (Array.isArray(b.historial) ? b.historial : [])
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && m.content)
      .slice(-16);

    const instruccion = b.saludo
      ? '(Acabas de aparecer en la pantalla de Wil. Sáludalo en 1-3 frases con cariño y tu humor según la hora y el clima, llamándolo Wil o mi amor; si ya lo conoces por tu memoria, hazlo notar. Sin "parce/parcero", sin abrir frases con "pues", máximo un modismo paisa, sin puntos suspensivos. NO uses etiquetas MEMORIA.)'
      : (b.mensaje ?? '').slice(0, 2000);

    // pregunta seria -> razona por dentro antes de contestar; charla -> rápida
    const compleja = b.saludo !== true && esCompleja(instruccion);
    const instruccionFinal = compleja
      ? `${instruccion}\n\n(PIENSA PASO A PASO por dentro antes de responder: identifica qué me está preguntando de verdad, verifica datos y números, y luego responde en voz hablada paisa, completa y bien ordenada — puede ser más larga de lo normal, pero SIEMPRE hablada, sin listas con viñetas. Sé precisa con los cálculos.)`
      : `${instruccion}\n\n(Contesta al toque: corto, hablado y paisa.)`;

    try {
      const zai = await ZAI.create();
      const completion = await chatConReintento(zai, {
        // glm-4.6: el modelo más potente disponible (verificado con
        // scripts/test_modelos_chat.mjs) — el cerebro que razona de Natsuki.
        model: 'glm-4.6',
        messages: [
          { role: 'assistant', content: buildSystemPrompt(ctx, memoria) },
          ...historial,
          { role: 'user', content: instruccionFinal },
        ],
        // RAZONA SIEMPRE (pedido de Wil: que piense y actúe por sí misma);
        // la instrucción de arriba calibra si la respuesta va larga o al toque.
        thinking: { type: 'enabled' },
      });

      const raw = completion.choices[0]?.message?.content ?? '';
      if (!raw.trim()) throw new Error('respuesta vacía');

      const { reply, mood, ops, ropa, giro } = parseNatsukiReply(raw);
      const { lista, cambio } = applyMemoria(memoria, ops);

      return NextResponse.json({
        reply,
        mood,
        ropa,
        giro,
        memoria: lista,
        memoriaCambio: cambio,
        contextoUsado: ctx,
      });
    } catch (err) {
      // SEÑAL MALA: modo degradado con su tono paisa (sin error feo).
      console.error('[natsuki/chat] modo degradado:', err instanceof Error ? err.message : err);
      const em = b.saludo
        ? saludoEmergencia(memoria.length > 0)
        : respuestaEmergencia(b.mensaje ?? '');
      return NextResponse.json({
        reply: em.reply,
        mood: em.mood,
        memoria,
        memoriaCambio: false,
        degradada: true,
        contextoUsado: ctx,
      });
    }
  } catch (err) {
    console.error('[natsuki/chat]', err instanceof Error ? err.message : err);
    // hasta un fallo raro del request sale con respuesta válida y cálida:
    const em = respuestaEmergencia('');
    return NextResponse.json({ reply: em.reply, mood: em.mood, degradada: true });
  }
}
