import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../story/chapters';
import type { Chapter } from '../story/types';
import { SETPIECE_SCENES } from './Director';

/** The Director's documented default set-piece: any other unknown id also plays it, silently. */
const DEFAULT_SETPIECE = 'bigbang';
/**
 * Question sets the ending-choice scene knows. There is one set today (FATE_QUESTIONS, chapter 12);
 * the scene does not look the id up, so this list is the contract.
 */
const KNOWN_CHOICE_IDS: readonly string[] = ['ending-fate'];

/** Lists every step reference that names no real target. */
function badRefs(chapters: readonly Chapter[]): string[] {
  const bad: string[] = [];
  for (const ch of chapters) {
    for (const step of ch.steps) {
      if (step.kind === 'setpiece') {
        const ok = step.setpieceId === DEFAULT_SETPIECE || Object.hasOwn(SETPIECE_SCENES, step.setpieceId);
        if (!ok) bad.push(`${ch.id}: unknown setpieceId "${step.setpieceId}"`);
      } else if (step.kind === 'choice' && !KNOWN_CHOICE_IDS.includes(step.choiceId)) {
        bad.push(`${ch.id}: unknown choiceId "${step.choiceId}"`);
      }
    }
  }
  return bad;
}

describe('story step references', () => {
  it('reports a misspelt setpiece id and choice id in a fake chapter', () => {
    const fake = {
      id: 'fake',
      steps: [
        { kind: 'setpiece', setpieceId: 'wormhoel' },
        { kind: 'setpiece', setpieceId: 'wormhole' },
        { kind: 'choice', choiceId: 'ending-fat' },
      ],
    } as unknown as Chapter;
    expect(badRefs([fake])).toEqual([
      'fake: unknown setpieceId "wormhoel"',
      'fake: unknown choiceId "ending-fat"',
    ]);
  });

  it('every real chapter names real setpiece and choice targets', () => {
    expect(badRefs(CHAPTERS)).toEqual([]);
  });
});
