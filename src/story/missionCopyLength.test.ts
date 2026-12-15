import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';
import type { Chapter, MiniGameSpec } from './types';

const MAX_MISSION_WORDS = 20;
const MAX_HOW_TO_PLAY_WORDS = 40;
const MAX_SPOKEN_WORDS = 25;

/** Fields whose real copy is over a limit. Each entry must still be over (checked below). Do not reword. */
const KNOWN: ReadonlySet<string> = new Set<string>([]);

const words = (s: string): number => s.trim().split(/\s+/).filter(Boolean).length;

function specs(chapter: Chapter): MiniGameSpec[] {
  return [chapter.miniGame, ...(chapter.extraMiniGames ?? [])];
}

/** Every over-limit field as `<where>` keys, with its word count. */
function overLimit(chapters: readonly Chapter[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const c of chapters) {
    for (const s of specs(c)) {
      if (words(s.mission) > MAX_MISSION_WORDS) out.set(`${c.id}:${s.id}:mission`, words(s.mission));
      if (words(s.howToPlay) > MAX_HOW_TO_PLAY_WORDS) out.set(`${c.id}:${s.id}:howToPlay`, words(s.howToPlay));
    }
    for (const b of c.beats) {
      for (const l of b.lines) {
        if (l.spoken !== undefined && words(l.spoken) > MAX_SPOKEN_WORDS) out.set(`${c.id}:${b.id}:${l.id}:spoken`, words(l.spoken));
      }
    }
  }
  return out;
}

describe('mission, how-to-play and spoken copy length', () => {
  it('covers real data (main and extra mini-games)', () => {
    expect(CHAPTERS.flatMap(specs).length).toBeGreaterThan(0);
  });

  it('keeps every field within its word limit, apart from KNOWN', () => {
    const unexpected = [...overLimit(CHAPTERS)].filter(([k]) => !KNOWN.has(k)).map(([k, n]) => `${k} (${n} words)`);
    expect(unexpected).toEqual([]);
  });

  it('KNOWN entries are still over the limit', () => {
    const over = overLimit(CHAPTERS);
    expect([...KNOWN].filter((k) => !over.has(k))).toEqual([]);
  });

  it('catches planted long fields', () => {
    const long = (n: number): string => Array.from({ length: n }, () => 'w').join(' ');
    const base = CHAPTERS[0]!;
    const planted: Chapter = {
      ...base,
      miniGame: { ...base.miniGame, mission: long(MAX_MISSION_WORDS + 1) },
      extraMiniGames: [{ ...base.miniGame, id: 'planted.extra', howToPlay: long(MAX_HOW_TO_PLAY_WORDS + 1) }],
      beats: [{ id: 'pb', lines: [{ id: 'pl', speaker: 'narrator', text: 'Hi.', spoken: long(MAX_SPOKEN_WORDS + 1) }] }],
    };
    const keys = [...overLimit([planted]).keys()];
    expect(keys).toEqual([
      `${planted.id}:${base.miniGame.id}:mission`,
      `${planted.id}:planted.extra:howToPlay`,
      `${planted.id}:pb:pl:spoken`,
    ]);
    const ok: Chapter = { ...planted, miniGame: { ...base.miniGame, mission: long(MAX_MISSION_WORDS) }, extraMiniGames: [], beats: [] };
    expect(overLimit([ok]).size).toBe(0);
  });
});
