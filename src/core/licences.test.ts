import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isUncleared, parseLicences } from './licences';

const md = readFileSync(join(import.meta.dirname, '../../public/assets/LICENSES.md'), 'utf8');

describe('parseLicences', () => {
  it('parses a row and strips backticks', () => {
    const rows = parseLicences('| File | S |\n|---|---|\n| `a/b.png` | src | me | MIT | ok |');
    expect(rows).toEqual([{ file: 'a/b.png', source: 'src', author: 'me', licence: 'MIT', status: 'ok' }]);
  });

  it('parses every row of the real LICENSES.md', () => {
    const expected = md.split('\n').filter((l) => l.startsWith('| `')).length;
    const rows = parseLicences(md);
    expect(expected).toBeGreaterThan(0);
    expect(rows).toHaveLength(expected);
    for (const r of rows) {
      expect(r.file).not.toBe('');
      expect(r.status).not.toBe('');
      expect(r.file).not.toContain('`');
    }
  });

  it('keeps UNKNOWN rows and flags them as uncleared', () => {
    const rows = parseLicences(md);
    const music = rows.find((r) => r.file.startsWith('music/'));
    expect(music?.status).toBe('UNKNOWN');
    expect(rows.every(isUncleared)).toBe(true);
    expect(isUncleared({ file: 'x', source: '', author: '', licence: 'MIT', status: 'cleared' })).toBe(false);
  });
});
