import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import {
  type CopyDeps,
  copyNodeModules,
  dispatch,
  dispatchOne,
  ticketId,
  worktreeLinks,
} from './dispatch.ts';

// Temp repo under ~/.scratch (never /tmp); the real repo's worktrees and branches are never touched.
const scratch = join(homedir(), '.scratch');
let root = '';
let repo = '';
let drafts = '';

function git(cwd: string, ...args: string[]): string {
  const env = { ...process.env };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  delete env.GIT_INDEX_FILE;
  const r = spawnSync(
    'git',
    [
      '-c',
      'commit.gpgsign=false',
      '-c',
      'user.name=t',
      '-c',
      'user.email=t@example.invalid',
      ...args,
    ],
    { cwd, encoding: 'utf8', env },
  );
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return (r.stdout ?? '').trim();
}
function draft(id: string, extra = ''): string {
  const f = join(drafts, `${id}-x.md`);
  writeFileSync(f, `---\nid: ${id}\ntitle: "t"\nstatus: ready\n---\n## Goal\n${extra}\n`);
  return f;
}
function tracked(id: string, status: string): string {
  mkdirSync(join(repo, 'tickets'), { recursive: true });
  const f = join(repo, 'tickets', `${id}-x.md`);
  writeFileSync(f, `---\nid: ${id}\ntitle: "t"\nstatus: ${status}\n---\n## Goal\n`);
  git(repo, 'add', 'tickets');
  git(repo, 'commit', '-m', `${id}: add ticket`);
  return f;
}
const branches = () => git(repo, 'branch', '--format=%(refname:short)').split('\n').sort();

