import { describe, expect, it } from 'vitest';
import { mulberry32 } from './rng';
import {
  ROUNDS,
  SHAPES,
  TARGET_NM,
  colourName,
  labelFor,
  makeRound,
  newColourState,
  pick,
  tuning,
} from './colourPick';

describe('colourPick', () => {
  it('labels green as "green, about 530 nm"', () => {
    expect(labelFor(530)).toBe('green, about 530 nm');
    expect(colourName(505)).not.toBe('green');
    expect(colourName(555)).not.toBe('green');
  });

  it('each round has one green target, unique shapes and unique labels', () => {
    for (const difficulty of ['gentle', 'normal'] as const) {
      for (let seed = 1; seed < 60; seed++) {
        const r = makeRound(mulberry32(seed), difficulty);
        expect(r.photons).toHaveLength(tuning(difficulty).count);
        expect(new Set(r.photons.map((p) => p.shape)).size).toBe(r.photons.length);
        expect(new Set(r.photons.map((p) => p.nm)).size).toBe(r.photons.length);
        expect(r.photons.filter((p) => p.colourName === 'green')).toHaveLength(1);
        expect(r.photons.find((p) => p.id === r.targetId)?.nm).toBe(TARGET_NM);
        for (const p of r.photons) expect(SHAPES).toContain(p.shape);
      }
    }
  });

  it('gentle keeps decoys further from green than normal', () => {
    const nearest = (d: 'gentle' | 'normal'): number => {
      let min = Infinity;
      for (let s = 1; s < 80; s++)
        for (const p of makeRound(mulberry32(s), d).photons)
          if (p.nm !== TARGET_NM) min = Math.min(min, Math.abs(p.nm - TARGET_NM));
      return min;
    };
    expect(nearest('gentle')).toBeGreaterThanOrEqual(60);
    expect(nearest('normal')).toBeGreaterThanOrEqual(25);
    expect(nearest('normal')).toBeLessThan(nearest('gentle'));
  });

  it('a wrong pick gives a hint, counts, and does not end the game', () => {
    const rng = mulberry32(3);
    const round = makeRound(rng, 'normal');
    const wrong = round.photons.find((p) => p.id !== round.targetId)!;
    const out = pick(newColourState(), round, wrong.id);
    expect(out.kind).toBe('wrong');
    if (out.kind !== 'wrong') return;
    expect(out.hint).toContain(wrong.label);
    expect(out.state.status).toBe('picking');
    expect(out.state.wrongPicks).toBe(1);
    expect(out.state.round).toBe(0);
  });

  it('winning all rounds ends in won; picks after that are ignored', () => {
    let state = newColourState();
    for (let i = 0; i < ROUNDS; i++) {
      const round = makeRound(mulberry32(i + 10), 'normal');
      const out = pick(state, round, round.targetId);
      expect(out.kind).toBe('right');
      if (out.kind !== 'right') return;
      expect(out.won).toBe(i === ROUNDS - 1);
      state = out.state;
    }
    expect(state.status).toBe('won');
    const round = makeRound(mulberry32(99), 'normal');
    expect(pick(state, round, round.targetId).kind).toBe('ignored');
  });
});
