// Deploy gate (T-0091): every licensed asset shipped in dist/assets must have a
// LICENSES.md row whose status is `cleared` or `owner-made` (T-1678); `blocked` never ships. Not part of `gate`; only pages.yml runs it.
// Also checks every LICENSES.md row: allowed status, and 3d/ rows need a prompt id and a provenance file.
// Usage: node tools/ci/release-assets.ts [distDir] [licensesFile] [provenanceDir]
// Exit 0 all shippable (`cleared` or `owner-made`), 1 some file not shippable, without a row or a bad row, 2 dist missing.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parseLicences } from './asset-licences.ts';

const root = join(import.meta.dirname, '..', '..');
const dist = process.argv[2] ?? join(root, 'dist');
const licenses = process.argv[3] ?? join(root, 'public', 'assets', 'LICENSES.md');
const provenance = process.argv[4] ?? join(root, 'art', 'provenance');
const assetsDir = join(dist, 'assets');

if (!existsSync(assetsDir)) {
  console.error(`release-assets: ${assetsDir} is missing; run the build first`);
  process.exit(2);
}

// `blocked` fails even when the file is not shipped, on purpose: docs/ASSET-LICENSES.md says no row may be blocked.
const ALLOWED = ['unknown', 'owner-made-unconfirmed', 'owner-made', 'ai-generated-unreviewed', 'reviewed', 'cleared'];
// Statuses that may ship (docs/ASSET-LICENSES.md): owner-made is the owner's written statement.
const SHIPPABLE = ['cleared', 'owner-made'];
const rows = parseLicences(readFileSync(licenses, 'utf8'));
const status = new Map(rows.map((r) => [r.file, r.status.toLowerCase()]));

const badRows: string[] = [];
for (const r of rows) {
  if (r.status.toLowerCase() === 'blocked') badRows.push(`${r.file}: status is blocked and can never ship`);
  else if (!ALLOWED.includes(r.status.toLowerCase())) badRows.push(`${r.file}: bad status "${r.status}"`);
  if (r.file.startsWith('3d/')) {
    if (!/\bprompt\s+\S+/i.test(r.source)) badRows.push(`${r.file}: no prompt id in Source`);
    if (!existsSync(join(provenance, `${r.file}.json`))) badRows.push(`${r.file}: no provenance file`);
  }
}
if (badRows.length > 0) {
  console.error(`release-assets: ${badRows.length} bad licence row(s):\n${badRows.join('\n')}`);
  process.exit(1);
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
  if (s === undefined || !SHIPPABLE.includes(s)) bad.push(`${rel} (${s === undefined ? 'no row' : s})`);
}

if (bad.length > 0) {
  console.error(`release-assets: ${bad.length} shipped file(s) not shippable (cleared or owner-made):\n${bad.join('\n')}`);
  process.exit(1);
}
console.log('release-assets: all shipped assets shippable (cleared or owner-made)');
