// The owner's one-command push: a green-checked, fast-forward-only `git push origin master`.
// Usage: node tools/ci/push-master.ts [--dry-run]
// Run by the OWNER from their own terminal. Builders and agents never run it for real.
// Exit: 0 pushed (or dry-run ok), 2 not on master / dirty tree / git error / bad usage,
//       3 no green gate for this exact sha, 4 origin/master is not an ancestor of HEAD,
//       5 another push holds the lock, 6 push rejected (hook output printed), 9 master frozen.
// Env: CI_PUSH_MASTER_GATE_CMD overrides the gate command (used by tests).
// It never forces, never pushes tags or other branches, and never touches any hook.
import { spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, rmSync, writeSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';

const GATE = process.env['CI_PUSH_MASTER_GATE_CMD'] ?? 'node tools/ci/push-gate.ts';

function git(...args: string[]): { status: number; out: string } {
  const r = spawnSync('git', args, { encoding: 'utf8' });
  return { status: r.status ?? 1, out: (r.stdout ?? '').trim() };
}

function main(argv: string[]): number {
  const dry = argv.includes('--dry-run');
  if (argv.some((a) => a !== '--dry-run')) {
    console.error('usage: node tools/ci/push-master.ts [--dry-run]');
    return 2;
  }
  const top = git('rev-parse', '--show-toplevel').out;
  if (!top) return 2;
  const branch = git('rev-parse', '--abbrev-ref', 'HEAD').out;
  if (branch !== 'master') {
    console.error(`refusing: current branch is "${branch}", not master`);
    return 2;
  }
  if (git('status', '--porcelain', '--untracked-files=no').out !== '') {
    console.error('refusing: working tree is not clean');
    return 2;
  }
  let common = git('rev-parse', '--git-common-dir').out;
  if (!isAbsolute(common)) common = join(process.cwd(), common);
  const ciDir = join(common, 'ci');
  if (existsSync(join(ciDir, 'frozen'))) {
    console.error('refusing: master is frozen (red)');
    return 9;
  }
  const sha = git('rev-parse', 'HEAD').out;
  if (git('fetch', '-q', 'origin', 'master').status !== 0) {
    console.error('refusing: could not fetch origin/master');
    return 2;
  }
  const remote = git('rev-parse', 'refs/remotes/origin/master').out;
  if (remote && git('merge-base', '--is-ancestor', remote, sha).status !== 0) {
    console.error(`refusing: origin/master (${remote}) is not an ancestor of ${sha}; not a fast-forward`);
    return 4;
  }
  const record = join(ciDir, `green-${sha}`);
  if (!existsSync(record)) {
    if (dry) {
      console.log(`dry-run: no green record for ${sha}; would run: ${GATE}`);
    } else {
      console.log(`no green record for ${sha}; running: ${GATE}`);
      spawnSync(GATE, { shell: true, stdio: 'inherit' });
      if (!existsSync(record)) {
        console.error('refusing: gate did not record green for this sha');
        return 3;
      }
    }
  }
  if (dry) {
    console.log(`dry-run: would run: git push origin master (${remote || 'new branch'} -> ${sha})`);
    return 0;
  }
  mkdirSync(ciDir, { recursive: true });
  const lock = join(ciDir, 'push-master.lock');
  let fd: number;
  try {
    fd = openSync(lock, 'wx');
  } catch {
    console.error(`refusing: lock held (${lock}); remove it only if no push is running`);
    return 5;
  }
  try {
    writeSync(fd, `${process.pid}\n`);
    const r = spawnSync('git', ['push', 'origin', 'master'], { stdio: 'inherit' });
    if (r.status !== 0) {
      console.error('push rejected or failed; hook output (if any) is above. Nothing was bypassed.');
      return 6;
    }
    console.log(`pushed ${sha} to origin/master`);
    return 0;
  } finally {
    closeSync(fd);
    rmSync(lock, { force: true });
  }
}

process.exit(main(process.argv.slice(2)));
