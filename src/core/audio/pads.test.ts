import { describe, expect, it } from 'vitest';
import { CHAPTER_IDS } from '../../story/types';
import { MASTER_CAP } from './mix';
import { CHAPTER_PADS } from './pads';

describe('CHAPTER_PADS', () => {
  it('has a pad for every chapter id', () => {
    for (const id of CHAPTER_IDS) expect(CHAPTER_PADS[id]).toBeDefined();
    expect(Object.keys(CHAPTER_PADS).sort()).toEqual([...CHAPTER_IDS].sort());
  });

  it('keeps pad gain times the master cap at or under 0.25', () => {
    for (const id of CHAPTER_IDS) {
      const p = CHAPTER_PADS[id];
      expect(p.gain).toBeGreaterThan(0);
      expect(p.gain * MASTER_CAP).toBeLessThanOrEqual(0.25);
      expect(p.fadeIn).toBeGreaterThan(0);
      expect(p.fadeOut).toBeGreaterThan(0);
    }
  });

  it('has unique pad ids', () => {
    const ids = CHAPTER_IDS.map((id) => CHAPTER_PADS[id].id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
