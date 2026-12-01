import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { allAssetPaths } from './assets';

const root = join(import.meta.dirname, '../../public/assets');

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listFiles(join(dir, e.name)) : [join(dir, e.name)],
  );
}

const files = listFiles(root)
  .map((f) => relative(root, f).split('\\').join('/'))
  .filter((f) => f !== 'LICENSES.md');

const rows = readFileSync(join(root, 'LICENSES.md'), 'utf8')
  .split('\n')
  .filter((l) => l.startsWith('| `'))
  .map((l) => l.split('|').map((c) => c.trim()))
  .map((c) => ({ file: (c[1] ?? '').replaceAll('`', ''), status: c[5] ?? '' }));

describe('asset licences', () => {
  it('has a LICENSES.md row for every file under public/assets', () => {
    const rowFiles = new Set(rows.map((r) => r.file));
    expect(files.filter((f) => !rowFiles.has(f))).toEqual([]);
  });

  it('has no row for a missing file', () => {
    expect(rows.map((r) => r.file).filter((f) => !files.includes(f))).toEqual([]);
  });

  it('lists the UNKNOWN rows (music and Stoney Billy must be among them)', () => {
    const unknown = rows.filter((r) => r.status.toLowerCase() === 'unknown').map((r) => r.file);
    console.warn(`UNKNOWN licence rows (${unknown.length}):\n${unknown.join('\n')}`);
    expect(unknown).toContain('music/loving-everything-i-find.mp3');
    expect(unknown).toContain('fonts/STONB___.TTF');
  });

  it('manifest paths all exist and have rows', () => {
    const rowFiles = new Set(rows.map((r) => r.file));
    for (const p of allAssetPaths()) {
      const rel = p.replace(/^assets\//, '');
      expect(files, p).toContain(rel);
      expect(rowFiles.has(rel), p).toBe(true);
    }
  });
});
