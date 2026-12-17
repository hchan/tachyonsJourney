import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';

const script = join(import.meta.dirname, 'merge.ts');
const scratch = join(homedir(), '.scratch');
const ENV: NodeJS.ProcessEnv = {
  ...process.env,
  CI_CHECK_CMD: 'test ! -e bad.txt',
  CI_GATE_CMD: 'test ! -e bad.txt',
  // Private per file: deleting a shared folder here once removed land.test.ts's bisect worktree mid-run.
  CI_LOG_DIR: (mkdirSync(scratch, { recursive: true }), mkdtempSync(join(scratch, 'ci-test-logs-merge-'))),
};

for (const k of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'CI_MAIN_BRANCH']) {
  delete ENV[k];
  delete process.env[k];
}

function git(cwd: string, ...args: string[]): string {
  const r = spawnSync('git', ['-c', 'commit.gpgsign=false', ...args], { cwd, env: ENV, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}

function merge(cwd: string, ...args: string[]): { code: number; err: string } {
  const r = spawnSync(process.execPath, [script, ...args], { cwd, env: ENV, encoding: 'utf8' });
  return { code: r.status ?? -1, err: r.stderr };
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

const ticket = (id: string, title: string): string =>
  `---\nid: ${id}\ntitle: ${title}\nstatus: ready\nfiles: [a.txt]\n---\n## Goal\nx\n`;

describe('merge --ticket', () => {
  const repos: string[] = [];
  const fresh = (): string => {
    mkdirSync(scratch, { recursive: true });
    const d = mkdtempSync(join(scratch, 'mt-repo-'));
    repos.push(d);
    git(d, 'init', '-q', '-b', 'master');
    git(d, 'config', 'user.email', 't@example.invalid');
    git(d, 'config', 'user.name', 'T');
    commit(d, 'init', {
      'a.txt': 'a\n',
      'CHANGELOG.md': '# Changelog\n\n- first (T-0001)\n',
      'tickets/T-0005-old.md': ticket('T-0005', 'Old'),
      'tickets/T-0007-feat.md': ticket('T-0007', 'Feature seven'),
    });
    return d;
  };
  const branch = (d: string, name: string, fn: () => void): void => {
    git(d, 'checkout', '-q', '-b', name, 'master');
    fn();
    git(d, 'checkout', '-q', 'master');
  };
  after(() => {
    rmSync(ENV['CI_LOG_DIR'] ?? '', { recursive: true, force: true });
    for (const d of repos) rmSync(d, { recursive: true, force: true });
  });

  it('lands one commit with the id once, ticket done and a CHANGELOG line', () => {
    const d = fresh();
    branch(d, 't7', () => commit(d, 'feat\n\nChangelog: Game: feature seven', { 'b.txt': 'b\n' }));
    const before = git(d, 'rev-list', '--count', 'master');
    const r = merge(d, 't7', '--ticket', 'T-0007', '--subject', 'Merge feature (T-0007)');
    assert.equal(r.code, 0, r.err);
    assert.equal(git(d, 'log', '-1', '--format=%s'), 'Merge feature (T-0007)');
    assert.equal(git(d, 'rev-list', '--count', 'master'), String(Number(before) + 2)); // branch commit + merge
    assert.equal(git(d, 'rev-list', '--parents', '-1', 'HEAD').split(' ').length, 3);
    assert.match(readFileSync(join(d, 'tickets/done/T-0007-feat.md'), 'utf8'), /^status: done$/m);
    assert.equal(existsSync(join(d, 'tickets/T-0007-feat.md')), false);
    assert.match(readFileSync(join(d, 'CHANGELOG.md'), 'utf8'), /^- Game: feature seven \(T-0007\)$/m);
    assert.equal(git(d, 'status', '--porcelain'), '');
  });

  it('adds the id to the subject when missing and falls back to the ticket title', () => {
    const d = fresh();
    branch(d, 't7', () => commit(d, 'feat', { 'b.txt': 'b\n' }));
    assert.equal(merge(d, 't7', '--ticket', 'T-0007', '--subject', 'Merge feature').code, 0);
    assert.equal(git(d, 'log', '-1', '--format=%s'), 'Merge feature (T-0007)');
    assert.match(readFileSync(join(d, 'CHANGELOG.md'), 'utf8'), /^- Feature seven \(T-0007\)$/m);
  });

  it('skips a "none" Changelog line: older line first, else the ticket title', () => {
    const d = fresh();
    branch(d, 't7', () => {
      commit(d, 'one\n\nChangelog: Game: real line', { 'b.txt': 'b\n' });
      commit(d, 'two\n\nChangelog: None (process notes only)', { 'c.txt': 'c\n' });
    });
    assert.equal(merge(d, 't7', '--ticket', 'T-0007').code, 0);
    const log = readFileSync(join(d, 'CHANGELOG.md'), 'utf8');
    assert.match(log, /^- Game: real line \(T-0007\)$/m);
    assert.doesNotMatch(log, /none/i);
    const e = fresh();
    branch(e, 't7', () => commit(e, 'x\n\nChangelog: NONE', { 'b.txt': 'b\n' }));
    assert.equal(merge(e, 't7', '--ticket', 'T-0007').code, 0);
    assert.match(readFileSync(join(e, 'CHANGELOG.md'), 'utf8'), /^- Feature seven \(T-0007\)$/m);
  });

  it('renumbers a T-new ticket', () => {
    const d = fresh();
    branch(d, 't7', () =>
      commit(d, 'feat', { 'b.txt': 'b\n', 'tickets/T-new-follow.md': ticket('T-new', 'Follow up') }),
    );
    assert.equal(merge(d, 't7', '--ticket', 'T-0007').code, 0);
    const names = readdirSync(join(d, 'tickets'));
    assert.ok(names.includes('T-0008-follow.md'), names.join());
    assert.ok(!names.some((n) => n.startsWith('T-new')));
    assert.match(readFileSync(join(d, 'tickets/T-0008-follow.md'), 'utf8'), /^id: T-0008$/m);
  });

  // Regression guard, not fail-first: `git log --all` already lists tickets/done/ ids, so this passes either way.
  it('renumbering ignores the folder: ids that only exist in tickets/done/ count', () => {
    const d = fresh();
    commit(d, 'old done', { 'tickets/done/T-0050-finished.md': ticket('T-0050', 'Finished').replace('ready', 'done') });
    branch(d, 't7', () =>
      commit(d, 'feat', { 'b.txt': 'b\n', 'tickets/T-new-follow.md': ticket('T-new', 'Follow up') }),
    );
    assert.equal(merge(d, 't7', '--ticket', 'T-0007').code, 0);
    assert.ok(existsSync(join(d, 'tickets/T-0051-follow.md')));
  });

  it('finds the ticket when it already sits in tickets/done/', () => {
    const d = fresh();
    mkdirSync(join(d, 'tickets/done'), { recursive: true });
    git(d, 'mv', 'tickets/T-0007-feat.md', 'tickets/done/T-0007-feat.md');
    git(d, 'commit', '-q', '-m', 'move to done');
    branch(d, 't7', () => commit(d, 'feat', { 'b.txt': 'b\n' }));
    const r = merge(d, 't7', '--ticket', 'T-0007');
    assert.equal(r.code, 0, r.err);
    assert.match(readFileSync(join(d, 'tickets/done/T-0007-feat.md'), 'utf8'), /^status: done$/m);
  });

  it('keeps the done/ copy and drops a stale open copy of the same ticket', () => {
    const d = fresh();
    mkdirSync(join(d, 'tickets/done'), { recursive: true });
    git(d, 'mv', 'tickets/T-0007-feat.md', 'tickets/done/T-0007-feat.md');
    git(d, 'commit', '-q', '-m', 'move to done');
    // The branch was cut before the move and still carries the open copy.
    git(d, 'checkout', '-q', '-b', 't7', 'HEAD~1');
    commit(d, 'feat', { 'b.txt': 'b\n' });
    git(d, 'checkout', '-q', 'master');
    const r = merge(d, 't7', '--ticket', 'T-0007');
    assert.equal(r.code, 0, r.err);
    assert.equal(existsSync(join(d, 'tickets/T-0007-feat.md')), false);
    assert.match(readFileSync(join(d, 'tickets/done/T-0007-feat.md'), 'utf8'), /^status: done$/m);
  });

  it('does not stop on a CHANGELOG conflict', () => {
    const d = fresh();
    branch(d, 't7', () =>
      commit(d, 'feat', {
        'b.txt': 'b\n',
        'CHANGELOG.md': '# Changelog\n\n- first (T-0001)\n- from branch (T-0007)\n',
      }),
    );
    commit(d, 'other', { 'CHANGELOG.md': '# Changelog\n\n- first (T-0001)\n- from master (T-0009)\n' });
    const r = merge(d, 't7', '--ticket', 'T-0007');
    assert.equal(r.code, 0, r.err);
    const log = readFileSync(join(d, 'CHANGELOG.md'), 'utf8');
    assert.match(log, /from branch/);
    assert.match(log, /from master/);
    assert.doesNotMatch(log, /^(<<<<<<<|=======|>>>>>>>)/m);
  });

  it('reverts a red check, then refuses a re-merge and names the revert', () => {
    const d = fresh();
    branch(d, 't7', () => commit(d, 'break', { 'bad.txt': 'x\n' }));
    assert.equal(merge(d, 't7', '--ticket', 'T-0007').code, 7);
    assert.equal(existsSync(join(d, 'bad.txt')), false);
    const rev = git(d, 'rev-parse', 'HEAD');
    assert.match(git(d, 'log', '-1', '--format=%s'), /^Revert "Merge t7 \(T-0007\)"$/);
    const again = merge(d, 't7', '--ticket', 'T-0007');
    assert.equal(again.code, 6);
    assert.ok(again.err.includes(`git revert ${rev}`), again.err);
    assert.match(again.err, /new ticket/);
    assert.match(again.err, /fresh from master/);
    assert.equal(git(d, 'rev-parse', 'HEAD'), rev);
  });

  it('--no-check skips the check', () => {
    const d = fresh();
    branch(d, 't7', () => commit(d, 'break', { 'bad.txt': 'x\n' }));
    assert.equal(merge(d, 't7', '--ticket', 'T-0007', '--no-check').code, 0);
    assert.equal(existsSync(join(d, 'bad.txt')), true);
  });

  it('still refuses test deletion and a held lock', () => {
    const d = fresh();
    commit(d, 'add test', { 'src/x.test.ts': 't\n' });
    branch(d, 'del', () => {
      git(d, 'rm', '-q', 'src/x.test.ts');
      git(d, 'commit', '-q', '-m', 'drop');
    });
    assert.equal(merge(d, 'del', '--ticket', 'T-0007').code, 4);
    mkdirSync(join(d, '.git', 'ci', 'merge.lock'), { recursive: true });
    assert.equal(merge(d, 'del', '--ticket', 'T-0007').code, 5);
  });

  it('merge, auto-revert, revert the revert, then merge again succeeds', () => {
    const d = fresh();
    branch(d, 't7', () => commit(d, 'break', { 'bad.txt': 'x\n' }));
    assert.equal(merge(d, 't7', '--ticket', 'T-0007', '--subject', 'Merge feature (T-0007)').code, 7);
    const rev = git(d, 'rev-parse', 'HEAD');
    assert.equal(merge(d, 't7', '--ticket', 'T-0007').code, 6);
    git(d, 'revert', '--no-edit', rev);
    // the branch is fixed, so the re-merge is green
    git(d, 'checkout', '-q', 't7');
    git(d, 'rm', '-q', 'bad.txt');
    git(d, 'commit', '-q', '-m', 'fix');
    git(d, 'checkout', '-q', 'master');
    const r = merge(d, 't7', '--ticket', 'T-0007');
    assert.equal(r.code, 0, r.err);
  });

  it('detects a revert whose subject has no Merge prefix', () => {
    const d = fresh();
    commit(d, 'feat (T-0007)', { 'b.txt': 'b\n' });
    const sha = git(d, 'rev-parse', 'HEAD');
    git(d, 'revert', '--no-edit', sha);
    branch(d, 't7', () => commit(d, 'more', { 'c.txt': 'c\n' }));
    const r = merge(d, 't7', '--ticket', 'T-0007');
    assert.equal(r.code, 6, r.err);
  });

  it('aborts and exits 2 when the ticket has no status field', () => {
    const d = fresh();
    commit(d, 'nostatus', { 'tickets/T-0007-feat.md': '---\nid: T-0007\ntitle: X\n---\nbody\n' });
    branch(d, 't7', () => commit(d, 'feat', { 'b.txt': 'b\n' }));
    const head = git(d, 'rev-parse', 'HEAD');
    const r = merge(d, 't7', '--ticket', 'T-0007');
    assert.equal(r.code, 2, r.err);
    assert.equal(git(d, 'rev-parse', 'HEAD'), head);
    assert.equal(existsSync(join(d, '.git', 'MERGE_HEAD')), false);
    assert.equal(git(d, 'status', '--porcelain', '--untracked-files=no'), '');
  });

  it('refuses a branch that is already merged', () => {
    const d = fresh();
    branch(d, 't7', () => commit(d, 'feat', { 'b.txt': 'b\n' }));
    assert.equal(merge(d, 't7', '--ticket', 'T-0007', '--no-check').code, 0);
    const head = git(d, 'rev-parse', 'HEAD');
    assert.equal(merge(d, 't7', '--ticket', 'T-0007', '--no-check').code, 2);
    assert.equal(git(d, 'rev-parse', 'HEAD'), head);
  });

  it('refuses a branch argument that is an option or not a branch', () => {
    const d = fresh();
    assert.equal(merge(d, '-Xours', '--ticket', 'T-0007').code, 2);
    assert.equal(merge(d, 'nope', '--ticket', 'T-0007').code, 2);
  });

  it('never reuses an id that an earlier (now deleted or reverted) ticket file had', () => {
    const d = fresh();
    commit(d, 'renumbered once', { 'tickets/T-0008-gone.md': ticket('T-0008', 'Gone') });
    git(d, 'rm', '-q', 'tickets/T-0008-gone.md');
    git(d, 'commit', '-q', '-m', 'revert it away');
    branch(d, 't7', () =>
      commit(d, 'feat', { 'b.txt': 'b\n', 'tickets/T-new-follow.md': ticket('T-new', 'Follow up') }),
    );
    assert.equal(merge(d, 't7', '--ticket', 'T-0007').code, 0);
    const names = readdirSync(join(d, 'tickets'));
    assert.ok(names.includes('T-0009-follow.md'), names.join());
  });

  it('a merge that fails without a merge in progress is not called "already merged"', () => {
    const d = fresh();
    git(d, 'checkout', '-q', '--orphan', 'orph');
    git(d, 'rm', '-rf', '-q', '.');
    commit(d, 'unrelated', { 'z.txt': 'z\n' });
    git(d, 'checkout', '-q', 'master');
    const head = git(d, 'rev-parse', 'HEAD');
    const r = merge(d, 'orph', '--ticket', 'T-0007', '--no-check');
    assert.equal(r.code, 2);
    assert.doesNotMatch(r.err, /already merged/);
    assert.match(r.err, /merge failed/);
    assert.equal(git(d, 'rev-parse', 'HEAD'), head);
  });

  describe('refusals before any merge', () => {
    const refused = (d: string, why: RegExp, ...args: string[]): void => {
      const head = git(d, 'rev-parse', 'HEAD');
      const r = merge(d, ...args);
      assert.equal(r.code, 2, r.err);
      assert.match(r.err, why);
      assert.equal(git(d, 'rev-parse', 'HEAD'), head);
      assert.equal(existsSync(join(d, '.git', 'ci', 'merge.lock')), false);
      assert.equal(existsSync(join(d, '.git', 'MERGE_HEAD')), false);
      assert.equal(existsSync(join(d, 'b.txt')), false);
    };

    it('--ticket with no value or a bad id', () => {
      const d = fresh();
      branch(d, 't7', () => commit(d, 'feat', { 'b.txt': 'b\n' }));
      refused(d, /--ticket needs an id/, 't7', '--ticket');
      refused(d, /--ticket needs an id/, 't7', '--ticket', 'T-7');
      refused(d, /--ticket needs an id/, 't7', '--ticket', 'nope');
    });

    it('HEAD is not master', () => {
      const d = fresh();
      branch(d, 't7', () => commit(d, 'feat', { 'b.txt': 'b\n' }));
      git(d, 'checkout', '-q', '-b', 'other', 'master');
      refused(d, /not on master/, 't7', '--ticket', 'T-0007', '--no-check');
    });

    it('the working tree is dirty', () => {
      const d = fresh();
      branch(d, 't7', () => commit(d, 'feat', { 'b.txt': 'b\n' }));
      write(d, 'a.txt', 'changed\n');
      refused(d, /working tree is not clean/, 't7', '--ticket', 'T-0007', '--no-check');
    });
  });
});
