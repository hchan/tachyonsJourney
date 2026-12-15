import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FAILS_BEFORE_SKIP } from '../core/contracts';

const doc = readFileSync('docs/NO-GAME-OVER.md', 'utf8');
const read = (p: string): string => readFileSync(p, 'utf8');

// Each name the doc cites, with the source file that must export it.
const NAMES: Record<string, string> = {
  skipOffered: 'src/core/contracts.ts',
  MiniGameFlow: 'src/game/minigames/MiniGameScene.ts',
  buildAttemptPanel: 'src/game/minigames/attemptPanel.ts',
  panelState: 'src/game/minigames/attemptPanel.ts',
  writeSave: 'src/core/save.ts',
  loadSave: 'src/core/save.ts',
  clearSave: 'src/core/save.ts',
};

describe('docs/NO-GAME-OVER.md matches the code', () => {
  it('states the FAILS_BEFORE_SKIP value the code uses', () => {
    const m = /FAILS_BEFORE_SKIP = (\d+)/.exec(doc);
    expect(m).not.toBeNull();
    expect(Number(m?.[1])).toBe(FAILS_BEFORE_SKIP);
    expect(doc).toContain(`A skip is offered after ${FAILS_BEFORE_SKIP} fails`);
  });

  for (const [name, file] of Object.entries(NAMES)) {
    it(`names ${name}, exported from ${file}`, () => {
      expect(doc).toContain(name);
      const re = new RegExp(`export (?:async )?(?:function|const|class) ${name}\\b`);
      expect(read(file)).toMatch(re);
    });
  }
});
