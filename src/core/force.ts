/**
 * Pure rules for the motor push game: the push on a current-carrying wire in a
 * magnetic field, F = I x B (Fleming's left-hand rule: First finger Field,
 * seCond finger Current, thuMb Motion).
 *
 * Axis convention (right-handed): right = +x, up = +y, out of the screen = +z,
 * so right x up = out.
 */
import { mulberry32 } from './rng';

export type Dir = 'up' | 'down' | 'left' | 'right' | 'into' | 'out';

export const DIRS: readonly Dir[] = ['up', 'down', 'left', 'right', 'into', 'out'];

type Vec = readonly [number, number, number];

const VEC: Record<Dir, Vec> = {
  right: [1, 0, 0],
  left: [-1, 0, 0],
  up: [0, 1, 0],
  down: [0, -1, 0],
  out: [0, 0, 1],
  into: [0, 0, -1],
};

/** The push direction for a current and a field, or null when they are parallel or opposite. */
export function forceOn(current: Dir, field: Dir): Dir | null {
  const [ax, ay, az] = VEC[current];
  const [bx, by, bz] = VEC[field];
  const f: Vec = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
  return DIRS.find((d) => {
    const v = VEC[d];
    return v[0] === f[0] && v[1] === f[1] && v[2] === f[2];
  }) ?? null;
}

export interface ForceQuestion {
  readonly current: Dir;
  readonly field: Dir;
  readonly answer: Dir;
}

/** n seeded questions, each with a push, and never the same question twice in a row. */
export function makeRound(seed: number, n: number): ForceQuestion[] {
  const rng = mulberry32(seed);
  const out: ForceQuestion[] = [];
  while (out.length < n) {
    const current = DIRS[Math.floor(rng() * DIRS.length)] ?? 'up';
    const field = DIRS[Math.floor(rng() * DIRS.length)] ?? 'up';
    const answer = forceOn(current, field);
    if (answer === null) continue;
    const prev = out[out.length - 1];
    if (prev && prev.current === current && prev.field === field) continue;
    out.push({ current, field, answer });
  }
  return out;
}
