import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';

const script = join(import.meta.dirname, 'land.ts');
const scratch = join(homedir(), '.scratch');
const ENV = {
  ...process.env,
  CI_CHECK_CMD: 'test ! -e bad.txt',
  CI_GATE_CMD: 'test ! -e bad.txt',
  CI_LOG_DIR: join(scratch, 'ci-test-logs'),
};

function git(cwd: string, ...args: string[]): string {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}

function write(cwd: string, file: string, content: string): void {
  mkdirSync(join(cwd, file, '..'), { recursive: true });
  writeFileSync(join(cwd, file), content);
}

function commit(cwd: string, msg: string, files: Record<string, string>): void {
  for (const [f, c] of Object.entries(files)) {
    write(cwd, f, c);
    git(cwd, 'add', f);
  }
  git(cwd, 'commit', '-q', '-m', msg);
}

const ticket = (n: number): string =>
  `---\nid: T-000${n}\ntitle: Feature ${n}\nstatus: ready\nfiles: [f${n}.txt]\n---\n## Goal\nx\n`;

describe('land', () => {
  const repos: string[] = [];
  /** A repo with three ticket worktrees t1..t3; `extra` adds files per worktree number. */
  const fresh = (extra: Record<number, Record<string, string>>): string => {
    mkdirSync(scratch, { recursive: true });
    const d = mkdtempSync(join(scratch, 'land-repo-'));
    repos.push(d);
    git(d, 'init', '-q', '-b', 'master');
    git(d, 'config', 'user.email', 't@example.invalid');
    git(d, 'config', 'user.name', 'T');
    commit(d, 'init', {
      'a.txt': 'a\n',
      'CHANGELOG.md': '# Changelog\n',
      'tickets/T-0001-one.md': ticket(1),
      'tickets/T-0002-two.md': ticket(2),
      'tickets/T-0003-three.md': ticket(3),
    });
    for (const n of [1, 2, 3]) {
      const wt = join(d, '.claude', 'worktrees', `t${n}`);
      git(d, 'worktree', 'add', '-q', wt, '-b', `t-000${n}`, 'master');
      commit(wt, `T-000${n}: feature`, { [`f${n}.txt`]: `${n}\n`, ...(extra[n] ?? {}) });
    }
    return d;
  };
  const land = (d: string, ...slugs: string[]): { code: number; out: string } => {
    const r = spawnSync(process.execPath, [script, ...slugs], { cwd: d, env: ENV, encoding: 'utf8' });
    return { code: r.status ?? -1, out: r.stdout };
  };
  after(() => {
    for (const d of repos) rmSync(d, { recursive: true, force: true });
  });

  it('an all-green batch makes exactly one merge commit per ticket', () => {
    const d = fresh({});
    const base = git(d, 'rev-parse', 'HEAD');
    const r = land(d, 't1', 't2', 't3');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /check=0/);
    assert.equal(git(d, 'rev-list', '--merges', '--count', `${base}..HEAD`), '3');
    assert.equal(git(d, 'rev-list', '--merges', '--grep', 'Revert', '--count', `${base}..HEAD`), '0');
    for (const n of [1, 2, 3]) assert.match(r.out, new RegExp(`T-000${n} merged`));
  });

  it('a batch of 3 where #2 breaks the check reverts only #2 and ends green', () => {
    const d = fresh({ 2: { 'bad.txt': 'boom\n' } });
    const r = land(d, 't1', 't2', 't3');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /T-0002 reverted/);
    assert.doesNotMatch(r.out, /T-0001 reverted|T-0003 reverted/);
    assert.match(r.out, /check=0\n$/);
    assert.equal(existsSync(join(d, 'bad.txt')), false);
    assert.equal(existsSync(join(d, 'f1.txt')), true);
    assert.equal(existsSync(join(d, 'f2.txt')), false);
    assert.equal(existsSync(join(d, 'f3.txt')), true);
    assert.equal(git(d, 'status', '--porcelain', '--untracked-files=no'), '');
  });

  it('warns about changed files outside the ticket files', () => {
    const d = fresh({ 1: { 'stray.txt': 's\n' } });
    const r = land(d, 't1');
    assert.match(r.out, /T-0001 warn: stray.txt is outside/);
    assert.doesNotMatch(r.out, /warn: f1.txt/);
  });
});
