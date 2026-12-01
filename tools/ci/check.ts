// Cheap check, or the full gate when the diff against the base touches a risky path.
// Usage: node tools/ci/check.ts [base=master]
// Exit: 0 green, 1 red, 2 usage or git error.
// Env: CI_CHECK_CMD and CI_GATE_CMD override the commands (used by tests).
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';

const CHECK = process.env['CI_CHECK_CMD'] ?? 'corepack pnpm check:post-merge';
const GATE = process.env['CI_GATE_CMD'] ?? 'corepack pnpm gate';

function main(): number {
  const base = process.argv[2] ?? 'master';
  const risk = join(dirname(import.meta.filename), 'risk.ts');
  const r = spawnSync(process.execPath, [risk, base, 'HEAD'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  if (r.status !== 0) return 2;
  const full = r.stdout.trim() === 'full';
  console.log(full ? 'risky diff: running the full gate' : 'running the cheap check');
  const run = spawnSync(full ? GATE : CHECK, { shell: true, stdio: 'inherit' });
  return run.status === 0 ? 0 : 1;
}

process.exit(main());
