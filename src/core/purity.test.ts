import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Calls that make a pure module impure: clocks, randomness, DOM and storage. */
const FORBIDDEN: readonly { name: string; re: RegExp }[] = [
  { name: 'Math.random', re: /\bMath\.random\b/ },
  { name: 'Date.now', re: /\bDate\.now\b/ },
  { name: 'performance.now', re: /\bperformance\.now\b/ },
  { name: 'window.', re: /(?<![\w.])window\./ },
  { name: 'document.', re: /(?<![\w.])document\./ },
  { name: 'localStorage', re: /\blocalStorage\b/ },
];

/**
 * Files allowed to mention a forbidden name, each for a reason:
 * - safeStorage.ts wraps a storage object handed in by the caller (the localStorage getter is injected).
 * - rng.ts is the one place that may seed randomness.
 */
const ALLOW = new Set(['src/core/safeStorage.ts', 'src/core/rng.ts']);

/** Drops block and line comments so prose such as "a narrower window." is not flagged. */
export function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
}

/** Names of forbidden constructs found in code (comments ignored). */
export function findImpurities(src: string): string[] {
  const code = stripComments(src);
  return FORBIDDEN.filter((f) => f.re.test(code)).map((f) => f.name);
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return walk(p);
    return e.name.endsWith('.ts') && !e.name.endsWith('.test.ts') ? [p] : [];
  });
}

describe('scanner', () => {
  it('flags every forbidden construct in a planted fixture', () => {
    const fixture = [
      'const a = Math.random();',
      'const b = Date.now();',
      'const c = performance.now();',
      'const d = window.innerWidth;',
      'const e = document.title;',
      'const f = localStorage.getItem("x");',
    ].join('\n');
    expect(findImpurities(fixture)).toEqual([
      'Math.random',
      'Date.now',
      'performance.now',
      'window.',
      'document.',
      'localStorage',
    ]);
  });

  it('ignores comments and plain words', () => {
    const fixture = [
      '/** The window. Math.random() in a doc comment. */',
      '// Date.now() in a line comment',
      'const narrower = 1; // a narrower window.',
      'const w = windowSize.x;',
    ].join('\n');
    expect(findImpurities(fixture)).toEqual([]);
  });
});

describe('core and story purity', () => {
  const root = join(import.meta.dirname, '../..');
  const files = [...walk(join(root, 'src/core')), ...walk(join(root, 'src/story'))];

  it('finds source files to scan', () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it.each(files.map((f) => relative(root, f)).filter((f) => !ALLOW.has(f)))('%s is pure', (rel) => {
    expect(findImpurities(readFileSync(join(root, rel), 'utf8'))).toEqual([]);
  });
});
