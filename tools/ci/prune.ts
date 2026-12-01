// List (and with --apply, remove) worktrees whose branch is merged into master and that are clean.
// Usage: node tools/ci/prune.ts [--apply] [--main master]
// Dry run by default. --apply runs `git worktree remove <path>` (never --force) and
// `git branch -d <branch>` (never -D). Unmerged or dirty worktrees are always kept.
// Run from any checkout of the repo; the first listed worktree is the main one and is never touched.
import { spawnSync } from 'node:child_process';

export interface Worktree {
  path: string;
  branch: string | undefined;
}
export interface Plan {
  remove: Worktree[];
  keepDirty: Worktree[];
  keepUnmerged: Array<Worktree & { ageDays: number }>;
}

function git(cwd: string, ...args: string[]): { status: number; out: string } {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  return { status: r.status ?? 1, out: (r.stdout ?? '').trim() };
}

export function listWorktrees(cwd: string): Worktree[] {
  const out = git(cwd, 'worktree', 'list', '--porcelain').out;
  const list: Worktree[] = [];
  for (const block of out.split('\n\n')) {
    let path: string | undefined;
    let branch: string | undefined;
    for (const line of block.split('\n')) {
      if (line.startsWith('worktree ')) path = line.slice('worktree '.length);
      else if (line.startsWith('branch refs/heads/')) branch = line.slice('branch refs/heads/'.length);
    }
    if (path !== undefined) list.push({ path, branch });
  }
  return list;
}

export function plan(cwd: string, main = 'master', now = Date.now()): Plan {
  const merged = new Set(
    git(cwd, 'branch', '--merged', main, '--format=%(refname:short)')
      .out.split('\n')
      .filter((b) => b !== ''),
  );
  const result: Plan = { remove: [], keepDirty: [], keepUnmerged: [] };
  // The first entry is the main checkout: never a candidate.
  for (const wt of listWorktrees(cwd).slice(1)) {
    if (wt.branch === undefined || wt.branch === main) continue;
    if (!merged.has(wt.branch)) {
      const ts = Number(git(cwd, 'log', '-1', '--format=%ct', wt.branch).out);
      const ageDays = Number.isFinite(ts) && ts > 0 ? Math.floor((now / 1000 - ts) / 86400) : 0;
      result.keepUnmerged.push({ ...wt, ageDays });
      continue;
    }
    if (git(wt.path, 'status', '--porcelain').out !== '') result.keepDirty.push(wt);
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
  const mainBranch = (mi >= 0 ? argv[mi + 1] : undefined) ?? 'master';
  const cwd = process.cwd();
  const p = plan(cwd, mainBranch);
  console.log(`${doApply ? 'Removing' : 'Would remove'} (merged, clean): ${p.remove.length}`);
  for (const w of p.remove) console.log(`  ${w.branch} ${w.path}`);
  console.log(`Kept, merged but dirty: ${p.keepDirty.length}`);
  for (const w of p.keepDirty) console.log(`  ${w.branch} ${w.path}`);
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

if (import.meta.filename === process.argv[1]) process.exit(main());
