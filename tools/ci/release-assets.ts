// Deploy gate (T-0091): every licensed asset shipped in dist/assets must have a
// LICENSES.md row whose status is exactly `cleared`. Not part of `gate`; only pages.yml runs it.
// Usage: node tools/ci/release-assets.ts [distDir] [licensesFile]
// Exit 0 all cleared, 1 some file not cleared or without a row, 2 dist missing.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = join(import.meta.dirname, '..', '..');
const dist = process.argv[2] ?? join(root, 'dist');
const licenses = process.argv[3] ?? join(root, 'public', 'assets', 'LICENSES.md');
const assetsDir = join(dist, 'assets');

if (!existsSync(assetsDir)) {
  console.error(`release-assets: ${assetsDir} is missing; run the build first`);
  process.exit(2);
}

// Same row parsing as src/game/licenses.test.ts.
const status = new Map<string, string>();
for (const line of readFileSync(licenses, 'utf8').split('\n')) {
  if (!line.startsWith('| `')) continue;
  const c = line.split('|').map((s) => s.trim());
  status.set((c[1] ?? '').replaceAll('`', ''), (c[5] ?? '').toLowerCase());
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

// Vite emits hashed code (dist/assets/*.js, *.css, *.map) directly in dist/assets; that is
// code, not a licensed asset. LICENSES.md is copied from public/ and is documentation.
const viteOutput = /^[^/]+\.(js|css|map)$/;

const bad: string[] = [];
for (const f of walk(assetsDir)) {
  const rel = relative(assetsDir, f).split('\\').join('/');
  if (rel === 'LICENSES.md' || viteOutput.test(rel)) continue;
  const s = status.get(rel);
  if (s !== 'cleared') bad.push(`${rel} (${s === undefined ? 'no row' : s})`);
}

if (bad.length > 0) {
  console.error(`release-assets: ${bad.length} shipped file(s) not cleared:\n${bad.join('\n')}`);
  process.exit(1);
}
console.log('release-assets: all shipped assets cleared');
