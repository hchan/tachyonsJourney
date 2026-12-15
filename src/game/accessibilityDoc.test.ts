import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HIT_CSS } from '../core/uiScale';

const ROOT = join(__dirname, '..', '..');
const DOC = join(ROOT, 'docs', 'ACCESSIBILITY.md');
const PLATFORMER = join(__dirname, 'minigames', 'platformer', 'PlatformerGame.ts');
/** Directories a Source column path may be relative to. */
const SOURCE_DIRS = [
  join(__dirname, 'minigames'),
  join(__dirname, 'ui'),
  __dirname,
];

/** The "Mini-game keyboard controls" table rows (after the header and rule). */
function auditRows(doc: string): string[] {
  const start = doc.indexOf('| Mini-game | Keys | Source |');
  if (start < 0) return [];
  const lines = doc.slice(start).split('\n').slice(2);
  const end = lines.findIndex((l) => !l.startsWith('|'));
  return end < 0 ? lines : lines.slice(0, end);
}

/** Source column paths (backticked, comma separated) that exist in none of the known dirs. */
export function missingSources(doc: string): string[] {
  const rows = auditRows(doc);
  if (rows.length === 0) return ['<audit table not found>'];
  const missing: string[] = [];
  for (const row of rows) {
    const source = row.split('|')[3] ?? '';
    const paths = [...source.matchAll(/`([^`]+)`/g)].map((m) => m[1]!);
    if (paths.length === 0) missing.push(`<no source in: ${row}>`);
    for (const p of paths) {
      if (!SOURCE_DIRS.some((d) => existsSync(join(d, p)))) missing.push(p);
    }
  }
  return missing;
}

/** Every backticked `src/...` path in the doc that does not exist (a glob needs its directory). */
export function missingSrcPaths(doc: string): string[] {
  const paths = [...doc.matchAll(/`(src\/[^`\s]+)`/g)].map((m) => m[1]!);
  return [...new Set(paths)].filter((p) => {
    const target = p.includes('*') ? dirname(p) : p;
    return !existsSync(join(ROOT, target));
  });
}

describe('docs/ACCESSIBILITY.md', () => {
  const doc = readFileSync(DOC, 'utf8');

  it('the audit table Source paths exist', () => {
    expect(missingSources(doc)).toEqual([]);
  });

  it('every backticked src/ path exists', () => {
    expect(missingSrcPaths(doc)).toEqual([]);
  });

  it('44 px matches HIT_CSS and the platformer buttons; 72 px matches the platformer buttons', () => {
    expect(doc).toContain('at least 44 px');
    expect(doc).toContain('72 px by default');
    expect(HIT_CSS).toContain('44px');
    const src = readFileSync(PLATFORMER, 'utf8');
    expect(src).toContain('min-width:44px;min-height:44px');
    expect(src).toContain('width:72px;height:72px');
  });

  it('the helpers catch a planted bad source and a planted bad src path', () => {
    expect(missingSources(doc.replace('timing/TimingRingGame.ts', 'timing/Gone.ts'))).toEqual(['timing/Gone.ts']);
    expect(missingSrcPaths(doc + '\n`src/core/nope.ts`')).toEqual(['src/core/nope.ts']);
  });
});
