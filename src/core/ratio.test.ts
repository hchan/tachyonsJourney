import { describe, expect, it } from 'vitest';
import {
  MAX_TOKENS,
  adjust,
  clampTokens,
  einsteinMood,
  EINSTEIN_LINES,
  hintFor,
  isBalanced,
  judge,
  lean,
  ROUNDS,
} from './ratio';

describe('ratio judge', () => {
  it('accepts 2:5 and both band edges (normal)', () => {
    expect(judge({ matter: 2, energy: 5 })).toBe('balanced');
    expect(judge({ matter: 5, energy: 14 })).toBe('balanced');
    expect(judge({ matter: 5, energy: 12 })).toBe('balanced');
    expect(judge({ matter: 10, energy: 25 })).toBe('balanced');
  });

  it('too little matter below the normal band, too much above it', () => {
    expect(judge({ matter: 1, energy: 3 })).toBe('too-little-matter');
    expect(judge({ matter: 4, energy: 12 })).toBe('too-little-matter');
    expect(judge({ matter: 1, energy: 2 })).toBe('too-much-matter');
    expect(judge({ matter: 3, energy: 7 })).toBe('too-much-matter');
  });

  it('needs at least one of each kind', () => {
    expect(judge({ matter: 0, energy: 0 })).toBe('empty');
    expect(judge({ matter: 3, energy: 0 })).toBe('empty');
    expect(judge({ matter: 0, energy: 5 })).toBe('empty');
  });

  it('gentle widens the band and never narrows it', () => {
    expect(judge({ matter: 3, energy: 7 }, 'normal')).toBe('too-much-matter');
    expect(judge({ matter: 3, energy: 7 }, 'gentle')).toBe('balanced');
    expect(judge({ matter: 1, energy: 3 }, 'gentle')).toBe('balanced');
    for (let m = 1; m <= MAX_TOKENS; m++) {
      for (let e = 1; e <= MAX_TOKENS; e++) {
        if (isBalanced({ matter: m, energy: e }, 'normal')) {
          expect(isBalanced({ matter: m, energy: e }, 'gentle')).toBe(true);
        }
      }
    }
  });

  it('hints say too much or too little, and nothing when balanced', () => {
    expect(hintFor('too-much-matter')).toMatch(/too much dark matter/i);
    expect(hintFor('too-little-matter')).toMatch(/too little dark matter/i);
    expect(hintFor('balanced')).toBe('');
    expect(hintFor('empty')).not.toBe('');
  });

  it('adjust stays within 0..MAX_TOKENS', () => {
    expect(adjust({ matter: 0, energy: 1 }, 'matter', -1).matter).toBe(0);
    expect(adjust({ matter: MAX_TOKENS, energy: 1 }, 'matter', 1).matter).toBe(MAX_TOKENS);
    expect(adjust({ matter: 1, energy: 1 }, 'energy', 2)).toEqual({ matter: 1, energy: 3 });
  });

  it('lean is 0 at the target and signed either side, within -1..1', () => {
    expect(lean({ matter: 2, energy: 5 })).toBeCloseTo(0);
    expect(lean({ matter: 5, energy: 5 })).toBe(1);
    expect(lean({ matter: 1, energy: 10 })).toBeLessThan(0);
    expect(lean({ matter: 0, energy: 0 })).toBe(0);
  });
});

describe('ratio rounds', () => {
  const round2 = ROUNDS[1]!;
  it('has rounds 2:5 then 4:10', () => {
    expect(ROUNDS).toEqual([
      { matter: 2, energy: 5 },
      { matter: 4, energy: 10 },
    ]);
  });
  it('4:10 is balanced in round 2 and 2:5 is not', () => {
    expect(judge({ matter: 4, energy: 10 }, 'normal', round2)).toBe('balanced');
    expect(judge({ matter: 2, energy: 5 }, 'normal', round2)).toBe('too-small');
    expect(judge({ matter: 2, energy: 5 }, 'gentle', round2)).toBe('too-small');
    expect(isBalanced({ matter: 2, energy: 5 }, 'normal', round2)).toBe(false);
  });
  it('round 2 still rejects a wrong ratio and round 1 is unchanged', () => {
    expect(judge({ matter: 10, energy: 10 }, 'normal', round2)).toBe('too-much-matter');
    expect(judge({ matter: 4, energy: 10 }, 'normal', ROUNDS[0])).toBe('balanced');
    expect(hintFor('too-small', round2)).toBe(
      'The balance is right, but this round needs bigger amounts. Try at least 4 dark matter and 10 dark energy.',
    );
    expect(judge({ matter: 6, energy: 15 }, 'normal', round2)).toBe('balanced');
    expect(einsteinMood({ matter: 2, energy: 5 }, 'normal', round2)).not.toBe('content');
  });
});

describe('einsteinMood', () => {
  it('is content in the band, including exactly 5:14 and 2:5', () => {
    expect(einsteinMood({ matter: 5, energy: 14 })).toBe('content');
    expect(einsteinMood({ matter: 2, energy: 5 })).toBe('content');
  });
  it('is closer near the band and puzzled far from it or when empty', () => {
    expect(einsteinMood({ matter: 3, energy: 7 })).toBe('closer');
    expect(einsteinMood({ matter: 3, energy: 7 }, 'gentle')).toBe('content');
    expect(einsteinMood({ matter: 5, energy: 5 })).toBe('puzzled');
    expect(einsteinMood({ matter: 1, energy: 10 })).toBe('puzzled');
    expect(einsteinMood({ matter: 0, energy: 0 })).toBe('puzzled');
    expect(einsteinMood({ matter: 4, energy: 0 })).toBe('puzzled');
  });
  it('has a short line per mood', () => {
    for (const line of Object.values(EINSTEIN_LINES)) {
      expect(line.split(/\s+/).length).toBeLessThanOrEqual(25);
    }
  });
});

describe('NaN input', () => {
  it('is never balanced, never content, and clamps to zero', () => {
    expect(judge({ matter: NaN, energy: NaN })).toBe('empty');
    expect(judge({ matter: 2, energy: NaN })).toBe('empty');
    expect(clampTokens(NaN)).toBe(0);
    expect(lean({ matter: NaN, energy: NaN })).toBe(0);
    expect(einsteinMood({ matter: NaN, energy: NaN })).toBe('puzzled');
  });
});

describe('non-finite input', () => {
  it('treats Infinity on both sides as empty', () => {
    const both = { matter: Infinity, energy: Infinity };
    expect(judge(both)).toBe('empty');
    expect(lean(both)).toBe(0);
    expect(einsteinMood(both)).toBe('puzzled');
  });
  it('keeps a single Infinity sensible and NaN matter one-sided', () => {
    expect(judge({ matter: Infinity, energy: 5 })).toBe('too-much-matter');
    expect(lean({ matter: Infinity, energy: 5 })).toBe(1);
    expect(lean({ matter: NaN, energy: 5 })).toBe(-1);
  });
});
