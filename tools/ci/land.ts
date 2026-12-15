// Land a batch of builder worktrees on local master, then check once; on red, bisect and revert the first bad merge.
// Usage: node tools/ci/land.ts <slug> [<slug> ...]      (run from the main checkout, on master, clean tree)
// Each slug is a worktree under .claude/worktrees/<slug>. Its branch and ticket id (T-NNNN, from the branch name
// or else the ticket file the branch touches) are resolved, files outside the ticket's `files:` are warned about,
// and the branch is merged with `merge.ts --ticket T-NNNN --no-check`. Then one check runs (the gate when risk.ts
// says full). On red the batch's merge commits are bisected in a detached scratch worktree under ~/.scratch/ci/
// and the first bad merge is reverted; then the check runs again. A still-red recheck bisects the rest again (the
// earlier reverts re-applied in each scratch state), up to 3 reverts (CI_MAX_REVERTS); still red after that writes frozen.
// Output: one line per ticket, then `check=N`. Exit: 0 green, 1 red or a ticket was not merged, 2 usage.
// Env: CI_CHECK_CMD and CI_GATE_CMD override the commands (tests); CI_LOG_DIR overrides ~/.scratch/ci.
// Holds .git/ci/merge.lock for the whole batch (merge.ts children get CI_LOCK_HELD=<lock path> and skip it), and
// writes .git/ci/last-green on green. It writes .git/ci/frozen whenever the batch ends red, whatever the cause: the base was
// already red, a flaky red that does not reproduce, a bisect error, a killed check, or still red after the reverts. Clear it with --fix-red.
// Checks run with CI_SKIP_DOCS_PLANNED=1 so docs:planned never fails them. After a green check it reports stale "(planned)" docs
// lines of the tickets still landed (docs-planned.ts); that exits 1 and skips last-green, nothing is reverted. Other stale lines are warnings.
// Before any merge it checks the main node_modules: a link into .claude/worktrees (an old worktree that symlinks to
// main) or a scan error stops the landing at once (exit 1, nothing merged, no check, last-green untouched), printing the repair hint.
// Never pushes, never deletes branches. Exit 5: another merge holds the lock.
import { spawnSync } from 'node:child_process';
import {
  closeSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join } from 'node:path';
import { worktreeLinks } from './dispatch.ts';
import { staleInRoot } from './docs-planned.ts';
import { globsOverlap, parseTicket } from './ticketfiles.ts';

const CHECK = process.env['CI_CHECK_CMD'] ?? 'corepack pnpm check:post-merge';
const GATE = process.env['CI_GATE_CMD'] ?? 'corepack pnpm gate';
const MAIN = process.env['CI_MAIN_BRANCH'] ?? 'master';
const LOG_DIR = process.env['CI_LOG_DIR'] ?? join(homedir(), '.scratch', 'ci');
/** Most merges one batch reverts before it gives up and freezes (CI_MAX_REVERTS overrides, for tests). */
const MAX_REVERTS_RAW = process.env['CI_MAX_REVERTS'] ?? '3';
const MAX_REVERTS = /^[1-9][0-9]*$/.test(MAX_REVERTS_RAW) ? Number(MAX_REVERTS_RAW) : 0;
const HERE = dirname(import.meta.filename);

/** `-c gc.auto=0 -c maintenance.auto=false`: no background gc/maintenance racing the index or the checkout. */
const QUIET = ['-c', 'gc.auto=0', '-c', 'maintenance.auto=false'];

function git(cwd: string, ...args: string[]): { status: number; out: string; err: string } {
  const r = spawnSync('git', [...QUIET, ...args], { cwd, encoding: 'utf8' });
  return { status: r.status ?? 1, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() };
}

/** Run a command in `cwd`, output to a log file; returns the exit status, or null when it could not run to an exit (spawn error, signal). */
function run(cmd: string, cwd: string, tag: string): number | null {
  mkdirSync(LOG_DIR, { recursive: true });
  const log = join(LOG_DIR, `land-${tag}-${new Date().toISOString().replace(/[:.]/g, '-')}.log`);
  const fd = openSync(log, 'w');
  // CI_SKIP_DOCS_PLANNED: the gate's docs:planned step passes, so a stale line never reds (and bisects) a check.
  const r = spawnSync(cmd, {
    shell: true,
    cwd,
    stdio: ['ignore', fd, fd],
    env: { ...process.env, CI_SKIP_DOCS_PLANNED: '1' },
  });
  closeSync(fd);
  const status = r.error !== undefined ? null : r.status;
  console.error(
    `${tag}: ${status === 0 ? 'green' : status === null ? 'ERROR' : 'RED'} (log ${log})`,
  );
  return status;
}

