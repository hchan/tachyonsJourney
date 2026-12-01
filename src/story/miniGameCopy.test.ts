import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';
import type { MiniGameSpec } from './types';

const EXEMPT_IDS: readonly string[] = ['ch10.game'];
const MAX_HINT_WORDS = 30;
const SHAMING = /\b(fail(s|ed|ing|ure)?|lose|loses|losing|wrong|bad|game over)\b/i;

/** Mini-games whose real copy breaks a rule. Each entry must still fail (see below). */
const KNOWN_FAILURES: Readonly<Record<string, readonly string[]>> = {};

function copyProblems(spec: MiniGameSpec): string[] {
  const out: string[] = [];
  const mission = spec.mission.trim();
  const how = spec.howToPlay.trim();
  const hint = spec.hint.trim();
  if (mission === '') out.push('mission is empty');
  if (how === '') out.push('howToPlay is empty');
  if (hint === '') out.push('hint is empty');
  if (hint !== '' && hint === how) out.push('hint equals howToPlay');
  if (hint.split(/\s+/).filter(Boolean).length > MAX_HINT_WORDS) out.push('hint is too long');
  if (SHAMING.test(hint)) out.push('hint has a shaming word');
  return out;
}

const spec = (hint: string, howToPlay = 'Tap the stars.'): MiniGameSpec =>
  ({
    id: 'x.game',
    family: 'placeholder',
    mission: 'Find the stars.',
    howToPlay,
    hint,
  }) as MiniGameSpec;

describe('copyProblems fixtures', () => {
  it('flags a hint saying "You failed"', () => {
    expect(copyProblems(spec('You failed'))).toContain('hint has a shaming word');
  });
  it('flags empty, repeated and long hints', () => {
    expect(copyProblems(spec(''))).toContain('hint is empty');
    expect(copyProblems(spec('Tap the stars.'))).toContain('hint equals howToPlay');
    expect(copyProblems(spec('word '.repeat(31)))).toContain('hint is too long');
  });
  it('accepts a kind hint', () => {
    expect(copyProblems(spec('Look near the bright one.'))).toEqual([]);
  });
});

describe('mini-game copy in every chapter', () => {
  for (const chapter of CHAPTERS) {
    for (const game of [chapter.miniGame, ...(chapter.extraMiniGames ?? [])]) {
      if (EXEMPT_IDS.includes(game.id)) continue;
      const known = KNOWN_FAILURES[game.id];
      if (known) {
        it(`${game.id} still breaks its known rules`, () => {
          expect(copyProblems(game)).toEqual([...known]);
        });
      } else {
        it(`${game.id} copy follows the rules`, () => {
          expect(copyProblems(game)).toEqual([]);
        });
      }
    }
  }
});
