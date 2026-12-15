import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';

const here = import.meta.dirname;
const scratch = join(homedir(), '.scratch', 'tj-check-tests');

function git(cwd: string, ...args: string[]): string {
  const r = spawnSync(
    'git',
    ['-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args],
    { cwd, encoding: 'utf8' },
  );
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}

function commit(cwd: string, file: string, content: string, msg: string): void {
  writeFileSync(join(cwd, file), content);
  git(cwd, 'add', file);
  git(cwd, 'commit', '-q', '-m', msg);
}

// Runs check.ts in `cwd`; the check and gate commands each drop a marker file.
function runCheck(cwd: string, base: string): number {
  const r = spawnSync(process.execPath, [join(here, 'check.ts'), base], {
    cwd,
    env: {
      ...process.env,
      CI_CHECK_CMD: 'touch ran-check.marker',
      CI_GATE_CMD: 'touch ran-gate.marker',
    },
    encoding: 'utf8',
  });
  return r.status ?? -1;
}

describe('check.ts paths', () => {
  const repos: string[] = [];
  const fresh = (): string => {
    mkdirSync(scratch, { recursive: true });
    const dir = mkdtempSync(join(scratch, 'check-'));
    repos.push(dir);
    git(dir, 'init', '-q', '-b', 'master');
    git(dir, 'config', 'user.email', 't@example.invalid');
    git(dir, 'config', 'user.name', 'T');
    commit(dir, 'a.txt', 'a\n', 'init');
    return dir;
  };
  after(() => {
    for (const d of repos) rmSync(d, { recursive: true, force: true });
  });

  it('a diff touching package.json runs the gate command, not the check command', () => {
    const d = fresh();
    git(d, 'checkout', '-q', '-b', 'risky');
    commit(d, 'package.json', '{}\n', 'touch package.json');
    assert.equal(runCheck(d, 'master'), 0);
    assert.ok(existsSync(join(d, 'ran-gate.marker')));
    assert.ok(!existsSync(join(d, 'ran-check.marker')));
  });

  it('an ordinary diff runs the check command, not the gate command', () => {
    const d = fresh();
    git(d, 'checkout', '-q', '-b', 'plain');
    commit(d, 'b.txt', 'b\n', 'add b');
    assert.equal(runCheck(d, 'master'), 0);
    assert.ok(existsSync(join(d, 'ran-check.marker')));
    assert.ok(!existsSync(join(d, 'ran-gate.marker')));
  });

  it('a missing base exits 2 and runs neither command', () => {
    const d = fresh();
    assert.equal(runCheck(d, 'no-such-base'), 2);
    assert.ok(!existsSync(join(d, 'ran-check.marker')));
    assert.ok(!existsSync(join(d, 'ran-gate.marker')));
  });
});
