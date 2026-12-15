// Set up a builder worktree for each ticket file: worktree + branch, node_modules copy, the ticket copied in,
// pc-secrets scan, one commit `T-NNNN: ticket`.
// Usage: node tools/ci/dispatch.ts [--reuse-id] <ticket-file>...   (run from the main checkout, on a clean master)
// The ticket file can live anywhere (e.g. a draft in ~/.scratch/tickets/). Id comes from its front matter,
// slug `tNNNN`, branch `t-NNNN`. Refuses: an existing worktree or branch, an id already in `git log --all`
// (--reuse-id allows an id that is reserved but unused: it only lifts this check), a master that is not clean,
// and any cwd other than the main checkout. On failure it removes that ticket's half-made worktree and branch only.
// A file already committed on master in the repo's tickets/ is not copied or committed; its id is allowed
// (no branch or worktree may exist) unless its status is not ready or git log --all has a merge or revert of it.
// Exit 0 all ready, 1 refused or failed.
import { spawnSync } from 'node:child_process';
import {
  accessSync,
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  rmSync,
  statSync,
} from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';

const PC_SECRETS = join(import.meta.dirname, 'pc-secrets.ts');

function cleanEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  delete env.GIT_INDEX_FILE;
  return env;
}
function git(cwd: string, ...args: string[]): { status: number; out: string; err: string } {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', env: cleanEnv() });
  return { status: r.status ?? 1, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() };
}

export interface CopyDeps {
  /** Runs `cp <args>`; injectable so tests cover clone failure. */
  cp: (args: string[]) => { status: number | null; stderr: string };
  platform: NodeJS.Platform;
  warn: (msg: string) => void;
}
const defaultDeps: CopyDeps = {
  cp: (args) => {
    const r = spawnSync('cp', args, { encoding: 'utf8' });
    return { status: r.status, stderr: r.stderr ?? '' };
  },
  platform: process.platform,
  warn: (msg) => console.warn(msg),
};

/**
 * Give the worktree its own node_modules: a copy-on-write clone (cp -c on APFS, cp --reflink=auto on Linux), never
 * a symlink to main. A pnpm run inside a worktree (even `pnpm exec`) re-links node_modules; through a symlink that
 * rewrote main's links to point into the worktree (T-1321) and ci:prune of it would break main.
 * If the clone fails partway, the partial copy is removed (else the retry nests node_modules/node_modules), a
 * warning is printed and the slow plain cp -R runs; a final error carries the first stderr.
 */
export function copyNodeModules(main: string, wt: string, deps: CopyDeps = defaultDeps): void {
  const src = join(main, 'node_modules');
  if (!existsSync(src)) return;
  const dest = join(wt, 'node_modules');
  const fast =
    deps.platform === 'darwin'
      ? ['-cR']
      : deps.platform === 'linux'
        ? ['-R', '--reflink=auto']
        : [];
  if (fast.length > 0) {
    const first = deps.cp([...fast, src, dest]);
    if (first.status === 0) return;
    rmSync(dest, { recursive: true, force: true });
    deps.warn(
      `ci:dispatch: fast node_modules clone failed (${first.stderr.trim()}); falling back to a slow full copy`,
    );
    const slow = deps.cp(['-R', src, dest]);
    if (slow.status !== 0) {
      rmSync(dest, { recursive: true, force: true });
      throw new DispatchError(
        `node_modules copy failed: first error: ${first.stderr.trim()}; retry error: ${slow.stderr.trim()}`,
      );
    }
    return;
  }
  const r = deps.cp(['-R', src, dest]);
  if (r.status !== 0) throw new DispatchError(`node_modules copy failed: ${r.stderr.trim()}`);
}

/**
 * Links in `nm`, in @scope folders, in `.pnpm/node_modules` and its @scope folders, whose resolved real path is under
 * <main>/.claude/worktrees: main must have none. `main` defaults to the parent of `nm`.
 */
