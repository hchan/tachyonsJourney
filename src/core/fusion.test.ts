import { describe, expect, it } from 'vitest';
import type { MiniGameInit } from '../story/types';
import {
  TRAVEL_MS,
  WINDOW_MS,
  arrivalTime,
  canSkip,
  fuses,
  hintFor,
  launch,
  newFusion,
  resultFor,
  retry,
  type FusionState,
} from './fusion';

const INIT: MiniGameInit = {
  chapterId: 'ch02-lost-and-alone',
  spec: { id: 'fusion', family: 'tap-sync', mission: 'm', howToPlay: 'h', hint: 'x' },
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
};

/** Harry tapped at t=0; Helen tapped so her arrival is `gap` ms after Harry's. */
function play(state: FusionState, gapMs: number): FusionState {
  const s = launch(state, 'harry', 0);
  const helenTap = TRAVEL_MS.harry - TRAVEL_MS.helen + gapMs;
  return launch(s, 'helen', helenTap);
}

describe('fusion rules', () => {
  it('arrival is launch plus travel time', () => {
    expect(arrivalTime('harry', 100)).toBe(100 + TRAVEL_MS.harry);
    expect(arrivalTime('helen', 100)).toBe(100 + TRAVEL_MS.helen);
  });

  it('fuses strictly inside the window, not on the edge', () => {
    const w = WINDOW_MS.normal;
    expect(fuses(0, w)).toBe(true);
    expect(fuses(w - 1, w)).toBe(true);
    expect(fuses(-(w - 1), w)).toBe(true);
    expect(fuses(w, w)).toBe(false);
    expect(fuses(-w, w)).toBe(false);
  });

  it('gentle window is wider than normal', () => {
    expect(WINDOW_MS.gentle).toBeGreaterThan(WINDOW_MS.normal);
  });

  it('two hydrogens meeting within tolerance fuse (won)', () => {
    const s = play(newFusion(), 100);
    expect(s.status).toBe('won');
    expect(s.failedAttempts).toBe(0);
  });

  it('a gap just outside the window misses and counts one fail', () => {
    const s = play(newFusion(), WINDOW_MS.normal);
    expect(s.status).toBe('missed');
    expect(s.failedAttempts).toBe(1);
  });

  it('gentle difficulty forgives a gap normal does not', () => {
    const gap = WINDOW_MS.normal + 50;
    expect(play(newFusion('normal'), gap).status).toBe('missed');
    expect(play(newFusion('gentle'), gap).status).toBe('won');
  });

  it('tapping both at once misses because Harry is slower', () => {
    const s = launch(launch(newFusion(), 'harry', 0), 'helen', 0);
    expect(s.status).toBe('missed');
    expect(s.lastGapMs).toBe(TRAVEL_MS.harry - TRAVEL_MS.helen);
  });

  it('stays aiming until both are launched; repeat taps are ignored', () => {
    const one = launch(newFusion(), 'harry', 5);
    expect(one.status).toBe('aiming');
    expect(launch(one, 'harry', 999)).toBe(one);
  });

  it('retry clears launches but keeps failed attempts; no-op unless missed', () => {
    const missed = play(newFusion(), 1000);
    const again = retry(missed);
    expect(again.status).toBe('aiming');
    expect(again.launches).toEqual({});
    expect(again.failedAttempts).toBe(1);
    expect(retry(again)).toBe(again);
  });

  it('skip is offered after 2 fails, never before, never after a win', () => {
    let s = play(newFusion(), 1000);
    expect(canSkip(s)).toBe(false);
    s = play(retry(s), 1000);
    expect(s.failedAttempts).toBe(2);
    expect(canSkip(s)).toBe(true);
    expect(canSkip(play(retry(s), 0))).toBe(false);
  });

  it('hint names the late hydrogen and is empty unless missed', () => {
    expect(hintFor(newFusion())).toBe('');
    expect(hintFor(play(newFusion(), -1000))).toContain('Harry');
    expect(hintFor(play(newFusion(), 1000))).toContain('Helen');
  });

  it('resultFor reports won, skipped only when allowed, else null', () => {
    expect(resultFor(newFusion(), INIT, true)).toBeNull();
    const won = resultFor(play(newFusion(), 0), INIT, false);
    expect(won).toEqual({
      chapterId: 'ch02-lost-and-alone',
      miniGameId: 'fusion',
      outcome: 'won',
      failedAttempts: 0,
    });
    const one = play(newFusion(), 1000);
    expect(resultFor(one, INIT, true)).toBeNull();
    const two = play(retry(one), 1000);
    expect(resultFor(two, INIT, false)).toBeNull();
    expect(resultFor(two, INIT, true)?.outcome).toBe('skipped');
    expect(resultFor(two, INIT, true)?.failedAttempts).toBe(2);
  });
});
