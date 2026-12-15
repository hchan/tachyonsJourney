import { describe, expect, it } from 'vitest';
import type { Chapter } from '../types';
import { CHAPTERS } from './index';

const ID_RE = /^[a-z0-9][a-z0-9.-]*$/;

/** Beat ids the real data repeats on purpose. Empty unless a repeat is found and reported. */
const KNOWN: ReadonlySet<string> = new Set<string>([]);

function allMiniGames(c: Chapter) {
  return [c.miniGame, ...(c.extraMiniGames ?? [])];
}

function beatIds(chapters: readonly Chapter[]): string[] {
  return chapters.flatMap((c) => c.beats.map((b) => b.id));
}
function factIds(chapters: readonly Chapter[]): string[] {
  return chapters.flatMap((c) => c.facts.map((f) => f.id));
}
function tipIds(chapters: readonly Chapter[]): string[] {
  return chapters.flatMap((c) =>
    allMiniGames(c).flatMap((m) => (m.tip ? [m.tip.id] : [])),
  );
}
function everyId(chapters: readonly Chapter[]): string[] {
  return [
    ...chapters.map((c) => c.id),
    ...beatIds(chapters),
    ...chapters.flatMap((c) => c.beats.flatMap((b) => b.lines.map((l) => l.id))),
    ...factIds(chapters),
    ...tipIds(chapters),
    ...chapters.flatMap((c) => allMiniGames(c).map((m) => m.id)),
  ];
}

function duplicates(ids: readonly string[], known: ReadonlySet<string> = KNOWN): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const id of ids) {
    if (seen.has(id) && !known.has(id)) dup.add(id);
    seen.add(id);
  }
  return [...dup];
}
function clashes(a: readonly string[], b: readonly string[]): string[] {
  const set = new Set(b);
  return [...new Set(a.filter((x) => set.has(x)))];
}
function badIds(ids: readonly string[]): string[] {
  return ids.filter((id) => !ID_RE.test(id));
}

function plant(mutate: (c: Chapter) => Chapter): Chapter[] {
  return [mutate(CHAPTERS[0]!), ...CHAPTERS.slice(1)];
}

describe('story id hygiene (real data)', () => {
  it('beat ids are unique across all chapters', () => {
    expect(duplicates(beatIds(CHAPTERS))).toEqual([]);
  });
  it('no tip id equals a fact id', () => {
    expect(clashes(tipIds(CHAPTERS), factIds(CHAPTERS))).toEqual([]);
  });
  it('every id matches the allowed pattern', () => {
    expect(badIds(everyId(CHAPTERS))).toEqual([]);
  });
});

describe('story id hygiene (planted failures)', () => {
  it('flags a duplicated beat id', () => {
    const planted = plant((c) => ({ ...c, beats: [...c.beats, { ...c.beats[0]! }] }));
    expect(duplicates(beatIds(planted))).toEqual([c0BeatId()]);
  });
  it('flags a beat id repeated in another chapter', () => {
    const [first, second, ...rest] = CHAPTERS;
    const planted = [
      first!,
      { ...second!, beats: [...second!.beats, { ...first!.beats[0]! }] },
      ...rest,
    ];
    expect(duplicates(beatIds(planted))).toEqual([first!.beats[0]!.id]);
  });
  it('flags a tip id that clashes with a fact id', () => {
    const planted = plant((c) => ({
      ...c,
      miniGame: {
        ...c.miniGame,
        tip: { id: c.facts[0]!.id, title: 't', body: 'b', tag: 'established' },
      },
    }));
    expect(clashes(tipIds(planted), factIds(planted))).toContain(CHAPTERS[0]!.facts[0]!.id);
  });
  it('flags bad ids', () => {
    const planted = plant((c) => ({
      ...c,
      beats: [...c.beats, { id: 'Bad Id', lines: [] }],
    }));
    expect(badIds(everyId(planted))).toEqual(['Bad Id']);
    expect(badIds(['-x', '', 'a_b', 'A', 'a.b-c1'])).toEqual(['-x', '', 'a_b', 'A']);
  });
});

function c0BeatId(): string {
  return CHAPTERS[0]!.beats[0]!.id;
}
