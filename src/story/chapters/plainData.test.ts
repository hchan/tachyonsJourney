import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './index';
import { DISCOVERIES } from '../discoveries';
import { ENDINGS } from '../endings';

/** Returns the path of the first non-plain value, or null when the value is plain data. */
function isPlain(value: unknown, path = '$', seen: unknown[] = []): string | null {
  if (value === null) return null;
  const t = typeof value;
  if (t === 'string' || t === 'boolean') return null;
  if (t === 'number') return Number.isFinite(value) ? null : path;
  if (t !== 'object') return path; // function, undefined, symbol, bigint
  if (seen.includes(value)) return path; // cycle (ancestors only)
  const proto = Object.getPrototypeOf(value);
  const isArray = Array.isArray(value);
  if (!isArray && proto !== Object.prototype && proto !== null) return path;
  const next = [...seen, value];
  const entries: [string, unknown][] = isArray
    ? (value as unknown[]).map((v, i) => [String(i), v])
    : Object.entries(value as object);
  for (const [k, v] of entries) {
    const bad = isPlain(v, `${path}.${k}`, next);
    if (bad) return bad;
  }
  return null;
}

describe('isPlain walker', () => {
  it('accepts plain data', () => {
    expect(isPlain({ a: [1, 'x', true, null, { b: 2 }] })).toBeNull();
    expect(isPlain(Object.create(null))).toBeNull();
    const shared = { n: 1 };
    expect(isPlain({ a: shared, b: shared })).toBeNull();
  });
  it('rejects functions, undefined, class instances, cycles, non-finite numbers', () => {
    expect(isPlain({ f: () => 1 })).toBe('$.f');
    expect(isPlain({ a: [undefined] })).toBe('$.a.0');
    class C {}
    expect(isPlain({ c: new C() })).toBe('$.c');
    expect(isPlain({ d: new Date() })).toBe('$.d');
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect(isPlain(loop)).toBe('$.self');
    expect(isPlain({ n: NaN })).toBe('$.n');
  });
});

describe('story data is plain and serialisable', () => {
  const cases: [string, unknown][] = [
    ...CHAPTERS.map((c): [string, unknown] => [`chapter ${c.id}`, c]),
    ['DISCOVERIES', DISCOVERIES],
    ['ENDINGS', ENDINGS],
  ];
  it.each(cases)('%s is plain and survives a JSON round-trip', (_name, data) => {
    expect(isPlain(data)).toBeNull();
    expect(JSON.parse(JSON.stringify(data))).toEqual(data);
  });
});
