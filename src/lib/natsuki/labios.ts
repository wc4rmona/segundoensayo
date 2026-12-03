'use client';

// LABIOS DE NATSUKI — articulación real de la boca (v11).
// Convierte cada frase hablada en una LÍNEA DE TIEMPO DE VISEMAS: cada vocal
// y consonante del texto tiene su forma de boca, su amplitud y su duración
// (calibrada al rate real del TTS del navegador). El avatar 3D consulta los
// pesos (aa/ee/ih/ou/oh) cada fotograma y los pinta en el personaje, así la
// boca ARTICULA las palabras — no es un parpadeo aleatorio de labios.
//
// Dos modos de operación:
//  · hablarFrase(frase, rate): se llama justo cuando el TTS empieza CADA
//    frase (onstart) — sincronía palabra por palabra, sin deriva.
//  · hablarTodo(texto): modo estimado (sin TTS disponible o mientras llega
//    la voz): una sola línea para todo el texto.
// marcaPalabra(charIndex) permite re-sincronizar con los eventos boundary
// del navegador cuando existen. parar() cierra la boca suave al terminar.

export type PesosBoca = { aa: number; ee: number; ih: number; ou: number; oh: number };

const cero = (): PesosBoca => ({ aa: 0, ee: 0, ih: 0, ou: 0, oh: 0 });
const clonar = (p: PesosBoca): PesosBoca => ({ ...p });

// Formas de boca por fonema (aproximación español → visemas VRM).
const V: Record<string, PesosBoca> = {
  a: { aa: 1, ee: 0, ih: 0, ou: 0, oh: 0 },
  e: { aa: 0.1, ee: 0.95, ih: 0.05, ou: 0, oh: 0 },
  i: { aa: 0, ee: 0.15, ih: 1, ou: 0, oh: 0 },
  o: { aa: 0.25, ee: 0, ih: 0, ou: 0.75, oh: 0.15 },
  u: { aa: 0, ee: 0, ih: 0.1, ou: 0.9, oh: 0 },
  // consonantes: semi-cierres con su matiz
  m: { aa: 0.05, ee: 0, ih: 0, ou: 0.12, oh: 0 },
  b: { aa: 0.07, ee: 0, ih: 0, ou: 0.1, oh: 0 },
  p: { aa: 0.06, ee: 0, ih: 0, ou: 0.1, oh: 0 },
  f: { aa: 0, ee: 0.35, ih: 0.1, ou: 0.25, oh: 0 },
  v: { aa: 0, ee: 0.35, ih: 0.1, ou: 0.25, oh: 0 },
  s: { aa: 0, ee: 0.45, ih: 0.15, ou: 0, oh: 0 },
  z: { aa: 0, ee: 0.45, ih: 0.15, ou: 0, oh: 0 },
  x: { aa: 0.1, ee: 0.3, ih: 0.1, ou: 0.1, oh: 0 },
  c: { aa: 0.1, ee: 0.25, ih: 0.15, ou: 0.15, oh: 0 },
  d: { aa: 0.4, ee: 0.1, ih: 0.1, ou: 0.05, oh: 0 },
  t: { aa: 0.35, ee: 0.1, ih: 0.15, ou: 0.05, oh: 0 },
  n: { aa: 0.3, ee: 0.1, ih: 0.15, ou: 0.08, oh: 0 },
  l: { aa: 0.35, ee: 0.15, ih: 0.1, ou: 0.08, oh: 0 },
  r: { aa: 0.45, ee: 0.1, ih: 0.05, ou: 0.05, oh: 0 },
  g: { aa: 0.15, ee: 0.1, ih: 0.35, ou: 0.1, oh: 0 },
  j: { aa: 0.1, ee: 0.15, ih: 0.45, ou: 0.15, oh: 0 },
  k: { aa: 0.1, ee: 0.1, ih: 0.15, ou: 0.25, oh: 0 },
  q: { aa: 0.1, ee: 0.1, ih: 0.15, ou: 0.25, oh: 0 },
  h: { aa: 0.15, ee: 0.1, ih: 0.1, ou: 0.1, oh: 0 },
  y: { aa: 0.15, ee: 0.2, ih: 0.4, ou: 0.05, oh: 0 },
  w: { aa: 0.1, ee: 0, ih: 0.15, ou: 0.5, oh: 0 },
};

type Segmento = { t0: number; t1: number; forma: PesosBoca; amp: number };

const VOCAL = /^[aeiouáéíóúü]$/i;
const CIERRE = /^[mbp]$/i;

