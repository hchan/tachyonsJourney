import { describe, expect, it } from 'vitest';
import { epilogueCards } from './epilogueCards';
import { ENDINGS } from './endings';
import { CANONICAL_ENDING, ENDING_IDS } from './types';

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
      expect(cards.map((c) => c.id)).toEqual(ENDING_IDS.filter((e) => e !== CANONICAL_ENDING));
    }
  });
});
