import { describe, expect, it } from 'vitest';
import {
  advanceRound,
  answerSpin,
  beginInput,
  createSpinPair,
  expectedAnswer,
  highlightsPerSecond,
  linkedSpin,
  playbackTiming,
  retryRound,
  ROUND_LENGTHS,
  roundRule,
  type Spin,
  type SpinPairState,
} from './spinPair';

const DIRS: Spin[] = ['up', 'down', 'left', 'right'];

function answerAll(s: SpinPairState): SpinPairState {
  let st = s;
  for (const d of st.sequence) st = answerSpin(st, linkedSpin(d, st.rule)).state;
  return st;
}

describe('spinPair', () => {
  it('mirror map swaps opposites, copy keeps', () => {
    expect(linkedSpin('up', 'mirror')).toBe('down');
    expect(linkedSpin('down', 'mirror')).toBe('up');
    expect(linkedSpin('left', 'mirror')).toBe('right');
    expect(linkedSpin('right', 'mirror')).toBe('left');
    for (const d of DIRS) expect(linkedSpin(d, 'copy')).toBe(d);
  });

  it('round 1 copies, rounds 2 and 3 mirror', () => {
    expect(roundRule(1)).toBe('copy');
    expect(roundRule(2)).toBe('mirror');
    expect(roundRule(3)).toBe('mirror');
  });

  it('gentle is shorter and slower than normal', () => {
    for (let i = 0; i < 3; i++) {
      expect(ROUND_LENGTHS.gentle[i]).toBeLessThan(ROUND_LENGTHS.normal[i]!);
    }
    expect(ROUND_LENGTHS.normal).toEqual([4, 7, 10]);
    expect(ROUND_LENGTHS.gentle).toEqual([3, 4, 5]);
    expect(playbackTiming('normal').moveMs).toBe(700);
    expect(playbackTiming('gentle').moveMs).toBe(1100);
  });

  it('at most 3 highlights per second', () => {
    for (const d of ['normal', 'gentle'] as const) {
      const t = playbackTiming(d);
      expect(t.onMs).toBeGreaterThanOrEqual(350);
      expect(t.onMs + t.gapMs).toBe(t.moveMs);
      expect(highlightsPerSecond(d)).toBeLessThanOrEqual(3);
    }
  });

  it('fixed seed gives fixed sequence', () => {
    const a = createSpinPair(42, 'normal');
    const b = createSpinPair(42, 'normal');
    expect(a.sequence).toEqual(b.sequence);
    expect(a.sequence).toHaveLength(4);
    expect(createSpinPair(43, 'normal').sequence).not.toEqual(a.sequence);
  });

  it('free replay then miss', () => {
    let s = beginInput(createSpinPair(1, 'normal'));
    expect(s.phase).toBe('input');
    const wrong = DIRS.find((d) => d !== expectedAnswer(s))!;
    let r = answerSpin(s, wrong);
    expect(r.result).toBe('replay');
    expect(r.state.phase).toBe('playing');
    expect(r.state.sequence).toEqual(s.sequence);
    s = beginInput(r.state);
    r = answerSpin(
      s,
      DIRS.find((d) => d !== expectedAnswer(s))!,
    );
    expect(r.result).toBe('missed');
  });

  it('three rounds give won', () => {
    let s = beginInput(createSpinPair(7, 'normal'));
    for (let round = 1; round <= 3; round++) {
      expect(s.sequence).toHaveLength(ROUND_LENGTHS.normal[round - 1]!);
      s = answerAll(s);
      if (round < 3) {
        expect(s.phase).toBe('roundWon');
        s = beginInput(advanceRound(s));
      }
    }
    expect(s.phase).toBe('won');
  });
});

describe('retryRound', () => {
  it('after the free replay is used it resets replay, progress and phase, keeping the round', () => {
    let s = beginInput(advanceRound({ ...answerAll(beginInput(createSpinPair(5, 'normal'))) }));
    expect(s.round).toBe(2);
    const wrong = DIRS.find((d) => d !== expectedAnswer(s))!;
    s = answerSpin(s, wrong).state; // free replay used
    expect(s.replayUsed).toBe(true);
    s = beginInput(s);
    s = answerSpin(s, DIRS.find((d) => d !== expectedAnswer(s))!).state;
    expect(s.progress).toBe(0);
    const r = retryRound({ ...s, progress: 2 });
    expect(r.replayUsed).toBe(false);
    expect(r.progress).toBe(0);
    expect(r.phase).toBe('playing');
    expect(r.round).toBe(2);
    expect(r.sequence).toEqual(s.sequence);
  });
});
