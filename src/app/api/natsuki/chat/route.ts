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


// Motor de conversación portable: API propia fuera del sandbox Z.ai.
// Prioridad: OpenAI (GPT-6.2 Sol) o Z.ai API con credencial propia;
// conserva el SDK de Z.ai como compatibilidad con el entorno web original.
async function generarRespuesta(
  params: {
    model?: string;
    messages: { role: string; content: string }[];
    thinking: { type: 'enabled' | 'disabled' };
  },
  compleja: boolean
): Promise<string> {
  const provider =
    process.env.NATSUKI_LLM_PROVIDER ??
    (process.env.OPENAI_API_KEY ? 'openai' : process.env.ZAI_API_KEY ? 'zai' : 'unconfigured');

  if (provider === 'unconfigured') {
    throw new Error(
      'Natsuki no tiene un proveedor LLM configurado. Define NATSUKI_LLM_PROVIDER y la API key correspondiente en .env.local.'
    );
  }

  if (provider === 'zai-sdk') {
    const zai = await ZAI.create();
    const completion = await chatConReintento(zai, {
      ...params,
      model: process.env.NATSUKI_LLM_MODEL ?? 'glm-4.6',
    });
    return String(completion.choices[0]?.message?.content ?? '');
  }

  const key =
    provider === 'openai'
      ? process.env.OPENAI_API_KEY
      : provider === 'zai'
        ? process.env.ZAI_API_KEY
        : process.env.NATSUKI_LLM_API_KEY;
  if (!key) throw new Error(`Falta credencial para proveedor LLM: ${provider}`);

  const base =
    (provider === 'openai'
      ? process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1'
      : provider === 'zai'
        ? process.env.ZAI_BASE_URL ?? 'https://api.z.ai/api/paas/v4'
        : process.env.NATSUKI_LLM_BASE_URL) ?? '';
  if (!base) throw new Error('Falta NATSUKI_LLM_BASE_URL para el proveedor personalizado');

  const model =
    process.env.NATSUKI_LLM_MODEL ??
    (provider === 'openai' ? 'gpt-6.2-sol' : provider === 'zai' ? 'glm-4.6' : '');
  if (!model) throw new Error('Falta NATSUKI_LLM_MODEL para el proveedor personalizado');
  const payload: Record<string, unknown> = {
    model,
    messages: params.messages,
    stream: false,
  };
  if (provider === 'openai') payload.reasoning_effort = compleja ? 'high' : 'medium';
  if (provider === 'zai') payload.thinking = { type: 'enabled' };

  const esperas = [0, 1200, 2400, 4200];
  let ultimo = 'fallo desconocido';
  for (const espera of esperas) {
    if (espera) await dormir(espera + Math.random() * 350);
    try {
      const response = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(25000),
      });
      if (!response.ok) {
        const detail = (await response.text()).slice(0, 500);
        ultimo = `LLM ${response.status}: ${detail}`;
        if (response.status === 429 || response.status >= 500) continue;
        throw new Error(ultimo);
      }
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
      };
      const content = data.choices?.[0]?.message?.content;
      const texto = typeof content === 'string'
        ? content
        : Array.isArray(content)
          ? content.map((part) => part.text ?? '').join('')
          : '';
      if (!texto.trim()) throw new Error('El proveedor LLM devolvió una respuesta vacía');
      return texto;
    } catch (error) {
      ultimo = error instanceof Error ? error.message : String(error);
      if (!/429|5\\d\\d|timeout|fetch failed|network/i.test(ultimo)) throw error;
    }
  }
  throw new Error(ultimo);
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
      const raw = await generarRespuesta(
        {
          model: process.env.NATSUKI_LLM_MODEL ?? 'glm-4.6',
          messages: [
            { role: 'assistant', content: buildSystemPrompt(ctx, memoria) },
            ...historial,
            { role: 'user', content: instruccionFinal },
          ],
          thinking: { type: 'enabled' },
        },
        compleja
      );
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
      const detalle = err instanceof Error ? err.message : String(err);
      const sinProveedor = detalle.includes('no tiene un proveedor LLM configurado');
      const em = b.saludo
        ? saludoEmergencia(memoria.length > 0)
        : respuestaEmergencia(b.mensaje ?? '');
      return NextResponse.json({
        reply: sinProveedor
          ? 'Todavía no tengo conectado mi cerebro de IA en este equipo. Falta configurar la API del proveedor en .env.local.'
          : em.reply,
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
