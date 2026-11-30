import { cpSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'server', 'src');
const backup = join(root, '.server-src-backup');

if (!existsSync(src)) {
  console.error('[prebuild] server/src missing');
  process.exit(1);
}

rmSync(backup, { recursive: true, force: true });
cpSync(src, backup, { recursive: true });
console.log('[prebuild] backed up server/src');