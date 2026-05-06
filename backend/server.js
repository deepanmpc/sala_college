import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const distServerPath = resolve(__dirname, 'dist/server.js');

if (!existsSync(distServerPath)) {
  console.log('Building backend before start...');
  execSync('npm run build', {
    stdio: 'inherit',
    cwd: __dirname,
  });
}

await import('./dist/server.js');