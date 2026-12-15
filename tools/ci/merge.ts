// Merge a builder branch into local master, optimistically.
// Usage: node tools/ci/merge.ts <branch> [--ticket T-NNNN] [--no-check] [--subject "Merge x (T-NNNN)"]
//        [--fix-red] [--allow-test-deletion]
// With --ticket the ticket is set to done, the CHANGELOG line (the branch's `Changelog:` commit-body line,
// else the ticket title) is appended and any tickets/T-new-*.md are renumbered, all inside the one merge
// commit `Merge <what> (T-NNNN)`. --no-check skips the check/gate (batches). A ticket whose merge was
// reverted is refused (exit 6) with the `git revert <revert-sha>` to run first.
// Run from the main checkout, on master, with a clean tree. Never pushes.
// Exit codes:
//   0 merged and green
//   2 usage, dirty tree, wrong branch or merge conflict (nothing changed)
//   3 conflict markers in the merge (auto-reverted)
//   4 the branch deletes tests (refused, nothing changed)
//   5 another merge holds the lock (land.ts holds it for a batch and sets CI_LOCK_HELD to its path)
//   6 the ticket's merge was reverted and the revert not yet undone (refused, nothing changed)
//   7 NEW red: the merge was auto-reverted
//  10 error, not a red: a check killed by a signal or unable to run, a checkout failed, or the revert itself
//     failed. The merge is kept on master (nothing reverted); a failed revert also writes `frozen`. In every
//     case the next ci:merge baseline check runs on the kept merge and freezes if master is red.
//   9 master was already red (frozen): the merge stays and merging freezes;
//     or a merge was refused because master is frozen (only --fix-red passes)
// Env: CI_CHECK_CMD and CI_GATE_CMD override the commands (used by tests); CI_LOG_DIR overrides ~/.scratch/ci.
import { spawnSync } from 'node:child_process';
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join } from 'node:path';
import { nextId, parseTicket, renameNew, setStatus } from './ticketfiles.ts';

const CHECK = process.env['CI_CHECK_CMD'] ?? 'corepack pnpm check:post-merge';
const GATE = process.env['CI_GATE_CMD'] ?? 'corepack pnpm gate';
const MAIN = process.env['CI_MAIN_BRANCH'] ?? 'master';
const TEST_FILE = /(\.(test|spec)\.[cm]?[jt]sx?$)|(^|\/)tests?\//;

function git(...args: string[]): { status: number; out: string } {
  const r = spawnSync('git', args, { encoding: 'utf8' });
  return { status: r.status ?? 1, out: (r.stdout ?? '').trim() };
}

const LOG_DIR = process.env['CI_LOG_DIR'] ?? join(homedir(), '.scratch', 'ci');

/** Run a check command; its output goes to a log under ~/.scratch/ci/, whose path is printed. */
function sh(cmd: string): boolean | 'signal' {
  mkdirSync(LOG_DIR, { recursive: true });
  const log = join(LOG_DIR, `merge-${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}.log`);
  const fd = openSync(log, 'w');
  const r = spawnSync(cmd, { shell: true, stdio: ['ignore', fd, fd] });
  closeSync(fd);
  if (r.error !== undefined) {
    console.error(`check could not run (${r.error.message}): log ${log}`);
    return 'signal';
  }
  if (r.status === null) {
    console.error(`check KILLED (${r.signal ?? 'unknown signal'}): log ${log}`);
    return 'signal';
  }
  console.error(`check ${r.status === 0 ? 'passed' : 'FAILED'}: log ${log}`);
  return r.status === 0;
}

/** Untracked, non-ignored files (as paths). */
function untracked(): Set<string> {
  return new Set(git('ls-files', '-o', '--exclude-standard').out.split('\n').filter((f) => f !== ''));
}

/** Revert the merge at HEAD. On failure (the merge stays) write `frozen` so merging stops. */
function revertMerge(frozen: string): boolean {
  // The check may have left tracked files changed, which makes `git revert` refuse. The tree was clean
  // before the merge, so a hard reset only drops what the check changed. Untracked files are untouched.
  git('reset', '-q', '--hard', 'HEAD');
  if (git('revert', '-m', '1', '--no-edit', 'HEAD').status === 0) return true;
  git('revert', '--abort');
  writeFileSync(frozen, `${git('rev-parse', 'HEAD').out}\n`);
  console.error('revert FAILED: the merge stays on master and merging is FROZEN');
  return false;
}

