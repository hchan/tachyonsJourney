import { describe, expect, it } from 'vitest';
import type { Chapter, StepRef, StoryLine } from '../../story/types';
import { linesForStep, starField, starSkyCss } from './storyBeat';

const lines: StoryLine[] = [{ id: 'l1', speaker: 'narrator', text: 'Hello.' }];
const chapter = { beats: [{ id: 'b1', lines }] } as unknown as Chapter;

describe('linesForStep', () => {
  it('returns the beat lines for a story step', () => {
    expect(linesForStep(chapter, { kind: 'story', beatId: 'b1' })).toBe(lines);
  });

  it('returns no lines for a non-story step', () => {
    const steps: StepRef[] = [
      { kind: 'setpiece', setpieceId: 'b1' },
      { kind: 'minigame', miniGameId: 'b1' },
      { kind: 'facts', factIds: ['b1'] },
    ];
    for (const step of steps) expect(linesForStep(chapter, step)).toEqual([]);
  });

  it('returns no lines for a missing beat id', () => {
    expect(linesForStep(chapter, { kind: 'story', beatId: 'nope' })).toEqual([]);
  });
});

describe('starField', () => {
  it('gives the same result for the same seed', () => {
    expect(starField(20, 7)).toEqual(starField(20, 7));
    expect(starField(20)).toEqual(starField(20, 1));
  });

  it('differs for different seeds', () => {
    expect(starField(5, 1)).not.toEqual(starField(5, 2));
  });

  it('keeps values in range', () => {
    const stars = starField(200, 42);
    expect(stars).toHaveLength(200);
    for (const s of stars) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThan(1);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThan(1);
      expect(s.phase).toBeGreaterThanOrEqual(0);
      expect(s.phase).toBeLessThan(1);
      expect(s.r).toBeGreaterThanOrEqual(0.5);
      expect(s.r).toBeLessThan(2);
    }
  });

  it('treats a negative count as 0', () => {
    expect(starField(-3)).toEqual([]);
    expect(starField(0)).toEqual([]);
  });
});

describe('starSkyCss', () => {
  it('paints one dim dot per star, the same every time', () => {
    const css = starSkyCss(12, 3);
    expect(css).toBe(starSkyCss(12, 3));
    expect(css).not.toBe(starSkyCss(12, 4));
    expect(css.match(/radial-gradient\(/g)).toHaveLength(12);
    const alphas = [...css.matchAll(/rgba\(232, 238, 252, ([\d.]+)\)/g)].map((m) => Number(m[1]));
    expect(alphas).toHaveLength(12);
    expect(Math.max(...alphas)).toBeLessThanOrEqual(0.65);
  });
});
