/** Harmonic series for string notes. Pure: no DOM or AudioContext. */
import type { ToneLayer } from './recipes';

/** Highest frequency (Hz) a harmonic may have. */
export const HARMONIC_CEILING_HZ = 2000;

/** n * base for n = 1..count, keeping only values at or under the ceiling. */
export function harmonicFreqs(base: number, count: number): number[] {
  const out: number[] = [];
  if (!(base > 0) || !(count > 0)) return out;
  for (let n = 1; n <= Math.floor(count); n++) {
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
