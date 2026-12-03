// Copia los recursos que Next.js standalone omite por diseño.
// Compatible con Windows, macOS y Linux (sin depender de cp/rm del shell).
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const standalone = path.join(root, '.next', 'standalone');
const publicDir = path.join(root, 'public');
const staticDir = path.join(root, '.next', 'static');

if (!fs.existsSync(path.join(standalone, 'server.js'))) {
  console.error('No existe .next/standalone/server.js. Ejecuta primero: npm run build (next build).');
  process.exit(1);
}
if (!fs.existsSync(staticDir)) {
  console.error('No existe .next/static. La compilación no generó los recursos estáticos.');
  process.exit(1);
}

fs.mkdirSync(path.join(standalone, '.next'), { recursive: true });
if (fs.existsSync(publicDir)) {
  fs.cpSync(publicDir, path.join(standalone, 'public'), { recursive: true, force: true });
}
fs.cpSync(staticDir, path.join(standalone, '.next', 'static'), { recursive: true, force: true });

console.log('Standalone listo: public/ y .next/static/ copiados correctamente.');
