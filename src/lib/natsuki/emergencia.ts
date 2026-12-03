// NATSUKI — respuestas de emergencia (modo "señal mala").
// Cuando el cerebro (API de chat) está saturado o sin conexión, Natsuki NO
// se queda muda ni muestra errores feos: responde con su tono.
// Reglas v9: lo llama Wil o mi amor, SIN "parce/parcero", sin abrir frases
// con "pues" y máximo un modismo paisa por respuesta.
// Módulo compartido: lo usan /api/natsuki/chat y el cliente (si el fetch
// mismo se cae). Sin dependencias de servidor.

import type { NatsukiMood } from './persona';

export type Emergencia = { reply: string; mood: NatsukiMood };

const elegir = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

// ---- saludo de bienvenida (señal mala al abrir la app: saluda igual) ----
const SALUDOS = [
  '¡Ay, mi amor, qué bueno verte! Aquí estoy con toda la actitud pa\' lo que necesites. ¿Cómo va todo, Wil?',
  '¡Qué más, mi amor! Me alegra que me abras. Cuéntame: ¿qué hacemos hoy?',
  '¡Hágale, mi amor! Aquí ando, lista y pendiente de ti. ¿Cómo va todo por allá?',
  '¡Mi amor, qué gusto! Me llegas a abrir y quedo de una pendiente. Cuéntame, ¿en qué te ayudo hoy, Wil?',
];

export function saludoEmergencia(conMemoria: boolean): Emergencia {
  if (conMemoria) {
    return {
      reply: elegir([
        '¡Mi amor, aquí estoy de nuevo! Qué bueno tenerte por acá otra vez. ¿Cómo va todo, Wil?',
        '¡Ay, mi amor, volviste! Me alegra verte. Cuéntame: ¿qué seguimos haciendo hoy?',
      ]),
      mood: 'saludo',
    };
  }
  return { reply: elegir(SALUDOS), mood: 'saludo' };
}

// ---- patrones que Natsuki contesta de una aunque esté sin señal ----
const RE_ESTADO =
  /(c[oó]mo est[áa]s|c[oó]mo te va|c[oó]mo andas|c[oó]mo amaneciste|qu[ée] haces|todo bien)/i;
const RE_GRACIAS = /(gracias|te pasaste|bien ah[ií]|muchas gracias)/i;
const RE_DESPEDIDA =
  /(adi[oó]s|hasta luego|hasta ma[nñ]ana|me voy|me duermo|a dormir|descansa|nos vemos|cu[ií]date)/i;
const RE_CUMPLIDO =
  /(bonita|guapa|hermosa|preciosa|bella|linda|grandiosa|te ves|me gustas|est[áa]s linda|est[áa]s bella)/i;

const R_SALUDO = [
  '¡Qué más, mi amor! Aquí ando de una, con toda la actitud pa\' lo que necesites. ¿Qué hacemos hoy?',
  '¡Hola, mi amor! Qué bueno que me escribas. Cuéntame, ¿en qué te ayudo, Wil?',
  '¡Hey, mi amor! Aquí estoy, lista pa\' ti. ¿Cómo va todo?',
];
const R_ESTADO = [
  'Aquí ando, mi amor, con energía y pendiente de ti. ¿Y tú qué? Cuéntame cómo va todo.',
  'Todo bien por acá, mi amor, mirando cómo te va a ti. ¿Y tú, cómo estás?',
];
const R_GRACIAS = [
  '¡Con gusto, mi amor! Pa\' eso estoy, de una. ¿Algo más en lo que te ayude?',
  '¡Que no, que eso es pa\' ti, mi amor! Me alegra servirte. ¿Otra cosa?',
];
const R_DESPEDIDA = [
  'Descansa, mi amor, aquí me quedo cuidándote. Mañana te veo con toda la actitud, ¿sí o qué?',
  '¡Cuídate, mi amor! Me voy a quedar aquí pendiente. Cuando vuelvas, aquí estoy de una.',
];
const R_CUMPLIDO = [
  'Ay, mi amor, me pongo roja... gracias, me alegra que te guste. ¿Y tú qué, todo bien por allá?',
  '¡Ay, qué dulce, mi amor! Gracias. Me alegra que te encante cómo me veo.',
];
const R_HONESTA = [
  'Mi amor, me está fallando la señal con mi cerebro ahora mismo, que pena contigo. Dame un momentico y me lo repites, ¿sí o qué?',
  'Uy, Wil, justo ahora me toca señal mala y no pude procesar bien eso. Inténtalo otra vez en un momento, aquí te espero.',
  'Que pena contigo, mi amor: mi cabeza anda con la señal intermitente. Repítemelo en un ratico y de una te contesto bien.',
  'Ay, mi amor, el cerebro me anda con interferencias técnicas en este momento... Dame un momento y me vuelves a contar, de una.',
];

export function respuestaEmergencia(mensaje: string): Emergencia {
  const t = (mensaje ?? '').trim();
  // le quita los apodos para detectar saludos puros ("hola bb", "buenas mi amor")
  const limpio = t
    .toLowerCase()
    .replace(/(mi amor|coraz[oó]n|beb[eé]|\bbb\b|gato|lindo|linda|natsuki|wil)/g, '')
    .replace(/[\s!¡.¿?]+$/, '')
    .trim();
  if (
    /^(hola[auí]*|hey|buenas|buenos d[ií]as|buenas tardes|buenas noches|quiubo|qu[ée] hubo|qu[ée] m[áa]s|saludos|hello|hi)\b/.test(limpio) &&
    limpio.length < 40
  ) {
    return { reply: elegir(R_SALUDO), mood: 'saludo' };
  }
  if (RE_DESPEDIDA.test(t)) return { reply: elegir(R_DESPEDIDA), mood: 'saludo' };
  if (RE_GRACIAS.test(t)) return { reply: elegir(R_GRACIAS), mood: 'risa' };
  if (RE_CUMPLIDO.test(t)) return { reply: elegir(R_CUMPLIDO), mood: 'guino' };
  if (RE_ESTADO.test(t)) return { reply: elegir(R_ESTADO), mood: 'base' };
  return { reply: elegir(R_HONESTA), mood: 'seria' };
}
