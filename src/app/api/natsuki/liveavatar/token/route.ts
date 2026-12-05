import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Crea un token efímero en el servidor. La API key de LiveAvatar nunca llega
// al navegador; solo se devuelve el session_token de corta duración.
export async function POST() {
  const apiKey = process.env.LIVEAVATAR_API_KEY;
  const avatarId = process.env.NATSUKI_LIVEAVATAR_AVATAR_ID;
  if (!apiKey || !avatarId) {
    return NextResponse.json(
      { error: 'LiveAvatar no está configurado: faltan LIVEAVATAR_API_KEY o NATSUKI_LIVEAVATAR_AVATAR_ID.' },
      { status: 503 }
    );
  }

  try {
    const response = await fetch('https://api.liveavatar.com/v1/sessions/token', {
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        mode: 'LITE',
        is_sandbox: process.env.NATSUKI_LIVEAVATAR_SANDBOX === 'true',
        avatar_id: avatarId,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });

    const data = (await response.json().catch(() => ({}))) as {
      data?: { session_token?: string };
      message?: string;
      error?: string;
    };
    if (!response.ok || !data.data?.session_token) {
      console.error('[natsuki/liveavatar] token error', response.status, data.message ?? data.error);
      return NextResponse.json(
        { error: 'LiveAvatar no pudo crear la sesión. Revisa la API key, el avatar y el modo de cuenta.' },
        { status: response.status >= 500 ? 502 : 400 }
      );
    }

    return NextResponse.json({ session_token: data.data.session_token, mode: 'LITE' });
  } catch (error) {
    console.error('[natsuki/liveavatar] request failed', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'No fue posible conectar con LiveAvatar.' }, { status: 502 });
  }
}
