// Run the full gate on a clean clone of local master and record a green result.
// Usage: node tools/ci/push-gate.ts
// It NEVER pushes. On green it writes .git/ci/green-<sha>, which the pre-push hook
// checks; then run `git push` yourself (only when the owner asked for it).
// Exit: 0 green and recorded, 1 gate red, 2 dirty tree or git error, 9 frozen.
// Env: CI_PUSH_GATE_CMD overrides the gate command (used by tests).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';

const GATE =
  process.env['CI_PUSH_GATE_CMD'] ??
  'corepack pnpm install --frozen-lockfile && corepack pnpm gate';

function git(...args: string[]): { status: number; out: string } {
  const r = spawnSync('git', args, { encoding: 'utf8' });
  return { status: r.status ?? 1, out: (r.stdout ?? '').trim() };
}

function main(): number {
  const top = git('rev-parse', '--show-toplevel').out;
  if (!top) return 2;
  if (git('status', '--porcelain', '--untracked-files=no').out !== '') {
    console.error('working tree is not clean');
    return 2;
  }
  let common = git('rev-parse', '--git-common-dir').out;
  if (!isAbsolute(common)) common = join(process.cwd(), common);
  const ciDir = join(common, 'ci');
  mkdirSync(ciDir, { recursive: true });
  if (existsSync(join(ciDir, 'frozen'))) {
    console.error('master is frozen (red): never push while frozen');
    return 9;
  }
  const sha = git('rev-parse', 'HEAD').out;
  const scratch = join(top, '.scratch');
  mkdirSync(scratch, { recursive: true });
  const dir = mkdtempSync(join(scratch, 'push-gate-'));
  try {
    if (spawnSync('git', ['clone', '-q', '--local', top, dir], { stdio: 'inherit' }).status !== 0) {
      return 2;
    }
    if (spawnSync('git', ['-C', dir, 'checkout', '-q', '--detach', sha]).status !== 0) return 2;
    const ok = spawnSync(GATE, { shell: true, cwd: dir, stdio: 'inherit' }).status === 0;
    if (!ok) {
      console.error('full gate RED: not recording, do not push');
      return 1;
    }
    writeFileSync(join(ciDir, `green-${sha}`), `${new Date().toISOString()}\n`);
    console.log(`full gate green for ${sha}; recorded. Push yourself if the owner asked.`);
    return 0;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

process.exit(main());
