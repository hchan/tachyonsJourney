// Bundle size report (T-0094). Reads the JS chunks in dist/assets and prints a table of raw and
// gzip sizes. There are no size limits: the owner dropped them on 2026-12-24 (T-1879), because the
// game targets desktop browsers. Exits 2 when dist has no chunks, so an empty build still fails.
// Part of `gate` through the `size` script (T-0274).
// Usage: node tools/ci/size-check.ts [distDir]
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const KB = 1000;

export interface NonJsSize {
  files: number;
  raw: number;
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
  return { files: files.length, raw };
}

export function formatNonJs(n: NonJsSize): string {
  const kb = (x: number): string => (x / KB).toFixed(2).padStart(9);
  return `${'non-js'.padEnd(12)} ${`${n.files} files (no js/glb/map)`.padEnd(36)} raw ${kb(n.raw)} kB`;
}

export type ChunkKind = 'entry' | 'story' | 'phaser' | 'three' | 'three-extras' | 'lazy';
export interface ChunkSize {
  file: string;
  kind: ChunkKind;
  raw: number;
  gzip: number;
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
      return { file: name, kind: classify(name), raw: buf.length, gzip: gzipSync(buf).length };
    })
    .sort((a, b) => b.gzip - a.gzip);
}

export function formatTable(rows: ChunkSize[]): string {
  const kb = (n: number): string => (n / KB).toFixed(2).padStart(9);
  const lines = rows.map(
    (r) =>
      `${r.kind.padEnd(12)} ${r.file.padEnd(36)} raw ${kb(r.raw)} kB  gzip ${kb(r.gzip)} kB`,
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
  console.log(formatNonJs(measureNonJs(dist)));
}