before(() => {
  mkdirSync(scratch, { recursive: true });
  root = realpathSync(mkdtempSync(join(scratch, 'dispatch-test-')));
  repo = join(root, 'repo');
  drafts = join(root, 'drafts');
  mkdirSync(repo);
  mkdirSync(drafts);
  git(repo, 'init', '-b', 'master');
  mkdirSync(join(repo, 'node_modules'));
  writeFileSync(join(repo, 'node_modules', 'marker'), 'x');
  symlinkSync('marker', join(repo, 'node_modules', 'rel'));
  writeFileSync(join(repo, '.gitignore'), 'node_modules\n.claude/worktrees\n');
  writeFileSync(join(repo, 'a.txt'), 'a');
  git(repo, 'add', '.');
  git(repo, 'commit', '-m', 'T-0001: first');
});
after(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('dispatch', () => {
  it('a missing file is a clean error before any worktree is made', () => {
    const good = draft('T-0190');
    assert.throws(
      () => dispatch(repo, [good, join(drafts, 'missing.md')]),
      /missing\.md: ticket file not found/,
    );
    assert.ok(!existsSync(join(repo, '.claude/worktrees/t0190')));
    assert.ok(!branches().includes('t-0190'));
  });
  it('rejects a path passed twice before any worktree is made', () => {
    const good = draft('T-0191');
    assert.throws(() => dispatch(repo, [good, good]), /listed twice/);
    assert.ok(!existsSync(join(repo, '.claude/worktrees/t0191')));
    assert.ok(!branches().includes('t-0191'));
  });
  it('says not a file for a directory', () => {
    const good = draft('T-0192');
    const dir = join(drafts, 'adir');
    mkdirSync(dir);
    assert.throws(() => dispatch(repo, [good, dir]), /adir: not a file/);
    assert.ok(!existsSync(join(repo, '.claude/worktrees/t0192')));
  });
  it('rejects an unreadable file before any worktree is made', (t) => {
    if (process.getuid?.() === 0) return t.skip('root can read anything');
    const good = draft('T-0193');
    const bad = join(drafts, 'locked.md');
    writeFileSync(bad, 'x');
    chmodSync(bad, 0o000);
    try {
      assert.throws(() => dispatch(repo, [good, bad]), /locked\.md: ticket file not readable/);
      assert.ok(!existsSync(join(repo, '.claude/worktrees/t0193')));
    } finally {
      chmodSync(bad, 0o600);
    }
  });
  it('makes the worktree, a node_modules copy (not a symlink into main) and one commit', () => {
    const out = dispatch(repo, [draft('T-0100')]);
    assert.deepEqual(out, ['T-0100 ready in .claude/worktrees/t0100']);
    const wt = join(repo, '.claude/worktrees/t0100');
    const nm = join(wt, 'node_modules');
    assert.ok(
      !lstatSync(nm).isSymbolicLink(),
      'a pnpm run in the worktree must not write through to main',
    );
    assert.ok(lstatSync(nm).isDirectory());
    assert.equal(readlinkSync(join(nm, 'rel')), 'marker');
    writeFileSync(join(nm, 'marker'), 'changed');
    assert.equal(readFileSync(join(repo, 'node_modules', 'marker'), 'utf8'), 'x');
    assert.ok(existsSync(join(wt, 'tickets/T-0100-x.md')));
    assert.equal(git(wt, 'rev-parse', '--abbrev-ref', 'HEAD'), 't-0100');
    assert.equal(git(wt, 'log', '--format=%s', 'master..HEAD'), 'T-0100: ticket');
    assert.equal(git(wt, 'status', '--porcelain'), '');
  });

  it('refuses an existing worktree', () => {
    assert.throws(() => dispatch(repo, [draft('T-0100')]), /worktree .* already exists/);
  });

  it('refuses an existing branch', () => {
    git(repo, 'branch', 't-0101');
    assert.throws(() => dispatch(repo, [draft('T-0101')]), /branch t-0101 already exists/);
  });

  it('refuses an id used in git log --all, unless --reuse-id', () => {
    assert.throws(() => dispatch(repo, [draft('T-0001')]), /already used/);
    assert.equal(existsSync(join(repo, '.claude/worktrees/t0001')), false);
    assert.deepEqual(dispatch(repo, [draft('T-0001')], true), [
      'T-0001 ready in .claude/worktrees/t0001',
    ]);
  });

  it('refuses a dirty master', () => {
    writeFileSync(join(repo, 'dirty.txt'), 'x');
    assert.throws(() => dispatch(repo, [draft('T-0102')]), /not clean/);
    rmSync(join(repo, 'dirty.txt'));
  });

  it('refuses a cwd that is not the main checkout', () => {
    const wt = join(repo, '.claude/worktrees/t0100');
    assert.throws(() => dispatch(wt, [draft('T-0103')]), /main checkout/);
    assert.throws(() => dispatch(root, [draft('T-0103')]), /main checkout/);
  });

  it('a pc-secrets hit leaves no commit, worktree or branch', () => {
    const before = branches();
    const ip = ['192', '168', '1', '5'].join('.');
    assert.throws(() => dispatch(repo, [draft('T-0104', `host ${ip}`)]), /pc-secrets/);
    assert.equal(existsSync(join(repo, '.claude/worktrees/t0104')), false);
    assert.deepEqual(branches(), before);
    assert.ok(!git(repo, 'worktree', 'list').includes('t0104'));
  });

  it('a tracked ready ticket dispatches with no extra commit', () => {
    mkdirSync(join(repo, 'tickets'), { recursive: true });
    const f = join(repo, 'tickets/T-0200-x.md');
    writeFileSync(f, '---\nid: T-0200\ntitle: "t"\nstatus: ready\n---\n## Goal\n');
    git(repo, 'add', 'tickets');
    git(repo, 'commit', '-m', 'T-0200: add ticket');
    assert.deepEqual(dispatch(repo, [f]), ['T-0200 ready in .claude/worktrees/t0200']);
    const wt = join(repo, '.claude/worktrees/t0200');
    assert.equal(git(wt, 'log', '--format=%s', 'master..HEAD'), '');
    assert.ok(existsSync(join(wt, 'tickets/T-0200-x.md')));
    assert.equal(git(wt, 'status', '--porcelain'), '');
  });

  it('refuses a tracked ticket whose branch exists', () => {
    const f = tracked('T-0203', 'ready');
    git(repo, 'branch', 't-0203');
    assert.throws(() => dispatch(repo, [f]), /branch t-0203 already exists/);
  });

  it('refuses a tracked blocked ticket and names the status', () => {
    const f = tracked('T-0204', 'blocked');
    assert.throws(() => dispatch(repo, [f]), /status is 'blocked'/);
    assert.equal(existsSync(join(repo, '.claude/worktrees/t0204')), false);
  });

  it('refuses a tracked ticket whose id was merged and reverted', () => {
    const f = tracked('T-0205', 'ready');
    git(repo, 'commit', '--allow-empty', '-m', 'Merge t0205 (T-0205)');
    git(repo, 'commit', '--allow-empty', '-m', 'Revert "Merge t0205 (T-0205)"');
    assert.throws(() => dispatch(repo, [f]), /merged or reverted/);
    assert.equal(existsSync(join(repo, '.claude/worktrees/t0205')), false);
  });

  it('refuses a tracked done ticket', () => {
    const f = join(repo, 'tickets/T-0201-x.md');
    writeFileSync(f, '---\nid: T-0201\ntitle: "t"\nstatus: done\n---\n## Goal\n');
    git(repo, 'add', 'tickets');
    git(repo, 'commit', '-m', 'T-0201: add ticket');
    assert.throws(() => dispatch(repo, [f]), /status is 'done'/);
    assert.equal(existsSync(join(repo, '.claude/worktrees/t0201')), false);
  });

  it('refuses a tracked ticket that sits in tickets/done/', () => {
    mkdirSync(join(repo, 'tickets/done'), { recursive: true });
    const f = join(repo, 'tickets/done/T-0206-x.md');
    writeFileSync(f, '---\nid: T-0206\ntitle: "t"\nstatus: done\n---\n## Goal\n');
    git(repo, 'add', 'tickets');
    git(repo, 'commit', '-m', 'T-0206: add done ticket');
    assert.throws(() => dispatch(repo, [f]), /status is 'done'/);
    assert.equal(existsSync(join(repo, '.claude/worktrees/t0206')), false);
  });

  it('an outside draft still gets its ticket commit', () => {
    dispatch(repo, [draft('T-0202')]);
    assert.equal(
      git(join(repo, '.claude/worktrees/t0202'), 'log', '--format=%s', 'master..HEAD'),
      'T-0202: ticket',
    );
  });
});

function miniRepo(name: string): string {
  const dir = join(root, name);
  mkdirSync(dir);
  git(dir, 'init', '-b', 'master');
  writeFileSync(join(dir, 'a.txt'), 'a');
  git(dir, 'add', '.');
  git(dir, 'commit', '-m', 'T-0001: first');
  return dir;
}
function runDispatch(cwd: string, ...args: string[]) {
  const env = { ...process.env };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  delete env.GIT_INDEX_FILE;
  return spawnSync(process.execPath, [join(import.meta.dirname, 'dispatch.ts'), ...args], {
    cwd,
    encoding: 'utf8',
    env,
    timeout: 60_000,
  });
}

describe('dispatch refusals', () => {
  it('refuses a main checkout that is not on master, and leaves nothing made', () => {
    const r = miniRepo('offmaster');
    git(r, 'checkout', '-q', '-b', 'other');
    assert.throws(() => dispatch(r, [draft('T-0310')]), /not on master/);
    assert.ok(!existsSync(join(r, '.claude/worktrees/t0310')));
    assert.ok(!git(r, 'branch', '--format=%(refname:short)').split('\n').includes('t-0310'));
    git(r, 'checkout', '-q', 'master');
    assert.equal(git(r, 'status', '--porcelain'), '');
    assert.equal(git(r, 'rev-parse', '--abbrev-ref', 'HEAD'), 'master');
  });
  it('refuses a ticket with no front-matter id', () => {
    const noId = join(drafts, 'noid.md');
    writeFileSync(noId, '---\ntitle: "t"\nstatus: ready\n---\n## Goal\n');
    assert.throws(() => ticketId(noId), /no front matter id like T-0123/);
    assert.throws(() => dispatch(repo, [noId]), /noid\.md: no front matter id/);
    const bad = join(drafts, 'badid.md');
    writeFileSync(bad, '---\nid: T-12\n---\n');
    assert.throws(() => ticketId(bad), /no front matter id/);
    assert.equal(git(repo, 'rev-parse', '--abbrev-ref', 'HEAD'), 'master');
    assert.equal(git(repo, 'status', '--porcelain'), '');
  });
  it('as a process: no files prints usage and exits 1', () => {
    const r = runDispatch(root);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /usage: ci:dispatch \[--reuse-id\] <ticket-file>\.\.\./);
    const only = runDispatch(root, '--reuse-id');
    assert.equal(only.status, 1);
    assert.match(only.stderr, /usage:/);
  });
  it('as a process: a DispatchError exits 1 with one message line and no stack trace', () => {
    const r = miniRepo('procoff');
    git(r, 'checkout', '-q', '-b', 'other');
    const res = runDispatch(r, draft('T-0311'));
    assert.equal(res.status, 1);
    assert.equal(res.stderr.trim(), 'ci:dispatch: main checkout is not on master');
    assert.doesNotMatch(res.stderr, /\n\s+at |DispatchError/);
    assert.equal(res.stdout, '');
    const noId = join(drafts, 'procnoid.md');
    writeFileSync(noId, '---\ntitle: "t"\n---\n');
    git(r, 'checkout', '-q', 'master');
    const res2 = runDispatch(r, noId);
    assert.equal(res2.status, 1);
    assert.match(res2.stderr, /^ci:dispatch: .*procnoid\.md: no front matter id/);
    assert.doesNotMatch(res2.stderr, /\n\s+at /);
    assert.equal(git(r, 'status', '--porcelain'), '');
  });
});

