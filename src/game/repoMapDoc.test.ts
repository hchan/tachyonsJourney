import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const doc = readFileSync(resolve(process.cwd(), 'docs/REPO-MAP.md'), 'utf8');

const MODULES = [
  'core/bonusGames.ts',
  'game/ui/BonusGamesPanel.ts',
  'story/stringMemories.ts',
  'game/minigames/string/beads.ts',
  'core/audio/harmonics.ts',
  'three/stages/endingBackdrops.ts',
];

describe('docs/REPO-MAP.md notable modules', () => {
  for (const path of MODULES) {
    const row = doc.split('\n').find((l) => l.includes('`' + path + '`'));
    it(`lists ${path}`, () => {
      expect(row, `no row for ${path}`).toBeDefined();
    });
    it(`${path} row matches whether the file exists`, () => {
      const exists = existsSync(resolve(process.cwd(), 'src', path));
      expect(row?.includes('(planned)') ?? false).toBe(!exists);
    });
  }
});
