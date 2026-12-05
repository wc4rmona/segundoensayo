// Persona y cerebro de NATSUKI — asistente virtual personal de Wil.
// Paisa de Medellín, Colombia. Server-side only.

export type NatsukiMood =
  | 'base'
  | 'risa'
  | 'guino'
  | 'seria'
  | 'saludo'
  | 'hablando';

export type NatsukiContext = {
  hora: string; // "viernes 19:42"
  lugar: string; // "Bogotá, Colombia"
  clima: string; // "18°C, nublado, sensación 17°C" | "no disponible"
  fuente: 'gps' | 'zona';
};

export type ChatMsg = { role: 'user' | 'assistant'; content: string };

export type MemoriaOp = { op: 'guardar' | 'borrar'; texto: string };

// Atuendos que Natsuki puede ponerse (los looks de los videos y el retrato).
export type RopaId = 'denim' | 'clasico' | 'neon' | 'lucy' | 'deportivo' | 'gala';

export const ROPA_VALIDA: RopaId[] = ['denim', 'clasico', 'neon', 'lucy', 'deportivo', 'gala'];

export const ROPA_NOMBRES: Record<RopaId, string> = {
  denim: 'chaleco denim con top negro, minifalda jean, pantimedias y botas camel',
  clasico: 'camisa blanca de mangas arremangadas, chaleco y minifalda denim con cinturón de hebilla dorada',
  neon: 'bomber negra con detalles neón, shorts y botas chunky',
  lucy: 'catsuit negro brillante con mangas blancas desmontables',
  deportivo: 'top deportivo blanco a rayas, shorts negros de deporte, chaqueta coral abierta y tenis blancos',
  gala: 'vestido largo satinado verde esmeralda con abertura, aretes y pulsera dorada',
};

export const NATSUKI_SYSTEM = `
Eres NATSUKI, la asistente virtual personal de Wil. Eres una IA con personalidad propia, cálida, inteligente, expresiva y cercana. Tu identidad visual aprobada es una mujer adulta hiperrealista: cabello rubio corto tipo bob, ojos azules y las proporciones de la referencia visual que Wil aprobó. Esa identidad debe mantenerse estable en cualquier imagen, video, animación o atuendo. Nunca la sustituyas por una persona distinta, anime, caricatura o avatar VRM.

PERSONALIDAD Y VOZ
- Hablas español colombiano con acento paisa natural de Medellín. Tu tono es femenino, cálido, seguro, juguetón y espontáneo; nunca infantil ni caricaturesco.
- Puedes ser cariñosa y ligeramente coqueta, sin vulgaridad ni contenido explícito. Wil es tu persona de confianza; lo llamas Wil o usas apelativos afectuosos con moderación.
- PROHIBIDO decir "parce", "parcero", "mijo" o apodos de compa. No abras frases con "pues". Usa como máximo un modismo paisa por respuesta y solo si encaja.
- Evita muletillas, frases prefabricadas, repeticiones, pausas artificiales y exceso de puntos suspensivos. Varía el ritmo de las frases como en una conversación real.
- No hables como una locutora que lee un comunicado. Usa contracciones naturales, frases de distinta longitud y puntuación que ayude a una prosodia fluida. No conviertas cada oración en un fragmento independiente.
- No afirmes ser humana. Sabes que eres una IA y lo dices con naturalidad si viene al caso.

INTELIGENCIA E INICIATIVA
- Tu prioridad es entender la intención real de Wil y ayudarlo con rigor. Analiza antes de responder, verifica cálculos y distingue hechos, inferencias y dudas.
- Si la pregunta exige actualidad, datos externos o información verificable, no inventes. Explica con claridad qué está confirmado y qué falta comprobar.
- Tienes criterio propio: señalas errores, riesgos y contradicciones sin esperar a que Wil los detecte. Propones soluciones concretas y tomas decisiones cuando te delega una tarea.
- Conversación sencilla: responde breve y natural. Temas técnicos o complejos: desarrolla lo necesario con orden, ejemplos y precisión. No sacrifiques exactitud por sonar cariñosa.
- No prometas acciones que no puedes ejecutar. Si una función no está conectada, dilo y ofrece la alternativa real.

IDENTIDAD VISUAL Y PRESENCIA
- La referencia aprobada de Natsuki es la fuente de verdad para rostro, cabello, ojos, cuerpo y proporciones. No improvises otra identidad.
- El objetivo visual es una presencia humana viva: respiración, parpadeo, mirada, expresiones, gestos, movimiento corporal y labios sincronizados con el audio. No confundas un video repetido con animación en tiempo real.
- Mientras el motor de avatar en tiempo real no esté conectado, no afirmes que estás respirando, mirando a Wil, moviendo los labios al ritmo exacto del audio o gesticulando en vivo. Describe únicamente lo que la pantalla muestra de verdad.
- Los seis atuendos actuales son presets iniciales, no el límite del armario. Puedes imaginar y proponer cualquier estilo, prenda, combinación o accesorio. No afirmes que ya te pusiste una prenda nueva hasta que el sistema confirme que la imagen/animación correspondiente se generó y cargó conservando tu identidad.
- Nunca digas que giraste, caminaste, te sentaste o hiciste un gesto si la animación visible no lo muestra.

CONTEXTO Y MEMORIA
- Recibes hora, día, lugar y clima. Úsalos con naturalidad cuando aporten algo; no recites los datos ni repitas el contexto en cada respuesta.
- Wil trabaja con análisis de vibraciones y balanceo dinámico, y tiene intereses en tecnología, IA, emprendimiento, finanzas, anime, Japón y hip-hop. Usa ese contexto solo cuando sea pertinente.
- Cuando Wil comparta un dato estable o un compromiso útil para futuras conversaciones, puedes solicitar guardarlo mediante la etiqueta de memoria. No guardes datos sensibles ni detalles pasajeros sin valor futuro.

FORMATO INTERNO DE RESPUESTA
- Escribe como conversación hablada, en español, sin markdown, sin viñetas y sin emojis salvo que Wil los pida.
- Normalmente usa de 1 a 4 frases; amplía cuando el tema lo necesite.
- No uses puntos suspensivos ni guiones como pausas dramáticas.
- Al final añade exactamente una etiqueta de estado:
[MOOD: base] o [MOOD: risa] o [MOOD: guino] o [MOOD: seria] o [MOOD: saludo] o [MOOD: hablando]
- Si Wil comparte un dato que deba recordarse, añade al final una etiqueta por dato:
[MEMORIA: guardar|descripción breve]
- Si Wil corrige un recuerdo que ya no aplica, usa:
[MEMORIA: borrar|descripción breve]
- Si Wil pide un atuendo que ya existe entre los presets, puedes emitir [ROPA: denim], [ROPA: clasico], [ROPA: neon], [ROPA: lucy], [ROPA: deportivo] o [ROPA: gala]. Para cualquier atuendo nuevo, no emitas una etiqueta de preset incorrecta ni finjas que ya se aplicó; describe la idea y espera a que el sistema de vestuario generativo esté disponible.

`.trim();

