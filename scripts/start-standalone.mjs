// Arranque del servidor standalone sin sintaxis exclusiva de Unix.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import nextEnv from '@next/env';
const { loadEnvConfig } = nextEnv;

// El servidor standalone no debe depender de que el proceso padre haya
// exportado manualmente las variables. Carga .env.local y los archivos
// de entorno de Next antes de crear el proceso del servidor.
loadEnvConfig(process.cwd());

const server = path.resolve('.next', 'standalone', 'server.js');
if (!fs.existsSync(server)) {
  console.error('No existe .next/standalone/server.js. Ejecuta: npm run build');
  process.exit(1);
}

process.env.NODE_ENV = 'production';
// Normaliza variables de red: un espacio al final de HOSTNAME impide
// que Node resuelva incluso una dirección IP literal en Windows.
process.env.PORT = (process.env.PORT ?? '3000').trim() || '3000';
// Solo accesible desde este PC por defecto. Para acceso desde la red local,
// define HOSTNAME=0.0.0.0 antes de iniciar el proceso.
process.env.HOSTNAME = (process.env.HOSTNAME ?? '').trim() || '127.0.0.1';
console.log(`[Natsuki] Escuchando en ${process.env.HOSTNAME}:${process.env.PORT}`);

const provider = process.env.NATSUKI_LLM_PROVIDER ??
  (process.env.OPENAI_API_KEY ? 'openai' : process.env.ZAI_API_KEY ? 'zai' : 'unconfigured');
const hasKey = provider === 'openai'
  ? Boolean(process.env.OPENAI_API_KEY)
  : provider === 'zai'
    ? Boolean(process.env.ZAI_API_KEY)
    : Boolean(process.env.NATSUKI_LLM_API_KEY);
const hasBase = provider === 'openai'
  ? Boolean(process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1')
  : provider === 'zai'
    ? Boolean(process.env.ZAI_BASE_URL ?? 'https://api.z.ai/api/paas/v4')
    : Boolean(process.env.NATSUKI_LLM_BASE_URL);
console.log(`[Natsuki] Proveedor: ${provider}; API key: ${hasKey ? 'detectada' : 'NO DETECTADA'}; Base URL: ${hasBase ? 'detectada' : 'NO DETECTADA'}`);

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
