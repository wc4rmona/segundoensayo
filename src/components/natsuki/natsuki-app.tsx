'use client';

// NATSUKI — asistente virtual personal de Wil (paisa de Medellín).
// Avatar EN VIDEO REALISTA IA (imagen a video, la técnica de sus videos de
// referencia): cuerpo completo en movimiento real — respira, parpadea, se
// balancea, gesticula y mueve los labios mientras habla. 4 atuendos: cada
// sesión aparece con uno distinto al azar y se cambia de ropa cuando Wil se lo
// pide por chat (o con el botón del colgador), con destello incluido.
// Chat con voz (TTS), micrófono (Web Speech), contexto en vivo y memoria.
// El cerebro vive en /api/natsuki/chat.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { parseNatsukiReply, type NatsukiMood, type RopaId } from '@/lib/natsuki/persona';
import { AvatarVideo, POSTER } from './avatar-video';
import { saludoEmergencia, respuestaEmergencia } from '@/lib/natsuki/emergencia';
import {
  ordenarVoces,
  vocesFemeninas,
  puntajeVoz,
  tonoFemenino,
  etiquetaVoz,
} from '@/lib/natsuki/voces-navegador';
type Msg = {
  id: number;
  role: 'user' | 'natsuki';
  text: string;
  audio?: string[]; // chunks wav base64 (solo en memoria de sesión)
};

type CtxInfo = {
  lugar: string;
  clima: string;
  fuente: 'gps' | 'zona';
};

type Outfit = { id: RopaId; nombre: string };

const OUTFITS: Outfit[] = [
  { id: 'denim', nombre: 'denim y botas camel' },
  { id: 'clasico', nombre: 'camisa y hebilla dorada' },
  { id: 'neon', nombre: 'bomber neón' },
  { id: 'lucy', nombre: 'catsuit de gala' },
  { id: 'deportivo', nombre: 'look deportivo' },
  { id: 'gala', nombre: 'vestido esmeralda' },
];

const outfitDe = (id: RopaId): Outfit => OUTFITS.find((o) => o.id === id) ?? OUTFITS[0];

const LS_MEMORIA = 'natsuki-memoria';
const LS_HISTORIAL = 'natsuki-historial';
const LS_ROPA = 'natsuki-ropa';
const LS_VOZ = 'natsuki-voz'; // voz femenina elegida a mano por Wil

// Fallback en el cliente: si el cerebro no emitió [ROPA], igual se cambia.
const RE_PEDIDO_ROPA =
  /(c[áa]mbiate|c[áa]mbia\s+de\s+ropa|c[áa]mbiate\s+de\s+ropa|otra\s+ropa|otro\s+outfit|p[óo]ntete|v[íi]stete)/i;
// Mini de Natsuki para las burbujas del chat (su póster actual).
function MiniNatsuki({ outfit }: { outfit: RopaId }) {
  return (
    <img
      src={POSTER[outfit]}
      alt="Natsuki"
      className="h-8 w-8 object-cover"
      style={{ objectPosition: '50% 12%' }}
    />
  );
}

// ---- Web Speech API (tipos mínimos, sin dependencias) ----
type Reconocimiento = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult:
    | ((e: {
        results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
      }) => void)
    | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

function crearReconocedor(onFinal: (t: string) => void): Reconocimiento | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => Reconocimiento;
    webkitSpeechRecognition?: new () => Reconocimiento;
  };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const r = new Ctor();
  r.lang = 'es-CO';
  r.continuous = false;
  r.interimResults = false;
  r.onresult = (e) => {
    const ultimo = e.results[e.results.length - 1];
    const t = ultimo?.[0]?.transcript?.trim();
    if (t) onFinal(t);
  };
  return r;
}

function limpiarParaVoz(t: string): string {
  return t.replace(/\p{Extended_Pictographic}/gu, '').trim();
}

// ---- VOZ PRINCIPAL del NAVEGADOR: las voces neuronales del PC de Wil
// hablan mejor español que cualquier voz de nube. Desde v9 SOLO FEMENINA: el
// género va PRIMERO y las voces de hombre se descartan. La selección fina
// (género > calidad > acento), el pitch de chica y el selector viven en
// '@/lib/natsuki/voces-navegador'. ----
let vocesNavegador: SpeechSynthesisVoice[] = [];
function calentarVoces() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const cargar = () => {
    vocesNavegador = window.speechSynthesis.getVoices();
  };
  cargar();
  window.speechSynthesis.onvoiceschanged = cargar;
}
function vozEspañola(): SpeechSynthesisVoice | null {
  const lista = ordenarVoces(vocesNavegador);
  if (lista.length === 0) return null;
  try {
    const guardada = localStorage.getItem(LS_VOZ);
    if (guardada) {
      const la = lista.find((v) => v.name === guardada);
      if (la && puntajeVoz(la) < 90) return la; // la voz que eligió Wil
    }
  } catch {
    /* sin almacenamiento */
  }
  // primera FEMENINA disponible; si el PC no tiene ninguna identificable,
  // la de mejor puntaje y el pitch se feminiza al hablar (tonoFemenino)
  return lista.find((v) => puntajeVoz(v) < 90) ?? lista[0];
}