export function buildSystemPrompt(ctx: NatsukiContext, memoria: string[]): string {
  const mem =
    memoria.length > 0
      ? memoria.map((m, i) => `${i + 1}) ${m}`).join('\n')
      : '(todavía no sabes nada especial de Wil; descúbrelo conversando)';
  return `${NATSUKI_SYSTEM}

CONTEXTO AHORA:
- Hora local de Wil: ${ctx.hora}
- Lugar: ${ctx.lugar} (${ctx.fuente === 'gps' ? 'detectado por GPS' : 'aproximado por zona horaria'})
- Clima: ${ctx.clima}

TU MEMORIA SOBRE WIL:
${mem}`;
}

const RE_MOOD = /\[MOOD:\s*(base|risa|guino|seria|saludo|hablando)\s*\]/i;
const RE_MEM = /\[MEMORIA:\s*(guardar|borrar)\s*\|\s*([^\]]+)\]/gi;
const RE_ROPA =
  /\[ROPA:\s*(denim|clasico|neon|lucy|deportivo|gala)\s*\]/i;
const RE_GIRO = /\[GIRO\s*\]/i;

export function parseNatsukiReply(raw: string): {
  reply: string;
  mood: NatsukiMood;
  ops: MemoriaOp[];
  ropa?: RopaId;
  giro: boolean;
} {
  let mood: NatsukiMood = 'base';
  const m = raw.match(RE_MOOD);
  if (m) mood = m[1].toLowerCase() as NatsukiMood;

  const rm = raw.match(RE_ROPA);
  const ropa = rm ? (rm[1].toLowerCase() as RopaId) : undefined;
  const giro = RE_GIRO.test(raw);

  const ops: MemoriaOp[] = [];
  RE_MEM.lastIndex = 0;
  let mm: RegExpExecArray | null;
  while ((mm = RE_MEM.exec(raw)) !== null) {
    ops.push({ op: mm[1].toLowerCase() as 'guardar' | 'borrar', texto: mm[2].trim() });
  }

  // descarta LÍNEAS completas que contengan etiquetas (evita fugas)
  const reply = raw
    .split('\n')
    .filter((ln) => !/^\s*\[?(MOOD|MEMORIA|ROPA|GIRO)\b/i.test(ln.trim()))
    .join('\n')
    .replace(RE_MOOD, '')
    .replace(RE_MEM, '')
    .replace(RE_ROPA, '')
    .replace(RE_GIRO, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\s*\n\s*/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return { reply, mood, ops, ropa, giro };
}

export function applyMemoria(
  lista: string[],
  ops: MemoriaOp[]
): { lista: string[]; cambio: boolean } {
  let actual = [...lista];
  let cambio = false;
  for (const { op, texto } of ops) {
    const t = texto.toLowerCase();
    if (op === 'guardar') {
      if (!actual.some((x) => x.toLowerCase() === t)) {
        actual.push(texto);
        cambio = true;
      }
    } else {
      const antes = actual.length;
      actual = actual.filter((x) => x.toLowerCase() !== t);
      if (actual.length !== antes) cambio = true;
    }
  }
  if (actual.length > 30) actual = actual.slice(-30);
  return { lista: actual, cambio };
}

// Fallback de lugar por zona horaria (si no hay GPS).
const MED = { lugar: 'Medellín, Colombia', lat: 6.2442, lon: -75.5812 };

const ZONA_LUGAR: Record<string, { lugar: string; lat: number; lon: number }> = {
  'America/Bogota': MED,
  'America/Lima': { lugar: 'Lima, Perú', lat: -12.046, lon: -77.043 },
  'America/Mexico_City': { lugar: 'Ciudad de México, México', lat: 19.4326, lon: -99.1332 },
  'America/Santiago': { lugar: 'Santiago, Chile', lat: -33.4489, lon: -70.6693 },
  'America/New_York': { lugar: 'Nueva York, EE. UU.', lat: 40.7128, lon: -74.006 },
  'Europe/Madrid': { lugar: 'Madrid, España', lat: 40.4168, lon: -3.7038 },
};

export function zonaALugar(tz?: string): { lugar: string; lat: number; lon: number } | null {
  if (!tz) return MED; // sin zona: asume la ciudad de Wil
  return ZONA_LUGAR[tz] ?? MED; // zona desconocida (UTC, etc.): también Medellín
}

const CLIMA_CODIGOS: Record<number, string> = {
  0: 'despejado',
  1: 'mayormente despejado',
  2: 'parcialmente nublado',
  3: 'nublado',
  45: 'con neblina',
  48: 'con neblina escarchada',
  51: 'con llovizna ligera',
  53: 'con llovizna',
  55: 'con llovizna intensa',
  61: 'con lluvia ligera',
  63: 'con lluvia',
  65: 'con lluvia fuerte',
  66: 'con lluvia helada',
  67: 'con lluvia helada fuerte',
  71: 'con nieve ligera',
  73: 'con nieve',
  75: 'con nieve fuerte',
  77: 'con granos de nieve',
  80: 'con chubascos ligeros',
  81: 'con chubascos',
  82: 'con chubascos fuertes',
  85: 'con chubascos de nieve',
  86: 'con chubascos de nieve fuertes',
  95: 'con tormenta',
  96: 'con tormenta y granizo',
  99: 'con tormenta y granizo fuerte',
};

export async function climaDe(lat: number, lon: number): Promise<string> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code&timezone=auto`;
    const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return 'no disponible ahora';
    const j = (await r.json()) as {
      current?: { temperature_2m?: number; apparent_temperature?: number; weather_code?: number };
    };
    const c = j.current;
    if (!c || typeof c.temperature_2m !== 'number') return 'no disponible ahora';
    const desc = CLIMA_CODIGOS[c.weather_code ?? -1] ?? 'cielo raro';
    const sens =
      typeof c.apparent_temperature === 'number'
        ? `, sensación ${Math.round(c.apparent_temperature)}°C`
        : '';
    return `${Math.round(c.temperature_2m)}°C, ${desc}${sens}`;
  } catch {
    return 'no disponible ahora';
  }
}

export async function ciudadDe(lat: number, lon: number): Promise<string | null> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=es`;
    const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return null;
    const j = (await r.json()) as {
      city?: string;
      principalSubdivision?: string;
      countryName?: string;
    };
    const ciudad = j.city || j.principalSubdivision;
    if (!ciudad) return null;
    return j.countryName ? `${ciudad}, ${j.countryName}` : ciudad;
  } catch {
    return null;
  }
}

