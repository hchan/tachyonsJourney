import type { Chapter, StepRef, StoryLine } from '../../story/types';

/** Lines to show for a story step. A non-story step or a missing beat id gives no lines, so the player is never trapped. */
export function linesForStep(chapter: Chapter, step: StepRef): readonly StoryLine[] {
  if (step.kind !== 'story') return [];
  return chapter.beats.find((b) => b.id === step.beatId)?.lines ?? [];
}

/** Deterministic star positions (0..1) from a seed, so the field is stable across restarts. */
export function starField(count: number, seed = 1): { x: number; y: number; r: number; phase: number }[] {
  let s = seed >>> 0 || 1;
  const rnd = (): number => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  return Array.from({ length: Math.max(0, count) }, () => ({ x: rnd(), y: rnd(), r: 0.5 + rnd() * 1.5, phase: rnd() }));
}

/** A still star field for DOM screens: one dim CSS `background-image` dot per `starField` star. */
export function starSkyCss(count: number, seed = 1): string {
  return starField(count, seed)
    .map(({ x, y, r, phase }) => {
      const at = `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`;
      const light = `rgba(232, 238, 252, ${(0.25 + phase * 0.4).toFixed(2)})`;
      return `radial-gradient(circle ${(r * 1.3).toFixed(2)}px at ${at}, ${light} 55%, transparent 100%)`;
    })
    .join(', ');
}
