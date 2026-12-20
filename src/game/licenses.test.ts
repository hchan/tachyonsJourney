import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseLicences } from '../../tools/ci/asset-licences.ts';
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

const rows = parseLicences(readFileSync(join(root, 'LICENSES.md'), 'utf8'));
const ALLOWED = [
  'unknown',
  'owner-made-unconfirmed',
  'owner-made',
  'blocked',
  'ai-generated-unreviewed',
  'reviewed',
  'cleared',
];
const provenance = join(import.meta.dirname, '../../art/provenance');

describe('asset licences', () => {
  it('has a LICENSES.md row for every file under public/assets', () => {
    const rowFiles = new Set(rows.map((r) => r.file));
    expect(files.filter((f) => !rowFiles.has(f))).toEqual([]);
  });

  it('has no row for a missing file', () => {
    expect(rows.map((r) => r.file).filter((f) => !files.includes(f))).toEqual([]);
  });

  it('lists the UNKNOWN rows, and none is a dropped or replaced file (T-0092)', () => {
    const unknown = rows.filter((r) => r.status.toLowerCase() === 'unknown').map((r) => r.file);
    console.warn(`UNKNOWN licence rows (${unknown.length}):\n${unknown.join('\n')}`);
    const dropped = [
      'music/loving-everything-i-find.mp3',
      'fonts/STONB___.TTF',
      'sound/explosion.mp3',
      'sound/mediumExplosion.ogg',
      'sound/tachyonScreaming.ogg',
      'effects/particle.png',
    ];
    expect(rows.filter((r) => dropped.includes(r.file))).toEqual([]);
    expect(files.filter((f) => dropped.includes(f))).toEqual([]);
  });

  it('manifest paths all exist and have rows', () => {
    const rowFiles = new Set(rows.map((r) => r.file));
    for (const p of allAssetPaths()) {
      const rel = p.replace(/^assets\//, '');
      expect(files, p).toContain(rel);
      expect(rowFiles.has(rel), p).toBe(true);
    }
  });

  it('every row has an allowed status', () => {
    expect(
      rows.filter((r) => !ALLOWED.includes(r.status.toLowerCase())).map((r) => r.file),
    ).toEqual([]);
  });

  it('every 3d/ row has a prompt id and a provenance file', () => {
    const bad = rows
      .filter((r) => r.file.startsWith('3d/'))
      .filter(
        (r) => !/\bprompt\s+\S+/i.test(r.source) || !existsSync(join(provenance, `${r.file}.json`)),
      );
    expect(bad.map((r) => r.file)).toEqual([]);
  });
});
