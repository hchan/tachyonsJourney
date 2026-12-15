/**
 * Pure rules for the Redshift Ruler: further galaxies are shifted more
 * towards red (Hubble's law, established). A round shows one hydrogen
 * line in every galaxy; its observed wavelength is rest * (1 + z). Each galaxy also carries a
 * position marker so colour is never the only cue.
 */
import { mulberry32 } from './rng';
import { LINE_REFERENCES } from './spectralLines';

export const MIN_VISIBLE_NM = 380;
export const MAX_VISIBLE_NM = 700;
/** Redshift per megaparsec (about 70 km/s per Mpc divided by c). */
export const Z_PER_MPC = 0.00023;
/** Two distances closer than this count as a tie when judging. */
export const ORDER_TOLERANCE_MPC = 5;

const MIN_DISTANCE_MPC = 40;
const MAX_DISTANCE_MPC = 280;

export type Marker = 'circle' | 'square' | 'triangle' | 'diamond' | 'star';
export const MARKERS: readonly Marker[] = ['circle', 'square', 'triangle', 'diamond', 'star'];

export interface RedshiftGalaxy {
  readonly id: number;
  readonly distanceMpc: number;
  readonly z: number;
  readonly restNm: number;
  readonly observedNm: number;
  readonly marker: Marker;
}

export function shiftNm(restNm: number, z: number): number {
  return restNm * (1 + (Number.isFinite(z) ? z : 0));
}

/** A round of 3, 4 or 5 galaxies in shuffled order. Same seed, same round. */
export function makeRound(seed: number, count: number): RedshiftGalaxy[] {
  const n = count >= 5 ? 5 : count >= 4 ? 4 : 3;
  const rng = mulberry32(seed);
  const rests = LINE_REFERENCES.hydrogen.map((l) => l.refNm);
  // One line per round, so a redder observed line always means further away.
  const restNm = rests[Math.floor(rng() * rests.length)]!;
  const slot = (MAX_DISTANCE_MPC - MIN_DISTANCE_MPC) / n;
  const galaxies: RedshiftGalaxy[] = [];
  for (let i = 0; i < n; i++) {
    // Jitter stays inside the slot's middle, so distances are well separated.
    const distanceMpc = Math.round(MIN_DISTANCE_MPC + slot * (i + 0.2 + 0.6 * rng()));
    const z = distanceMpc * Z_PER_MPC;
    galaxies.push({
      id: i,
      distanceMpc,
      z,
      restNm,
      observedNm: shiftNm(restNm, z),
      marker: 'circle',
    });
  }
  // Fisher-Yates shuffle, then assign markers by shuffled position.
  for (let i = galaxies.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [galaxies[i], galaxies[j]] = [galaxies[j]!, galaxies[i]!];
  }
  return galaxies.map((g, i) => ({ ...g, marker: MARKERS[i]! }));
}

export interface OrderJudgement {
  readonly ok: boolean;
  /** Index of the first galaxy that is further than the next one, or -1. */
  readonly firstWrong: number;
}

/** Checks nearest to furthest, allowing near-ties. */
export function judgeOrder(order: readonly RedshiftGalaxy[]): OrderJudgement {
  for (let i = 0; i + 1 < order.length; i++) {
    if (order[i]!.distanceMpc - order[i + 1]!.distanceMpc > ORDER_TOLERANCE_MPC) {
      return { ok: false, firstWrong: i };
    }
  }
  return { ok: true, firstWrong: -1 };
}

/** A gentle hint that does not give the answer away. */
export function hintFor(order: readonly RedshiftGalaxy[]): string {
  const j = judgeOrder(order);
  if (j.ok)
    return 'That looks right. The more a line has moved towards red, the further away the galaxy usually is.';
  const a = order[j.firstWrong]!;
  const b = order[j.firstWrong + 1]!;
  return `Look at the ${a.marker} and the ${b.marker}. The redder line is usually further away, so try again.`;
}
