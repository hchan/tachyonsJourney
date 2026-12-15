export interface Beat<T = string> {
  readonly atMs: number;
  readonly id: T;
}

/** Beats with prevMs < atMs <= nowMs, in time order. Pure. */
export function firedBetween<T>(beats: readonly Beat<T>[], prevMs: number, nowMs: number): Beat<T>[] {
  return beats.filter((b) => b.atMs > prevMs && b.atMs <= nowMs).sort((a, b) => a.atMs - b.atMs);
}

/** Beats at or before 0 ms fire on the first advance. Each beat fires once. Only NaN is skipped; +/-Infinity pass through on purpose. */
export function timeline<T>(beats: readonly Beat<T>[]): { advance(elapsedMs: number): Beat<T>[] } {
  let prev = -Infinity;
  return {
    advance(elapsedMs: number): Beat<T>[] {
      if (Number.isNaN(elapsedMs)) return [];
      const fired = firedBetween(beats, prev, elapsedMs);
      prev = Math.max(prev, elapsedMs);
      return fired;
    },
  };
}
