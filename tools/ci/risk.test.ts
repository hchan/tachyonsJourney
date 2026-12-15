import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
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

describe('risk.ts command line', () => {
  const script = fileURLToPath(new URL('./risk.ts', import.meta.url));
  const run = (args: string[], input?: string) =>
    spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', input });

  it('--stdin with a risky path prints full and exits 0', () => {
    const r = run(['--stdin'], 'docs/X.md\nsrc/game/Director.ts\n');
    assert.equal(r.status, 0);
    assert.equal(r.stdout.trim(), 'full');
  });
  it('--stdin with ordinary paths prints cheap and exits 0', () => {
    const r = run(['--stdin'], 'docs/X.md\nsrc/game/Scene.ts\n\n');
    assert.equal(r.status, 0);
    assert.equal(r.stdout.trim(), 'cheap');
  });
  it('no arguments exits 2 with usage', () => {
    const r = run([]);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /usage/);
  });
});
