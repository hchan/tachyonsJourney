import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

const here = import.meta.dirname;
const root = join(here, '..', '..');
const scratch = join(root, '.scratch');
const script = (n: string): string => join(here, n);
// The "check" fails when bad.txt exists: a stand-in for a type error.
const ENV = {
  ...process.env,
  CI_CHECK_CMD: 'test ! -e bad.txt',
  CI_GATE_CMD: 'test ! -e bad.txt',
  CI_PUSH_GATE_CMD: 'test ! -e bad.txt',
};

function git(cwd: string, ...args: string[]): string {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}

function node(cwd: string, name: string, ...args: string[]): number {
  return nodeEnv(cwd, {}, name, ...args);
}

function nodeEnv(cwd: string, env: Record<string, string>, name: string, ...args: string[]): number {
  const r = spawnSync(process.execPath, [script(name), ...args], {
    cwd,
    env: { ...ENV, ...env },
    encoding: 'utf8',
  });
  return r.status ?? -1;
}

function commit(cwd: string, file: string, content: string | null, msg: string): void {
  if (content === null) git(cwd, 'rm', '-q', file);
  else {
    mkdirSync(join(cwd, file, '..'), { recursive: true });
    writeFileSync(join(cwd, file), content);
    git(cwd, 'add', file);
  }
  git(cwd, 'commit', '-q', '-m', msg);
}

function branchWith(cwd: string, name: string, fn: () => void): void {
  git(cwd, 'checkout', '-q', '-b', name, 'master');
  fn();
  git(cwd, 'checkout', '-q', 'master');
}

function newRepo(): string {
  mkdirSync(scratch, { recursive: true });
  const dir = mkdtempSync(join(scratch, 'repo-'));
  git(dir, 'init', '-q', '-b', 'master');
  git(dir, 'config', 'user.email', 't@example.invalid');
  git(dir, 'config', 'user.name', 'T');
  commit(dir, 'a.txt', 'a\n', 'init');
  return dir;
}

describe('risk', () => {
  const risk = (paths: string): string =>
    spawnSync(process.execPath, [script('risk.ts'), '--stdin'], {
      input: paths,
      encoding: 'utf8',
    }).stdout.trim();
  it('flags risky paths', () => {
    assert.equal(risk('package.json\n'), 'full');
    assert.equal(risk('src/foo.ts\ntools/ci/merge.ts\n'), 'full');
    assert.equal(risk('.githooks/pre-push\n'), 'full');
  });
  it('passes ordinary paths', () => {
    assert.equal(risk('src/game/Scene.ts\ndocs/X.md\n'), 'cheap');
  });
});

