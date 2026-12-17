import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { after, describe, it } from 'node:test';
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

function cleanEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  delete env.GIT_INDEX_FILE;
  env.GIT_CONFIG_GLOBAL = '/dev/null';
  env.GIT_CONFIG_NOSYSTEM = '1';
  return env;
}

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
  describe('in a temp git repo', () => {
    const base = join(homedir(), '.scratch');
    mkdirSync(base, { recursive: true });
    const repo = mkdtempSync(join(base, 'risk-bad-ref-'));
    after(() => rmSync(repo, { recursive: true, force: true }));
    it('an unknown ref exits 2 and prints the git error', () => {
      const git = (...a: string[]) =>
        spawnSync(
          'git',
          ['-c', 'commit.gpgsign=false', '-c', 'user.name=t', '-c', 'user.email=t@t', ...a],
          {
            cwd: repo,
            encoding: 'utf8',
            env: cleanEnv(),
          },
        );
      assert.equal(git('init', '-q').status, 0);
      assert.equal(git('commit', '-q', '--allow-empty', '-m', 'init').status, 0);
      const r = spawnSync(process.execPath, [script, 'nosuch', 'HEAD'], {
        cwd: repo,
        encoding: 'utf8',
        env: cleanEnv(),
      });
      assert.equal(r.status, 2);
      assert.match(r.stderr, /nosuch/);
      assert.match(r.stderr, /fatal|unknown revision|bad revision/);
      assert.equal(r.stdout, '');
    });
  });
  it('a single argument that is not --stdin exits 2 with usage', () => {
    const r = run(['master']);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /usage/);
    assert.equal(r.stdout, '');
  });
  describe('two refs in a temp git repo', () => {
    const base = join(homedir(), '.scratch');
    mkdirSync(base, { recursive: true });
    const repo = mkdtempSync(join(base, 'risk-two-ref-'));
    after(() => rmSync(repo, { recursive: true, force: true }));
    const git = (...a: string[]) =>
      spawnSync(
        'git',
        ['-c', 'commit.gpgsign=false', '-c', 'user.name=t', '-c', 'user.email=t@t', ...a],
        {
          cwd: repo,
          encoding: 'utf8',
          env: cleanEnv(),
        },
      );
    const risk = (a: string, b: string) =>
      spawnSync(process.execPath, [script, a, b], { cwd: repo, encoding: 'utf8', env: cleanEnv() });
    const commitFile = (branch: string, file: string) => {
      assert.equal(git('checkout', '-q', '-b', branch, 'base').status, 0);
      mkdirSync(join(repo, file, '..'), { recursive: true });
      writeFileSync(join(repo, file), 'x\n');
      assert.equal(git('add', '-A').status, 0);
      assert.equal(git('commit', '-q', '-m', branch).status, 0);
    };
    it('prints full for a diff touching a risky path and cheap otherwise', () => {
      assert.equal(git('init', '-q').status, 0);
      assert.equal(git('commit', '-q', '--allow-empty', '-m', 'init').status, 0);
      assert.equal(git('branch', 'base').status, 0);
      commitFile('risky', 'package.json');
      commitFile('plain', 'docs/X.md');
      const full = risk('base', 'risky');
      assert.equal(full.status, 0);
      assert.equal(full.stdout.trim(), 'full');
      assert.match(full.stderr, /risky: package\.json/);
      const cheap = risk('base', 'plain');
      assert.equal(cheap.status, 0);
      assert.equal(cheap.stdout.trim(), 'cheap');
    });
  });
});
