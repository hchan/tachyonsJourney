import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { apply, plan } from './prune.ts';

// Temp repos live under ~/.scratch (never /tmp). Prune only ever runs inside them.
const scratch = join(homedir(), '.scratch');
let root = '';
let repo = '';
const PRUNE = join(import.meta.dirname, 'prune.ts');

function git(cwd: string, ...args: string[]): string {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...args], {
    cwd,
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return (r.stdout ?? '').trim();
}
function commit(cwd: string, file: string): void {
  writeFileSync(join(cwd, file), file);
  git(cwd, 'add', file);
  git(cwd, 'commit', '-m', file);
}

before(() => {
  mkdirSync(scratch, { recursive: true });
  root = realpathSync(mkdtempSync(join(scratch, 'prune-test-')));
  repo = join(root, 'repo');
  mkdirSync(repo);
  git(repo, 'init', '-b', 'master');
  commit(repo, 'a.txt');
  // merged + clean
  git(repo, 'worktree', 'add', join(root, 'merged'), '-b', 'merged-clean');
  // merged + dirty
  git(repo, 'worktree', 'add', join(root, 'dirty'), '-b', 'merged-dirty');
  writeFileSync(join(root, 'dirty', 'junk.txt'), 'x');
  // unmerged
  git(repo, 'worktree', 'add', join(root, 'unmerged'), '-b', 'unmerged');
  commit(join(root, 'unmerged'), 'u.txt');
});
after(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('prune', () => {
  it('lists a merged clean worktree and keeps dirty and unmerged ones', () => {
    const p = plan(repo);
    assert.deepEqual(p.remove.map((w) => w.branch), ['merged-clean']);
    assert.deepEqual(p.keepDirty.map((w) => w.branch), ['merged-dirty']);
    assert.deepEqual(p.keepUnmerged.map((w) => w.branch), ['unmerged']);
    assert.equal(p.keepUnmerged[0]?.ageDays, 0);
  });

  it('dry run changes nothing', () => {
    const r = spawnSync(process.execPath, [PRUNE], { cwd: repo, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /Would remove.*: 1/);
    assert.ok(existsSync(join(root, 'merged')));
    assert.match(git(repo, 'branch', '--list', 'merged-clean'), /merged-clean/);
  });

  it('--apply removes only the merged clean worktree and its branch', () => {
    assert.deepEqual(apply(repo, plan(repo)), []);
    assert.ok(!existsSync(join(root, 'merged')));
    assert.equal(git(repo, 'branch', '--list', 'merged-clean'), '');
    assert.ok(existsSync(join(root, 'dirty')));
    assert.ok(existsSync(join(root, 'unmerged')));
    assert.match(git(repo, 'branch', '--list', 'unmerged'), /unmerged/);
  });
});
