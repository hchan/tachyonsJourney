/** Harmonic series for string notes. Pure: no DOM or AudioContext. */
import type { ToneLayer } from './recipes';

/** Highest frequency (Hz) a harmonic may have. */
export const HARMONIC_CEILING_HZ = 2000;

/** Most harmonics returned, whatever the base and count (recipes use at most 4). */
export const MAX_HARMONICS = 32;

/** n * base for n = 1..count, keeping only values at or under the ceiling. */
export function harmonicFreqs(base: number, count: number): number[] {
  const out: number[] = [];
  if (!(base > 0) || !Number.isFinite(base) || !(count > 0)) return out;
  const last = Math.min(Math.floor(count), MAX_HARMONICS);
  for (let n = 1; n <= last; n++) {
    const f = n * base;
    if (f > HARMONIC_CEILING_HZ) break;
    out.push(f);
  }
  return out;
}

/** One soft sine layer per harmonic, quieter as the harmonic rises. */
export function harmonicLayers(base: number, count: number, gain = 0.12): ToneLayer[] {
  return harmonicFreqs(base, count).map((freq, i) => ({
    kind: 'tone',
    wave: 'sine',
    freq,
    gain: gain / (i + 1),
    start: 0,
    env: { attack: 0.15, hold: 0.2, release: 0.8 },
  }));
}
