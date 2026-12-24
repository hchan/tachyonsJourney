/**
 * Pure rules of the chapter 9 ratio mixer. No Phaser, no DOM.
 *
 * The child mixes dark-matter tokens (a pull) and dark-energy tokens (a push). The mix
 * balances when matter : energy is about 2 : 5. Normal accepts a narrow band
 * around that; gentle accepts a wider one. The 2 : 5 mix is measured (ch09.fact.ratio-real);
 * that it balances is the GAME RULE.
 * A wrong mix is never final: the child keeps adjusting, and after 2 misses a skip is
 * offered (ADR 0004). There is no game over.
 */
import type { MiniGameInit } from '../story/types';

export type Difficulty = MiniGameInit['difficulty'];

/** The ideal matter : energy mix. */
export const TARGET = { matter: 2, energy: 5 } as const;

/**
 * The rounds, in order. Round 2 is the same ratio at twice the amounts: a ratio stays the
 * same when you scale it.
 */
export const ROUNDS: readonly Mix[] = [
  { matter: 2, energy: 5 },
  { matter: 4, energy: 10 },
];

/** Most tokens of one kind. */
export const MAX_TOKENS = 30;

/**
 * Accepted band for matter / energy, as whole-number fractions so there is no float
 * fuzz at the edges. Both edges are inclusive.
 * normal: 5/14 to 5/12 (about 0.36 to 0.42). gentle: 1/3 to 4/9.
 */
export const BAND: Readonly<
  Record<Difficulty, { loNum: number; loDen: number; hiNum: number; hiDen: number }>
> = {
  normal: { loNum: 5, loDen: 14, hiNum: 5, hiDen: 12 },
  gentle: { loNum: 1, loDen: 3, hiNum: 4, hiDen: 9 },
};

export interface Mix {
  readonly matter: number;
  readonly energy: number;
}

export type Verdict = 'empty' | 'balanced' | 'too-much-matter' | 'too-little-matter' | 'too-small';

export function clampTokens(n: number): number {
  if (Number.isNaN(n)) return 0;
  return Math.max(0, Math.min(MAX_TOKENS, Math.trunc(n)));
}

/** True when the mix has no usable ratio: a kind is missing, NaN, or both are infinite. */
function hasNoRatio(mix: Mix): boolean {
  if (
    !Number.isFinite(mix.matter) &&
    !Number.isFinite(mix.energy) &&
    mix.matter > 0 &&
    mix.energy > 0
  ) {
    return true;
  }
  return !(mix.matter > 0) || !(mix.energy > 0);
}

/** Returns a new mix with one kind changed by `delta`, kept within 0..MAX_TOKENS. */
export function adjust(mix: Mix, kind: keyof Mix, delta: number): Mix {
  return { ...mix, [kind]: clampTokens(mix[kind] + delta) };
}

/**
 * Judges a mix against a round's target. Needs at least one of each kind to count as a mix.
 * A round bigger than the first (target above TARGET) also needs at least the target's
 * amounts of each kind, so the same ratio at the smaller size is 'too-small'.
 */
export function judge(mix: Mix, difficulty: Difficulty = 'normal', target: Mix = TARGET): Verdict {
  const { matter, energy } = mix;
  if (hasNoRatio(mix)) return 'empty';
  const b = BAND[difficulty];
  // matter/energy >= loNum/loDen  <=>  matter*loDen >= loNum*energy (all positive)
  if (matter * b.loDen < b.loNum * energy) return 'too-little-matter';
  if (matter * b.hiDen > b.hiNum * energy) return 'too-much-matter';
  if (target.matter > TARGET.matter && (matter < target.matter || energy < target.energy)) {
    return 'too-small';
  }
  return 'balanced';
}

export function isBalanced(
  mix: Mix,
  difficulty: Difficulty = 'normal',
  target: Mix = TARGET,
): boolean {
  return judge(mix, difficulty, target) === 'balanced';
}

/**
 * How far the live mini-universe leans, -1..1. 0 is balanced at the target ratio,
 * positive means too much matter (it squeezes in), negative too much energy (it
 * stretches out). An empty mix leans nowhere.
 */
export function lean(mix: Mix): number {
  if (!(mix.matter > 0) && !(mix.energy > 0)) return 0;
  if (mix.matter === Infinity && mix.energy === Infinity) return 0;
  if (!(mix.energy > 0)) return 1;
  if (!(mix.matter > 0)) return -1;
  const ratio = mix.matter / mix.energy;
  const target = TARGET.matter / TARGET.energy;
  return Math.max(-1, Math.min(1, Math.log2(ratio / target)));
}

/** Kind hint for a verdict. Empty string when balanced. */
export function hintFor(verdict: Verdict, target: Mix = TARGET): string {
  switch (verdict) {
    case 'empty':
      return 'Add some of both kinds first: dark matter pulls, dark energy pushes.';
    case 'too-much-matter':
      return 'Too much dark matter, so the pull wins. Take a little away, or add some dark energy.';
    case 'too-little-matter':
      return 'Too little dark matter, so the push wins. Add a little dark matter, or take some dark energy away.';
    case 'too-small':
      return `The balance is right, but this round needs bigger amounts. Try at least ${target.matter} dark matter and ${target.energy} dark energy.`;
    default:
      return '';
  }
}

export type EinsteinMood = 'puzzled' | 'closer' | 'content';

/** How far (in lean units, log2 of the ratio) still counts as "closer" to the target. */
export const CLOSER_LEAN = 0.6;

/**
 * Einstein's mood for a mix. Content when the mix is in the accepted band around the
 * target (5 : 14 is the band edge, so it counts); closer when within CLOSER_LEAN of the
 * target ratio; otherwise puzzled. An empty or one-sided mix is puzzled.
 */
export function einsteinMood(
  mix: Mix,
  difficulty: Difficulty = 'normal',
  target: Mix = TARGET,
): EinsteinMood {
  if (hasNoRatio(mix)) return 'puzzled';
  if (isBalanced(mix, difficulty, target)) return 'content';
  return Math.abs(lean(mix)) <= CLOSER_LEAN ? 'closer' : 'puzzled';
}

/** Warm, blame-free line for each mood (draft for owner). */
export const EINSTEIN_LINES: Readonly<Record<EinsteinMood, string>> = {
  puzzled: 'Einstein scratches his head. He is puzzled, and that is fine. Keep trying mixes.',
  closer: 'Einstein leans in. He thinks you are getting closer.',
  content: 'Einstein smiles. He is content with this mix.',
};
