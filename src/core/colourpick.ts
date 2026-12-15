/**
 * Pure rules for the chapter 4 colour pick: find Garry (green light) among
 * particles of near wavelengths. Garry always has a unique SHAPE (a star), so
 * the game never depends on colour alone (colour-blind safe).
 */
import { mulberry32 } from './rng';

export type ParticleShape = 'star' | 'circle' | 'square' | 'triangle' | 'diamond';

/** Garry is green light, about 530 nm. */
export const GARRY_NM = 530;

export interface Candidate {
  readonly id: number;
  readonly wavelengthNm: number;
  readonly shape: ParticleShape;
  readonly isGarry: boolean;
}

export interface ColourPickRound {
  readonly candidates: readonly Candidate[];
  readonly garryId: number;
}

type Difficulty = 'gentle' | 'normal';

/** Minimum distance (nm) a decoy keeps from Garry's wavelength. */
export const MIN_GAP_NM: Record<Difficulty, number> = { gentle: 45, normal: 25 };
const COUNT: Record<Difficulty, number> = { gentle: 4, normal: 6 };
const DECOY_SHAPES: readonly ParticleShape[] = ['circle', 'square', 'triangle', 'diamond'];
const MIN_NM = 440;
const MAX_NM = 620;

/** The colour pick has this many rounds; the decoy gap narrows each round. */
export const ROUND_COUNT = 3;
const ROUND_GAPS: Record<Difficulty, readonly number[]> = {
  gentle: [60, 50, 45],
  normal: [45, 35, 25],
};

/** Smallest distance (nm) a decoy keeps from Garry in a round (0-based); never below MIN_GAP_NM. */
export function roundGap(round: number, difficulty: Difficulty = 'normal'): number {
  const gaps = ROUND_GAPS[difficulty];
  const i = Math.min(Math.max(Math.trunc(round), 0), gaps.length - 1);
  return Math.max(gaps[i] ?? MIN_GAP_NM[difficulty], MIN_GAP_NM[difficulty]);
}

/** Approximate visible wavelength (380-780 nm) to an sRGB hex colour. */
export function wavelengthToHex(nm: number): number {
  if (!(nm >= 380 && nm <= 780)) return 0;
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm < 440) {
    r = -(nm - 440) / 60;
    b = 1;
  } else if (nm < 490) {
    g = (nm - 440) / 50;
    b = 1;
  } else if (nm < 510) {
    g = 1;
    b = -(nm - 510) / 20;
  } else if (nm < 580) {
    r = (nm - 510) / 70;
    g = 1;
  } else if (nm < 645) {
    r = 1;
    g = -(nm - 645) / 65;
  } else if (nm <= 780) {
    r = 1;
  }
  const c = (v: number): number => Math.round(255 * Math.min(1, Math.max(0, v)));
  return (c(r) << 16) | (c(g) << 8) | c(b);
}

/** Builds a round (0-based `roundIndex` sets the gap). Same inputs give the same round. */
export function newRound(
  seed: number,
  difficulty: Difficulty = 'normal',
  roundIndex = 0,
): ColourPickRound {
  const rng = mulberry32(seed);
  const gap = roundGap(roundIndex, difficulty);
  const decoys: number[] = [];
  const total = COUNT[difficulty];
  while (decoys.length < total - 1) {
    const nm = MIN_NM + rng() * (MAX_NM - MIN_NM);
    if (Math.abs(nm - GARRY_NM) < gap) continue;
    if (decoys.some((d) => Math.abs(d - nm) < 8)) continue;
    decoys.push(Math.round(nm));
  }
  const list: Candidate[] = [
    { id: 0, wavelengthNm: GARRY_NM, shape: 'star', isGarry: true },
    ...decoys.map((nm, i): Candidate => ({
      id: i + 1,
      wavelengthNm: nm,
      shape: DECOY_SHAPES[i % DECOY_SHAPES.length] ?? 'circle',
      isGarry: false,
    })),
  ];
  // Fisher-Yates shuffle so Garry's position varies.
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const a = list[i];
    const b = list[j];
    if (a && b) {
      list[i] = b;
      list[j] = a;
    }
  }
  return { candidates: list, garryId: 0 };
}

export function isGarry(round: ColourPickRound, id: number): boolean {
  return round.garryId === id;
}

/** Kind hint after a miss: names the shape cue as well as the colour. */
export function hintFor(round: ColourPickRound, pickedId: number | null): string {
  const picked = round.candidates.find((c) => c.id === pickedId);
  const shape = 'Garry is the only star-shaped one.';
  if (picked && picked.wavelengthNm < GARRY_NM) return `That one is a bit too blue. ${shape}`;
  if (picked && picked.wavelengthNm > GARRY_NM) return `That one is a bit too yellow. ${shape}`;
  return `Look for the soft green glow. ${shape}`;
}