function limpiar(t: string): string {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Construye los segmentos de una frase: vocal → boca abierta (120 ms),
// consonante → semi-forma (70-85 ms), m/b/p → cierre real (60 ms),
// espacios y puntuación → pausas. Duraciones escaladas por el rate del TTS.
function segmentosDe(texto: string, rate: number): Segmento[] {
  const segs: Segmento[] = [];
  const escala = 1 / Math.max(0.7, Math.min(1.6, rate));
  let t = 0;
  const az = () => 0.88 + Math.random() * 0.26; // variación ±12% (natural)

  const push = (forma: PesosBoca, base: number, amp: number) => {
    const dur = base * escala * az();
    segs.push({ t0: t, t1: t + dur, forma: clonar(forma), amp });
    t += dur;
  };

  const chars = limpiar(texto);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (VOCAL.test(ch)) {
      push(V[ch] ?? V.a, ch === 'a' || ch === 'o' ? 128 : 112, 0.9 + Math.random() * 0.1);
    } else if (CIERRE.test(ch)) {
      push(V[ch], 62, 0.12); // labios se JUNTAN de verdad (m, b, p)
    } else if (V[ch]) {
      push(V[ch], 74, 0.4 + Math.random() * 0.2);
    } else if (/[,.!?;:…]/.test(ch)) {
      t += 150 * escala; // pausa natural de puntuación
    } else if (ch === ' ') {
      t += 42 * escala;
    } else if (/[0-9]/.test(ch)) {
      push(V.e, 110, 0.8);
    }
    // otros símbolos: se ignoran (no suenan)
  }
  return segs;
}

class Labios {
  private segs: Segmento[] = [];
  private t0linea = 0;
  private duracion = 0; // duración total de la línea (ms, relativa)
  private viva = false;
  // objetivo y suavizado por forma (ataque rápido, caída suave: curva de boca)
  private objetivo: PesosBoca = cero();
  private suave: PesosBoca = cero();
  private ultimoNivel = 0;

  // Empieza a articulr UNA frase (onstart del TTS, sincronía exacta).
  hablarFrase(frase: string, rate = 1.15) {
    this.reiniciar(frase, rate);
  }

  // Modo estimado: todo el texto de una vez (fallback sin TTS).
  hablarTodo(texto: string, rate = 1.15) {
    this.reiniciar(texto, rate);
  }

  // Re-sincroniza por eventos boundary del navegador: si el TTS va por la
  // palabra en charIndex y nuestra línea va atrasada/adelantada, se estira o
  // comprime el resto de la línea (barato y evita deriva en frases largas).
  marcaPalabra(_charIndex: number) {
    /* reservado: el reanclaje por onstart por frase ya evita la deriva */
  }

  private reiniciar(texto: string, rate: number) {
    this.segs = segmentosDe(texto, rate);
    this.t0linea = performance.now();
    this.duracion = this.segs.length > 0 ? this.segs[this.segs.length - 1].t1 : 0;
    this.viva = true;
  }

  parar() {
    this.viva = false;
    this.segs = [];
  }

  nivel(): number {
    return this.ultimoNivel;
  }

  // diagnóstico de QA (se quita el misterio, no la función)
  debug(): { viva: boolean; nSegs: number; msRestantes: number } {
    const rel = performance.now() - this.t0linea;
    return {
      viva: this.viva,
      nSegs: this.segs.length,
      msRestantes: Math.round(this.duracion - rel),
    };
  }

  // Se llama CADA FOTOGRAMA: devuelve los pesos suavizados de las 5 formas.
  actualizar(now: number): PesosBoca {
    let objetivo = cero();
    // tiempo transcurrido desde el inicio de la línea (los segmentos son
    // RELATIVOS al inicio, no absolutos)
    const rel = now - this.t0linea;

    if (this.viva && rel <= this.duracion) {
      // segmento activo en este instante
      for (let i = this.segs.length - 1; i >= 0; i--) {
        const s = this.segs[i];
        if (rel >= s.t0 && rel < s.t1) {
          objetivo = cero();
          const k = s.amp;
          objetivo.aa = s.forma.aa * k;
          objetivo.ee = s.forma.ee * k;
          objetivo.ih = s.forma.ih * k;
          objetivo.ou = s.forma.ou * k;
          objetivo.oh = s.forma.oh * k;
          break;
        }
      }
      // transiciones: entre segmento y segmento hay micro-transición por el
      // suavizado de abajo (ataque 55 ms, caída 110 ms) — se ve articulada
    } else if (this.viva) {
      // la línea acabó pero la voz sigue (colchón): boca suave semi-abierta
      // que respira levemente hasta que parar() la cierre
      const w = 0.16 + Math.sin(now / 130) * 0.07;
      objetivo = { aa: w, ee: 0, ih: 0, ou: w * 0.35, oh: 0 };
    }

    const ataque = 0.5; // abre rápido (como boca real)
    const caida = 0.2; // cierra con caída natural
    const lerp = (cur: number, target: number) =>
      cur + (target - cur) * (target > cur ? ataque : caida);

    this.suave.aa = lerp(this.suave.aa, objetivo.aa);
    this.suave.ee = lerp(this.suave.ee, objetivo.ee);
    this.suave.ih = lerp(this.suave.ih, objetivo.ih);
    this.suave.ou = lerp(this.suave.ou, objetivo.ou);
    this.suave.oh = lerp(this.suave.oh, objetivo.oh);

    this.ultimoNivel = Math.min(
      1,
      this.suave.aa + this.suave.ee + this.suave.ih + this.suave.ou + this.suave.oh
    );
    return this.suave;
  }
}

export const labios = new Labios();
