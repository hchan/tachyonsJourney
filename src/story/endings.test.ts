import { describe, expect, it } from 'vitest';
import { ENDINGS, resolveEnding } from './endings';
import { DEFAULT_ENDING, ENDING_IDS } from './types';

describe('resolveEnding', () => {
  it('covers all five ending ids with matching ids', () => {
    expect(ENDING_IDS).toHaveLength(5);
    for (const id of ENDING_IDS) expect(ENDINGS[id].id).toBe(id);
  });

  it.each([
    [undefined, DEFAULT_ENDING],
    [null, DEFAULT_ENDING],
    ['', DEFAULT_ENDING],
    ['not-an-ending', DEFAULT_ENDING],
    ['toString', DEFAULT_ENDING],
    ['constructor', DEFAULT_ENDING],
    ['__proto__', DEFAULT_ENDING],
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

  it('writes all five endings with 3-5 short lines each', () => {
    for (const e of Object.values(ENDINGS)) {
      expect(e.status).toBe('written');
      expect(e.lines.length).toBeGreaterThanOrEqual(3);
      expect(e.lines.length).toBeLessThanOrEqual(5);
      for (const line of e.lines) {
        expect(line.split(/\s+/).length).toBeLessThanOrEqual(25);
        expect(line).not.toMatch(/\*|;\)|\?\?|cozy/i);
      }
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

  it('keeps every ending note sentence to 20 words or fewer', () => {
    for (const id of ENDING_IDS) {
      const sentences = ENDINGS[id].note.split(/(?<=[.!?])\s+/);
      for (const sentence of sentences) {
        const words = sentence.trim().split(/\s+/).length;
        expect(words, `${id}: ${sentence}`).toBeLessThanOrEqual(20);
      }
    }
  });
});
