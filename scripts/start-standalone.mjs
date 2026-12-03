// Arranque del servidor standalone sin sintaxis exclusiva de Unix.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const server = path.resolve('.next', 'standalone', 'server.js');
if (!fs.existsSync(server)) {
  console.error('No existe .next/standalone/server.js. Ejecuta: npm run build');
  process.exit(1);
}

process.env.NODE_ENV = 'production';
process.env.PORT ??= '3000';
// Solo accesible desde este PC por defecto. Para acceso desde la red local,
// define HOSTNAME=0.0.0.0 antes de iniciar el proceso.
process.env.HOSTNAME ??= '127.0.0.1';

const child = spawn(process.execPath, [server], {
  cwd: process.cwd(),
  env: process.env,
  stdio: 'inherit',
  windowsHide: false,
});

child.on('error', (error) => {
  console.error('No se pudo iniciar Natsuki:', error.message);
  process.exitCode = 1;
});
child.on('exit', (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => child.kill(signal));
}