function checkCommand(root: string, base: string): string {
  const r = spawnSync(process.execPath, [join(HERE, 'risk.ts'), base, 'HEAD'], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  return r.stdout.trim() === 'full' ? GATE : CHECK;
}

interface Item {
  slug: string;
  branch: string;
  id: string;
}

function resolve(root: string, slug: string): Item | string {
  const wt = join(root, '.claude', 'worktrees', slug);
  if (!existsSync(wt)) return `no worktree .claude/worktrees/${slug}`;
  const branch = git(wt, 'branch', '--show-current').out;
  if (branch === '') return `${slug}: worktree has no branch (detached)`;
  let id = /^t-?(\d{4})\b/i.exec(branch)?.[1];
  if (id === undefined) {
    const names = git(root, 'diff', '--name-only', `${MAIN}...${branch}`).out.split('\n');
    id = names.map((n) => /^tickets\/(?:done\/)?T-(\d{4})-/.exec(n)?.[1]).find((x) => x !== undefined);
  }
  if (id === undefined) return `${slug}: cannot tell the ticket id from branch ${branch}`;
  return { slug, branch, id: `T-${id}` };
}

/** Changed files of the branch that no entry of the ticket's `files:` covers. */
function outsideFiles(root: string, item: Item): string[] {
  const tree = [
    ...git(root, 'ls-tree', '--name-only', item.branch, 'tickets/').out.split('\n'),
    ...git(root, 'ls-tree', '--name-only', item.branch, 'tickets/done/').out.split('\n'),
  ];
  const file = tree.find(
    (p) => (p.startsWith(`tickets/${item.id}-`) || p.startsWith(`tickets/done/${item.id}-`)) && p.endsWith('.md'),
  );
  if (file === undefined) return [];
  const shown = git(root, 'show', `${item.branch}:${file}`);
  if (shown.status !== 0) return [];
  let allowed: string[];
  try {
    allowed = parseTicket(shown.out).files;
  } catch {
    return [];
  }
  const changed = git(root, 'diff', '--name-only', `${MAIN}...${item.branch}`)
    .out.split('\n')
    .filter(Boolean);
  return changed.filter(
    (p) =>
      p !== file &&
      !/^tickets\/T-new-[^/]+\.md$/.test(p) &&
      !allowed.some((g) => globsOverlap(p, g)),
  );
}

/** Bisect `merges` (oldest first, last known red) in a scratch worktree; returns the index of the first red. */
class BisectError extends Error {}
type Bisected = number | 'base-red' | 'not-reproducible' | 'error';
function bisect(
  root: string,
  base: string,
  merges: string[],
  cmd: string,
  ids: string[] = [],
  reverted: number[] = [],
): Bisected {
  mkdirSync(LOG_DIR, { recursive: true });
  // A fresh empty folder per run: a fixed name (the pid) collided with leftovers and with parallel runs.
  const dir = mkdtempSync(join(LOG_DIR, 'land-bisect-'));
  const cleanup = (): void => {
    git(root, 'worktree', 'remove', '--force', dir);
    rmSync(dir, { recursive: true, force: true });
    git(root, 'worktree', 'prune');
  };
  const added = git(root, 'worktree', 'add', '-q', '--detach', dir, base);
  if (added.status !== 0) {
    console.log(
      `cannot bisect: git worktree add ${dir} failed (exit ${added.status}): ${added.err}`,
    );
    cleanup();
    return 'error';
  }
  const nm = join(root, 'node_modules');
  if (existsSync(nm) && !existsSync(join(dir, 'node_modules')))
    symlinkSync(nm, join(dir, 'node_modules'));
  const red = (sha: string, tag: string): boolean => {
    // A check's leftovers (changed or untracked files) must not block the next checkout: force it and clean up.
    let out = git(dir, 'checkout', '-q', '-f', '--detach', sha);
    if (out.status !== 0 && out.err.includes('index.lock')) {
      spawnSync('sleep', ['1']);
      out = git(dir, 'checkout', '-q', '-f', '--detach', sha);
    }
    if (out.status !== 0)
      throw new BisectError(`checkout ${sha} failed (exit ${out.status}): ${out.err}`);
    git(dir, 'clean', '-fdq', '-e', 'node_modules');
    // Earlier rounds already reverted some merges on master: apply those reverts to this state too.
    if (sha !== base)
      for (const r of reverted) {
        if (merges.indexOf(sha) >= r && !revertMerge(dir, merges[r] ?? 'HEAD', ids[r] ?? ''))
          throw new BisectError(`${tag}: could not apply the earlier revert of ${ids[r]}`);
      }
    const status = run(cmd, dir, tag);
    if (status === null) throw new BisectError(`${tag}: the check could not run to an exit`);
    return status !== 0;
  };
  try {
    let lo = 0;
    let hi = merges.length - 1;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (red(merges[mid] ?? base, `bisect-${mid}`)) hi = mid;
      else lo = mid + 1;
    }
    // `hi` starts as the unchecked last merge; if the search never moved it, check it now.
    if (lo === merges.length - 1 && !red(merges[lo] ?? 'HEAD', `bisect-last`))
      return 'not-reproducible';
    if (lo === 0 && red(base, 'bisect-base')) return 'base-red';
    return lo;
  } catch (e) {
    if (e instanceof BisectError) {
      console.log(`bisect error: ${e.message}`);
      return 'error';
    }
    throw e;
  } finally {
    cleanup();
  }
}

