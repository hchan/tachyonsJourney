import { describe, expect, it } from 'vitest';
import { epilogueCards } from './epilogueCards';
import { ENDINGS } from './endings';
import { DEFAULT_ENDING, ENDING_IDS } from './types';

describe('epilogueCards', () => {
  for (const id of ENDING_IDS) {
    it(`gives 4 other cards for ${id}`, () => {
      const cards = epilogueCards(id, []);
      expect(cards).toHaveLength(4);
      expect(cards.map((c) => c.id)).toEqual(ENDING_IDS.filter((e) => e !== id));
      for (const c of cards) {
        expect(c.title).toBe(ENDINGS[c.id].title);
        expect(c.tag).toBe(ENDINGS[c.id].tag);
        expect(c.note).toBe(ENDINGS[c.id].note);
        expect(c).not.toHaveProperty('lines');
      }
    });
  }

  it('marks found endings', () => {
    const cards = epilogueCards('big-freeze', ['big-rip', 'big-freeze']);
    expect(cards.find((c) => c.id === 'big-rip')?.found).toBe(true);
    expect(cards.filter((c) => c.found)).toHaveLength(1);
  });

  it('falls back to the canonical ending for junk', () => {
    for (const junk of [undefined, null, 'nope', 42, {}]) {
      const cards = epilogueCards(junk, []);
      expect(cards.map((c) => c.id)).toEqual(ENDING_IDS.filter((e) => e !== DEFAULT_ENDING));
    }
  });

  it('treats a found list with duplicates like one entry each', () => {
    const cards = epilogueCards('big-freeze', ['big-rip', 'big-rip', 'big-rip']);
    expect(cards).toHaveLength(4);
    expect(cards.filter((c) => c.found).map((c) => c.id)).toEqual(['big-rip']);
  });

  it('shows no found card when the found list holds only the current ending', () => {
    const cards = epilogueCards('big-freeze', ['big-freeze']);
    expect(cards.some((c) => c.id === 'big-freeze')).toBe(false);
    expect(cards.every((c) => !c.found)).toBe(true);
  });

  it('uses the default ending for an unknown current with a found list', () => {
    const other = ENDING_IDS.find((e) => e !== DEFAULT_ENDING)!;
    const cards = epilogueCards('nope', [DEFAULT_ENDING, other]);
    expect(cards.some((c) => c.id === DEFAULT_ENDING)).toBe(false);
    expect(cards.filter((c) => c.found).map((c) => c.id)).toEqual([other]);
  });

  it('returns fresh card objects each call', () => {
    const before = JSON.stringify(ENDINGS);
    const a = epilogueCards('big-freeze', []);
    const b = epilogueCards('big-freeze', []);
    expect(a[0]).not.toBe(b[0]);
    (a[0] as { title: string }).title = 'changed';
    (a[0] as { found: boolean }).found = true;
    expect(b[0]?.title).toBe(ENDINGS[b[0]!.id].title);
    expect(b[0]?.found).toBe(false);
    expect(JSON.stringify(ENDINGS)).toBe(before);
  });
});
