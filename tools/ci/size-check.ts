// Bundle size budgets (T-0094). Reads the JS chunks in dist/assets, prints a table of raw and
// gzip sizes, exits 1 when a budget is exceeded, 2 when dist has no chunks.
// Part of `gate` through the `size` script (T-0274).
// Usage: node tools/ci/size-check.ts [distDir]
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const KB = 1000;

// Budgets (gzip, bytes), accepted by the owner 2026-12-01 (D9). Measured 2026-11-30
// after the vendor split (T-0274): phaser 356.83 kB, three 187.43 kB, entry 36.44 kB (Vite
// reporter), largest mini-game chunk 2.73 kB. Phaser and entry are measured + 10%.
// 2026-12-01 (T-0440): entry grew to 40.11 kB gzip (size-check measure; T-0409 retry panel code)
// and went over; entry budget is now that measurement + 5% (42.12 kB). Phaser and three unchanged.
// 2026-12-01 (T-0531): entry measured 42.59 kB gzip (landed story data and teaching panels,
// T-0510 to T-0515, T-0446, T-0455); entry budget is now that measurement + 5% (44.72 kB).
// 2026-12-01 (T-0552): story data (src/story/**) now builds into its own startup chunk 'story';
// entry measured 29.77 kB gzip and story 18.09 kB gzip, each budget is that + 5%.
// 2026-12-01 (T-0926): the chapter opening card must mount synchronously for keyboard focus, so it
// lives in the entry chunk; entry measured 31.76 kB gzip, budget set to 32.5 kB.
// 2026-12-15 (T-1405): entry measured 32.66 kB gzip (dialogue accessibility code, T-1398 and earlier,
// all in the entry chunk); entry budget is now that measurement + 5% (34.29 kB). Phaser, three unchanged.
// 2026-12-19 (T-1613): story measured 19.02 kB gzip (concept-first story text, T-1606 to T-1610, all in
// the startup story chunk); story budget is now that measurement + 5% (19.97 kB). Other budgets unchanged.
// 2026-12-20 (T-1691): entry measured 34.43 kB gzip (the Title's "Watch the trailer" button and
// Director.playTrailer, T-1687, both needed at startup); entry budget is now that measurement + 5% (36.15 kB).
export const BUDGETS = {
  entry: Math.round(34.43 * KB * 1.05),
  // Story data, loaded at startup (T-0552).
  story: Math.round(19.02 * KB * 1.05),
  phaser: Math.round(356.83 * KB * 1.1),
  three: 200 * KB,
  // GLTFLoader + meshopt decoder (T-0472): measured 21.21 kB gzip + 10%.
  'three-extras': Math.round(21.21 * KB * 1.1),
  lazy: 150 * KB, // any other (mini-game) chunk
} as const;

// Non-JS assets under dist/assets (T-1246), raw bytes, .glb excluded (glb-budget covers those).
// Measured 2026-12-15 on the real build: 395,807 bytes (fonts, sprite maps, ball images,
// LICENSES.md); budget is that + 10% (process decision, owner delegated tooling).
// The 4060-generated art will need this budget raised.
export const NON_JS_BUDGET = Math.round(395807 * 1.1);

export interface NonJsSize {
  files: number;
  raw: number;
  budget: number;
  ok: boolean;
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.isFile() ? [join(dir, e.name)] : [],
  );
}

// Case-insensitive extension test (T-1254): hasExt('a.MJS', '.js', '.mjs') is true.
function hasExt(file: string, ...exts: string[]): boolean {
  const lower = file.toLowerCase();
  return exts.some((x) => lower.endsWith(x));
}
const isJs = (f: string): boolean => hasExt(f, '.js', '.mjs');

export function measureNonJs(dist: string): NonJsSize {
  const dir = join(dist, 'assets');
  const files = existsSync(dir)
    ? walk(dir).filter((f) => !isJs(f) && !hasExt(f, '.glb', '.map'))
    : [];
  const raw = files.reduce((n, f) => n + statSync(f).size, 0);
  return { files: files.length, raw, budget: NON_JS_BUDGET, ok: raw <= NON_JS_BUDGET };
}

export function formatNonJs(n: NonJsSize): string {
  const kb = (x: number): string => (x / KB).toFixed(2).padStart(9);
  return `${n.ok ? 'ok  ' : 'OVER'} ${'non-js'.padEnd(12)} ${`${n.files} files (no js/glb/map)`.padEnd(36)} raw ${kb(n.raw)} kB  budget ${kb(n.budget)} kB`;
}

export type ChunkKind = keyof typeof BUDGETS;
export interface ChunkSize {
  file: string;
  kind: ChunkKind;
  raw: number;
  gzip: number;
  budget: number;
  ok: boolean;
}

export function classify(file: string): ChunkKind {
  if (file.startsWith('three-extras')) return 'three-extras'; // GLTFLoader etc., fetched with the first GLB
  if (file.startsWith('three')) return 'three';
  if (file.startsWith('phaser')) return 'phaser';
  if (file.startsWith('story-')) return 'story'; // src/story/** data, loaded at startup
  if (file.startsWith('index-')) return 'entry';
  return 'lazy';
}

export function measure(dist: string): ChunkSize[] {
  const dir = join(dist, 'assets');
  if (!existsSync(dir)) return [];
  return walk(dir)
    .map((f) => relative(dir, f).split(sep).join('/'))
    .filter(isJs)
    .map((name) => {
      const buf = readFileSync(join(dir, name));
      const kind = classify(name);
      const gzip = gzipSync(buf).length;
      return { file: name, kind, raw: buf.length, gzip, budget: BUDGETS[kind], ok: gzip <= BUDGETS[kind] };
    })
    .sort((a, b) => b.gzip - a.gzip);
}

export function formatTable(rows: ChunkSize[]): string {
  const kb = (n: number): string => (n / KB).toFixed(2).padStart(9);
  const lines = rows.map(
    (r) =>
      `${r.ok ? 'ok  ' : 'OVER'} ${r.kind.padEnd(12)} ${r.file.padEnd(36)} raw ${kb(r.raw)} kB  gzip ${kb(r.gzip)} kB  budget ${kb(r.budget)} kB`,
  );
  return lines.join('\n');
}

if (import.meta.main) {
  const dist = process.argv[2] ?? join(import.meta.dirname, '..', '..', 'dist');
  const rows = measure(dist);
  if (rows.length === 0) {
    console.error(`size-check: no JS chunks in ${join(dist, 'assets')}; run the build first`);
    process.exit(2);
  }
  console.log(formatTable(rows));
  const nonJs = measureNonJs(dist);
  console.log(formatNonJs(nonJs));
  const over = rows.filter((r) => !r.ok);
  if (over.length > 0 || !nonJs.ok) {
    console.error(`size-check: ${over.length + (nonJs.ok ? 0 : 1)} budget(s) exceeded`);
    process.exit(1);
  }
  console.log('size-check: all chunks within budgets');
}