/** Drop conflict markers, keep both sides, and drop only the newest `(id)` line inside each conflict region. */
function resolveChangelog(text: string, id: string): string {
  const out: string[] = [];
  let region: string[] | undefined;
  for (const l of text.split('\n')) {
    if (/^<<<<<<<( |$)/.test(l)) region = [];
    else if (region === undefined) out.push(l);
    else if (/^>>>>>>>( |$)/.test(l)) {
      const at = region.findLastIndex((x) => x.includes(`(${id})`));
      out.push(...region.filter((_, i) => i !== at));
      region = undefined;
    } else if (!/^(=======|\|\|\|\|\|\|\|)( |$)/.test(l)) region.push(l);
  }
  if (region !== undefined) out.push(...region);
  return out.join('\n');
}

/**
 * Revert one batch merge. Later merges append CHANGELOG lines next to the reverted one, so a CHANGELOG-only
 * conflict is resolved by keeping both sides and dropping the reverted ticket's line. Returns false (and aborts)
 * on any other conflict.
 */
function revertMerge(root: string, sha: string, id: string): boolean {
  const subject = git(root, 'log', '-1', '--format=%s', sha).out;
  if (
    git(root, '-c', 'merge.conflictStyle=merge', 'revert', '-m', '1', '-X', 'no-renames', '--no-commit', sha).status !==
    0
  ) {
    const files = git(root, 'diff', '--name-only', '--diff-filter=U')
      .out.split('\n')
      .filter(Boolean);
    if (files.length === 0 || files.some((f) => f !== 'CHANGELOG.md')) {
      git(root, 'revert', '--abort');
      return false;
    }
    const path = join(root, 'CHANGELOG.md');
    writeFileSync(path, resolveChangelog(readFileSync(path, 'utf8'), id));
    git(root, 'add', 'CHANGELOG.md');
  }
  if (git(root, 'commit', '-q', '-m', `Revert "${subject}"`).status !== 0) {
    git(root, 'revert', '--abort');
    return false;
  }
  return true;
}

function main(): number {
  const slugs = process.argv.slice(2);
  if (slugs.length === 0 || slugs.some((s) => s.startsWith('-'))) {
    console.error('usage: land.ts <slug> [<slug> ...]');
    return 2;
  }
  if (MAX_REVERTS === 0) {
    console.error(`CI_MAX_REVERTS must be a positive integer, got "${MAX_REVERTS_RAW}"`);
    return 2;
  }
  const root = git(process.cwd(), 'rev-parse', '--show-toplevel').out;
  if (root === '' || git(root, 'symbolic-ref', '--short', 'HEAD').out !== MAIN) {
    console.error(`run from the main checkout, on ${MAIN}`);
    return 2;
  }
  let common = git(root, 'rev-parse', '--git-common-dir').out;
  if (!isAbsolute(common)) common = join(root, common);
  const ciDir = join(common, 'ci');
  mkdirSync(ciDir, { recursive: true });
  const lock = join(ciDir, 'merge.lock');
  try {
    mkdirSync(lock);
  } catch {
    console.error('another merge holds the lock');
    return 5;
  }
  try {
    return batch(root, slugs, ciDir, lock);
  } finally {
    rmSync(lock, { recursive: true, force: true });
  }
}

/** Prints a problem and returns false when the main node_modules has links into .claude/worktrees or cannot be scanned. */
function linksOk(root: string): boolean {
  const nm = join(root, 'node_modules');
  if (!existsSync(nm)) return true;
  let bad: string[];
  try {
    bad = worktreeLinks(nm);
  } catch (e) {
    console.log(`node_modules: scan error: ${e instanceof Error ? e.message : String(e)}. Nothing merged.`);
    return false;
  }
  if (bad.length === 0) return true;
  console.log(
    `node_modules: ${bad.length} link(s) point into .claude/worktrees: ${bad.join(', ')}. Nothing merged. Repair: run \`corepack pnpm install --frozen-lockfile\` in the main checkout, and give old worktrees their own node_modules copy.`,
  );
  return false;
}

