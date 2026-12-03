// GET /api/natsuki/contexto — contexto en vivo SIN pasar por el LLM.
// Devuelve { lugar, clima, fuente } para llenar los chips del header al montar
// la app y cuando llega el GPS (sin esperar a que Wil mande un mensaje).

import { NextRequest, NextResponse } from 'next/server';
import { resolverContexto } from '@/lib/natsuki/persona';

export const maxDuration = 15;

export async function GET(req: NextRequest) {
  try {
    const p = req.nextUrl.searchParams;
    const lat = Number(p.get('lat'));
    const lon = Number(p.get('lon'));
    const ctx = await resolverContexto({
      hora: p.get('hora') ?? undefined,
      lugar: p.get('lugar') ?? undefined,
      lat: Number.isFinite(lat) && p.get('lat') !== null ? lat : undefined,
      lon: Number.isFinite(lon) && p.get('lon') !== null ? lon : undefined,
      fuente: p.get('fuente') === 'gps' ? 'gps' : 'zona',
      tz: p.get('tz') ?? undefined,
    });
    return NextResponse.json({
      lugar: ctx.lugar,
      clima: ctx.clima,
      fuente: ctx.fuente,
    });
  } catch (err) {
    console.error('[natsuki/contexto]', err instanceof Error ? err.message : err);
    return NextResponse.json(
      { lugar: 'tu zona', clima: 'no disponible ahora', fuente: 'zona' },
      { status: 200 }
    );
  }
}