/** Sha of a revert of a merge of `id` that no later commit has reverted again, or undefined. */
function pendingRevert(id: string): string | undefined {
  const log = git('log', '--format=%H %s', '--grep', id, '--fixed-strings').out.split('\n');
  const ending = `(${id})"`;
  for (const line of log) {
    const m = /^([0-9a-f]+) Revert "(.*)"$/.exec(line);
    if (m?.[1] === undefined || m[2] === undefined) continue;
    if (m[2].startsWith('Revert ') || !`${m[2]}"`.endsWith(ending)) continue;
    // Cleared when a later commit says it reverts this one (`Revert "Revert ..."` or `Reapply "..."`).
    const cleared = git('log', '--format=%H', '--grep', `This reverts commit ${m[1]}`, '--fixed-strings').out;
    if (cleared === '') return m[1];
  }
  return undefined;
}

/** Resolve a CHANGELOG-only conflict by keeping both sides. Returns false when anything else conflicts. */
function resolveChangelogConflict(): boolean {
  const files = git('diff', '--name-only', '--diff-filter=U').out.split('\n').filter(Boolean);
  if (files.length === 0 || files.some((f) => f !== 'CHANGELOG.md')) return false;
  const text = readFileSync('CHANGELOG.md', 'utf8')
    .split('\n')
    .filter((l) => !/^(<<<<<<<|=======|>>>>>>>)( |$)/.test(l))
    .join('\n');
  writeFileSync('CHANGELOG.md', text);
  git('add', 'CHANGELOG.md');
  return true;
}

/** Edit the staged merge: ticket done, CHANGELOG line, T-new renumbering. Returns an error or undefined. */
function landTicket(id: string, pre: string, branch: string): string | undefined {
  const find = (dir: string): string | undefined =>
    existsSync(dir)
      ? readdirSync(dir).find((n) => n.startsWith(`${id}-`) && n.endsWith('.md'))
      : undefined;
  const open = find('tickets');
  const doneName = find(join('tickets', 'done'));
  const file = doneName ?? open;
  if (file === undefined) return `no tickets/${id}-*.md or tickets/done/${id}-*.md in the merge`;
  const dest = join('tickets', 'done', file);
  const src = join('tickets', file);
  mkdirSync(join('tickets', 'done'), { recursive: true });
  if (doneName === undefined) {
    // A finished ticket lives in tickets/done/: move it in the same merge commit.
    writeFileSync(src, setStatus(readFileSync(src, 'utf8'), 'done'));
    git('add', src);
    if (git('mv', src, dest).status !== 0) return `git mv ${src} ${dest} failed`;
  } else {
    // The done/ copy wins; a stale open copy (an older branch) is dropped.
    if (open !== undefined) git('rm', '-q', '-f', join('tickets', open));
    writeFileSync(dest, setStatus(readFileSync(dest, 'utf8'), 'done'));
    git('add', dest);
  }
  const path = dest;

  const bodies = git('log', '--format=%B', `${pre}..${branch}`).out.split('\n');
  // A "none ..." value is not a changelog sentence: skip it, fall back to an older line, then the title.
  const given = bodies
    .map((l) => /^Changelog:\s*(.+)$/.exec(l)?.[1])
    .find((x) => x !== undefined && !/^none/i.test(x.trim()));
  const what = (given ?? parseTicket(readFileSync(path, 'utf8')).fields['title'] ?? id).trim();
  const line = what.includes(id) ? `- ${what}` : `- ${what} (${id})`;
  let log = existsSync('CHANGELOG.md') ? readFileSync('CHANGELOG.md', 'utf8') : '# Changelog\n';
  if (!log.includes(line)) log = `${log.endsWith('\n') ? log : `${log}\n`}${line}\n`;
  writeFileSync('CHANGELOG.md', log);
  git('add', 'CHANGELOG.md');

  const added = git('diff', '--cached', '--name-only', '--diff-filter=A', 'HEAD').out.split('\n');
  for (const p of added.filter((x) => /^tickets\/T-new-[^/]+\.md$/.test(x))) {
    // Ids ever added anywhere in history count as used, so a reverted renumbered ticket's id is never reused.
    const ever = git('log', '--all', '--diff-filter=A', '--name-only', '--format=', '--', 'tickets/')
      .out.split('\n')
      .map((p) => p.slice(p.lastIndexOf('/') + 1));
    const doneNames = existsSync('tickets/done') ? readdirSync('tickets/done') : [];
    const nid = nextId([...readdirSync('tickets'), ...doneNames, ...ever]);
    const r = renameNew(p.slice('tickets/'.length), readFileSync(p, 'utf8'), nid);
    git('rm', '-q', '-f', p);
    writeFileSync(join('tickets', r.fileName), r.text);
    git('add', join('tickets', r.fileName));
  }
  return undefined;
}

