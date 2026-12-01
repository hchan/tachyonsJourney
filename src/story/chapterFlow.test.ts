import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';
import type { Chapter, MiniGameSpec } from './types';

/** Chapters with real story: ch10 stays a placeholder until its story is approved. */
const written = CHAPTERS.filter((c) => c.status !== 'placeholder');

/**
 * These chapters may end on their game: the Director moves on to the next chapter
 * afterwards, so no story or facts step has to follow it. The list can shrink once the
 * closing story beats (T-0486, T-0487) land. The test passes before and after them.
 */
const MAY_END_ON_GAME = new Set([
  'ch01-she-said-yes',
  'ch03-birth-of-gamma-ray',
  'ch04-escape-into-the-vacuum',
]);

/** Hints that lack retry wording today. Follow-up: T-new-ch01-game-hint removes this entry. */
const KNOWN_FAILURES = new Set(['ch01.game']);

const offersRetry = (hint: string): boolean => /try again/i.test(hint);

function games(c: Chapter): readonly MiniGameSpec[] {
  return [c.miniGame, ...(c.extraMiniGames ?? [])];
}

describe('chapter flow guards', () => {
  it('every non-placeholder chapter has art', () => {
    for (const c of written) {
      expect(c.art, c.id).toBeDefined();
      expect(c.art?.backdrop.length, c.id).toBeGreaterThan(0);
    }
  });

  it('every hint offers another try (no game over)', () => {
    for (const c of CHAPTERS) {
      for (const g of games(c)) {
        if (KNOWN_FAILURES.has(g.id)) continue;
        expect(offersRetry(g.hint), g.id).toBe(true);
      }
    }
  });

  it('KNOWN_FAILURES stays current: each entry still fails', () => {
    for (const id of KNOWN_FAILURES) {
      const spec = CHAPTERS.flatMap(games).find((g) => g.id === id);
      expect(spec, id).toBeDefined();
      expect(offersRetry(spec?.hint ?? ''), `${id} now passes; remove it from KNOWN_FAILURES`).toBe(
        false,
      );
    }
  });

  it('a story or facts step follows the last game step', () => {
    for (const c of written) {
      const lastGame = c.steps.map((s) => s.kind).lastIndexOf('minigame');
      expect(lastGame, c.id).toBeGreaterThanOrEqual(0);
      const after = c.steps
        .slice(lastGame + 1)
        .some((s) => s.kind === 'story' || s.kind === 'facts');
      if (!MAY_END_ON_GAME.has(c.id)) expect(after, c.id).toBe(true);
    }
  });

  it('ch10 stays a placeholder with no facts', () => {
    const ch10 = CHAPTERS.find((c) => c.id === 'ch10-the-runaway-galaxies');
    expect(ch10?.status).toBe('placeholder');
    expect(ch10?.facts).toHaveLength(0);
  });
});
