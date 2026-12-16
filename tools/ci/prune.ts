// List (and with --apply, remove) worktrees whose branch is merged into master and that are clean.
// Usage: node tools/ci/prune.ts [--apply] [--main master]
// Dry run by default. --apply runs `git worktree remove <path>` (never --force) and
// `git branch -d <branch>` (never -D). Unmerged or dirty worktrees are always kept.
// Run from any checkout of the repo; the first listed worktree is the main one and is never touched.
import { spawnSync } from 'node:child_process';

export interface Worktree {
  path: string;
  branch: string | undefined;
  locked?: boolean;
}
export interface Plan {
  remove: Worktree[];
  keepDirty: Worktree[];
  keepLocked: Worktree[];
  keepUnmerged: Array<Worktree & { ageDays: number }>;
}

function git(cwd: string, ...args: string[]): { status: number; out: string; err: string } {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  return { status: r.status ?? 1, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() };
}

export function listWorktrees(cwd: string): Worktree[] {
  const out = git(cwd, 'worktree', 'list', '--porcelain').out;
  const list: Worktree[] = [];
  for (const block of out.split('\n\n')) {
    let path: string | undefined;
    let branch: string | undefined;
    let locked = false;
    for (const line of block.split('\n')) {
      if (line.startsWith('worktree ')) path = line.slice('worktree '.length);
      else if (line.startsWith('branch refs/heads/')) branch = line.slice('branch refs/heads/'.length);
      else if (line === 'locked' || line.startsWith('locked ')) locked = true;
    }
    if (path !== undefined) list.push({ path, branch, locked });
  }
  return list;
}

export function plan(cwd: string, main = 'master', now = Date.now()): Plan {
  // Merged = the branch tip is a non-first parent of a merge on main's first-parent line.
  // A branch with no commits of its own (tip reachable from main) is never counted.
  const merged = new Set<string>();
  const rl = git(cwd, 'rev-list', '--first-parent', '--merges', '--parents', main);
  if (rl.status !== 0) throw new Error(`git rev-list failed for "${main}": ${rl.err}`);
  for (const line of rl.out.split('\n')) {
    const [, , ...others] = line.split(' ');
    for (const sha of others) if (sha !== '') merged.add(sha);
  }
  const result: Plan = { remove: [], keepDirty: [], keepLocked: [], keepUnmerged: [] };
  // The first entry is the main checkout: never a candidate.
  for (const wt of listWorktrees(cwd).slice(1)) {
    if (wt.branch === undefined || wt.branch === main) continue;
    if (wt.locked === true) {
      result.keepLocked.push(wt);
      continue;
    }
    const tip = git(cwd, 'rev-parse', '--verify', `refs/heads/${wt.branch}`).out;
    if (tip === '' || !merged.has(tip)) {
      const ts = Number(git(cwd, 'log', '-1', '--format=%ct', wt.branch).out);
      const ageDays = Number.isFinite(ts) && ts > 0 ? Math.floor((now / 1000 - ts) / 86400) : 0;
      result.keepUnmerged.push({ ...wt, ageDays });
      continue;
    }
    // A failed status counts as dirty.
    const st = git(wt.path, 'status', '--porcelain');
    if (st.status !== 0 || st.out !== '') result.keepDirty.push(wt);
    else result.remove.push(wt);
  }
  return result;
}

export function apply(cwd: string, p: Plan): string[] {
  const failures: string[] = [];
  for (const wt of p.remove) {
    const r = git(cwd, 'worktree', 'remove', wt.path);
    if (r.status !== 0) {
      failures.push(wt.path);
      continue;
    }
    if (wt.branch !== undefined && git(cwd, 'branch', '-d', wt.branch).status !== 0) failures.push(wt.branch);
  }
  return failures;
}

function main(): number {
  const argv = process.argv.slice(2);
  const doApply = argv.includes('--apply');
  const mi = argv.indexOf('--main');
  let mainBranch = 'master';
  if (mi >= 0) {
    const v = argv[mi + 1];
    if (v === undefined || v === '' || v.startsWith('-')) {
      console.error('--main needs a branch name');
      return 2;
    }
    mainBranch = v;
  }
  const cwd = process.cwd();
  // Name a bad --main ref before the HEAD check can blame the wrong thing.
  const ref = git(cwd, 'rev-parse', '--verify', '--quiet', `${mainBranch}^{commit}`);
  if (ref.status !== 0) {
    console.error(`prune: --main ref "${mainBranch}" not found: unknown revision "${mainBranch}"`);
    return 2;
  }
  if (doApply) {
    // `git branch -d` checks merged-ness against HEAD, so HEAD must be the main branch.
    const head = git(cwd, 'symbolic-ref', '--short', '-q', 'HEAD');
    if (head.status !== 0 || head.out !== mainBranch) {
      console.error(`--apply needs HEAD to be "${mainBranch}" (HEAD is ${head.out === '' ? 'detached' : `"${head.out}"`}); nothing removed`);
      return 2;
    }
  }
  let p: Plan;
  try {
    p = plan(cwd, mainBranch);
  } catch (e) {
    console.error(e instanceof Error ? e.message : String(e));
    return 2;
  }
  console.log(`${doApply ? 'Removing' : 'Would remove'} (merged, clean): ${p.remove.length}`);
  for (const w of p.remove) console.log(`  ${w.branch} ${w.path}`);
  console.log(`Kept, merged but dirty: ${p.keepDirty.length}`);
  for (const w of p.keepDirty) console.log(`  ${w.branch} ${w.path}`);
  console.log(`Kept, locked: ${p.keepLocked.length}`);
  for (const w of p.keepLocked) console.log(`  ${w.branch} ${w.path}`);
  console.log(`Kept, unmerged: ${p.keepUnmerged.length}`);
  for (const w of p.keepUnmerged) console.log(`  ${w.branch} ${w.path} (last commit ${w.ageDays}d ago)`);
  if (!doApply) {
    console.log('Dry run. Pass --apply to remove.');
    return 0;
  }
  const failures = apply(cwd, p);
  for (const f of failures) console.error(`failed: ${f}`);
  return failures.length > 0 ? 1 : 0;
}

if (import.meta.main) process.exit(main());