describe('merge', () => {
  const repos: string[] = [];
  const fresh = (): string => {
    const d = newRepo();
    repos.push(d);
    return d;
  };
  after(() => {
    for (const d of repos) rmSync(d, { recursive: true, force: true });
  });

  it('merges green work with --no-ff and the subject', () => {
    const d = fresh();
    branchWith(d, 'good', () => commit(d, 'b.txt', 'b\n', 'add b'));
    assert.equal(node(d, 'merge.ts', 'good', '--subject', 'Merge good (T-1)'), 0);
    assert.equal(git(d, 'log', '-1', '--format=%s'), 'Merge good (T-1)');
    assert.equal(git(d, 'rev-list', '--parents', '-1', 'HEAD').split(' ').length, 3);
  });

  it('auto-reverts a NEW red (exit 7)', () => {
    const d = fresh();
    branchWith(d, 'bad', () => commit(d, 'bad.txt', 'oops\n', 'break it'));
    assert.equal(node(d, 'merge.ts', 'bad'), 7);
    assert.equal(existsSync(join(d, 'bad.txt')), false);
    assert.match(git(d, 'log', '-1', '--format=%s'), /^Revert/);
  });

  it('reverts a NEW red even when the check leaves a tracked file changed (exit 7)', () => {
    const d = fresh();
    branchWith(d, 'edit', () => commit(d, 'a.txt', 'a2\n', 'change a'));
    // Red only at the merge, and it dirties a file the merge changed, so a plain checkout of pre would fail.
    const check = 'if grep -q a2 a.txt; then echo dirty >> a.txt; exit 1; fi';
    assert.equal(nodeEnv(d, { CI_CHECK_CMD: check, CI_GATE_CMD: check }, 'merge.ts', 'edit'), 7);
    assert.equal(readFileSync(join(d, 'a.txt'), 'utf8'), 'a\n');
    assert.match(git(d, 'log', '-1', '--format=%s'), /^Revert/);
    assert.equal(existsSync(join(d, '.git', 'ci', 'frozen')), false);
  });

  it('reverts a NEW red with a known-green base even when the check dirtied a tracked file (exit 7)', () => {
    const d = fresh();
    branchWith(d, 'edit', () => commit(d, 'a.txt', 'a2\n', 'change a'));
    mkdirSync(join(d, '.git', 'ci'), { recursive: true });
    writeFileSync(join(d, '.git', 'ci', 'last-green'), `${git(d, 'rev-parse', 'HEAD')}\n`);
    const check = 'if grep -q a2 a.txt; then echo dirty >> a.txt; exit 1; fi';
    assert.equal(nodeEnv(d, { CI_CHECK_CMD: check, CI_GATE_CMD: check }, 'merge.ts', 'edit'), 7);
    assert.equal(readFileSync(join(d, 'a.txt'), 'utf8'), 'a\n');
    assert.match(git(d, 'log', '-1', '--format=%s'), /^Revert/);
  });

  it('removes files the check created before the baseline, keeps pre-existing untracked ones (exit 7)', () => {
    const d = fresh();
    branchWith(d, 'good', () => commit(d, 'b.txt', 'b\n', 'add b'));
    writeFileSync(join(d, 'draft.md'), 'uncommitted ticket\n');
    // Red at the merge and leaves bad.txt behind, which would make the baseline red too if it stayed.
    const check = 'if [ -e b.txt ]; then touch bad.txt; exit 1; fi; test ! -e bad.txt';
    assert.equal(nodeEnv(d, { CI_CHECK_CMD: check, CI_GATE_CMD: check }, 'merge.ts', 'good'), 7);
    assert.equal(existsSync(join(d, 'bad.txt')), false);
    assert.equal(readFileSync(join(d, 'draft.md'), 'utf8'), 'uncommitted ticket\n');
  });

  it('treats a check killed by a signal as an error, not a red (exit 10, merge kept)', () => {
    const d = fresh();
    branchWith(d, 'sig', () => commit(d, 'b.txt', 'b\n', 'add b'));
    const check = 'kill -9 $$';
    assert.equal(nodeEnv(d, { CI_CHECK_CMD: check, CI_GATE_CMD: check }, 'merge.ts', 'sig'), 10);
    assert.equal(existsSync(join(d, 'b.txt')), true);
  });

  it('trusts last-green: a base recorded green is not re-checked, so an always-red check reverts (exit 7)', () => {
    const d = fresh();
    branchWith(d, 'edit', () => commit(d, 'b.txt', 'b\n', 'add b'));
    mkdirSync(join(d, '.git', 'ci'), { recursive: true });
    writeFileSync(join(d, '.git', 'ci', 'last-green'), `${git(d, 'rev-parse', 'HEAD')}\n`);
    const check = 'exit 1';
    assert.equal(nodeEnv(d, { CI_CHECK_CMD: check, CI_GATE_CMD: check }, 'merge.ts', 'edit'), 7);
    assert.equal(existsSync(join(d, '.git', 'ci', 'frozen')), false);
    assert.match(git(d, 'log', '-1', '--format=%s'), /^Revert/);
  });

  it('treats a baseline check killed by a signal as an error, not a red (exit 10, merge kept)', () => {
    const d = fresh();
    branchWith(d, 'sig', () => commit(d, 'b.txt', 'b\n', 'add b'));
    // Red at the merge (b.txt exists); on the baseline (no b.txt) the check kills itself.
    const check = '[ -e b.txt ] && exit 1; kill -9 $$';
    assert.equal(nodeEnv(d, { CI_CHECK_CMD: check, CI_GATE_CMD: check }, 'merge.ts', 'sig'), 10);
    assert.equal(existsSync(join(d, 'b.txt')), true);
    assert.equal(existsSync(join(d, '.git', 'ci', 'frozen')), false);
  });

  it('runs the gate, not the check, for a risky path (exit 7)', () => {
    const d = fresh();
    branchWith(d, 'risky', () => commit(d, 'tools/ci/x.ts', 'x\n', 'touch ci'));
    assert.equal(nodeEnv(d, { CI_CHECK_CMD: 'true', CI_GATE_CMD: 'exit 1' }, 'merge.ts', 'risky'), 7);
    assert.equal(existsSync(join(d, 'tools', 'ci', 'x.ts')), false);
  });

  it('keeps an untracked file through a NEW red (exit 7)', () => {
    const d = fresh();
    branchWith(d, 'bad', () => commit(d, 'bad.txt', 'oops\n', 'break it'));
    writeFileSync(join(d, 'draft.md'), 'uncommitted ticket\n');
    assert.equal(node(d, 'merge.ts', 'bad'), 7);
    assert.equal(readFileSync(join(d, 'draft.md'), 'utf8'), 'uncommitted ticket\n');
  });

  it('freezes and exits 10 when the revert itself fails', () => {
    const d = fresh();
    branchWith(d, 'good', () => commit(d, 'b.txt', 'b\n', 'add b'));
    // Red at the merge, and the check leaves an extra commit on top so `revert -m 1 HEAD` is refused.
    const check = 'if [ -e b.txt ]; then git commit -q --allow-empty -m extra; exit 1; fi';
    assert.equal(nodeEnv(d, { CI_CHECK_CMD: check, CI_GATE_CMD: check }, 'merge.ts', 'good'), 10);
    assert.equal(existsSync(join(d, '.git', 'ci', 'frozen')), true);
    assert.equal(readFileSync(join(d, '.git', 'ci', 'frozen'), 'utf8').trim(), git(d, 'rev-parse', 'HEAD'));
    assert.equal(existsSync(join(d, 'b.txt')), true);
  });

  it('freezes on an already-red master (exit 9); only --fix-red passes', () => {
    const d = fresh();
    commit(d, 'bad.txt', 'oops\n', 'red master');
    branchWith(d, 'other', () => commit(d, 'c.txt', 'c\n', 'add c'));
    branchWith(d, 'fix', () => commit(d, 'bad.txt', null, 'fix red'));
    assert.equal(node(d, 'merge.ts', 'other'), 9);
    assert.equal(existsSync(join(d, 'c.txt')), true);
    assert.equal(node(d, 'merge.ts', 'other'), 9);
    assert.equal(node(d, 'merge.ts', 'fix', '--fix-red'), 0);
    branchWith(d, 'next', () => commit(d, 'e.txt', 'e\n', 'add e'));
    assert.equal(node(d, 'merge.ts', 'next'), 0);
  });

  it('refuses a branch that deletes tests (exit 4)', () => {
    const d = fresh();
    commit(d, 'src/x.test.ts', 't\n', 'add test');
    branchWith(d, 'del', () => commit(d, 'src/x.test.ts', null, 'drop test'));
    const before = git(d, 'rev-parse', 'HEAD');
    assert.equal(node(d, 'merge.ts', 'del'), 4);
    assert.equal(git(d, 'rev-parse', 'HEAD'), before);
  });

  it('reverts a merge that carries conflict markers (exit 3)', () => {
    const d = fresh();
    branchWith(d, 'mark', () => commit(d, 'm.txt', '<<<<<<< HEAD\nx\n', 'markers'));
    assert.equal(node(d, 'merge.ts', 'mark'), 3);
    assert.equal(existsSync(join(d, 'm.txt')), false);
  });

  it('refuses while another merge holds the lock (exit 5)', () => {
    const d = fresh();
    branchWith(d, 'good', () => commit(d, 'b.txt', 'b\n', 'add b'));
    mkdirSync(join(d, '.git', 'ci', 'merge.lock'), { recursive: true });
    assert.equal(node(d, 'merge.ts', 'good'), 5);
  });

  it('check.ts runs the check and reports red (exit 1)', () => {
    const d = fresh();
    assert.equal(node(d, 'check.ts', 'master'), 0);
    writeFileSync(join(d, 'bad.txt'), 'x');
    assert.equal(node(d, 'check.ts', 'master'), 1);
  });
});

