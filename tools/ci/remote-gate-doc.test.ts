import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { LOAD_THRESHOLD } from './gate-remote.ts';
import { GATE_LOCK, NODE_VERSION } from '../gpu/remote-gate.ts';
import { EXIT_QUIET_HOURS, GPU_LANE_LOCK } from '../gpu/pc-lock.ts';

const docPath = join(import.meta.dirname, '..', '..', 'docs', 'ci', 'REMOTE-GATE.md');
const doc = readFileSync(docPath, 'utf8');

/** Every problem found when checking a copy of the doc against the code. */
export function docProblems(text: string): string[] {
  const out: string[] = [];
  const need = (what: string, ok: boolean): void => {
    if (!ok) out.push(what);
  };
  need('GATE_LOCK path', text.includes(GATE_LOCK));
  need('GPU_LANE_LOCK path', text.includes(GPU_LANE_LOCK));
  need('EXIT_QUIET_HOURS code', text.includes(`${EXIT_QUIET_HOURS} quiet hours`));
  need('NODE_VERSION', text.includes(NODE_VERSION));
  need('LOAD_THRESHOLD', text.includes(`\`LOAD_THRESHOLD\` (${LOAD_THRESHOLD})`));
  for (const flag of ['--pc', '--local', '--auto', '--setup-node', '--dry-run'])
    need(`flag ${flag}`, text.includes(`\`${flag}\``));
  need('.tj-lock-hash', text.includes('.tj-lock-hash'));
  need('no stale .lock-hash', !/[^j]\.lock-hash/.test(text));
  need('pnpm-store without dot', text.includes('/pnpm-store/') && !text.includes('.pnpm-store'));
  need('no design-only claim', !/design only/i.test(text));
  return out;
}

describe('docs/ci/REMOTE-GATE.md matches the code', () => {
  it('has no problems', () => {
    assert.deepEqual(docProblems(doc), []);
  });
  it('self-test: a mutated copy is caught', () => {
    const bad = doc
      .replaceAll('.tj-lock-hash', '.lock-hash')
      .replaceAll('--dry-run', '--dryrun')
      .replaceAll(GATE_LOCK, '$HOME/.other.lock');
    const found = docProblems(bad);
    assert.ok(found.includes('GATE_LOCK path'));
    assert.ok(found.includes('flag --dry-run'));
    assert.ok(found.includes('.tj-lock-hash'));
  });
});
