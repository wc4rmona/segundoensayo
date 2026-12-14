import { NextRequest } from 'next/server';
import {
  buildSystemPrompt,
  parseNatsukiReply,
  applyMemoria,
  resolverContexto,
  type ChatMsg,
} from '@/lib/natsuki/persona';
import { saludoEmergencia, respuestaEmergencia } from '@/lib/natsuki/emergencia';

export const runtime = 'nodejs';
export const maxDuration = 30;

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
    clima?: string;
    consultarExterno?: boolean;
  };
};

const encoder = new TextEncoder();

function evento(controller: ReadableStreamDefaultController<Uint8Array>, data: unknown) {
  controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
}

function esCompleja(msg: string) {
  const t = msg.trim();
  return t.length > 110 || (t.match(/\?/g) ?? []).length >= 2 ||
    /\d+\s*[+\-*/x×÷%]\s*\d+/.test(t) ||
    /(por qu[eé]|c[oó]mo|explica|analiza|calcula|cu[áa]nto|compara|recomienda|resuelve|estrategia|paso a paso)/i.test(t);
}

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return new Response('Solicitud inválida', { status: 400 });
  }

  if (body.saludo !== true && (!body.mensaje || !body.mensaje.trim())) {
    return new Response('mensaje vacío', { status: 400 });
  }

  // Mantiene la misma selección de proveedor que /api/natsuki/chat.
  // Sin proveedor explícito, prioriza OpenAI, después Z.ai API.
  const provider = process.env.NATSUKI_LLM_PROVIDER ??
    (process.env.OPENAI_API_KEY ? 'openai' : process.env.ZAI_API_KEY ? 'zai' : 'unconfigured');
  const key = provider === 'openai'
    ? process.env.OPENAI_API_KEY
    : provider === 'zai'
      ? process.env.ZAI_API_KEY
      : process.env.NATSUKI_LLM_API_KEY;
  const base = provider === 'openai'
    ? (process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1')
    : provider === 'zai'
      ? (process.env.ZAI_BASE_URL ?? 'https://api.z.ai/api/paas/v4')
      : process.env.NATSUKI_LLM_BASE_URL;
  const model = process.env.NATSUKI_LLM_MODEL ??
    (provider === 'openai' ? 'gpt-6.2-sol' : provider === 'zai' ? 'glm-4.6' : '');

  if (!key || !base || !model || provider === 'zai-sdk' || provider === 'unconfigured') {
    return Response.json({ error: 'Streaming requiere un proveedor OpenAI-compatible configurado. Revisa NATSUKI_LLM_PROVIDER y sus credenciales.' }, { status: 503 });
  }

  let ctx;
  try {
    ctx = await resolverContexto(body.contexto ?? {});
  } catch {
    ctx = await resolverContexto({ consultarExterno: false, hora: body.contexto?.hora, lugar: body.contexto?.lugar, clima: body.contexto?.clima, tz: body.contexto?.tz });
  }

  const memoria = Array.isArray(body.memoria) ? body.memoria.slice(-30) : [];
  const historial = (Array.isArray(body.historial) ? body.historial : [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && m.content)
    .slice(-16);
  const instruccion = body.saludo
    ? '(Acabas de aparecer en la pantalla de Wil. Sáludalo en 1-3 frases con cariño y humor según la hora, llamándolo Wil o mi amor. Sin parce/parcero, sin abrir frases con pues, sin puntos suspensivos.)'
    : (body.mensaje ?? '').slice(0, 2000);
  const compleja = body.saludo !== true && esCompleja(instruccion);
  const instruccionFinal = compleja
    ? `${instruccion}\n\n(Responde con rigor, en español hablado paisa, sin listas innecesarias.)`
    : `${instruccion}\n\n(Contesta al toque: corto, hablado y paisa.)`;

  const upstreamAbort = new AbortController();
  let upstream: Response;
  try {
    upstream = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        stream: true,
        ...(provider === 'zai' ? { thinking: { type: 'disabled' } } : {}),
        messages: [
          { role: 'system', content: buildSystemPrompt(ctx, memoria) },
          ...historial,
          { role: 'user', content: instruccionFinal },
        ],
      }),
      signal: AbortSignal.any([req.signal, upstreamAbort.signal, AbortSignal.timeout(26000)]),
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return Response.json({ error: detail }, { status: 502 });
  }

  if (!upstream.ok || !upstream.body) {
    const detail = (await upstream.text()).slice(0, 400);
    return Response.json({ error: `LLM ${upstream.status}: ${detail}` }, { status: 502 });
  }

  let upstreamReader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const reader = upstream.body!.getReader();
      upstreamReader = reader;
      const decoder = new TextDecoder();
      let buffer = '';
      let raw = '';
      let terminado = false;

      const finalizar = () => {
        if (terminado) return;
        terminado = true;
        const parsed = parseNatsukiReply(raw);
        const applied = applyMemoria(memoria, parsed.ops);
        evento(controller, {
          type: 'done',
          reply: parsed.reply,
          mood: parsed.mood,
          ropa: parsed.ropa,
          giro: parsed.giro,
          memoria: applied.lista,
          memoriaCambio: applied.cambio,
          contextoUsado: ctx,
        });
        controller.close();
      };

      const procesarLinea = (linea: string) => {
        if (!linea.startsWith('data:')) return;
        const payload = linea.slice(5).trim();
        if (!payload || payload === '[DONE]') return;
        try {
          const json = JSON.parse(payload) as {
            choices?: Array<{ delta?: { content?: string | Array<{ text?: string }> } }>;
          };
          const delta = json.choices?.[0]?.delta?.content;
          const texto = typeof delta === 'string'
            ? delta
            : Array.isArray(delta) ? delta.map((p) => p.text ?? '').join('') : '';
          if (texto) {
            raw += texto;
            evento(controller, { type: 'delta', text: texto });
          }
        } catch {
          // Ignora fragmentos SSE incompletos o metadatos no textuales.
        }
      };

      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let index: number;
          while ((index = buffer.indexOf('\n')) >= 0) {
            const line = buffer.slice(0, index).replace(/\r$/, '');
            buffer = buffer.slice(index + 1);
            if (line === '') continue;
            procesarLinea(line);
          }
        }
        buffer += decoder.decode();
        if (buffer.trim()) procesarLinea(buffer.trim());
        if (req.signal.aborted || upstreamAbort.signal.aborted) return;
        finalizar();
      } catch (error) {
        if (req.signal.aborted || upstreamAbort.signal.aborted) return;
        const em = body.saludo ? saludoEmergencia(memoria.length > 0) : respuestaEmergencia(body.mensaje ?? '');
        evento(controller, {
          type: 'done',
          reply: raw.trim() ? parseNatsukiReply(raw).reply : em.reply,
          mood: raw.trim() ? parseNatsukiReply(raw).mood : em.mood,
          memoria,
          memoriaCambio: false,
          degradada: !raw.trim(),
          contextoUsado: ctx,
          error: error instanceof Error ? error.message : String(error),
        });
        controller.close();
      } finally {
        reader.releaseLock();
        if (upstreamReader === reader) upstreamReader = null;
      }
    },
    cancel() {
      upstreamAbort.abort();
      if (upstreamReader) {
        void upstreamReader.cancel().catch(() => undefined);
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