function batch(root: string, slugs: string[], ciDir: string, lock: string): number {
  const frozen = join(ciDir, 'frozen');
  const lastGreen = join(ciDir, 'last-green');
  const base = git(root, 'rev-parse', 'HEAD').out;
  if (!linksOk(root)) return 1;
  const merges: string[] = [];
  const ids: string[] = [];
  let failed = false;

  for (const slug of slugs) {
    const item = resolve(root, slug);
    if (typeof item === 'string') {
      console.log(`${slug} skipped: ${item}`);
      failed = true;
      continue;
    }
    for (const p of outsideFiles(root, item))
      console.log(`${item.id} warn: ${p} is outside the ticket's files`);
    const r = spawnSync(
      process.execPath,
      [
        join(HERE, 'merge.ts'),
        item.branch,
        '--ticket',
        item.id,
        '--no-check',
        '--subject',
        `Merge ${item.slug} (${item.id})`,
      ],
      { cwd: root, encoding: 'utf8', env: { ...process.env, CI_LOCK_HELD: lock } },
    );
    if (r.status !== 0) {
      const why = (r.stderr ?? '').trim().split('\n').pop() ?? '';
      console.log(`${item.id} skipped: merge.ts exit ${r.status}${why === '' ? '' : ` (${why})`}`);
      failed = true;
      continue;
    }
    const sha = git(root, 'rev-parse', 'HEAD').out;
    merges.push(sha);
    ids.push(item.id);
    console.log(`${item.id} merged ${sha.slice(0, 7)}`);
  }

  if (merges.length === 0) {
    console.log('check=skipped (nothing merged)');
    return 1;
  }

  const cmd = checkCommand(root, base);
  let code = run(cmd, root, 'check') ?? 1;
  const reverted = new Set<string>();
  const revertedAt: number[] = [];
  let baseRed = false;
  while (code !== 0 && revertedAt.length < MAX_REVERTS) {
    const bad = bisect(root, base, merges, cmd, ids, revertedAt);
    if (bad === 'base-red') {
      baseRed = true;
      writeFileSync(frozen, `${base}\n`);
      console.log(`${MAIN} was already red before the batch: nothing reverted, merging is FROZEN`);
    } else if (bad === 'not-reproducible') {
      console.log('red not reproducible on the last merge (flaky check?): nothing reverted');
    } else if (bad === 'error') {
      console.log('bisect failed: nothing reverted');
    } else if (revertedAt.includes(bad)) {
      console.log(`bisect pointed at ${ids[bad]} again, already reverted: stopping`);
    } else if (!revertMerge(root, merges[bad] ?? 'HEAD', ids[bad] ?? '')) {
      console.log(`${ids[bad]} is the first bad merge but the revert conflicted: not reverted`);
    } else {
      console.log(`${ids[bad]} reverted (${revertedAt.length === 0 ? 'first' : 'next'} bad merge)`);
      if (revertedAt.length > 0)
        console.log(
          `${ids[bad]} warn: reverted after an earlier revert (${revertedAt.map((i) => ids[i]).join(', ')}): it may be a good merge that depended on it`,
        );
      reverted.add(ids[bad] ?? '');
      revertedAt.push(bad);
      code = run(cmd, root, revertedAt.length === 1 ? 'recheck' : `recheck-${revertedAt.length}`) ?? 1;
      continue;
    }
    break;
  }
  if (code !== 0 && !baseRed) {
    writeFileSync(frozen, `${git(root, 'rev-parse', 'HEAD').out}\n`);
    console.log(
      `still red after ${revertedAt.length} revert(s)${revertedAt.length > 0 ? ` (${[...reverted].join(', ')})` : ''}: ${MAIN} is red, merging is FROZEN`,
    );
  }
  // check:post-merge does not run docs:planned: report stale "(planned)" lines against the landed tree.
  // Never reverted or bisected: the line can belong to a different ticket than the one marked done.
  let stale = 0;
  let scanError = false;
  if (code === 0) {
    const landed = new Set(ids.filter((i) => !reverted.has(i)));
    try {
      for (const s of staleInRoot(root)) {
        if (landed.has(s.id)) {
          console.log(`docs-planned: ${s.file}:${s.line} (planned) but ${s.id} is done`);
          stale++;
        } else {
          console.log(
            `docs-planned: warn: ${s.file}:${s.line} (planned) but ${s.id} is done (not in this batch)`,
          );
        }
      }
    } catch (e) {
      console.log(`docs-planned: scan error: ${e instanceof Error ? e.message : String(e)}`);
      scanError = true;
    }
    rmSync(frozen, { force: true });
    if (stale === 0 && !scanError)
      writeFileSync(lastGreen, `${git(root, 'rev-parse', 'HEAD').out}\n`);
  }
  console.log(`check=${code}`);
  return code === 0 && !failed && stale === 0 && !scanError ? 0 : 1;
}

process.exit(main());
