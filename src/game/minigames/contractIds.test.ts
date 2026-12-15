import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { MINIGAME_SCENES } from '../scenes/minigameMap';

/**
 * Every distinct scene in MINIGAME_SCENES must have a case in each fixed contract list
 * (reducedMotion, frameMotion, a11y and keyboardWin), and every case id must be a real MINIGAME_SCENES id, so a new
 * game cannot skip the contracts. The lists live in test files, so they are read as text.
 */

const here = dirname(fileURLToPath(import.meta.url));

function caseIds(file: string): string[] {
  const src = readFileSync(join(here, file), 'utf8');
  return [...src.matchAll(/miniGameId:\s*'([^']+)'/g)].map((m) => m[1] as string);
}

/** Scene keys that the given mini-game ids reach through MINIGAME_SCENES. */
function scenesCovered(ids: readonly string[]): Set<string> {
  return new Set(
    ids.flatMap((id) => (MINIGAME_SCENES[id] === undefined ? [] : [MINIGAME_SCENES[id]])),
  );
}

const allScenes = [...new Set(Object.values(MINIGAME_SCENES))];

describe('mini-game contract lists cover MINIGAME_SCENES', () => {
  it('the scanner sees cases', () => {
    expect(caseIds('a11y.contract.test.ts').length).toBeGreaterThan(0);
  });

  it('a removed case would be reported', () => {
    const ids = caseIds('a11y.contract.test.ts').filter((id) => id !== 'ch04.barcode');
    expect([...scenesCovered(ids)].length).toBeLessThan(allScenes.length);
  });

  for (const file of [
    'reducedMotion.contract.test.ts',
    'frameMotion.contract.test.ts',
    'a11y.contract.test.ts',
    'keyboardWin.contract.test.ts',
  ]) {
    describe(file, () => {
      const ids = caseIds(file);
      it('uses only ids that are in MINIGAME_SCENES', () => {
        expect(ids.filter((id) => MINIGAME_SCENES[id] === undefined)).toEqual([]);
      });
      it('has a case for every distinct scene', () => {
        const covered = scenesCovered(ids);
        expect(allScenes.filter((s) => !covered.has(s))).toEqual([]);
      });
    });
  }
});