export function NatsukiApp() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [entrada, setEntrada] = useState('');
  const [pensando, setPensando] = useState(false);
  const [mood, setMood] = useState<NatsukiMood>('base');
  const [hablando, setHablando] = useState(false);
  const [silencio, setSilencio] = useState(false);
  const [grabando, setGrabando] = useState(false);
  const [ctx, setCtx] = useState<CtxInfo | null>(null);
  const [memoria, setMemoria] = useState<string[]>([]);
  const [verMemoria, setVerMemoria] = useState(false);
  const [horaReloj, setHoraReloj] = useState('');
  const [hayMic, setHayMic] = useState(false);
  const [interactuado, setInteractuado] = useState(false);
  // movimientos vivos: cada frase hablada dispara un gesto (pulso → avatar)
  const [pulso, setPulso] = useState(0);
  const [nombreVoz, setNombreVoz] = useState('');

  // ---------- ANIMACIÓN ----------
  // outfit: random por sesión (distinto al de la sesión anterior).
  const [outfit, setOutfit] = useState<RopaId>('denim');
  const [destello, setDestello] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recRef = useRef<Reconocimiento | null>(null);
  const chatAbortRef = useRef<AbortController | null>(null);
  const pensandoRef = useRef(false);
  const abortedReplyIdRef = useRef<number | null>(null);
  const geoRef = useRef<{ lat: number; lon: number } | null>(null);
  const idRef = useRef(1);
  const silencioRef = useRef(false);
  const visualTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pedidoRopaRef = useRef(false);
  const pulsoTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const limpiarPulsos = useCallback(() => {
    for (const t of pulsoTimersRef.current) clearTimeout(t);
    pulsoTimersRef.current = [];
  }, []);

  // ---------- ropa: distinta al azar en cada sesión (sin repetir la última) ----------
  useEffect(() => {
    let last: string | null = null;
    try {
      last = localStorage.getItem(LS_ROPA);
    } catch {
      /* sin almacenamiento */
    }
    const opciones = OUTFITS.filter((o) => o.id !== last);
    const elegido = opciones[Math.floor(Math.random() * opciones.length)].id;
    setOutfit(elegido);
    try {
      localStorage.setItem(LS_ROPA, elegido);
    } catch {
      /* sin almacenamiento */
    }
  }, []);

  const cambiarRopa = useCallback(
    (id: RopaId | 'siguiente') => {
      const idx = OUTFITS.findIndex((o) => o.id === outfit);
      const next: RopaId =
        id === 'siguiente' ? OUTFITS[(idx + 1) % OUTFITS.length].id : id;
      if (next === outfit) return;
      setOutfit(next);
      try {
        localStorage.setItem(LS_ROPA, next);
      } catch {
        /* sin almacenamiento */
      }
      setDestello(true);
      window.setTimeout(() => setDestello(false), 950);
    },
    [outfit]
  );

  // ---------- persistencia ----------
  useEffect(() => {
    try {
      const m = localStorage.getItem(LS_MEMORIA);
      if (m) setMemoria(JSON.parse(m));
      const h = localStorage.getItem(LS_HISTORIAL);
      if (h) {
        const arr = JSON.parse(h) as { role: 'user' | 'natsuki'; text: string }[];
        if (Array.isArray(arr) && arr.length > 0) {
          setMsgs(
            arr.slice(-40).map((x) => ({
              id: idRef.current++,
              role: x.role,
              text: x.text,
            }))
          );
          return;
        }
      }
    } catch {
      /* almacenamiento no disponible */
    }
    // saludo inicial
    void hablar(null, true);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        LS_HISTORIAL,
        JSON.stringify(
          msgs.slice(-40).map((m) => ({ role: m.role, text: m.text }))
        )
      );
    } catch {
      /* sin almacenamiento */
    }
  }, [msgs]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_MEMORIA, JSON.stringify(memoria));
    } catch {
      /* sin almacenamiento */
    }
  }, [memoria]);

  // ---------- reloj vivo ----------
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      const h = d.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
      const dia = d.toLocaleDateString('es-CO', { weekday: 'long' });
      setHoraReloj(`${dia} ${h}`);
    };
    tick();
    const iv = setInterval(tick, 15000);
    return () => clearInterval(iv);
  }, []);

  // ---------- contexto en vivo (chips del header) ----------
  const pedirContexto = useCallback(async () => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const ahora = new Date();
      const hora = `${ahora.toLocaleDateString('es-CO', { weekday: 'long' })} ${ahora.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}`;
      const q = new URLSearchParams({ hora, tz, fuente: geoRef.current ? 'gps' : 'zona' });
      if (geoRef.current) {
        q.set('lat', String(geoRef.current.lat));
        q.set('lon', String(geoRef.current.lon));
      }
      const r = await fetch(`/api/natsuki/contexto?${q.toString()}`);
      const j = (await r.json()) as { lugar?: string; clima?: string; fuente?: 'gps' | 'zona' };
      if (j.lugar && j.clima) {
        setCtx({ lugar: j.lugar, clima: j.clima, fuente: j.fuente ?? 'zona' });
      }
    } catch {
      /* chips esperan al próximo mensaje */
    }
  }, []);

  useEffect(() => {
    void pedirContexto();
  }, [pedirContexto]);

  // ---------- geolocalización (best effort, silenciosa) ----------
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const primero = !geoRef.current;
        geoRef.current = { lat: p.coords.latitude, lon: p.coords.longitude };
        if (primero) void pedirContexto();
      },
      () => {
        /* sin permiso: fallback zona horaria */
      },
      { timeout: 8000, maximumAge: 600000 }
    );
  }, [pedirContexto]);

  // ---------- micrófono disponible ----------
  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    setHayMic(!!(w.SpeechRecognition ?? w.webkitSpeechRecognition));
    calentarVoces();
    // las voces cargan asíncrono: rastrea la femenina elegida para el selector
    const busca = setInterval(() => {
      const v = vozEspañola();
      if (v) setNombreVoz(v.name);
    }, 700);
    const fin = setTimeout(() => clearInterval(busca), 9000);
    return () => {
      clearInterval(busca);
      clearTimeout(fin);
    };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [msgs, pensando]);

  // ---------- voz ----------
  // Habla visual: aunque el audio esté mudo o tarde, sus labios se mueven el
  // tiempo que dura su frase. Si el TTS devolvió la duración real del WAV,
  // se usa esa (exacta); si no, se estima por longitud del texto.
  const iniciarHablaVisual = useCallback(
    (texto: string, duracion?: number, conPulsos = false) => {
      const ms =
        duracion && duracion > 0.4
          ? Math.min(duracion * 1000 + 1400, 12500)
          : Math.min(2600 + texto.length * 62, 9500);
      if (visualTimerRef.current) clearTimeout(visualTimerRef.current);
      setHablando(true);
      visualTimerRef.current = setTimeout(() => {
        limpiarPulsos();
        setHablando(false);
      }, ms);
      // sin audio real: los gestos se estiman por frase (cada ~750 ms + largo)
      if (conPulsos) {
        const frases = texto
          .split(/(?<=[.!?…])\s+/)
          .map((s) => s.trim())
          .filter(Boolean);
        let t = 380;
        for (const f of frases.slice(0, 8)) {
          pulsoTimersRef.current.push(setTimeout(() => setPulso((p) => p + 1), t));
          t += Math.max(750, f.length * 66);
        }
      }
    },
    [limpiarPulsos]
  );

  const reproducir = useCallback(
    async (chunks: string[]) => {
      if (chunks.length === 0 || silencioRef.current) return;
      if (visualTimerRef.current) clearTimeout(visualTimerRef.current);
      setHablando(true);

      // El endpoint entrega MP3 base64. Declarar el MIME correcto evita que
      // algunos navegadores fallen al decodificar la voz.
      const audios = chunks.map((c) => {
        const audio = new Audio(`data:audio/mpeg;base64,${c}`);
        audio.preload = 'auto';
        audio.load();
        return audio;
      });

      try {
        for (const audio of audios) {
          if (silencioRef.current) break;
          setPulso((p) => p + 1);
          await new Promise<void>((resolve) => {
            audioRef.current = audio;
            let resuelto = false;
            const terminar = () => {
              if (resuelto) return;
              resuelto = true;
              resolve();
            };
            audio.onended = terminar;
            audio.onerror = terminar;
            audio.onabort = terminar;
            void audio.play().catch(terminar);
          });
        }
      } finally {
        audios.forEach((audio) => {
          audio.onended = null;
          audio.onerror = null;
          audio.onabort = null;
          audio.pause();
          audio.removeAttribute('src');
          audio.load();
        });
        limpiarPulsos();
        setHablando(false);
        audioRef.current = null;
      }
    },
    [limpiarPulsos]
  );

  // habla con la voz del navegador (VOZ PRINCIPAL) — SIEMPRE FEMENINA (v9):
  // solo salen voces de mujer, y si el PC no reporta género en el nombre se
  // feminiza igual subiendo el pitch (tonoFemenino). Habla POR FRASES con
  // ritmo natural y cada frase dispara un gesto del cuerpo (pulso).
  const hablarWeb = useCallback(
    (texto: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
      try {
        const synth = window.speechSynthesis;
        synth.cancel();
        const v = vozEspañola();
        // Nunca usar la voz predeterminada del sistema: puede ser de otro idioma.
        // Si no hay voz española identificada, el servidor Edge TTS toma el relevo.
        if (!v) return false;
        const tono = tonoFemenino(v.name);
        const frase = limpiarParaVoz(texto);
        if (!frase) return false;
        if (visualTimerRef.current) clearTimeout(visualTimerRef.current);
        setHablando(true);
        visualTimerRef.current = setTimeout(
          () => setHablando(false),
          Math.min(3200 + frase.length * 82, 30000)
        );

        // Una sola utterance evita el silencio artificial que aparece al
        // encolar cada oración como un audio separado.
        const utterance = new SpeechSynthesisUtterance(frase);
        if (v) utterance.voice = v;
        utterance.lang = v?.lang ?? 'es-CO';
        utterance.rate = 1.02;
        utterance.pitch = tono.pitch;
        utterance.onstart = () => setHablando(true);
        const terminar = () => {
          if (visualTimerRef.current) clearTimeout(visualTimerRef.current);
          setHablando(false);
        };
        utterance.onend = terminar;
        utterance.onerror = terminar;
        synth.speak(utterance);
        return true;
      } catch {
        setHablando(false);
        return false;
      }
    },
    [limpiarPulsos]
  );

  const pedirVoz = useCallback(
    async (texto: string, msgId: number) => {
      try {
        const r = await fetch('/api/natsuki/voice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ texto: limpiarParaVoz(texto) }),
        });
        const j = (await r.json()) as { chunks?: string[]; duracion?: number };
        const chunks = j.chunks ?? [];
        if (chunks.length > 0) {
          setMsgs((prev) => prev.map((m) => (m.id === msgId ? { ...m, audio: chunks } : m)));
          // Ajusta el estado visual a la duración estimada del audio.
          iniciarHablaVisual(texto, j.duracion);
          if (!silencioRef.current) await reproducir(chunks);
        } else if (!silencioRef.current) {
          // sin voz del servidor (cuota/error): habla el navegador en español
          const hablo = hablarWeb(limpiarParaVoz(texto));
          if (!hablo) iniciarHablaVisual(texto, undefined, true); // gestos estimados
        }
      } catch {
        /* sin voz esta vez: queda el habla visual */
        if (!silencioRef.current) {
          const hablo = hablarWeb(limpiarParaVoz(texto));
          if (!hablo) iniciarHablaVisual(texto, undefined, true);
        }
      }
    },
    [reproducir, hablarWeb, iniciarHablaVisual]
  );

  // ---------- cerebro ----------
  const hablar = useCallback(
    async (mensaje: string | null, saludo = false) => {
      if (pensandoRef.current) return;
      pensandoRef.current = true;
      setPensando(true);
      const controller = new AbortController();
      chatAbortRef.current = controller;
      let respuestaId: number | null = null;
      try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const ahora = new Date();
        const hora = `${ahora.toLocaleDateString('es-CO', { weekday: 'long' })} ${ahora.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}`;
        const historial = msgs.slice(-16)
          .filter((m) => m.id !== abortedReplyIdRef.current)
          .map((m) => ({ role: m.role === 'natsuki' ? 'assistant' : 'user', content: m.text }));
        abortedReplyIdRef.current = null;
        const id = idRef.current++;
        respuestaId = id;
        setMsgs((prev) => [...prev, { id, role: 'natsuki', text: '' }]);

        // La voz del navegador comienza por frases completas mientras el LLM
        // sigue generando. El texto se revela al iniciar cada frase hablada.
        // La voz del navegador estaba seleccionando voces del sistema (en este PC, rusa).
        // El texto sigue llegando en streaming; el audio se genera con Salomé Neural
        // desde /api/natsuki/voice al terminar la respuesta.
        const usarVozWeb = false;
        const synth = usarVozWeb ? window.speechSynthesis : null;
        if (synth) synth.cancel();
        let raw = '';
        let limpioAnterior = '';
        let bufferVoz = '';
        let textoVisible = '';
        let frasesPendientes = 0;
        let flujoTerminado = false;
        let recibioFinal = false;
        const voz = vozEspañola();
        const tono = voz ? tonoFemenino(voz.name) : { pitch: 1.02, feminizada: false };

        const mostrar = (frase: string) => {
          textoVisible += (textoVisible ? ' ' : '') + frase.trim();
          setMsgs((prev) => prev.map((m) => m.id === id ? { ...m, text: textoVisible } : m));
        };
        const comprobarFinVoz = () => {
          if (flujoTerminado && frasesPendientes === 0) setHablando(false);
        };
        const encolarFrase = (frase: string) => {
          const texto = frase.trim();
          if (!texto) return;
          if (!synth) {
            mostrar(texto);
            return;
          }
          const u = new SpeechSynthesisUtterance(texto);
          if (voz) u.voice = voz;
          u.lang = voz?.lang ?? 'es-CO';
          u.rate = 1.01;
          u.pitch = tono.pitch;
          frasesPendientes += 1;
          let iniciada = false;
          let cerrada = false;
          const cerrar = () => {
            if (cerrada) return;
            cerrada = true;
            frasesPendientes = Math.max(0, frasesPendientes - 1);
            comprobarFinVoz();
          };
          u.onstart = () => {
            iniciada = true;
            setHablando(true);
            mostrar(texto);
          };
          u.onend = cerrar;
          u.onerror = () => {
            if (!iniciada) mostrar(texto);
            cerrar();
          };
          synth.speak(u);
        };
        const procesarTexto = (nuevoRaw: string) => {
          raw += nuevoRaw;
          const limpio = parseNatsukiReply(raw).reply;
          const nuevo = limpio.slice(limpioAnterior.length);
          limpioAnterior = limpio;
          if (!nuevo) return;
          if (!synth || silencioRef.current) {
            setMsgs((prev) => prev.map((m) => m.id === id ? { ...m, text: limpio } : m));
            textoVisible = limpio;
            return;
          }
          bufferVoz += nuevo;
          // No se manda una oración al TTS hasta tener puntuación final:
          // evita cortar palabras y conserva la prosodia natural.
          while (true) {
            const corte = bufferVoz.search(/[.!?…](?:["'”’)]*)\s+/);
            if (corte < 0) break;
            const cierre = (bufferVoz.slice(corte + 1).match(/^["'”’)]*/) ?? [''])[0].length;
            const fin = corte + 1 + cierre;
            const frase = bufferVoz.slice(0, fin).trim();
            bufferVoz = bufferVoz.slice(fin).trimStart();
            encolarFrase(frase);
          }
        };
        const aplicarFinal = (j: {
          reply?: string; mood?: NatsukiMood; ropa?: RopaId;
          memoria?: string[]; memoriaCambio?: boolean;
          contextoUsado?: { lugar: string; clima: string; fuente: 'gps' | 'zona' };
          degradada?: boolean;
        }) => {
          recibioFinal = true;
          if (j.contextoUsado) setCtx(j.contextoUsado);
          if (j.memoriaCambio && j.memoria) setMemoria(j.memoria);
          if (!hablando) setMood(j.mood ?? 'base');
          if (j.ropa) {
            if (pedidoRopaRef.current && j.ropa === outfit) cambiarRopa('siguiente');
            else cambiarRopa(j.ropa);
          } else if (pedidoRopaRef.current) {
            cambiarRopa('siguiente');
          }
          pedidoRopaRef.current = false;
          const definitivo = j.reply ?? '';
          if (definitivo && definitivo.length > limpioAnterior.length) {
            procesarTexto(definitivo.slice(limpioAnterior.length));
          }
          if (!synth || silencioRef.current) {
            setMsgs((prev) => prev.map((m) => m.id === id ? { ...m, text: definitivo || textoVisible } : m));
            if (!synth && !silencioRef.current && definitivo) void pedirVoz(definitivo, id);
          } else if (bufferVoz.trim()) {
            encolarFrase(bufferVoz);
            bufferVoz = '';
          }
          flujoTerminado = true;
          comprobarFinVoz();
        };

        const payload = {
          mensaje,
          saludo,
          historial,
          memoria,
          contexto: {
            hora,
            lugar: ctx?.lugar,
            clima: ctx?.clima,
            consultarExterno: false,
            lat: geoRef.current?.lat,
            lon: geoRef.current?.lon,
            fuente: geoRef.current ? 'gps' as const : 'zona' as const,
            tz,
          },
        };
        const r = await fetch('/api/natsuki/chat/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify(payload),
        });
        if (!r.ok || !r.body) {
          // Compatibilidad: si el proveedor no ofrece streaming (por ejemplo,
          // el SDK Z.ai del entorno original), conserva el cerebro normal.
          const fallback = await fetch('/api/natsuki/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify(payload),
          });
          if (!fallback.ok) {
            const detalle = await fallback.text();
            throw new Error(detalle || `HTTP ${fallback.status}`);
          }
          const respuesta = await fallback.json() as {
            reply?: string; mood?: NatsukiMood; ropa?: RopaId;
            memoria?: string[]; memoriaCambio?: boolean;
            contextoUsado?: { lugar: string; clima: string; fuente: 'gps' | 'zona' };
            degradada?: boolean;
          };
          aplicarFinal(respuesta);
          return;
        }

        const reader = r.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        const procesarEvento = (linea: string) => {
          if (!linea.startsWith('data:')) return;
          try {
            const data = JSON.parse(linea.slice(5).trim()) as {
              type?: string; text?: string; reply?: string; mood?: NatsukiMood;
              ropa?: RopaId; memoria?: string[]; memoriaCambio?: boolean;
              contextoUsado?: { lugar: string; clima: string; fuente: 'gps' | 'zona' };
              degradada?: boolean;
            };
            if (data.type === 'delta' && data.text) procesarTexto(data.text);
            if (data.type === 'done') aplicarFinal(data);
          } catch {
            // Un evento incompleto se conserva en el búfer para la siguiente lectura.
          }
        };
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let salto: number;
          while ((salto = buffer.indexOf('\n')) >= 0) {
            const linea = buffer.slice(0, salto).replace(/\r$/, '');
            buffer = buffer.slice(salto + 1);
            if (linea) procesarEvento(linea);
          }
        }
        buffer += decoder.decode();
        if (buffer.trim()) procesarEvento(buffer.trim());
        reader.releaseLock();

        if (!recibioFinal) {
          const texto = parseNatsukiReply(raw).reply;
          if (!texto) throw new Error('El proveedor cerró el flujo sin respuesta.');
          aplicarFinal({ reply: texto, mood: 'base' });
        }
      } catch (error) {
        // Si Wil interrumpe para hablar, no insertar una respuesta de emergencia
        // ni dejar que el turno cancelado contamine la conversación.
        if (controller.signal.aborted) {
          if (respuestaId !== null) {
            abortedReplyIdRef.current = respuestaId;
            setMsgs((prev) => prev.filter((m) => m.id !== respuestaId));
          }
          return;
        }
        console.error('[natsuki] streaming fallback:', error instanceof Error ? error.message : error);
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
        const em = saludo
          ? saludoEmergencia(memoria.length > 0)
          : respuestaEmergencia(mensaje ?? '');
        const id = respuestaId ?? idRef.current++;
        setMsgs((prev) => respuestaId !== null
          ? prev.map((m) => m.id === id ? { ...m, text: em.reply, audio: undefined } : m)
          : [...prev, { id, role: 'natsuki', text: em.reply }]);
        if (!silencioRef.current) {
          // En errores del streaming no usar el sintetizador del navegador:
          // en algunos equipos devuelve una voz de idioma incorrecto.
          // Priorizar siempre el endpoint neural es-CO Salomé.
          void pedirVoz(em.reply, id);
          iniciarHablaVisual(em.reply, undefined, true);
        }
      } finally {
        if (chatAbortRef.current === controller) {
          chatAbortRef.current = null;
          pensandoRef.current = false;
          setPensando(false);
        }
      }
    },
    [msgs, memoria, ctx, hablando, cambiarRopa, hablarWeb, pedirVoz, iniciarHablaVisual, outfit]
  );

  // ---------- acciones ----------
  const enviar = useCallback(
    (texto: string) => {
      const t = texto.trim();
      if (!t || pensandoRef.current) return;
      setInteractuado(true);
      if (RE_PEDIDO_ROPA.test(t)) pedidoRopaRef.current = true;
      setEntrada('');
      setMsgs((prev) => [...prev, { id: idRef.current++, role: 'user', text: t }]);
      void hablar(t);
    },
    [hablar]
  );

  const toggleMic = useCallback(() => {
    if (grabando) {
      recRef.current?.stop();
      setGrabando(false);
      return;
    }
    const rec = crearReconocedor((t) => {
      setGrabando(false);
      enviar(t);
    });
    if (!rec) return;
    // Al comenzar a escucharte, cancela también la petición LLM en curso:
    // no debe seguir generando texto ni voz mientras Wil habla.
    chatAbortRef.current?.abort();
    chatAbortRef.current = null;
    pensandoRef.current = false;
    setPensando(false);
    audioRef.current?.pause();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setHablando(false);
    rec.onerror = () => setGrabando(false);
    recRef.current = rec;
    setInteractuado(true);
    try {
      rec.start();
      setGrabando(true);
    } catch {
      setGrabando(false);
    }
  }, [grabando, enviar]);

  // selector de voz: gira SOLO entre las femeninas españolas del PC de Wil
  const cambiarVoz = useCallback(() => {
    const fem = vocesFemeninas(vocesNavegador);
    const candidatas = fem.length > 0 ? fem : ordenarVoces(vocesNavegador);
    if (candidatas.length === 0) return;
    const idx = candidatas.findIndex((v) => v.name === nombreVoz);
    const sig = candidatas[(idx + 1 + candidatas.length) % candidatas.length];
    try {
      localStorage.setItem(LS_VOZ, sig.name);
    } catch {
      /* sin almacenamiento */
    }
    setNombreVoz(sig.name);
    // demo audible al instante: confirma con la nueva voz
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const synth = window.speechSynthesis;
        synth.cancel();
        const u = new SpeechSynthesisUtterance('¿Así mejor, mi amor?');
        u.voice = sig;
        u.lang = sig.lang;
        u.rate = 1.06;
        u.pitch = tonoFemenino(sig.name).pitch;
        synth.speak(u);
      } catch {
        /* sin audio ahora */
      }
    }
  }, [nombreVoz]);

  const silenciar = useCallback(() => {
    setSilencio((s) => {
      const proximo = !s;
      silencioRef.current = proximo;
      if (proximo) {
        audioRef.current?.pause();
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
        setHablando(false);
      }
      return proximo;
    });
  }, []);

  const limpiarChat = useCallback(() => {
    try {
      localStorage.removeItem(LS_HISTORIAL);
    } catch {
      /* sin almacenamiento */
    }
    setMsgs([]);
    idRef.current = 1;
    void hablar(null, true);
  }, [hablar]);

  const primerClic = useCallback(() => {
    if (!interactuado) {
      setInteractuado(true);
      // gesto del usuario: el video y el audio pueden arrancar ya (algunos
      // navegadores bloquean el autoplay aunque sea mudo; el primer toque
      // de Wil desbloquea TODO)
      window.dispatchEvent(new CustomEvent('natsuki-tap'));
    }
  }, [interactuado]);

  // ---------- render del escenario ----------
  const outfitActual = useMemo(() => outfitDe(outfit), [outfit]);

  return (
    <div
      className="fixed inset-0 flex flex-col lg:flex-row overflow-hidden bg-[#0d0b0e] text-white"
      onClick={primerClic}
    >
      {/* ============ ESCENARIO (cuerpo COMPLETO de pies a cabeza) ============ */}
      <section
        className="relative flex-[1.35] min-h-[50vh] lg:flex-[1.05] lg:min-h-0 lg:h-full overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse at 50% 18%, rgba(157,105,190,0.22), transparent 42%), radial-gradient(ellipse at 15% 82%, rgba(190,115,128,0.12), transparent 38%), linear-gradient(145deg, #17111e 0%, #090a12 52%, #1a101b 100%)',
        }}
      >
        <div className="absolute inset-0 flex items-center justify-center p-3 lg:p-8">
          <motion.div
            className="relative aspect-[1/2] w-auto h-full max-h-[88vh] max-w-full rounded-[28px] overflow-hidden natsuki-marco"
            initial={{ opacity: 0, scale: 0.97, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* partículas flotantes sobre el video */}
            {[...Array(6)].map((_, i) => (
              <span
                key={i}
                aria-hidden
                className="natsuki-particula"
                style={{
                  left: `${8 + i * 15}%`,
                  top: `${18 + ((i * 37) % 60)}%`,
                  animationDelay: `${i * 1.7}s`,
                  width: 5 + (i % 3) * 4,
                  height: 5 + (i % 3) * 4,
                }}
              />
            ))}

            {/* ===== AVATAR EN VIDEO REALISTA (gestos por frase, reposo vivo) ===== */}
            <AvatarVideo
              outfit={outfit}
              hablando={hablando}
              mood={mood}
              pensando={pensando}
              pulso={pulso}
            />

            {/* destello al cambiarse de ropa */}
            <AnimatePresence>
              {destello && (
                <motion.div
                  key="destello"
                  className="absolute inset-0 z-10 pointer-events-none"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 0.9, 0] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.85, times: [0, 0.22, 1], ease: 'easeInOut' }}
                  style={{
                    background:
                      'radial-gradient(closest-side at 50% 40%, rgba(255,236,205,0.7), rgba(255,201,161,0.22) 45%, transparent 72%)',
                  }}
                >
                  {[...Array(8)].map((_, i) => (
                    <span
                      key={i}
                      aria-hidden
                      className="natsuki-destello"
                      style={{
                        left: `${10 + i * 11}%`,
                        top: `${16 + ((i * 29) % 58)}%`,
                        animationDelay: `${i * 0.055}s`,
                        fontSize: 12 + (i % 3) * 5,
                      }}
                    >
                      ✦
                    </span>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* degradado inferior + identificación */}
            <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
            <div className="absolute bottom-0 inset-x-0 p-4 lg:p-5 flex items-end justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-60" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-violet-400" />
                  </span>
                  <span className="text-[22px] font-bold tracking-tight leading-none">NATSUKI</span>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/55">
                    en línea
                  </span>
                </div>
                <p className="mt-1 text-[12.5px] text-white/60">
                  Tu asistente paisa · {ctx ? `${ctx.fuente === 'gps' ? 'estás en' : 'aprox.'} ${ctx.lugar}` : 'conociéndote…'}
                </p>
              </div>

              {/* onda al hablar */}
              <AnimatePresence>
                {hablando && (
                  <motion.div
                    key="onda"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="flex items-end gap-[3px] h-7 px-3 py-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/10"
                    aria-label="Natsuki está hablando"
                  >
                    {[0, 1, 2, 3, 4].map((i) => (
                      <span key={i} className="natsuki-onda" style={{ animationDelay: `${i * 0.12}s` }} />
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ================= PANEL DE CONVERSACIÓN ================= */}
      <section className="relative flex-1 min-h-0 flex flex-col lg:h-full border-t lg:border-t-0 lg:border-l border-white/[0.07] bg-black/25 backdrop-blur-xl">
        {/* chips de contexto */}
        <header className="shrink-0 flex items-center gap-2 flex-wrap px-4 pt-4 pb-2">
          <span className="natsuki-chip">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden>
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
              <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <b className="capitalize">{horaReloj || '—'}</b>
          </span>
          <span className="natsuki-chip" title={ctx?.clima ?? 'esperando clima'}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M6 15a4 4 0 1 1 .6-7.96A5.5 5.5 0 0 1 17 8.5a3.75 3.75 0 0 1 .9 7.4"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path d="M8 18h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <b>{ctx ? ctx.clima.split(',')[0] : '—'}</b>
            <span className="opacity-70">{ctx ? `· ${ctx.lugar.split(',')[0]}` : ''}</span>
          </span>
          <button
            className="natsuki-chip natsuki-chip-btn"
            onClick={() => cambiarRopa('siguiente')}
            title={`Cambiar de ropa (ahora: ${outfitActual.nombre})`}
            aria-label="Cambiar de ropa"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M8.5 3.5 4 5.5l1.7 3.2 1.8-.7V20a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V8l1.8.7L20 5.5l-4.5-2a3.5 3.5 0 0 1-7 0Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
            <b>{outfitActual.nombre}</b>
          </button>
          <button
            className="natsuki-chip natsuki-chip-btn"
            onClick={cambiarVoz}
            title={`Voz de Natsuki: ${nombreVoz ? etiquetaVoz(nombreVoz) : 'automática femenina'} — clic para cambiar`}
            aria-label="Cambiar la voz de Natsuki"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M4 9v6h3l5 4V5L7 9H4Z" fill="currentColor" />
              <path d="M16.5 8.5a5 5 0 0 1 0 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <b className="max-w-[120px] truncate">{nombreVoz ? etiquetaVoz(nombreVoz) : 'voz femenina'}</b>
          </button>
          <button className="natsuki-chip natsuki-chip-btn" onClick={() => setVerMemoria((v) => !v)}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M12 21c-4.5-3-8-6.2-8-10a5 5 0 0 1 8-4 5 5 0 0 1 8 4c0 3.8-3.5 7-8 10Z"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
            <b>{memoria.length}</b>
            <span className="opacity-70">recuerdos</span>
          </button>
          <span className="flex-1" />
          <button
            className="natsuki-icono"
            onClick={silenciar}
            aria-label={silencio ? 'Activar voz' : 'Silenciar voz'}
            title={silencio ? 'Activar voz' : 'Silenciar voz'}
          >
            {silencio ? (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M4 9v6h3l5 4V5L7 9H4Z" fill="currentColor" />
                <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M4 9v6h3l5 4V5L7 9H4Z" fill="currentColor" />
                <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            )}
          </button>
          <button
            className="natsuki-icono"
            onClick={limpiarChat}
            aria-label="Empezar conversación de nuevo"
            title="Empezar de nuevo"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M4 4v5h5M4.5 9A8 8 0 1 1 4 13"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </header>

        {/* panel de recuerdos */}
        <AnimatePresence>
          {verMemoria && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="shrink-0 overflow-hidden px-4"
            >
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 mb-2 max-h-40 overflow-y-auto natsuki-scroll">
                {memoria.length === 0 ? (
                  <p className="text-[12.5px] text-white/50">
                    Todavía no guardo nada de ti. Cuéntame cosas y las recordaré, mi amor.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {memoria.map((m, i) => (
                      <li key={i} className="flex items-start justify-between gap-2 text-[12.5px] text-white/75">
                        <span>· {m}</span>
                        <button
                          className="text-white/35 hover:text-violet-300 shrink-0"
                          aria-label="Olvidar este recuerdo"
                          onClick={() => setMemoria((prev) => prev.filter((_, x) => x !== i))}
                        >
                          ✕
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* conversación */}
        <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto natsuki-scroll px-4 py-3 space-y-3">
          <AnimatePresence initial={false}>
            {msgs.map((m) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
                className={`flex items-end gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role === 'natsuki' && (
                  <span className="shrink-0 rounded-full overflow-hidden border border-white/15">
                    <MiniNatsuki outfit={outfit} />
                  </span>
                )}
                <div
                  className={
                    m.role === 'user'
                      ? 'max-w-[78%] rounded-[20px] rounded-br-md px-4 py-2.5 text-[14px] leading-relaxed bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-lg shadow-violet-900/30'
                      : 'max-w-[80%] rounded-[20px] rounded-bl-md px-4 py-2.5 text-[14px] leading-relaxed bg-white/[0.07] border border-white/10 text-white/92 backdrop-blur-md'
                  }
                >
                  {m.text}
                  {m.role === 'natsuki' && m.audio && (
                    <button
                      className="mt-1.5 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-violet-300 hover:text-violet-200"
                      onClick={() => void reproducir(m.audio!)}
                    >
                      ▶ escuchar de nuevo
                    </button>
                  )}
                </div>
              </motion.div>
            ))}

            {pensando && (
              <motion.div
                key="pensando"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-end gap-2"
              >
                <span className="rounded-full overflow-hidden border border-white/15">
                  <MiniNatsuki outfit={outfit} />
                </span>
                <div className="rounded-[20px] rounded-bl-md px-4 py-3 bg-white/[0.07] border border-white/10">
                  <span className="natsuki-tres-puntos" aria-label="Natsuki está pensando">
                    <i /><i /><i />
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* entrada */}
        <footer className="shrink-0 p-4 pt-1 pb-16 lg:pb-4">
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              enviar(entrada);
            }}
          >
            <div className="flex-1 flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.06] px-4 py-2.5 focus-within:border-violet-400/50 transition-colors">
              <input
                value={entrada}
                onChange={(e) => setEntrada(e.target.value)}
                placeholder={grabando ? 'Escuchándote…' : 'Dile algo a Natsuki…'}
                className="flex-1 bg-transparent outline-none text-[14px] placeholder:text-white/35"
                maxLength={500}
                aria-label="Mensaje para Natsuki"
              />
              {hayMic && (
                <button
                  type="button"
                  onClick={toggleMic}
                  aria-label={grabando ? 'Detener micrófono' : 'Hablar por micrófono'}
                  className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                    grabando
                      ? 'bg-violet-500 text-white animate-pulse'
                      : 'text-white/45 hover:text-white bg-white/[0.06]'
                  }`}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
                    <path d="M6 11a6 6 0 0 0 12 0M12 17v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={pensando || !entrada.trim()}
              aria-label="Enviar mensaje"
              className="shrink-0 w-11 h-11 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 disabled:opacity-40 flex items-center justify-center shadow-lg shadow-violet-900/40 transition-transform active:scale-95"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </form>
          <p className="mt-1.5 text-center text-[10.5px] text-white/30 lg:pr-24">
            Natsuki es una IA · te escucha, recuerda y te cuida · nada de lo que diga es asesoría financiera
          </p>
        </footer>
      </section>
    </div>
  );
}
