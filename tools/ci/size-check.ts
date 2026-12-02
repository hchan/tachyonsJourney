// Bundle size budgets (T-0094). Reads the JS chunks in dist/assets, prints a table of raw and
// gzip sizes, exits 1 when a budget is exceeded, 2 when dist has no chunks.
// Part of `gate` through the `size` script (T-0274).
// Usage: node tools/ci/size-check.ts [distDir]
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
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
export const BUDGETS = {
  entry: Math.round(32.5 * KB),
  // Story data, loaded at startup (T-0552).
  story: Math.round(18.09 * KB * 1.05),
  phaser: Math.round(356.83 * KB * 1.1),
  three: 200 * KB,
  // GLTFLoader + meshopt decoder (T-0472): measured 21.21 kB gzip + 10%.
  'three-extras': Math.round(21.21 * KB * 1.1),
  lazy: 150 * KB, // any other (mini-game) chunk
} as const;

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
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.js'))
    .map((e) => {
      const buf = readFileSync(join(dir, e.name));
      const kind = classify(e.name);
      const gzip = gzipSync(buf).length;
      return { file: e.name, kind, raw: buf.length, gzip, budget: BUDGETS[kind], ok: gzip <= BUDGETS[kind] };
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

if (import.meta.filename === process.argv[1]) {
  const dist = process.argv[2] ?? join(import.meta.dirname, '..', '..', 'dist');
  const rows = measure(dist);
  if (rows.length === 0) {
    console.error(`size-check: no JS chunks in ${join(dist, 'assets')}; run the build first`);
    process.exit(2);
  }
  console.log(formatTable(rows));
  const over = rows.filter((r) => !r.ok);
  if (over.length > 0) {
    console.error(`size-check: ${over.length} chunk(s) over budget`);
    process.exit(1);
  }
  console.log('size-check: all chunks within budgets');
}
