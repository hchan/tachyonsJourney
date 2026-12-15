import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';

const script = join(import.meta.dirname, 'land.ts');
const scratch = join(homedir(), '.scratch');
const inherited = Object.fromEntries(
  Object.entries(process.env).filter(
    ([k]) => !k.startsWith('GIT_') && k !== 'CI_LOCK_HELD' && k !== 'CI_MAIN_BRANCH',
  ),
);
const ENV = {
  ...inherited,
  CI_CHECK_CMD: 'test ! -e bad.txt',
  CI_GATE_CMD: 'test ! -e bad.txt',
  // Private per file: merge-ticket.test.ts runs in parallel and once deleted a shared folder under our bisect.
  CI_LOG_DIR:
    (mkdirSync(scratch, { recursive: true }), mkdtempSync(join(scratch, 'ci-test-logs-land-'))),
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
    git(d, 'config', 'gc.auto', '0');
    git(d, 'config', 'maintenance.auto', 'false');
    commit(d, 'init', {
      'a.txt': 'a\n',
      'CHANGELOG.md': '# Changelog\n\n- Earlier related work (T-0002)\n',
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
  const land = (d: string, ...slugs: string[]): { code: number; out: string; err: string } =>
    landEnv(d, {}, ...slugs);
  const landEnv = (
    d: string,
    env: Record<string, string>,
    ...slugs: string[]
  ): { code: number; out: string; err: string } => {
    const r = spawnSync(process.execPath, [script, ...slugs], {
      cwd: d,
      env: { ...ENV, ...env },
      encoding: 'utf8',
    });
    return { code: r.status ?? -1, out: r.stdout, err: r.stderr };
  };
  after(() => {
    rmSync(ENV.CI_LOG_DIR, { recursive: true, force: true });
    for (const d of repos) rmSync(d, { recursive: true, force: true });
  });

  it('an all-green batch makes exactly one merge commit per ticket', () => {
    const d = fresh({});
    const base = git(d, 'rev-parse', 'HEAD');
    const r = land(d, 't1', 't2', 't3');
    assert.equal(r.code, 0, `${r.out}${r.err}`);
    assert.match(r.out, /check=0/);
    assert.equal(git(d, 'rev-list', '--merges', '--count', `${base}..HEAD`), '3');
    assert.equal(
      git(d, 'rev-list', '--merges', '--grep', 'Revert', '--count', `${base}..HEAD`),
      '0',
    );
    for (const n of [1, 2, 3]) assert.match(r.out, new RegExp(`T-000${n} merged`));
  });

  it('a main node_modules link into .claude/worktrees stops the landing before any merge', () => {
    const d = fresh({});
    writeFileSync(join(d, '.git', 'info', 'exclude'), 'node_modules\n');
    mkdirSync(join(d, 'node_modules'));
    symlinkSync(join(d, '.claude', 'worktrees', 't1', 'x'), join(d, 'node_modules', 'phaser'));
    const base = git(d, 'rev-parse', 'HEAD');
    mkdirSync(join(d, '.git', 'ci'), { recursive: true });
    writeFileSync(join(d, '.git', 'ci', 'last-green'), 'green-sha\n');
    writeFileSync(join(d, '.git', 'ci', 'frozen'), 'frozen-sha\n');
    // A check that would be red: the link stop must come first, so nothing bisects.
    const r = landEnv(d, { CI_CHECK_CMD: 'false' }, 't1');
    assert.equal(r.code, 1, `${r.out}${r.err}`);
    assert.match(r.out, /node_modules: 1 link\(s\) point into \.claude\/worktrees: phaser/);
    assert.match(r.out, /Repair: run `corepack pnpm install --frozen-lockfile`/);
    assert.doesNotMatch(r.out, /T-0001 merged|check=|bisect/);
    assert.equal(git(d, 'rev-parse', 'HEAD'), base);
    assert.equal(existsSync(join(d, 'f1.txt')), false);
    assert.equal(readFileSync(join(d, '.git', 'ci', 'last-green'), 'utf8'), 'green-sha\n');
    assert.equal(readFileSync(join(d, '.git', 'ci', 'frozen'), 'utf8'), 'frozen-sha\n');
    // A green check must not write last-green either: the link stop comes before the check.
    const g = landEnv(d, { CI_CHECK_CMD: 'true' }, 't1');
    assert.equal(g.code, 1, `${g.out}${g.err}`);
    assert.equal(git(d, 'rev-parse', 'HEAD'), base);
    assert.equal(readFileSync(join(d, '.git', 'ci', 'last-green'), 'utf8'), 'green-sha\n');
  });

  it(
    'an unreadable node_modules reports its own scan error and merges nothing',
    { skip: process.getuid?.() === 0 },
    () => {
      const d = fresh({});
      writeFileSync(join(d, '.git', 'info', 'exclude'), 'node_modules\n');
      mkdirSync(join(d, 'node_modules'));
      chmodSync(join(d, 'node_modules'), 0o000);
      const base = git(d, 'rev-parse', 'HEAD');
      try {
        const r = land(d, 't1');
        assert.equal(r.code, 1, `${r.out}${r.err}`);
        assert.match(r.out, /node_modules: scan error: /);
        assert.doesNotMatch(r.out, /\(scan error\)|point into|T-0001 merged/);
        assert.equal(git(d, 'rev-parse', 'HEAD'), base);
      } finally {
        chmodSync(join(d, 'node_modules'), 0o755);
      }
    },
  );

  it('landing moves each finished ticket into tickets/done/', () => {
    const d = fresh({});
    const r = land(d, 't1', 't2');
    assert.equal(r.code, 0, `${r.out}${r.err}`);
    for (const f of ['T-0001-one.md', 'T-0002-two.md']) {
      assert.equal(existsSync(join(d, 'tickets', f)), false, f);
      assert.match(readFileSync(join(d, 'tickets/done', f), 'utf8'), /^status: done$/m);
    }
    assert.equal(existsSync(join(d, 'tickets/T-0003-three.md')), true);
  });

  it('a batch of 3 where #2 breaks the check reverts only #2 and ends green', () => {
    const d = fresh({ 2: { 'bad.txt': 'boom\n' } });
    const r = land(d, 't1', 't2', 't3');
    assert.equal(r.code, 0, `${r.out}${r.err}`);
    assert.match(r.out, /T-0002 reverted/);
    assert.doesNotMatch(r.out, /T-0001 reverted|T-0003 reverted/);
    assert.match(r.out, /check=0\n$/);
    assert.equal(existsSync(join(d, 'bad.txt')), false);
    assert.equal(existsSync(join(d, 'f1.txt')), true);
    assert.equal(existsSync(join(d, 'f2.txt')), false);
    assert.equal(existsSync(join(d, 'f3.txt')), true);
    assert.equal(git(d, 'status', '--porcelain', '--untracked-files=no'), '');
  });

  it('a batch of 3 where #1 and #3 are red reverts both and ends green', () => {
    const d = fresh({ 1: { 'bad.txt': 'boom\n' }, 3: { 'bad3.txt': 'boom\n' } });
    const cmd = 'test ! -e bad.txt && test ! -e bad3.txt';
    const r = landEnv(d, { CI_CHECK_CMD: cmd, CI_GATE_CMD: cmd }, 't1', 't2', 't3');
    assert.equal(r.code, 0, `${r.out}${r.err}`);
    assert.match(r.out, /T-0001 reverted/);
    assert.match(r.out, /T-0003 reverted/);
    assert.doesNotMatch(r.out, /T-0002 reverted/);
    assert.match(r.out, /check=0\n$/);
    assert.equal(existsSync(join(d, 'f1.txt')), false);
    assert.equal(existsSync(join(d, 'f2.txt')), true);
    assert.equal(existsSync(join(d, 'f3.txt')), false);
    assert.equal(existsSync(join(d, '.git', 'ci', 'frozen')), false);
    assert.equal(git(d, 'status', '--porcelain', '--untracked-files=no'), '');
  });

  it('still red after the revert limit writes frozen and names it', () => {
    const d = fresh({ 1: { 'bad.txt': 'boom\n' }, 3: { 'bad3.txt': 'boom\n' } });
    const cmd = 'test ! -e bad.txt && test ! -e bad3.txt';
    const r = landEnv(
      d,
      { CI_CHECK_CMD: cmd, CI_GATE_CMD: cmd, CI_MAX_REVERTS: '1' },
      't1',
      't2',
      't3',
    );
    assert.notEqual(r.code, 0);
    assert.match(r.out, /T-0001 reverted/);
    assert.match(r.out, /still red after 1 revert.*FROZEN/);
    assert.equal(
      readFileSync(join(d, '.git', 'ci', 'frozen'), 'utf8').trim(),
      git(d, 'rev-parse', 'HEAD'),
    );
  });

  for (const bad of ['', '0', 'abc', '-1', '1.5']) {
    it(`CI_MAX_REVERTS=${JSON.stringify(bad)} is a usage error (exit 2), nothing merged`, () => {
      const d = fresh({ 2: { 'bad.txt': 'boom\n' } });
      const base = git(d, 'rev-parse', 'HEAD');
      const r = landEnv(d, { CI_MAX_REVERTS: bad }, 't1', 't2');
      assert.equal(r.code, 2, `${r.out}${r.err}`);
      assert.match(r.err, /CI_MAX_REVERTS/);
      assert.equal(git(d, 'rev-parse', 'HEAD'), base);
    });
  }

  it('warns when a later round reverts a merge after an earlier revert', () => {
    const d = fresh({ 1: { 'bad.txt': 'boom\n' }, 3: { 'bad3.txt': 'boom\n' } });
    const cmd = 'test ! -e bad.txt && test ! -e bad3.txt';
    const r = landEnv(d, { CI_CHECK_CMD: cmd, CI_GATE_CMD: cmd }, 't1', 't2', 't3');
    assert.match(r.out, /T-0001 reverted/);
    assert.match(r.out, /T-0003 reverted/);
    assert.match(r.out, /T-0003 warn: .*after an earlier revert.*T-0001/);
    assert.doesNotMatch(r.out, /T-0001 warn: reverted/);
  });

  it('bisects when a check leaves an untracked file that a later commit tracks', () => {
    // m2's check leaves leftover.txt untracked; m3 tracks it, so a plain checkout of m3 would refuse.
    const d = fresh({ 3: { 'bad.txt': 'boom\n', 'leftover.txt': 'x\n' } });
    const check = 'r=0; test ! -e bad.txt || r=1; touch leftover.txt; exit $r';
    const r = landEnv(d, { CI_CHECK_CMD: check, CI_GATE_CMD: check }, 't1', 't2', 't3');
    assert.equal(r.code, 0, `${r.out}${r.err}`);
    assert.doesNotMatch(r.out, /bisect error/);
    assert.match(r.out, /T-0003 reverted/);
    assert.doesNotMatch(r.out, /T-0001 reverted|T-0002 reverted/);
  });

  it('warns about changed files outside the ticket files', () => {
    const d = fresh({ 1: { 'stray.txt': 's\n' } });
    const r = land(d, 't1');
    assert.match(r.out, /T-0001 warn: stray.txt is outside/);
    assert.doesNotMatch(r.out, /warn: f1.txt/);
  });

  it('reverts the last merge when only it is red (the bisect checks it)', () => {
    const d = fresh({ 3: { 'bad.txt': 'boom\n' } });
    const r = land(d, 't1', 't2', 't3');
    assert.equal(r.code, 0, `${r.out}${r.err}`);
    assert.match(r.out, /T-0003 reverted/);
    assert.doesNotMatch(r.out, /T-0001 reverted|T-0002 reverted/);
    assert.equal(existsSync(join(d, 'f3.txt')), false);
    assert.equal(existsSync(join(d, 'f2.txt')), true);
  });

  it('a red that does not reproduce on the last merge reverts nothing', () => {
    const d = fresh({});
    const flag = join(d, '..', `${d.split('/').pop()}-flag`);
    repos.push(flag);
    const cmd = `if [ -e ${flag} ]; then exit 0; else touch ${flag}; exit 1; fi`;
    const r = landEnv(d, { CI_CHECK_CMD: cmd, CI_GATE_CMD: cmd }, 't1', 't2', 't3');
    assert.match(r.out, /not reproducible/);
    assert.doesNotMatch(r.out, /T-000\d reverted/);
    assert.notEqual(r.code, 0);
    assert.equal(git(d, 'log', '--grep', 'Revert', '--format=%s'), '');
    assert.equal(existsSync(join(d, 'f3.txt')), true);
    // Red and nothing reverted: master is red, so merging is frozen at HEAD.
    assert.equal(
      readFileSync(join(d, '.git', 'ci', 'frozen'), 'utf8').trim(),
      git(d, 'rev-parse', 'HEAD'),
    );
  });

  it('a CHANGELOG revert conflict drops only the reverted line, whatever the conflict style', () => {
    const d = fresh({ 2: { 'bad.txt': 'boom\n' } });
    git(d, 'config', 'merge.conflictStyle', 'diff3');
    const r = land(d, 't1', 't2', 't3');
    assert.equal(r.code, 0, `${r.out}${r.err}`);
    assert.match(r.out, /T-0002 reverted/);
    const log = readFileSync(join(d, 'CHANGELOG.md'), 'utf8');
    assert.match(log, /Earlier related work \(T-0002\)/);
    assert.match(log, /\(T-0003\)/);
    assert.doesNotMatch(log, /Feature 2/);
    assert.doesNotMatch(log, /^(<<<<<<<|=======|>>>>>>>|\|\|\|\|\|\|\|)/m);
  });

  it('a check that is killed by a signal is a bisect error, not red: nothing reverted, master frozen', () => {
    const d = fresh({});
    const r = landEnv(
      d,
      { CI_CHECK_CMD: 'kill -9 $$', CI_GATE_CMD: 'kill -9 $$' },
      't1',
      't2',
      't3',
    );
    assert.match(r.out, /bisect failed/);
    assert.doesNotMatch(r.out, /already red|T-000\d reverted/);
    assert.equal(
      readFileSync(join(d, '.git', 'ci', 'frozen'), 'utf8').trim(),
      git(d, 'rev-parse', 'HEAD'),
    );
    assert.equal(git(d, 'log', '--grep', 'Revert', '--format=%s'), '');
    assert.notEqual(r.code, 0);
  });

  it('bisects even when land-bisect-<pid> already exists and is not empty', () => {
    const d = fresh({ 2: { 'bad.txt': 'boom\n' } });
    const logs = mkdtempSync(join(scratch, 'land-logs-'));
    repos.push(logs);
    // `exec` keeps the shell's pid, so node runs with the pid whose folder we pre-filled.
    const sh = `mkdir -p "$CI_LOG_DIR/land-bisect-$$" && echo x > "$CI_LOG_DIR/land-bisect-$$/stale" && exec "$0" "$@"`;
    const r = spawnSync('sh', ['-c', sh, process.execPath, script, 't1', 't2', 't3'], {
      cwd: d,
      env: { ...ENV, CI_LOG_DIR: logs },
      encoding: 'utf8',
    });
    assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
    assert.match(r.stdout, /T-0002 reverted/);
    assert.doesNotMatch(r.stdout, /cannot bisect/);
    assert.equal(
      git(d, 'worktree', 'list')
        .split('\n')
        .filter((l) => l.includes('land-bisect-')).length,
      0,
    );
  });

  it('writes last-green on green and frozen when master was already red', () => {
    const d = fresh({});
    assert.equal(land(d, 't1').code, 0);
    assert.equal(
      readFileSync(join(d, '.git', 'ci', 'last-green'), 'utf8').trim(),
      git(d, 'rev-parse', 'HEAD'),
    );
    assert.equal(existsSync(join(d, '.git', 'ci', 'frozen')), false);
    const e = fresh({});
    const base = git(e, 'rev-parse', 'HEAD');
    const r = landEnv(e, { CI_CHECK_CMD: 'false', CI_GATE_CMD: 'false' }, 't1', 't2');
    assert.match(r.out, /already red/);
    assert.equal(readFileSync(join(e, '.git', 'ci', 'frozen'), 'utf8').trim(), base);
  });

  it('holds the merge lock for the batch and releases it after', () => {
    const d = fresh({});
    mkdirSync(join(d, '.git', 'ci', 'merge.lock'), { recursive: true });
    const base = git(d, 'rev-parse', 'HEAD');
    assert.equal(land(d, 't1').code, 5);
    assert.equal(git(d, 'rev-parse', 'HEAD'), base);
    rmSync(join(d, '.git', 'ci', 'merge.lock'), { recursive: true });
    assert.equal(land(d, 't1', 't2').code, 0);
    assert.equal(existsSync(join(d, '.git', 'ci', 'merge.lock')), false);
  });

  it('no slugs, or a flag as a slug, is a usage error (exit 2)', () => {
    const d = fresh({});
    const base = git(d, 'rev-parse', 'HEAD');
    for (const args of [[], ['--force'], ['t1', '-x']]) {
      const r = land(d, ...args);
      assert.equal(r.code, 2, `${args.join(' ')}: ${r.out}${r.err}`);
      assert.match(r.err, /usage: land\.ts/);
    }
    assert.equal(git(d, 'rev-parse', 'HEAD'), base);
  });

  it('refuses to run off master (exit 2), nothing merged', () => {
    const d = fresh({});
    git(d, 'checkout', '-q', '-b', 'side');
    const base = git(d, 'rev-parse', 'HEAD');
    const r = land(d, 't1');
    assert.equal(r.code, 2, `${r.out}${r.err}`);
    assert.match(r.err, /run from the main checkout, on master/);
    assert.equal(git(d, 'rev-parse', 'HEAD'), base);
    assert.equal(existsSync(join(d, '.git', 'ci', 'merge.lock')), false);
  });

  it('a missing worktree is skipped, the rest still land, exit 1', () => {
    const d = fresh({});
    const r = land(d, 'nope', 't1');
    assert.equal(r.code, 1, `${r.out}${r.err}`);
    assert.match(r.out, /nope skipped: no worktree \.claude\/worktrees\/nope/);
    assert.match(r.out, /T-0001 merged/);
    assert.equal(existsSync(join(d, 'f1.txt')), true);
  });

  it('a detached worktree is skipped, exit 1', () => {
    const d = fresh({});
    git(join(d, '.claude', 'worktrees', 't2'), 'checkout', '-q', '--detach');
    const r = land(d, 't2', 't1');
    assert.equal(r.code, 1, `${r.out}${r.err}`);
    assert.match(r.out, /t2 skipped: t2: worktree has no branch \(detached\)/);
    assert.match(r.out, /T-0001 merged/);
    assert.equal(existsSync(join(d, 'f2.txt')), false);
  });

  it('takes the ticket id from the ticket file when the branch name has none', () => {
    const d = fresh({});
    const wt = join(d, '.claude', 'worktrees', 'feat');
    git(d, 'worktree', 'add', '-q', wt, '-b', 'feature-x', 'master');
    commit(wt, 'work', { 'tickets/T-0001-one.md': `${ticket(1)}more\n`, 'f1.txt': '1\n' });
    const r = land(d, 'feat');
    assert.equal(r.code, 0, `${r.out}${r.err}`);
    assert.match(r.out, /T-0001 merged/);
    assert.equal(existsSync(join(d, 'f1.txt')), true);
  });

  it('a branch with no id in its name and no ticket file is skipped, exit 1', () => {
    const d = fresh({});
    const wt = join(d, '.claude', 'worktrees', 'feat');
    git(d, 'worktree', 'add', '-q', wt, '-b', 'feature-x', 'master');
    commit(wt, 'work', { 'g.txt': 'g\n' });
    const r = land(d, 'feat');
    assert.equal(r.code, 1, `${r.out}${r.err}`);
    assert.match(r.out, /feat skipped: feat: cannot tell the ticket id from branch feature-x/);
    assert.equal(existsSync(join(d, 'g.txt')), false);
  });

  it('a frozen master refuses every merge (merge.ts exit 9) and ends check=skipped', () => {
    const d = fresh({});
    const base = git(d, 'rev-parse', 'HEAD');
    mkdirSync(join(d, '.git', 'ci'), { recursive: true });
    writeFileSync(join(d, '.git', 'ci', 'frozen'), `${base}\n`);
    const r = land(d, 't1', 't2');
    assert.equal(r.code, 1, `${r.out}${r.err}`);
    assert.match(r.out, /T-0001 skipped: merge\.ts exit 9/);
    assert.match(r.out, /T-0002 skipped: merge\.ts exit 9/);
    assert.match(r.out, /check=skipped \(nothing merged\)/);
    assert.equal(git(d, 'rev-parse', 'HEAD'), base);
    assert.equal(existsSync(join(d, '.git', 'ci', 'frozen')), true);
  });

  it('check=skipped when nothing merged, and no check or last-green runs', () => {
    const d = fresh({});
    const r = landEnv(d, { CI_CHECK_CMD: 'touch ran.txt', CI_GATE_CMD: 'touch ran.txt' }, 'nope');
    assert.equal(r.code, 1);
    assert.match(r.out, /check=skipped \(nothing merged\)/);
    assert.equal(existsSync(join(d, 'ran.txt')), false);
    assert.equal(existsSync(join(d, '.git', 'ci', 'last-green')), false);
    assert.equal(existsSync(join(d, '.git', 'ci', 'merge.lock')), false);
  });

  it('a stale (planned) doc line makes the batch exit 1 without reverting or writing last-green', () => {
    const d = fresh({});
    commit(d, 'docs', { 'docs/x.md': 'Thing (planned) T-0002\n' });
    const r = land(d, 't2');
    assert.equal(r.code, 1);
    assert.match(r.out, /docs-planned: docs\/x\.md:1 \(planned\) but T-0002 is done/);
    assert.match(r.out, /check=0/);
    assert.doesNotMatch(r.out, /reverted/);
    assert.equal(existsSync(join(d, 'f2.txt')), true);
    assert.equal(existsSync(join(d, '.git', 'ci', 'last-green')), false);
  });

  it('a repo with no docs folder still lands green', () => {
    const d = fresh({});
    const r = land(d, 't1');
    assert.equal(r.code, 0);
    assert.doesNotMatch(r.out, /docs-planned/);
  });

  const scan = `node ${join(import.meta.dirname, 'docs-planned.ts')} --root .`;
  const fullGate = `test ! -e bad.txt && ${scan}`;

  it('on a full-risk batch a stale line is reported, not bisected or reverted', () => {
    const d = fresh({ 2: { 'package.json': '{}\n' } });
    commit(d, 'docs', { 'docs/x.md': 'Thing (planned) T-0002\n' });
    const r = landEnv(d, { CI_GATE_CMD: fullGate }, 't2');
    assert.equal(r.code, 1, `${r.out}${r.err}`);
    assert.match(r.out, /docs-planned: docs\/x\.md:1 \(planned\) but T-0002 is done/);
    assert.match(r.out, /check=0/);
    assert.doesNotMatch(r.out, /reverted/);
    assert.equal(existsSync(join(d, 'f2.txt')), true);
    assert.equal(existsSync(join(d, '.git', 'ci', 'last-green')), false);
  });

  it('a stale line for a ticket outside the batch is a warning only', () => {
    const d = fresh({});
    commit(d, 'docs', { 'docs/x.md': 'Thing (planned) T-0003\n' });
    git(d, 'rm', '-q', '--cached', 'tickets/T-0003-three.md');
    write(d, 'tickets/T-0003-three.md', ticket(3).replace('ready', 'done'));
    git(d, 'add', 'tickets/T-0003-three.md');
    git(d, 'commit', '-q', '-m', 'T-0003 done');
    const r = land(d, 't1');
    assert.equal(r.code, 0, `${r.out}${r.err}`);
    assert.match(r.out, /docs-planned: warn: docs\/x\.md:1 .*T-0003/);
    assert.equal(
      readFileSync(join(d, '.git', 'ci', 'last-green'), 'utf8').trim(),
      git(d, 'rev-parse', 'HEAD'),
    );
  });

  it('a reverted ticket is not reported as stale', () => {
    const d = fresh({ 2: { 'bad.txt': 'boom\n' } });
    commit(d, 'docs', { 'docs/x.md': 'Thing (planned) T-0002\n' });
    const r = land(d, 't1', 't2');
    assert.match(r.out, /T-0002 reverted/);
    assert.doesNotMatch(r.out, /docs-planned/);
    assert.equal(r.code, 0, `${r.out}${r.err}`);
  });

  it('a scan error prints the message and exits 1 without a stack trace', () => {
    const d = fresh({});
    symlinkSync('missing-target.md', join(d, 'dangling.md'));
    mkdirSync(join(d, 'docs'));
    renameSync(join(d, 'dangling.md'), join(d, 'docs', 'dangling.md'));
    git(d, 'add', 'docs/dangling.md');
    git(d, 'commit', '-q', '-m', 'dangling');
    const r = land(d, 't1');
    assert.equal(r.code, 1);
    assert.match(r.out, /docs-planned: scan error: /);
    assert.doesNotMatch(r.out + r.err, /\n\s+at /);
    assert.match(r.out, /check=0/);
  });
});
