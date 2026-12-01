import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isUncleared, parseLicences } from './licences';

const md = readFileSync(join(import.meta.dirname, '../../public/assets/LICENSES.md'), 'utf8');

describe('parseLicences', () => {
  it('parses a row and strips backticks', () => {
    const rows = parseLicences('| File | S |\n|---|---|\n| `a/b.png` | src | me | MIT | ok |');
    expect(rows).toEqual([
      { file: 'a/b.png', source: 'src', author: 'me', licence: 'MIT', status: 'ok' },
    ]);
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
    expect(rows.every(isUncleared)).toBe(true);
    const fixture = parseLicences('| `a/b.mp3` | s | me | none | UNKNOWN |');
    expect(fixture[0]?.status).toBe('UNKNOWN');
    expect(fixture.every(isUncleared)).toBe(true);
    expect(
      isUncleared({ file: 'x', source: '', author: '', licence: 'MIT', status: 'cleared' }),
    ).toBe(false);
  });

  it('treats ai-generated-unreviewed and any other non-cleared status as uncleared', () => {
    const r = (status: string) => ({ file: 'x', source: '', author: '', licence: '', status });
    expect(isUncleared(r('ai-generated-unreviewed'))).toBe(true);
    expect(isUncleared(r('whatever'))).toBe(true);
    expect(isUncleared(r('cleared'))).toBe(false);
  });

  it('keeps escaped pipes inside a cell', () => {
    const rows = parseLicences('| `a.png` | src \\| more | me | MIT | ai-generated-unreviewed |');
    expect(rows).toEqual([
      {
        file: 'a.png',
        source: 'src | more',
        author: 'me',
        licence: 'MIT',
        status: 'ai-generated-unreviewed',
      },
    ]);
    expect(isUncleared(rows[0]!)).toBe(true);
  });
});
