import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isRisky } from './risk.ts';

describe('isRisky shared single-writer files', () => {
  const shared = [
    'package.json',
    'pnpm-lock.yaml',
    'src/story/types.ts',
    'src/story/chapters/index.ts',
    'src/game/Director.ts',
    'CLAUDE.md',
    'tickets/README.md',
    'public/assets/LICENSES.md',
    'tsconfig.json',
    'vite.config.ts',
    'eslint.config.js',
  ];
  for (const p of shared) {
    it(`${p} is risky`, () => assert.equal(isRisky(p), true));
  }
  it('ordinary files are not risky', () => {
    assert.equal(isRisky('src/game/Scene.ts'), false);
    assert.equal(isRisky('docs/X.md'), false);
    assert.equal(isRisky('tickets/T-1.md'), false);
  });
});
