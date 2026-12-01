import { describe, expect, it } from 'vitest';
import { ENDINGS, resolveEnding } from './endings';
import { CANONICAL_ENDING, ENDING_IDS } from './types';

describe('resolveEnding', () => {
  it('covers all five ending ids with matching ids', () => {
    expect(ENDING_IDS).toHaveLength(5);
    for (const id of ENDING_IDS) expect(ENDINGS[id].id).toBe(id);
  });

  it.each([
    [undefined, CANONICAL_ENDING],
    [null, CANONICAL_ENDING],
    ['', CANONICAL_ENDING],
    ['not-an-ending', CANONICAL_ENDING],
    ['phase-transition', 'phase-transition'],
    ['big-freeze', 'big-freeze'],
    ['big-crunch', 'big-crunch'],
    ['big-rip', 'big-rip'],
    ['no-end', 'no-end'],
  ])('resolves %j to %s', (input, expected) => {
    expect(resolveEnding(input).id).toBe(expected);
  });

  it('says most scientists think the Big Rip is unlikely', () => {
    expect(ENDINGS['big-rip'].note).toContain('Most scientists think this is unlikely');
  });

  it('writes the canonical ending in full and marks the rest draft', () => {
    expect(ENDINGS[CANONICAL_ENDING].status).toBe('written');
    for (const id of ENDING_IDS.filter((i) => i !== CANONICAL_ENDING)) {
      expect(ENDINGS[id].status).toBe('draft');
    }
  });

  it('tags every ending what-if and gives it text', () => {
    for (const e of Object.values(ENDINGS)) {
      expect(e.tag).toBe('what-if');
      expect(e.title.length).toBeGreaterThan(0);
      expect(e.lines.length).toBeGreaterThan(0);
    }
  });

  it('keeps the word Draft out of player-visible notes and calls the Big Freeze a best guess', () => {
    for (const e of Object.values(ENDINGS)) expect(e.note).not.toMatch(/draft/i);
    expect(ENDINGS['big-freeze'].note).toContain('most likely ending');
  });
});
