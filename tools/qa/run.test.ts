import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

// An unknown suite makes the runner print usage and exit 2 before it builds anything.
test('usage lists the visual suite and the --update flag', () => {
  const r = spawnSync(process.execPath, ['tools/qa/run.ts', 'nope'], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /smoke\|visual/);
  assert.match(r.stderr, /--update/);
});
