import { mulberry32 } from './rng';

export type Spin = 'up' | 'down' | 'left' | 'right';
export type SpinRule = 'copy' | 'mirror';
export type SpinDifficulty = 'normal' | 'gentle';
export type SpinPhase = 'playing' | 'input' | 'roundWon' | 'won';
export type SpinResult = 'ok' | 'roundWon' | 'won' | 'replay' | 'missed';

const SPINS: readonly Spin[] = ['up', 'down', 'left', 'right'];
const MIRROR: Record<Spin, Spin> = { up: 'down', down: 'up', left: 'right', right: 'left' };

export const ROUND_LENGTHS: Record<SpinDifficulty, readonly number[]> = {
  normal: [4, 7, 10],
  gentle: [3, 4, 5],
};
export const ROUND_COUNT = 3;

const MIN_ON_MS = 350;
const MOVE_MS: Record<SpinDifficulty, number> = { normal: 700, gentle: 1100 };

/** The partner's spin: a copy, or the mirror of it (entangled pair). */
export function linkedSpin(dir: Spin, rule: SpinRule): Spin {
  return rule === 'copy' ? dir : MIRROR[dir];
}

export function roundRule(round: number): SpinRule {
  return round <= 1 ? 'copy' : 'mirror';
}

export function playbackTiming(d: SpinDifficulty): { moveMs: number; onMs: number; gapMs: number } {
  const moveMs = MOVE_MS[d];
  return { moveMs, onMs: MIN_ON_MS, gapMs: moveMs - MIN_ON_MS };
}

export function highlightsPerSecond(d: SpinDifficulty): number {
  return 1000 / MOVE_MS[d];
}

export interface SpinPairState {
  readonly seed: number;
  readonly difficulty: SpinDifficulty;
  readonly round: number;
  readonly rule: SpinRule;
  readonly sequence: readonly Spin[];
  readonly progress: number;
  readonly replayUsed: boolean;
  readonly phase: SpinPhase;
}

function makeSequence(seed: number, round: number, length: number): Spin[] {
  const rng = mulberry32((seed + round * 7919) >>> 0);
  return Array.from({ length }, () => SPINS[Math.floor(rng() * SPINS.length)]!);
}

function startRound(seed: number, difficulty: SpinDifficulty, round: number): SpinPairState {
  return {
    seed,
    difficulty,
    round,
    rule: roundRule(round),
    sequence: makeSequence(seed, round, ROUND_LENGTHS[difficulty][round - 1]!),
    progress: 0,
    replayUsed: false,
    phase: 'playing',
  };
}

export function createSpinPair(seed: number, difficulty: SpinDifficulty): SpinPairState {
  return startRound(seed, difficulty, 1);
}

/** Playback finished: the player may answer. */
export function beginInput(s: SpinPairState): SpinPairState {
  return s.phase === 'playing' ? { ...s, phase: 'input', progress: 0 } : s;
}

/** The answer expected next, or null when not in input. */
export function expectedAnswer(s: SpinPairState): Spin | null {
  const d = s.sequence[s.progress];
  return s.phase === 'input' && d ? linkedSpin(d, s.rule) : null;
}

export function answerSpin(
  s: SpinPairState,
  dir: Spin,
): { state: SpinPairState; result: SpinResult } {
  const want = expectedAnswer(s);
  if (want === null) return { state: s, result: 'ok' };
  if (dir !== want) {
    if (!s.replayUsed) {
      return { state: { ...s, phase: 'playing', progress: 0, replayUsed: true }, result: 'replay' };
    }
    return { state: { ...s, progress: 0 }, result: 'missed' };
  }
  const progress = s.progress + 1;
  if (progress < s.sequence.length) return { state: { ...s, progress }, result: 'ok' };
  if (s.round >= ROUND_COUNT) return { state: { ...s, progress, phase: 'won' }, result: 'won' };
  return { state: { ...s, progress, phase: 'roundWon' }, result: 'roundWon' };
}

/** After roundWon: set up the next round. */
export function advanceRound(s: SpinPairState): SpinPairState {
  return s.phase === 'roundWon' ? startRound(s.seed, s.difficulty, s.round + 1) : s;
}

/** After missed: retry the same round from the start (no game over). */
export function retryRound(s: SpinPairState): SpinPairState {
  return { ...s, phase: 'playing', progress: 0, replayUsed: false };
}