describe('push-gate and pre-push hook', () => {
  let d = '';
  before(() => {
    d = newRepo();
  });
  after(() => rmSync(d, { recursive: true, force: true }));
  const hook = (sha: string): number =>
    spawnSync('sh', [join(root, '.githooks', 'pre-push')], {
      cwd: d,
      input: `refs/heads/master ${sha} refs/heads/master ${'0'.repeat(40)}\n`,
    }).status ?? -1;

  it('hook refuses without a record, passes after a green push-gate, never pushes', () => {
    const sha = git(d, 'rev-parse', 'HEAD');
    assert.equal(hook(sha), 1);
    assert.equal(node(d, 'push-gate.ts'), 0);
    assert.equal(hook(sha), 0);
    assert.equal(readFileSync(join(d, '.git', 'ci', `green-${sha}`), 'utf8').length > 0, true);
  });

  it('push-gate refuses a red commit (exit 1) and a frozen master (exit 9)', () => {
    commit(d, 'bad.txt', 'x\n', 'red');
    const sha = git(d, 'rev-parse', 'HEAD');
    assert.equal(node(d, 'push-gate.ts'), 1);
    assert.equal(hook(sha), 1);
    writeFileSync(join(d, '.git', 'ci', 'frozen'), 'x\n');
    assert.equal(node(d, 'push-gate.ts'), 9);
  });
});
