// PRUEBA v9: la selección de voz de Natsuki NUNCA puede ser masculina.
// Corre con: bun scripts/prueba_voces_v9.ts
import {
  ordenarVoces,
  vocesFemeninas,
  puntajeVoz,
  tonoFemenino,
  etiquetaVoz,
} from '../src/lib/natsuki/voces-navegador';

type V = { name: string; lang: string };

const PC_WIL: V[] = [
  // típicas de un PC con Windows + Edge/Chrome en español:
  { name: 'Microsoft Jorge - Spanish (Spain)', lang: 'es-ES' },          // HOMBRE
  { name: 'Microsoft Carlos - Spanish (Colombia)', lang: 'es-CO' },      // HOMBRE
  { name: 'Microsoft Álvaro Online (Natural) - Spanish (Spain)', lang: 'es-ES' }, // HOMBRE
  { name: 'Microsoft Salomé Online (Natural) - Spanish (Colombia)', lang: 'es-CO' },
  { name: 'Microsoft Dalia Online (Natural) - Spanish (Mexico)', lang: 'es-MX' },
  { name: 'Microsoft Elvira Online (Natural) - Spanish (Spain)', lang: 'es-ES' },
  { name: 'Google español', lang: 'es-ES' },
  { name: 'Sabina', lang: 'es-CO' },
  { name: 'Helena', lang: 'es-ES' },
  { name: 'Spanish (Mexico)', lang: 'es-MX' }, // género desconocido en el nombre
];

console.log('== Orden completo (mejor primero) ==');
for (const v of ordenarVoces(PC_WIL)) {
  console.log(`  ${String(puntajeVoz(v)).padStart(3)}  ${v.name}`);
}

const elegida = ordenarVoces(PC_WIL)[0];
const fem = vocesFemeninas(PC_WIL);
console.log('\nELEGIDA AUTOMÁTICA:', elegida.name, '| lang', elegida.lang);
console.log('TONO:', JSON.stringify(tonoFemenino(elegida.name)));
console.log('FEMENINAS DISPONIBLES (selector):', fem.map((v) => v.name).length);

// caso extremo: PC sin ninguna voz femenina identificable
const SOLO_HOMBRES: V[] = PC_WIL.filter((v) => puntajeVoz(v) >= 90);
const elegida2 = ordenarVoces(SOLO_HOMBRES)[0];
console.log('\n== Caso extremo: solo voces masculinas ==');
console.log('ELEGIDA:', elegida2.name, '| TONO:', JSON.stringify(tonoFemenino(elegida2.name)));

// etiqueta corta para el chip
console.log('\nETIQUETA:', etiquetaVoz('Microsoft Salomé Online (Natural) - Spanish (Colombia)'));

// ---- aserciones duras ----
const fallos: string[] = [];
if (!elegida.name.includes('Salomé')) fallos.push(`debió elegir Salomé, eligió: ${elegida.name}`);
const pitchFem = tonoFemenino(elegida.name).pitch;
if (pitchFem < 1.1 || pitchFem > 1.25) fallos.push(`pitch femenino fuera de rango: ${pitchFem}`);
if (fem.some((v) => puntajeVoz(v) >= 90)) fallos.push('una voz masculina se coló al selector femenino');
if (elegida2 && tonoFemenino(elegida2.name).pitch < 1.3) {
  fallos.push('con solo voces masculinas, el pitch debió feminizarse a 1.35');
}
if (fallos.length === 0) {
  console.log('\nOK: la voz de Natsuki SIEMPRE sale mujer.');
  process.exit(0);
} else {
  console.error('\nFALLOS:', fallos);
  process.exit(1);
}