function main(): number {
  const argv = process.argv.slice(2);
  const branch = argv.find(
    (a, i) => !a.startsWith('--') && argv[i - 1] !== '--subject' && argv[i - 1] !== '--ticket',
  );
  const si = argv.indexOf('--subject');
  const ti = argv.indexOf('--ticket');
  const ticketId = ti >= 0 ? argv[ti + 1] : undefined;
  const noCheck = argv.includes('--no-check');
  const fixRed = argv.includes('--fix-red');
  if (!branch) {
    console.error(
      'usage: merge.ts <branch> [--ticket T-NNNN] [--no-check] [--subject s] [--fix-red] [--allow-test-deletion]',
    );
    return 2;
  }
  if (git('rev-parse', '--verify', '--quiet', `refs/heads/${branch}^{commit}`).status !== 0) {
    console.error(`refused: ${branch} is not a local branch`);
    return 2;
  }
  if (ti >= 0 && !/^T-\d{4}$/.test(ticketId ?? '')) {
    console.error('--ticket needs an id like T-0190');
    return 2;
  }
  let subject = (si >= 0 ? argv[si + 1] : undefined) ?? `Merge ${branch}`;
  if (ticketId !== undefined && !subject.includes(ticketId)) subject = `${subject} (${ticketId})`;

  if (git('symbolic-ref', '--short', 'HEAD').out !== MAIN) {
    console.error(`not on ${MAIN}`);
    return 2;
  }
  if (git('status', '--porcelain', '--untracked-files=no').out !== '') {
    console.error('working tree is not clean');
    return 2;
  }
  let common = git('rev-parse', '--git-common-dir').out;
  if (!isAbsolute(common)) common = join(process.cwd(), common);
  const ciDir = join(common, 'ci');
  mkdirSync(ciDir, { recursive: true });
  const lock = join(ciDir, 'merge.lock');
  const frozen = join(ciDir, 'frozen');
  const lastGreen = join(ciDir, 'last-green');

  // land.ts holds the lock for its whole batch and passes the lock path so its children skip taking it.
  const heldByParent = process.env['CI_LOCK_HELD'] === lock && existsSync(lock);
  if (!heldByParent) {
    try {
      mkdirSync(lock);
    } catch {
      console.error('another merge holds the lock');
      return 5;
    }
  }
  try {
    if (existsSync(frozen) && !fixRed) {
      console.error('master is frozen (already red): only --fix-red merges');
      return 9;
    }
    const pre = git('rev-parse', 'HEAD').out;
    if (ticketId !== undefined) {
      const rev = pendingRevert(ticketId);
      if (rev !== undefined) {
        console.error(
          `refused: ${ticketId} was merged and reverted. Undo the revert first, then merge again:\n  git revert ${rev}\nUsually better (CLAUDE.md lesson): file a new ticket and branch fresh from master with only the ticket's files.`,
        );
        return 6;
      }
    }

    if (!argv.includes('--allow-test-deletion')) {
      const del = git('diff', '--diff-filter=D', '--name-only', `${pre}...${branch}`)
        .out.split('\n')
        .filter((p) => TEST_FILE.test(p));
      if (del.length > 0) {
        console.error(`refused: branch deletes tests:\n${del.join('\n')}`);
        return 4;
      }
    }

    if (ticketId === undefined) {
      if (git('-c', 'merge.conflictStyle=merge', 'merge', '--no-ff', '-m', subject, branch).status !== 0) {
        git('merge', '--abort');
        console.error('merge conflict; aborted');
        return 2;
      }
    } else {
      const m = git('-c', 'merge.conflictStyle=merge', 'merge', '--no-ff', '--no-commit', branch);
      if (git('rev-parse', '--verify', '--quiet', 'MERGE_HEAD').status !== 0) {
        if (git('merge-base', '--is-ancestor', branch, 'HEAD').status === 0) {
          console.error(`${branch} is already merged (no merge in progress); nothing changed`);
        } else {
          console.error(`merge failed: no merge in progress and ${branch} is not merged; nothing changed`);
        }
        return 2;
      }
      if (m.status !== 0 && !resolveChangelogConflict()) {
        git('merge', '--abort');
        console.error('merge conflict; aborted');
        return 2;
      }
      let err: string | undefined;
      try {
        err = landTicket(ticketId, pre, branch);
      } catch (e) {
        err = e instanceof Error ? e.message : String(e);
      }
      if (err !== undefined) {
        git('merge', '--abort');
        console.error(`${err}; aborted`);
        return 2;
      }
      if (git('commit', '-q', '-m', subject).status !== 0) {
        git('merge', '--abort');
        console.error('commit failed; aborted');
        return 2;
      }
    }

    if (git('grep', '-nE', '^(<<<<<<<|>>>>>>>) ').status === 0) {
      console.error('conflict markers found; reverting the merge');
      return revertMerge(frozen) ? 3 : 10;
    }

    if (noCheck) {
      console.error('--no-check: merged without a check');
      return 0;
    }

    const riskScript = join(dirname(import.meta.filename), 'risk.ts');
    const risk = spawnSync(process.execPath, [riskScript, pre, 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    const cmd = risk.stdout.trim() === 'full' ? GATE : CHECK;

    const untrackedBefore = untracked();
    const first = sh(cmd);
    if (first === 'signal') {
      console.error('check was killed, not red: merge kept, nothing reverted');
      return 10;
    }
    if (first) {
      writeFileSync(lastGreen, `${git('rev-parse', 'HEAD').out}\n`);
      rmSync(frozen, { force: true });
      return 0;
    }

    // Red. Remove only the untracked files the check created (never pre-existing ones): they could
    // make the baseline check fail for the wrong reason.
    for (const f of untracked()) if (!untrackedBefore.has(f)) rmSync(join(process.cwd(), f), { force: true });
    // Was master already red before this merge?
    const knownGreen = existsSync(lastGreen) && readFileSync(lastGreen, 'utf8').trim() === pre;
    let alreadyRed = existsSync(frozen);
    if (!alreadyRed && !knownGreen) {
      // The red check may have left changed files: force the checkout. Never `git clean` here: it would
      // delete the owner's untracked, non-ignored files (an uncommitted ticket) in the main checkout.
      const forceTo = (ref: string[]): boolean => {
        const out = git('checkout', '-q', '-f', ...ref);
        return out.status === 0;
      };
      if (!forceTo(['--detach', pre])) {
        console.error(`checkout ${pre} failed; merge kept, nothing reverted`);
        forceTo([MAIN]);
        return 10;
      }
      const base = sh(CHECK);
      if (!forceTo([MAIN])) {
        console.error(`checkout ${MAIN} failed; stopping (HEAD is detached at ${pre})`);
        return 10;
      }
      if (base === 'signal') {
        console.error('baseline check was killed, not red: merge kept, nothing reverted');
        return 10;
      }
      alreadyRed = !base;
    }
    if (alreadyRed) {
      writeFileSync(frozen, `${pre}\n`);
      console.error('master was already red: merge kept, merging is FROZEN');
      return 9;
    }
    console.error('NEW red: reverting the merge');
    return revertMerge(frozen) ? 7 : 10;
  } finally {
    if (!heldByParent) rmSync(lock, { recursive: true, force: true });
  }
}

process.exit(main());
