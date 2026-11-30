/**
 * SDK build may rewrite server/src/index.js. Restore real server sources after admin+server build.
 */
import { cpSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const backup = join(root, '.server-src-backup');

if (!existsSync(backup)) {
  console.warn('[postbuild] no .server-src-backup; skip restore');
  process.exit(0);
}

cpSync(backup, join(root, 'server', 'src'), { recursive: true, force: true });
console.log('[postbuild] restored server/src from backup');