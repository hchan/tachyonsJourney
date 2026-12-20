import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isUncleared, parseLicences, SHIPPABLE_STATUSES, splitCells } from './licences';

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
    const shippable = (s: string) => SHIPPABLE_STATUSES.includes(s.trim().toLowerCase());
    // Both directions: a row outside SHIPPABLE_STATUSES is uncleared, a row inside is not.
    expect(rows.filter((r) => !shippable(r.status)).every(isUncleared)).toBe(true);
    expect(rows.filter((r) => shippable(r.status)).some(isUncleared)).toBe(false);
    expect(rows.some((r) => shippable(r.status))).toBe(true);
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

  it('treats owner-made as cleared, trimmed and case-insensitive, and keeps the rest denied', () => {
    const r = (status: string) => ({ file: 'x', source: '', author: '', licence: '', status });
    expect(SHIPPABLE_STATUSES).toEqual(['cleared', 'owner-made']);
    expect(isUncleared(r('owner-made'))).toBe(false);
    expect(isUncleared(r('  Owner-Made '))).toBe(false);
    expect(isUncleared(r('owner-made-unconfirmed'))).toBe(true);
    expect(isUncleared(r('blocked'))).toBe(true);
    expect(isUncleared(r(''))).toBe(true);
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

describe('splitCells edge cases', () => {
  it('keeps empty cells', () => {
    expect(splitCells('| a |  | c |')).toEqual(['a', '', 'c']);
    expect(splitCells('||')).toEqual(['']);
  });

  it('trims extra spaces and tabs around cells', () => {
    expect(splitCells('   |   a   |\t b \t|   ')).toEqual(['a', 'b']);
  });

  it('turns an escaped pipe at the end of a cell into a literal pipe', () => {
    expect(splitCells('| a\\| | b |')).toEqual(['a|', 'b']);
  });

  it('keeps a lone backslash that is not before a pipe', () => {
    expect(splitCells('| a\\b | c\\ | d |')).toEqual(['a\\b', 'c\\', 'd']);
  });
});

describe('parseLicences edge cases', () => {
  it('handles CRLF line endings', () => {
    const rows = parseLicences('| File |\r\n|---|\r\n| `a.png` | s | me | MIT | cleared |\r\n');
    expect(rows).toEqual([
      { file: 'a.png', source: 's', author: 'me', licence: 'MIT', status: 'cleared' },
    ]);
  });

  it('skips a row with fewer than 5 cells', () => {
    expect(parseLicences('| `a.png` | s | me | MIT |')).toEqual([]);
  });
});
