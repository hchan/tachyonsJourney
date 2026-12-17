/**
 * Pure seeded rules for the Star Kitchen (ch02): a 5x5 grid of tiles. Fuse two
 * neighbours: H + H = heavy hydrogen (D); D + H = helium-3; two helium-3 = helium-4
 * and 2 H handed back. The board is never stuck, and there is no game over.
 */
import { mulberry32 } from './rng';

export const GRID = 5;
export type Tile = 'H' | 'D' | 'He3';
export type Difficulty = 'gentle' | 'normal';

export const FUSION_FACT = {
  text: "Deep inside stars like our Sun, hydrogen joins to make helium in small steps. Each step lets out energy.",
  tag: 'established',
} as const;

export interface FusionState {
  readonly tiles: readonly Tile[];
  readonly helium4: number;
  readonly goal: number;
  readonly status: 'playing' | 'won';
}

export interface FuseResult {
  readonly ok: boolean;
  readonly state: FusionState;
  readonly message: string;
}

export function goalFor(difficulty: Difficulty): number {
  return difficulty === 'gentle' ? 1 : 2;
}

export function areNeighbours(a: number, b: number): boolean {
  const n = GRID * GRID;
  if (a < 0 || b < 0 || a >= n || b >= n || a === b) return false;
  const dr = Math.abs(Math.floor(a / GRID) - Math.floor(b / GRID));
  const dc = Math.abs((a % GRID) - (b % GRID));
  return dr + dc === 1;
}

function canMerge(x: Tile, y: Tile): boolean {
  return (
    (x === 'H' && y === 'H') ||
    (x === 'D' && y === 'H') ||
    (x === 'H' && y === 'D') ||
    (x === 'He3' && y === 'He3')
  );
}

export function hasMove(tiles: readonly Tile[]): boolean {
  for (let i = 0; i < tiles.length; i++) {
    for (const j of [i + 1, i + GRID]) {
      if (areNeighbours(i, j) && canMerge(tiles[i] as Tile, tiles[j] as Tile)) return true;
    }
  }
  return false;
}

/** Refill: turn non-hydrogen tiles back to H, in order, until a pair can merge. */
function unstick(tiles: Tile[]): Tile[] {
  for (let i = 0; i < tiles.length && !hasMove(tiles); i++) tiles[i] = 'H';
  return tiles;
}

export function newBoard(seed: number, difficulty: Difficulty = 'normal'): FusionState {
  const rng = mulberry32(seed);
  const tiles: Tile[] = Array.from({ length: GRID * GRID }, () => (rng() < 0.2 ? 'D' : 'H'));
  return { tiles: unstick(tiles), helium4: 0, goal: goalFor(difficulty), status: 'playing' };
}

function kindMessage(x: Tile, y: Tile): string {
  if (x === 'D' && y === 'D')
    return 'In a star, heavy hydrogen nearly always meets a plain hydrogen first. Try that pair.';
  if (x === 'He3' || y === 'He3') {
    return 'Helium-3 is waiting for another helium-3. Look for its twin.';
  }
  return 'Those two do not fit yet. Try another pair.';
}

export function fuse(state: FusionState, a: number, b: number): FuseResult {
  const no = (message: string): FuseResult => ({ ok: false, state, message });
  if (state.status === 'won') return no('The star is glowing. You made enough helium-4!');
  if (!areNeighbours(a, b)) return no('Pick two tiles that touch, side by side.');
  const x = state.tiles[a] as Tile;
  const y = state.tiles[b] as Tile;
  if (!canMerge(x, y)) return no(kindMessage(x, y));
  const tiles = [...state.tiles];
  let helium4 = state.helium4;
  let message: string;
  if (x === 'He3') {
    helium4 += 1;
    tiles[a] = 'H';
    tiles[b] = 'H';
    message = 'Helium-4! Two hydrogens came back out.';
  } else if (x === 'H' && y === 'H') {
    tiles[a] = 'D';
    tiles[b] = 'H';
    message =
      'Heavy hydrogen made! A proton, a tiny bit inside an atom, turned into a neutron, a tiny bit with no charge.';
  } else {
    tiles[a] = 'He3';
    tiles[b] = 'H';
    message = 'Helium-3 made.';
  }
  return {
    ok: true,
    message,
    state: {
      tiles: unstick(tiles),
      helium4,
      goal: state.goal,
      status: helium4 >= state.goal ? 'won' : 'playing',
    },
  };
}