describe('copyNodeModules fallback', () => {
  it('removes the partial clone, warns, and retries with plain cp -R (no nesting)', () => {
    const main = mkdtempSync(join(scratch, 'cpfb-'));
    try {
      mkdirSync(join(main, 'node_modules'));
      writeFileSync(join(main, 'node_modules', 'f'), 'x');
      const wt = join(main, 'wt');
      mkdirSync(wt);
      const calls: string[][] = [];
      const warns: string[] = [];
      const deps: CopyDeps = {
        platform: 'darwin',
        warn: (m) => warns.push(m),
        cp: (args) => {
          calls.push(args);
          const dest = args[args.length - 1] as string;
          if (calls.length === 1) {
            mkdirSync(dest);
            writeFileSync(join(dest, 'partial'), 'p');
            return { status: 1, stderr: 'clone boom' };
          }
          assert.equal(existsSync(dest), false, 'partial dir must be gone before the retry');
          mkdirSync(dest);
          return { status: 0, stderr: '' };
        },
      };
      copyNodeModules(main, wt, deps);
      assert.equal(calls[0]?.[0], '-cR');
      assert.equal(calls[1]?.[0], '-R');
      assert.equal(warns.length, 1);
      assert.match(warns[0] ?? '', /clone boom/);
      assert.equal(existsSync(join(wt, 'node_modules', 'node_modules')), false);
    } finally {
      rmSync(main, { recursive: true, force: true });
    }
  });

  it('uses --reflink=auto on Linux', () => {
    const main = mkdtempSync(join(scratch, 'cplx-'));
    try {
      mkdirSync(join(main, 'node_modules'));
      const calls: string[][] = [];
      copyNodeModules(main, join(main, 'wt'), {
        platform: 'linux',
        warn: () => {},
        cp: (a) => (calls.push(a), { status: 0, stderr: '' }),
      });
      assert.deepEqual(calls[0]?.slice(0, 2), ['-R', '--reflink=auto']);
    } finally {
      rmSync(main, { recursive: true, force: true });
    }
  });

  it('a clone failure carries the first stderr and removes the worktree and branch', () => {
    const before = branches();
    const deps: CopyDeps = {
      platform: 'darwin',
      warn: () => {},
      cp: (args) => ({ status: 1, stderr: args[0] === '-cR' ? 'first-err' : 'second-err' }),
    };
    assert.throws(() => dispatchOne(repo, draft('T-0190'), false, deps), /first-err/);
    assert.equal(existsSync(join(repo, '.claude/worktrees/t0190')), false);
    assert.deepEqual(branches(), before);
    assert.ok(!git(repo, 'worktree', 'list').includes('t0190'));
  });
});

