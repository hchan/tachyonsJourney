import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';

const here = import.meta.dirname;
const scratch = join(here, '..', '..', '.scratch');
const made: string[] = [];

function git(cwd: string, ...args: string[]): string {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}

function commit(dir: string, name: string): void {
  writeFileSync(join(dir, name), `${name}\n`);
  git(dir, 'add', name);
  git(dir, 'commit', '-q', '-m', name);
}

function setup(): { work: string; bare: string } {
  mkdirSync(scratch, { recursive: true });
  const root = mkdtempSync(join(scratch, 'pmrepo-'));
  made.push(root);
  const bare = join(root, 'origin.git');
  const work = join(root, 'work');
  git(root, 'init', '-q', '--bare', '-b', 'master', bare);
  git(root, 'init', '-q', '-b', 'master', work);
  git(work, 'config', 'user.email', 't@example.invalid');
  git(work, 'config', 'user.name', 'T');
  git(work, 'remote', 'add', 'origin', bare);
  commit(work, 'a.txt');
  git(work, 'push', '-q', 'origin', 'master');
  commit(work, 'b.txt');
  return { work, bare };
}

const FAKE_GREEN = 'touch "$(git rev-parse --git-common-dir)/ci/green-$(git rev-parse HEAD)"';

function run(cwd: string, gateCmd: string, ...args: string[]): { code: number; err: string } {
  const r = spawnSync(process.execPath, [join(here, 'push-master.ts'), ...args], {
    cwd,
    env: { ...process.env, CI_PUSH_MASTER_GATE_CMD: gateCmd },
    encoding: 'utf8',
  });
  return { code: r.status ?? -1, err: r.stderr };
}

function prepCi(work: string): void {
  mkdirSync(join(work, '.git', 'ci'), { recursive: true });
}

describe('push-master', () => {
  after(() => {
    for (const d of made) rmSync(d, { recursive: true, force: true });
  });

  it('pushes a fast-forward when the gate goes green', () => {
    const { work, bare } = setup();
    prepCi(work);
    assert.equal(run(work, FAKE_GREEN).code, 0);
    assert.equal(git(bare, 'rev-parse', 'master'), git(work, 'rev-parse', 'HEAD'));
    assert.equal(existsSync(join(work, '.git', 'ci', 'push-master.lock')), false);
  });

  it('refuses (3) and pushes nothing when the gate stays red', () => {
    const { work, bare } = setup();
    prepCi(work);
    assert.equal(run(work, 'false').code, 3);
    assert.notEqual(git(bare, 'rev-parse', 'master'), git(work, 'rev-parse', 'HEAD'));
  });

  it('refuses (2) off master and on a dirty tree', () => {
    const { work } = setup();
    writeFileSync(join(work, 'a.txt'), 'changed\n');
    assert.equal(run(work, FAKE_GREEN).code, 2);
    git(work, 'checkout', '-q', '--', 'a.txt');
    git(work, 'checkout', '-q', '-b', 'other');
    assert.equal(run(work, FAKE_GREEN).code, 2);
  });

  it('refuses (4) when origin/master is not an ancestor', () => {
    const { work, bare } = setup();
    const other = join(work, '..', 'other');
    git(work, 'clone', '-q', bare, other);
    git(other, 'config', 'user.email', 't@example.invalid');
    git(other, 'config', 'user.name', 'T');
    commit(other, 'c.txt');
    git(other, 'push', '-q', 'origin', 'master');
    prepCi(work);
    assert.equal(run(work, FAKE_GREEN).code, 4);
  });

  it('refuses (9) when frozen and (5) when the lock is held', () => {
    const { work } = setup();
    prepCi(work);
    writeFileSync(join(work, '.git', 'ci', 'frozen'), '');
    assert.equal(run(work, FAKE_GREEN).code, 9);
    rmSync(join(work, '.git', 'ci', 'frozen'));
    writeFileSync(join(work, '.git', 'ci', 'push-master.lock'), 'x\n');
    assert.equal(run(work, FAKE_GREEN).code, 5);
  });

  it('exits 6 and prints hook output when a hook rejects the push', () => {
    const { work, bare } = setup();
    prepCi(work);
    const hook = join(bare, 'hooks', 'pre-receive');
    writeFileSync(hook, '#!/bin/sh\necho HOOK-SAYS-NO >&2\nexit 1\n', { mode: 0o755 });
    const r = run(work, FAKE_GREEN);
    assert.equal(r.code, 6);
    assert.match(r.err, /HOOK-SAYS-NO/);
  });

  it('--dry-run pushes nothing and does not run the gate', () => {
    const { work, bare } = setup();
    prepCi(work);
    assert.equal(run(work, FAKE_GREEN, '--dry-run').code, 0);
    assert.notEqual(git(bare, 'rev-parse', 'master'), git(work, 'rev-parse', 'HEAD'));
    assert.equal(existsSync(join(work, '.git', 'ci', `green-${git(work, 'rev-parse', 'HEAD')}`)), false);
  });

  it('rejects unknown arguments with 2', () => {
    const { work } = setup();
    assert.equal(run(work, FAKE_GREEN, '--force').code, 2);
  });
});
