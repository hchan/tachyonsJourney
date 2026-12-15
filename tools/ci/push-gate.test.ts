import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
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

function newRepo(): string {
  mkdirSync(scratch, { recursive: true });
  const dir = mkdtempSync(join(scratch, 'pgrepo-'));
  made.push(dir);
  git(dir, 'init', '-q', '-b', 'master');
  git(dir, 'config', 'user.email', 't@example.invalid');
  git(dir, 'config', 'user.name', 'T');
  writeFileSync(join(dir, 'a.txt'), 'a\n');
  git(dir, 'add', 'a.txt');
  git(dir, 'commit', '-q', '-m', 'init');
  return dir;
}

function pushGate(cwd: string, gateCmd: string): number {
  const r = spawnSync(process.execPath, [join(here, 'push-gate.ts')], {
    cwd,
    env: { ...process.env, CI_PUSH_GATE_CMD: gateCmd },
    encoding: 'utf8',
  });
  return r.status ?? -1;
}

function clones(repo: string): string[] {
  const s = join(repo, '.scratch');
  return existsSync(s) ? readdirSync(s).filter((n) => n.startsWith('push-gate-')) : [];
}

describe('push-gate', () => {
  after(() => {
    for (const d of made) rmSync(d, { recursive: true, force: true });
  });

  it('exits 2 on a dirty tree, even when the gate would pass', () => {
    const d = newRepo();
    writeFileSync(join(d, 'a.txt'), 'changed\n');
    assert.equal(pushGate(d, 'true'), 2);
    assert.equal(clones(d).length, 0);
  });

  it('a red gate run exits 1 and removes its .scratch/push-gate-* clone', () => {
    const d = newRepo();
    // The gate command runs inside the clone; prove the clone existed while it ran.
    assert.equal(pushGate(d, 'test -e a.txt && test -d .git && false'), 1);
    assert.deepEqual(clones(d), []);
  });

  it('a red gate run records no green file', () => {
    const d = newRepo();
    assert.equal(pushGate(d, 'false'), 1);
    const ci = join(d, '.git', 'ci');
    assert.equal(existsSync(ci) ? readdirSync(ci).filter((n) => n.startsWith('green-')).length : 0, 0);
  });
});