describe('worktreeLinks', () => {
  it('lists node_modules links, top level and scoped, that point into a worktree', () => {
    const nm = mkdtempSync(join(homedir(), '.scratch', 'nmlinks-'));
    try {
      const wt = join(nm, '.claude', 'worktrees', 't9999', 'node_modules');
      mkdirSync(join(nm, '@scope'));
      symlinkSync('.pnpm/ok', join(nm, 'good'));
      symlinkSync(join(wt, '.pnpm', 'phaser'), join(nm, 'phaser'));
      symlinkSync(join(wt, '.pnpm', 'x'), join(nm, '@scope', 'pkg'));
      assert.deepEqual(worktreeLinks(nm, nm).sort(), ['@scope/pkg', 'phaser']);
      rmSync(join(nm, 'phaser'));
      rmSync(join(nm, '@scope', 'pkg'));
      assert.deepEqual(worktreeLinks(nm, nm), []);
    } finally {
      rmSync(nm, { recursive: true, force: true });
    }
  });
});

describe('worktreeLinks real paths', () => {
  it('scans .pnpm/node_modules and compares resolved paths, not substrings', () => {
    const main = realpathSync(mkdtempSync(join(scratch, 'nmreal-')));
    try {
      const nm = join(main, 'node_modules');
      const inner = join(nm, '.pnpm', 'node_modules');
      mkdirSync(join(inner, '@s'), { recursive: true });
      mkdirSync(join(main, '.claude', 'worktrees', 't1', 'node_modules'), { recursive: true });
      const bad = join(main, '.claude', 'worktrees', 't1', 'node_modules');
      symlinkSync(bad, join(inner, 'a'));
      symlinkSync(bad, join(inner, '@s', 'b'));
      // looks like a worktree by substring only: not under <main>/.claude/worktrees
      symlinkSync('../../elsewhere/.claude/worktrees/x', join(inner, 'c'));
      assert.deepEqual(worktreeLinks(nm, main).sort(), [
        '.pnpm/node_modules/@s/b',
        '.pnpm/node_modules/a',
      ]);
    } finally {
      rmSync(main, { recursive: true, force: true });
    }
  });
});
