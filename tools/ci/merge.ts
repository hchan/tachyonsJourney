// Merge a builder branch into local master, optimistically.
// Usage: node tools/ci/merge.ts <branch> [--subject "Merge x (T-NNNN)"] [--fix-red] [--allow-test-deletion]
// Run from the main checkout, on master, with a clean tree. Never pushes.
// Exit codes:
//   0 merged and green
//   2 usage, dirty tree, wrong branch or merge conflict (nothing changed)
//   3 conflict markers in the merge (auto-reverted)
//   4 the branch deletes tests (refused, nothing changed)
//   5 another merge holds the lock
//   7 NEW red: the merge was auto-reverted
//   9 master was already red (frozen): the merge stays and merging freezes;
//     or a merge was refused because master is frozen (only --fix-red passes)
// Env: CI_CHECK_CMD and CI_GATE_CMD override the commands (used by tests).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';

const CHECK = process.env['CI_CHECK_CMD'] ?? 'corepack pnpm check:post-merge';
const GATE = process.env['CI_GATE_CMD'] ?? 'corepack pnpm gate';
const MAIN = process.env['CI_MAIN_BRANCH'] ?? 'master';
const TEST_FILE = /(\.(test|spec)\.[cm]?[jt]sx?$)|(^|\/)tests?\//;

function git(...args: string[]): { status: number; out: string } {
  const r = spawnSync('git', args, { encoding: 'utf8' });
  return { status: r.status ?? 1, out: (r.stdout ?? '').trim() };
}

function sh(cmd: string): boolean {
  return spawnSync(cmd, { shell: true, stdio: 'inherit' }).status === 0;
}

function main(): number {
  const argv = process.argv.slice(2);
  const branch = argv.find((a) => !a.startsWith('--') && argv[argv.indexOf(a) - 1] !== '--subject');
  const si = argv.indexOf('--subject');
  const fixRed = argv.includes('--fix-red');
  if (!branch) {
    console.error('usage: merge.ts <branch> [--subject s] [--fix-red] [--allow-test-deletion]');
    return 2;
  }
  const subject = (si >= 0 ? argv[si + 1] : undefined) ?? `Merge ${branch}`;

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

  try {
    mkdirSync(lock);
  } catch {
    console.error('another merge holds the lock');
    return 5;
  }
  try {
    if (existsSync(frozen) && !fixRed) {
      console.error('master is frozen (already red): only --fix-red merges');
      return 9;
    }
    const pre = git('rev-parse', 'HEAD').out;

    if (!argv.includes('--allow-test-deletion')) {
      const del = git('diff', '--diff-filter=D', '--name-only', `${pre}...${branch}`)
        .out.split('\n')
        .filter((p) => TEST_FILE.test(p));
      if (del.length > 0) {
        console.error(`refused: branch deletes tests:\n${del.join('\n')}`);
        return 4;
      }
    }

    if (git('merge', '--no-ff', '-m', subject, branch).status !== 0) {
      git('merge', '--abort');
      console.error('merge conflict; aborted');
      return 2;
    }

    if (git('grep', '-nE', '^(<<<<<<<|>>>>>>>) ').status === 0) {
      console.error('conflict markers found; reverting the merge');
      git('revert', '-m', '1', '--no-edit', 'HEAD');
      return 3;
    }

    const riskScript = join(dirname(import.meta.filename), 'risk.ts');
    const risk = spawnSync(process.execPath, [riskScript, pre, 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    const cmd = risk.stdout.trim() === 'full' ? GATE : CHECK;

    if (sh(cmd)) {
      writeFileSync(lastGreen, `${git('rev-parse', 'HEAD').out}\n`);
      rmSync(frozen, { force: true });
      return 0;
    }

    // Red. Was master already red before this merge?
    const knownGreen = existsSync(lastGreen) && readFileSync(lastGreen, 'utf8').trim() === pre;
    let alreadyRed = existsSync(frozen);
    if (!alreadyRed && !knownGreen) {
      git('checkout', '-q', '--detach', pre);
      alreadyRed = !sh(CHECK);
      git('checkout', '-q', MAIN);
    }
    if (alreadyRed) {
      writeFileSync(frozen, `${pre}\n`);
      console.error('master was already red: merge kept, merging is FROZEN');
      return 9;
    }
    console.error('NEW red: reverting the merge');
    git('revert', '-m', '1', '--no-edit', 'HEAD');
    return 7;
  } finally {
    rmSync(lock, { recursive: true, force: true });
  }
}

process.exit(main());
