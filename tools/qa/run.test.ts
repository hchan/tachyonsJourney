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

test('--local with --remote is a usage error before any build', () => {
  const r = spawnSync(process.execPath, ['tools/qa/run.ts', 'smoke', '--local', '--remote'], {
    encoding: 'utf8',
  });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /--local and --remote cannot be used together/);
});

test('usage mentions --local and --remote', () => {
  const r = spawnSync(process.execPath, ['tools/qa/run.ts', 'nope'], { encoding: 'utf8' });
  assert.match(r.stderr, /--local \| --remote/);
});

test('report.json gets browserHost, fallbackReason and webglRenderer', async () => {
  const { buildReport } = await import('./remote.ts');
  const chrome = { pid: 0, port: 1, profile: '', cleanup() {}, close: () => Promise.resolve() };
  const r = buildReport('u', [{ suite: 's', ok: true, problems: [] }], {
    chrome,
    pageUrl: 'u',
    browserHost: 'local',
    fallbackReason: 'DROPPED',
    webglRenderer: 'R',
  });
  assert.deepEqual(Object.keys(r), [
    'url',
    'browserHost',
    'fallbackReason',
    'webglRenderer',
    'results',
  ]);
});

test('usage says --remote never falls back', () => {
  const r = spawnSync(process.execPath, ['tools/qa/run.ts', 'nope'], { encoding: 'utf8' });
  assert.match(r.stderr, /--remote: GPU PC, never falls back/);
});
