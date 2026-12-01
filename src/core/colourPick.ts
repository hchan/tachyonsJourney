/**
 * Pure rules for the colour-pick mini-game (ch04: find Garry, the green photon, by
 * wavelength). No phaser, no DOM. Colour is never the only cue: every photon has a
 * distinct shape and a text label such as "green, about 530 nm".
 *
 * Science tag: the wavelength of visible light is `established`.
 */

export const TARGET_NM = 530;
export const ROUNDS = 3;
export const SCIENCE_TAG = 'established' as const;

export const SHAPES = ['circle', 'triangle', 'square', 'diamond', 'star', 'hexagon'] as const;
export type PhotonShape = (typeof SHAPES)[number];

export type Difficulty = 'gentle' | 'normal';

export interface Tuning {
  /** Photons on screen. */
  readonly count: number;
  /** Smallest distance (nm) between Garry and any other photon. */
  readonly minFromTarget: number;
  /** Smallest distance (nm) between two other photons. */
  readonly minApart: number;
}

/** Gentle widens the gaps, so near wavelengths are easier to tell apart. */
export function tuning(difficulty: Difficulty): Tuning {
  return difficulty === 'gentle'
    ? { count: 4, minFromTarget: 60, minApart: 40 }
    : { count: 5, minFromTarget: 25, minApart: 20 };
}

export interface Photon {
  readonly id: number;
  readonly nm: number;
  readonly shape: PhotonShape;
  readonly colourName: string;
  /** For example "green, about 530 nm". */
  readonly label: string;
}

export interface Round {
  readonly photons: readonly Photon[];
  readonly targetId: number;
}

/** Plain colour word for a wavelength; only 515 to 545 nm is called "green". */
export function colourName(nm: number): string {
  if (nm < 450) return 'violet';
  if (nm < 490) return 'blue';
  if (nm < 515) return 'blue-green';
  if (nm <= 545) return 'green';
  if (nm < 570) return 'yellow-green';
  if (nm < 590) return 'yellow';
  if (nm < 620) return 'orange';
  return 'red';
}

export function labelFor(nm: number): string {
  return `${colourName(nm)}, about ${nm} nm`;
}

const MIN_NM = 410;
const MAX_NM = 690;

/** Builds one round: Garry (530 nm) plus decoys, each with its own shape. */
export function makeRound(rng: () => number, difficulty: Difficulty): Round {
  const t = tuning(difficulty);
  const nms: number[] = [TARGET_NM];
  // Always include one near decoy so the round really is "near wavelengths".
  const side = rng() < 0.5 ? -1 : 1;
  nms.push(TARGET_NM + side * t.minFromTarget);
  let guard = 0;
  while (nms.length < t.count && guard++ < 500) {
    const nm = MIN_NM + Math.round((rng() * (MAX_NM - MIN_NM)) / 5) * 5;
    if (nm > MAX_NM) continue;
    const okTarget = Math.abs(nm - TARGET_NM) >= t.minFromTarget;
    const okApart = nms.slice(1).every((o) => Math.abs(o - nm) >= t.minApart);
    if (okTarget && okApart) nms.push(nm);
  }
  // Deterministic fallback keeps the count even for an unlucky rng.
  for (let nm = MIN_NM; nms.length < t.count && nm <= MAX_NM; nm += 5) {
    if (
      Math.abs(nm - TARGET_NM) >= t.minFromTarget &&
      nms.slice(1).every((o) => Math.abs(o - nm) >= t.minApart)
    )
      nms.push(nm);
  }
  const shapes = shuffle([...SHAPES], rng);
  const photons = shuffle(
    nms.map((nm, i) => ({ nm, i })),
    rng,
  ).map(({ nm }, id): Photon => ({
    id,
    nm,
    shape: shapes[id] as PhotonShape,
    colourName: colourName(nm),
    label: labelFor(nm),
  }));
  const target = photons.find((p) => p.nm === TARGET_NM) as Photon;
  return { photons, targetId: target.id };
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j] as T, items[i] as T];
  }
  return items;
}

export interface ColourState {
  /** Zero-based index of the round being played. */
  readonly round: number;
  readonly wrongPicks: number;
  readonly status: 'picking' | 'won';
}

export function newColourState(): ColourState {
  return { round: 0, wrongPicks: 0, status: 'picking' };
}

export type PickOutcome =
  | { readonly kind: 'ignored'; readonly state: ColourState }
  | { readonly kind: 'wrong'; readonly state: ColourState; readonly hint: string }
  | { readonly kind: 'right'; readonly state: ColourState; readonly won: boolean };

/** Applies a pick. A wrong pick is a hint and a retry, never a game over. */
export function pick(state: ColourState, round: Round, photonId: number): PickOutcome {
  const chosen = round.photons.find((p) => p.id === photonId);
  if (state.status !== 'picking' || !chosen) return { kind: 'ignored', state };
  if (chosen.id !== round.targetId) {
    return {
      kind: 'wrong',
      state: { ...state, wrongPicks: state.wrongPicks + 1 },
      hint: hintFor(chosen),
    };
  }
  const next = state.round + 1;
  const won = next >= ROUNDS;
  return {
    kind: 'right',
    won,
    state: { round: won ? state.round : next, wrongPicks: state.wrongPicks, status: won ? 'won' : 'picking' },
  };
}

/** Kind hint: says what was picked and which way to look. */
export function hintFor(chosen: Photon): string {
  const way = chosen.nm < TARGET_NM ? 'Green has a longer wavelength' : 'Green has a shorter wavelength';
  return `That one is ${chosen.label}. ${way}: look for the one about ${TARGET_NM} nm. Try again!`;
}