export function worktreeLinks(nm: string, main: string = dirname(nm)): string[] {
  const bad: string[] = [];
  const real = (p: string): string => {
    try {
      return realpathSync(p);
    } catch {
      return resolve(p);
    }
  };
  const wtRoot = join(real(main), '.claude', 'worktrees') + sep;
  const scan = (dir: string, prefix: string, scoped: boolean): void => {
    if (!existsSync(dir)) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, e.name);
      if (e.isSymbolicLink()) {
        const target = resolve(dir, readlinkSync(full));
        // realpath of the target, or of its nearest existing parent when the target is gone
        let probe = target;
        let tail = '';
        while (!existsSync(probe) && dirname(probe) !== probe) {
          tail = join(basename(probe), tail);
          probe = dirname(probe);
        }
        if ((join(real(probe), tail) + sep).startsWith(wtRoot)) bad.push(prefix + e.name);
      } else if (e.isDirectory() && e.name.startsWith('@') && !scoped) {
        scan(full, `${prefix}${e.name}/`, true);
      }
    }
  };
  scan(nm, '', false);
  scan(join(nm, '.pnpm', 'node_modules'), '.pnpm/node_modules/', false);
  return bad;
}

export class DispatchError extends Error {}

export function ticketId(file: string): string {
  const text = readFileSync(file, 'utf8');
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  const m = fm === null ? null : /^id:\s*["']?(T-\d{4})["']?\s*$/m.exec(fm[1] ?? '');
  if (m?.[1] === undefined) throw new DispatchError(`${file}: no front matter id like T-0123`);
  return m[1];
}

/** Front matter `status:` value of a ticket file, or '' when absent. */
export function ticketStatus(file: string): string {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(file, 'utf8'));
  return /^status:\s*["']?([\w-]+)["']?\s*$/m.exec(fm?.[1] ?? '')?.[1] ?? '';
}

/** True when `file` is directly inside the repo's tickets/ or tickets/done/ and committed on master. */
export function isTrackedTicket(main: string, file: string): boolean {
  if (!existsSync(file)) return false;
  const real = realpathSync(file);
  const top = join(realpathSync(main), 'tickets');
  const dir = dirname(real);
  if (dir !== top && dir !== join(top, 'done')) return false;
  const rel = dir === top ? 'tickets' : 'tickets/done';
  return git(main, 'cat-file', '-e', `master:${rel}/${basename(real)}`).status === 0;
}

/** Refusals that apply to the whole run: not the main checkout, or master not clean. */
export function checkMain(cwd: string): void {
  const top = git(cwd, 'rev-parse', '--show-toplevel').out;
  const gitDir = git(cwd, 'rev-parse', '--path-format=absolute', '--git-dir').out;
  const common = git(cwd, 'rev-parse', '--path-format=absolute', '--git-common-dir').out;
  if (top === '' || realpathSync(top) !== realpathSync(resolve(cwd)) || gitDir !== common) {
    throw new DispatchError(
      'run from the root of the main checkout (not a subfolder or a worktree)',
    );
  }
  if (git(cwd, 'rev-parse', '--abbrev-ref', 'HEAD').out !== 'master')
    throw new DispatchError('main checkout is not on master');
  if (git(cwd, 'status', '--porcelain').out !== '') throw new DispatchError('master is not clean');
}

export function dispatchOne(
  main: string,
  file: string,
  reuseId = false,
  deps: CopyDeps = defaultDeps,
): string {
  const id = ticketId(file);
  const tracked = isTrackedTicket(main, file);
  if (tracked) {
    const status = ticketStatus(file);
    if (status !== 'ready')
      throw new DispatchError(`${id}: ticket status is '${status}', only 'ready' dispatches`);
  }
  const num = id.slice(2);
  const slug = `t${num}`;
  const branch = `t-${num}`;
  const rel = `.claude/worktrees/${slug}`;
  const wt = join(main, rel);
  if (
    existsSync(wt) ||
    git(main, 'worktree', 'list', '--porcelain').out.includes(`worktree ${wt}\n`)
  ) {
    throw new DispatchError(`${id}: worktree ${rel} already exists`);
  }
  if (git(main, 'show-ref', '--verify', '--quiet', `refs/heads/${branch}`).status === 0) {
    throw new DispatchError(`${id}: branch ${branch} already exists`);
  }
  if (
    !tracked &&
    !reuseId &&
    git(main, 'log', '--all', '-E', `--grep=${id}([^0-9]|$)`, '--format=%h', '-n', '1').out !== ''
  ) {
    throw new DispatchError(
      `${id}: id already used in git log --all (--reuse-id only for a reserved, unused id)`,
    );
  }
  if (
    tracked &&
    git(
      main,
      'log',
      '--all',
      '-E',
      `--grep=^(Merge .*\\(${id}\\)|Revert .*${id}([^0-9]|$))`,
      '--format=%h',
      '-n',
      '1',
    ).out !== ''
  ) {
    throw new DispatchError(`${id}: already merged or reverted in git log --all`);
  }
  try {
    const add = git(main, 'worktree', 'add', '-q', wt, '-b', branch, 'master');
    if (add.status !== 0) throw new DispatchError(`${id}: git worktree add failed: ${add.err}`);
    copyNodeModules(main, wt, deps);
    if (!tracked) {
      mkdirSync(join(wt, 'tickets'), { recursive: true });
      copyFileSync(file, join(wt, 'tickets', basename(file)));
    }
    const sec = spawnSync(process.execPath, [PC_SECRETS, wt], { encoding: 'utf8' });
    if (sec.status !== 0) {
      throw new DispatchError(
        `${id}: pc-secrets stopped it (exit ${sec.status ?? 1}), no commit:\n${(sec.stdout ?? '') + (sec.stderr ?? '')}`.trimEnd(),
      );
    }
    if (!tracked) {
      const addT = git(wt, 'add', 'tickets');
      if (addT.status !== 0) throw new DispatchError(`${id}: git add failed: ${addT.err}`);
      const c = git(wt, 'commit', '-q', '-m', `${id}: ticket`);
      if (c.status !== 0) throw new DispatchError(`${id}: git commit failed: ${c.err}`);
    }
  } catch (e) {
    const cleanup = [
      git(main, 'worktree', 'remove', '--force', wt),
      git(main, 'worktree', 'prune'),
      git(main, 'branch', '-D', branch),
    ];
    for (const c of cleanup) {
      if (c.status !== 0) console.error(`ci:dispatch: ${id}: cleanup failed: ${c.err}`);
    }
    throw e;
  }
  return `${id} ready in ${rel}`;
}

/** Every path must be listed once and be a readable regular file before any worktree is made. */
export function checkFiles(files: string[]): void {
  const seen = new Set<string>();
  for (const f of files) {
    if (seen.has(f)) throw new DispatchError(`${f}: listed twice`);
    seen.add(f);
    if (!existsSync(f)) throw new DispatchError(`${f}: ticket file not found`);
    if (!statSync(f).isFile()) throw new DispatchError(`${f}: not a file`);
    try {
      accessSync(f, constants.R_OK);
    } catch {
      throw new DispatchError(`${f}: ticket file not readable`);
    }
  }
}

export function dispatch(main: string, files: string[], reuseId = false): string[] {
  checkMain(main);
  checkFiles(files.map((f) => resolve(f)));
  return files.map((f) => dispatchOne(main, resolve(f), reuseId));
}

function main(): number {
  const args = process.argv.slice(2);
  const reuse = args.includes('--reuse-id');
  const files = args.filter((a) => a !== '--reuse-id');
  if (files.length === 0) {
    console.error('usage: ci:dispatch [--reuse-id] <ticket-file>...');
    return 1;
  }
  try {
    checkMain(process.cwd());
    checkFiles(files.map((f) => resolve(f)));
    for (const f of files) console.log(dispatchOne(process.cwd(), resolve(f), reuse));
    return 0;
  } catch (e) {
    if (e instanceof DispatchError) {
      console.error(`ci:dispatch: ${e.message}`);
      return 1;
    }
    throw e;
  }
}
if (import.meta.main) process.exit(main());
