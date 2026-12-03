// Selección de VOZ para NATSUKI — SOLO voces femeninas (pedido de Wil v9:
// "tiene voz de hombre, cámbialo, debe sonar a chica sexy").
// Funciones puras (sin window) para poder probarlas con bun aparte.
//
// Regla de oro: PRIMERO el género (mujer), después la calidad y el acento.
// Las voces neuronales (Edge/Windows 11: "Microsoft ... Online (Natural)")
// suenan a persona real; "Google español" (Chrome) es el buen respaldo.

export const RE_VOZ_MASCULINA =
  /jorge|diego|juan\b|carlos|andr[eé]s|mateo|[aá]lvaro|gonzalo|pablo|rafael|samuel|daniel|tom[aá]s|miguel|fernando|jos[eé]|jes[uú]s|luis\b|vicente|liam|\bmale\b|masculin|voz de hombre/i;

export const RE_VOZ_FEMENINA =
  /salom[eé]|elvira|helena|paulina|m[oó]nica|dalia|sabina|ximena|camila|isabela|catalina|esperanza|luna\b|luciana|matilde|paloma|vera\b|luc[ií]a|milena|karina|soledad|flora|yolanda|estrella|abril|elena|irene|laia|salma|tania|female|femenina|mujer/i;

// Puntaje: menor = mejor. Las voces de hombre quedan descartadas (90+).
export function puntajeVoz(v: { name: string; lang: string }): number {
  const nombre = v.name;
  const femenina = RE_VOZ_FEMENINA.test(nombre);
  const masculina = RE_VOZ_MASCULINA.test(nombre);
  const neural = /natural|neural|online/i.test(nombre);
  const co = /[-_]CO/i.test(v.lang);
  const lat = /419|MX|US/i.test(v.lang);
  if (masculina && !femenina) return 90; // voz de hombre: DESCARTADA
  if (femenina && neural && co) return 0; // neuronal colombiana (Salomé…)
  if (femenina && neural && lat) return 1; // neuronal latina (Dalia…)
  if (femenina && neural) return 2; // neuronal (Elvira es-ES… suena humana)
  if (femenina && /google/i.test(nombre)) return 3;
  if (femenina && co) return 4;
  if (femenina && lat) return 5;
  if (femenina) return 6;
  if (/google/i.test(nombre)) return 10; // Google español (voz mujer de Chrome)
  if (neural) return 11; // neuronal de género desconocido en el nombre
  return 20; // clásica sin género conocido: se feminiza subiendo el pitch
}

// Españolas primero por género/calidad.
export function ordenarVoces<T extends { name: string; lang: string }>(voces: T[]): T[] {
  return [...voces]
    .filter((v) => v.lang.toLowerCase().startsWith('es'))
    .sort((a, b) => puntajeVoz(a) - puntajeVoz(b));
}

// Solo las femeninas identificables, mejor primero (para el selector de Wil).
export function vocesFemeninas<T extends { name: string; lang: string }>(voces: T[]): T[] {
  return ordenarVoces(voces).filter((v) => puntajeVoz(v) < 90);
}

// Pitch y ritmo "chica sexy" según la voz elegida:
// - femenina conocida: pitch alegre 1.14–1.19 (suena dulce, no chillona)
// - género desconocido: pitch 1.30 (feminización segura)
// - masculina (no debería llegar): pitch 1.35
export function tonoFemenino(nombre: string): { pitch: number; feminizada: boolean } {
  if (RE_VOZ_FEMENINA.test(nombre) && !RE_VOZ_MASCULINA.test(nombre)) {
    return { pitch: 1.14 + Math.random() * 0.05, feminizada: false };
  }
  if (RE_VOZ_MASCULINA.test(nombre)) return { pitch: 1.35, feminizada: true };
  return { pitch: 1.3, feminizada: true };
}

// Nombre corto para el chip del selector ("Microsoft Salomé Online (Natural)
// - Spanish (Colombia)" → "Salomé (Spanish)").
export function etiquetaVoz(nombre: string): string {
  return nombre
    .replace(/microsoft\s*/gi, '')
    .replace(/online\s*\(natural\)/gi, '')
    .replace(/\bnatural\b/gi, '')
    .replace(/spanish\s*\(([^)]+)\)/gi, '($1)')
    .replace(/google\s*/gi, 'Google ')
    .replace(/es[-_](CO|419|MX|US|ES)/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