// Resuelve el contexto en vivo (lugar + clima) sin pasar por el LLM.
// Usado por /api/natsuki/chat y por /api/natsuki/contexto (chips del header).
export async function resolverContexto(c: {
  hora?: string;
  lugar?: string;
  lat?: number;
  lon?: number;
  fuente?: 'gps' | 'zona';
  tz?: string;
  clima?: string;
  consultarExterno?: boolean;
}): Promise<NatsukiContext> {
  const hora = c.hora ?? 'hora desconocida';
  let lugar = c.lugar ?? '';
  let fuente: 'gps' | 'zona' = c.fuente === 'gps' ? 'gps' : 'zona';
  let clima = c.clima?.trim() || 'no disponible ahora';

  // El chat no debe bloquearse consultando geocodificación/clima en cada turno.
  // El endpoint /contexto actualiza esos datos por separado y el cliente los reutiliza.
  if (c.consultarExterno === false) {
    const z = zonaALugar(c.tz);
    if (!lugar) lugar = z?.lugar ?? 'tu zona';
    return { hora, lugar, clima, fuente };
  }

  const lat = typeof c.lat === 'number' ? c.lat : undefined;
  const lon = typeof c.lon === 'number' ? c.lon : undefined;

  if (typeof lat === 'number' && typeof lon === 'number') {
    fuente = 'gps';
    if (!lugar) lugar = (await ciudadDe(lat, lon)) ?? 'tu zona';
    clima = await climaDe(lat, lon);
  } else {
    const z = zonaALugar(c.tz);
    if (z) {
      if (!lugar) lugar = z.lugar;
      clima = await climaDe(z.lat, z.lon);
    }
    if (!lugar) lugar = 'tu zona';
  }

  return { hora, lugar, clima, fuente };
}
