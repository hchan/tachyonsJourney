import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { apply, plan } from './prune.ts';

// Temp repos live under ~/.scratch (never /tmp). Prune only ever runs inside them.
const scratch = join(homedir(), '.scratch');
let root = '';
let repo = '';
const PRUNE = join(import.meta.dirname, 'prune.ts');

function cleanEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  delete env.GIT_INDEX_FILE;
  return env;
}
function git(cwd: string, ...args: string[]): string {
  const r = spawnSync(
    'git',
    ['-c', 'commit.gpgsign=false', '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...args],
    { cwd, encoding: 'utf8', env: cleanEnv() },
  );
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
  // merged + clean (own commit, merged --no-ff)
  git(repo, 'worktree', 'add', join(root, 'merged'), '-b', 'merged-clean');
  commit(join(root, 'merged'), 'm.txt');
  // merged + dirty
  git(repo, 'worktree', 'add', join(root, 'dirty'), '-b', 'merged-dirty');
  commit(join(root, 'dirty'), 'd.txt');
  git(repo, 'merge', '--no-ff', '-m', 'merge clean', 'merged-clean');
  git(repo, 'merge', '--no-ff', '-m', 'merge dirty', 'merged-dirty');
  writeFileSync(join(root, 'dirty', 'junk.txt'), 'x');
  // fresh: just added, no commits of its own
  git(repo, 'worktree', 'add', join(root, 'fresh'), '-b', 'fresh');
  // locked + merged
  git(repo, 'worktree', 'add', join(root, 'locked'), '-b', 'merged-locked');
  commit(join(root, 'locked'), 'l.txt');
  git(repo, 'merge', '--no-ff', '-m', 'merge locked', 'merged-locked');
  git(repo, 'worktree', 'lock', join(root, 'locked'));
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
    assert.deepEqual(p.keepLocked.map((w) => w.branch), ['merged-locked']);
    assert.deepEqual(p.keepUnmerged.map((w) => w.branch).sort(), ['fresh', 'unmerged']);
    assert.equal(p.keepUnmerged[0]?.ageDays, 0);
  });

  it('keeps a freshly added worktree with no commits of its own', () => {
    const p = plan(repo);
    assert.ok(!p.remove.some((w) => w.branch === 'fresh'));
    assert.ok(p.keepUnmerged.some((w) => w.branch === 'fresh'));
  });

  it('dry run changes nothing', () => {
    const r = spawnSync(process.execPath, [PRUNE], { cwd: repo, encoding: 'utf8', env: cleanEnv() });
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
    assert.ok(existsSync(join(root, 'fresh')));
    assert.ok(existsSync(join(root, 'locked')));
    assert.match(git(repo, 'branch', '--list', 'unmerged'), /unmerged/);
  });

  it('a bad --main exits 2 and removes nothing', () => {
    const repo3 = join(root, 'repo3');
    mkdirSync(repo3);
    git(repo3, 'init', '-b', 'master');
    commit(repo3, 'a.txt');
    git(repo3, 'worktree', 'add', join(root, 'ok'), '-b', 'ok');
    commit(join(root, 'ok'), 'o.txt');
    git(repo3, 'merge', '--no-ff', '-m', 'merge ok', 'ok');
    for (const args of [['--main', 'nope'], ['--main'], ['--main', '--apply'], ['--apply', '--main', 'nope']]) {
      const r = spawnSync(process.execPath, [PRUNE, ...args], { cwd: repo3, encoding: 'utf8', env: cleanEnv() });
      assert.equal(r.status, 2, `${args.join(' ')}: ${r.stdout}${r.stderr}`);
      assert.ok(existsSync(join(root, 'ok')));
      assert.match(git(repo3, 'branch', '--list', 'ok'), /ok/);
    }
    const badApply = spawnSync(process.execPath, [PRUNE, '--apply', '--main', 'nope'], {
      cwd: repo3,
      encoding: 'utf8',
      env: cleanEnv(),
    });
    assert.match(badApply.stderr, /nope/);
    assert.match(badApply.stderr, /unknown revision|ambiguous|fatal/i);
    assert.doesNotMatch(badApply.stderr, /needs HEAD/);
    assert.match(badApply.stderr, /--main ref "nope" not found/);
    assert.doesNotMatch(badApply.stderr, /rev-list/);
    const bad = spawnSync(process.execPath, [PRUNE, '--main', 'nope'], { cwd: repo3, encoding: 'utf8', env: cleanEnv() });
    assert.match(bad.stderr, /nope/);
    assert.match(bad.stderr, /unknown revision|ambiguous|fatal/i);
  });

  it('--apply exits 2 and removes nothing unless HEAD is the main branch', () => {
    const repo2 = join(root, 'repo2');
    mkdirSync(repo2);
    git(repo2, 'init', '-b', 'master');
    commit(repo2, 'a.txt');
    git(repo2, 'worktree', 'add', join(root, 'feat'), '-b', 'feat');
    commit(join(root, 'feat'), 'f.txt');
    git(repo2, 'merge', '--no-ff', '-m', 'merge feat', 'feat');
    git(repo2, 'checkout', '-b', 'other', 'HEAD^');
    const r = spawnSync(process.execPath, [PRUNE, '--apply', '--main', 'master'], {
      cwd: repo2,
      encoding: 'utf8',
      env: cleanEnv(),
    });
    assert.equal(r.status, 2, `${r.stdout}${r.stderr}`);
    assert.match(r.stderr, /HEAD/);
    assert.ok(existsSync(join(root, 'feat')));
    assert.match(git(repo2, 'branch', '--list', 'feat'), /feat/);
    // Dry run is still allowed off the main branch.
    const d = spawnSync(process.execPath, [PRUNE, '--main', 'master'], { cwd: repo2, encoding: 'utf8', env: cleanEnv() });
    assert.equal(d.status, 0, d.stderr);
  });

  it('--apply exits 1 and prints a failed: line when one removal fails', {
    skip: process.getuid?.() === 0 ? 'root ignores directory mode bits, so the removal cannot be made to fail' : false,
  }, () => {
    const repo4 = join(root, 'repo4');
    const parent = join(root, 'ro');
    mkdirSync(repo4);
    mkdirSync(parent);
    git(repo4, 'init', '-b', 'master');
    commit(repo4, 'a.txt');
    git(repo4, 'worktree', 'add', join(parent, 'wt'), '-b', 'stuck');
    commit(join(parent, 'wt'), 's.txt');
    git(repo4, 'merge', '--no-ff', '-m', 'merge stuck', 'stuck');
    // A read-only parent directory makes `git worktree remove` fail.
    chmodSync(parent, 0o555);
    try {
      const r = spawnSync(process.execPath, [PRUNE, '--apply'], { cwd: repo4, encoding: 'utf8', env: cleanEnv() });
      assert.equal(r.status, 1, `${r.stdout}${r.stderr}`);
      assert.match(r.stderr, /failed: .*wt/);
    } finally {
      chmodSync(parent, 0o755);
    }
  });

  it('apply() reports a failed removal', () => {
    const failures = apply(repo, {
      remove: [{ path: join(root, 'does-not-exist'), branch: 'nope' }],
      keepDirty: [],
      keepLocked: [],
      keepUnmerged: [],
    });
    assert.deepEqual(failures, [join(root, 'does-not-exist')]);
  });
});
