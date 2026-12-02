import { describe, expect, it } from 'vitest';
import { firedBetween, timeline } from './timeline';

const beats = [
  { atMs: 1500, id: 'b' },
  { atMs: 0, id: 'a' },
  { atMs: 5000, id: 'c' },
  { atMs: 1500, id: 'b2' },
];
const ids = (l: { id: string }[]) => l.map((b) => b.id);

describe('firedBetween', () => {
  it('excludes prev and includes now', () => {
    expect(ids(firedBetween(beats, 0, 1500))).toEqual(['b', 'b2']);
    expect(ids(firedBetween(beats, 1500, 5000))).toEqual(['c']);
    expect(ids(firedBetween(beats, -1, 0))).toEqual(['a']);
  });
  it('returns beats in time order without mutating the input', () => {
    const copy = [...beats];
    expect(ids(firedBetween(beats, -1, 6000))).toEqual(['a', 'b', 'b2', 'c']);
    expect(beats).toEqual(copy);
  });
  it('is empty for an empty or backwards range', () => {
    expect(firedBetween(beats, 100, 100)).toEqual([]);
    expect(firedBetween(beats, 6000, -1)).toEqual([]);
    expect(firedBetween([], -1, 10)).toEqual([]);
  });
});

describe('timeline', () => {
  it('fires each beat once, including a beat at 0 on first advance', () => {
    const t = timeline(beats);
    expect(ids(t.advance(0))).toEqual(['a']);
    expect(ids(t.advance(1500))).toEqual(['b', 'b2']);
    expect(t.advance(1500)).toEqual([]);
    expect(ids(t.advance(9000))).toEqual(['c']);
    expect(t.advance(9000)).toEqual([]);
  });
  it('fires a negative-time beat on the first advance', () => {
    const t = timeline([{ atMs: -50, id: 'early' }]);
    expect(ids(t.advance(0))).toEqual(['early']);
  });
  it('does not refire when time runs backwards', () => {
    const t = timeline(beats);
    t.advance(2000);
    expect(t.advance(500)).toEqual([]);
    expect(t.advance(1000)).toEqual([]);
    expect(ids(t.advance(5000))).toEqual(['c']);
  });
  it('a big jump fires everything skipped, in order', () => {
    const t = timeline(beats);
    expect(ids(t.advance(1e9))).toEqual(['a', 'b', 'b2', 'c']);
  });
});
