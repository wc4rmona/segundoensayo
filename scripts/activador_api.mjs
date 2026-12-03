// Sonda-activador: espera a que el API salga del 429 y EN CUANTO abra corre
// el pipeline completo de Natsuki v8 (bases del cuerpo nuevo + 12 videos +
// pósters + manifest) y la prueba de voces (ganadora.json). Todo reanudable:
// si se agota el tiempo, la próxima ola cron lo continúa.
// Presupuesto: ~55 min en total. Log en scripts/activador.log
import ZAI from 'z-ai-web-dev-sdk';
import { execSync } from 'child_process';
import fs from 'fs';

const LOG = '/home/z/my-project/scripts/activador.log';
const log = (m) => {
  const t = new Date().toLocaleTimeString('es-CO');
  fs.appendFileSync(LOG, `[${t}] ${m}\n`);
};
fs.writeFileSync(LOG, '');

const run = (cmd) => {
  try {
    execSync(cmd, { cwd: '/home/z/my-project', timeout: 590000, stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
};

const zai = await ZAI.create();
let abrio = false;
for (let i = 0; i < 30; i++) {
  try {
    await zai.chat.completions.create({
      messages: [{ role: 'user', content: 'di listo' }],
      thinking: { type: 'disabled' },
    });
    log('API ABIERTO — arranca el pipeline v8');
    abrio = true;
    break;
  } catch {
    log(`intento ${i + 1}: sigue 429`);
    await new Promise((r) => setTimeout(r, 95000));
  }
}

if (!abrio) {
  log('nunca abrió en ~47 min — lo dejan las olas cron (13:30 y 20:00)');
  process.exit(0);
}

// cuerpo nuevo + videos (reanudable; hasta 3 pasadas)
for (let p = 1; p <= 3; p++) {
  log(`pasada ${p} del pipeline de activos...`);
  if (run('timeout 570 bun scripts/natsuki_v8_assets.mjs')) {
    log('pasada terminó bien');
    break;
  }
  log('pasada terminó con errores o timeout — espera 3 min y reintenta');
  await new Promise((r) => setTimeout(r, 180000));
}

// prueba de voces -> ganadora.json
if (!fs.existsSync('/home/z/my-project/scripts/tmp-v8/ganadora.json')) {
  log('corre la prueba de voces...');
  if (run('timeout 570 bun scripts/califica_voces_v8.mjs')) log('voz ganadora lista');
  else log('prueba de voces falló — la ola cron lo reintentará');
} else {
  log('ganadora.json ya existía');
}

const bases = fs.readdirSync('/home/z/my-project/scripts/tmp-v8/bases').filter((f) => f.endsWith('.png'));
const videos = fs.readdirSync('/home/z/my-project/public/natsuki/videos').filter((f) => f.endsWith('.mp4'));
log(`RESUMEN: bases=${bases.length}/6, videos=${videos.length}, ganadora=${fs.existsSync('/home/z/my-project/scripts/tmp-v8/ganadora.json') ? 'sí' : 'no'}`);
