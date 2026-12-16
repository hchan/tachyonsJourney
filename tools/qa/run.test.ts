import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

// An unknown suite makes the runner print usage and exit 2 before it builds anything.
test('usage lists the visual suite and the --update flag', () => {
  const r = spawnSync(process.execPath, ['tools/qa/run.ts', 'nope'], { encoding: 'utf8', timeout: 20000 });
  assert.equal(r.signal, null);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /smoke\|visual/);
  assert.match(r.stderr, /--update/);
});

test('--local with --remote is a usage error before any build', () => {
  const r = spawnSync(process.execPath, ['tools/qa/run.ts', 'smoke', '--local', '--remote'], {
    encoding: 'utf8',
    timeout: 20000,
  });
  assert.equal(r.signal, null);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /--local and --remote cannot be used together/);
});

test('usage mentions --local and --remote', () => {
  const r = spawnSync(process.execPath, ['tools/qa/run.ts', 'nope'], { encoding: 'utf8', timeout: 20000 });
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
  const r = spawnSync(process.execPath, ['tools/qa/run.ts', 'nope'], { encoding: 'utf8', timeout: 20000 });
  assert.match(r.stderr, /--remote: GPU PC, never falls back/);
});

test('--base helpers: build env, page URL and validation', async () => {
  const { buildEnv, pageUrlFor, validBase } = await import('./run.ts');
  assert.equal(pageUrlFor(5173, '/tachyonsJourney/'), 'http://127.0.0.1:5173/tachyonsJourney/');
  assert.equal(pageUrlFor(5173), 'http://127.0.0.1:5173/');
  assert.equal(
    buildEnv({}, { e2e: false, base: '/tachyonsJourney/' })['VITE_BASE'],
    '/tachyonsJourney/',
  );
  assert.equal('VITE_BASE' in buildEnv({}, { e2e: true }), false);
  assert.equal(buildEnv({}, { e2e: true })['VITE_E2E'], '1');
  assert.equal(validBase('/tachyonsJourney/'), true);
  assert.equal(validBase('tachyonsJourney'), false);
  assert.equal(validBase('/x'), false);
});

test('--base without --local is a usage error before any build', () => {
  const r = spawnSync(process.execPath, ['tools/qa/run.ts', 'smoke', '--base', '/x/'], {
    encoding: 'utf8',
    timeout: 20000,
  });
  assert.equal(r.signal, null);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /--base needs --local/);
});

test('isMainEntry follows a symlinked launch', async () => {
  const { isMainEntry } = await import('./run.ts');
  const { mkdirSync, mkdtempSync, symlinkSync } = await import('node:fs');
  const { homedir } = await import('node:os');
  const { join, resolve } = await import('node:path');
  const { pathToFileURL } = await import('node:url');
  const real = resolve('tools/qa/run.ts');
  const scratch = join(homedir(), '.scratch');
  mkdirSync(scratch, { recursive: true });
  const dir = mkdtempSync(join(scratch, 'link-'));
  const link = join(dir, 'run-link.ts');
  symlinkSync(real, link);
  try {
    assert.equal(isMainEntry(real, pathToFileURL(real).href), true);
    assert.equal(isMainEntry(link, pathToFileURL(real).href), true);
    assert.equal(isMainEntry(undefined, pathToFileURL(real).href), false);
    assert.equal(isMainEntry(join(dir, 'missing.ts'), pathToFileURL(real).href), false);
  } finally {
    (await import('node:fs')).rmSync(dir, { recursive: true, force: true });
  }
});

test('--dist without index.html is a usage error before any build', () => {
  const r = spawnSync(process.execPath, ['tools/qa/run.ts', 'smoke', '--local', '--dist', 'no-such-dir'], {
    encoding: 'utf8',
    timeout: 20000,
  });
  assert.equal(r.signal, null);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /--dist no-such-dir has no index\.html/);
});

for (const args of [
  ['--out', '--local'],
  ['--local', '--base'],
  ['--chrome', '--local'],
  ['--dist'],
]) {
  test(`value flag without a value exits 2: ${args.join(' ')}`, () => {
    const r = spawnSync(process.execPath, ['tools/qa/run.ts', 'smoke', ...args], {
      encoding: 'utf8',
      timeout: 20000,
    });
    assert.equal(r.signal, null);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /needs a value/);
  });
}

for (const [args, re] of [
  [['--out', ''], /needs a value/],
  [['--local', '--base', ''], /needs a value/],
  [['--out', '/a', '--out', '/b'], /--out given more than once/],
  [['--local', '--base', '/x/', '--base', '/y/'], /--base given more than once/],
  [['--local', '--base=/x/'], /use --base <value>, not --base=<value>/],
  [['--out=/a'], /use --out <value>, not --out=<value>/],
  [['--update=true'], /--update takes no value/],
  [['--local=x'], /--local takes no value/],
  [['--remote=x'], /--remote takes no value/],
  [['--debug=x'], /--debug takes no value/],
  [['--reduced=x'], /--reduced takes no value/],
  [['--bogus=1'], /unknown flag --bogus/],
  [['--bogus'], /unknown flag --bogus/],
  [['--lcoal'], /unknown flag --lcoal/],
] as const) {
  test(`bad value flag use exits 2: ${JSON.stringify(args)}`, () => {
    const r = spawnSync(
      process.execPath,
      ['tools/qa/run.ts', 'smoke', '--local', '--dist', 'no-such-dir', ...args],
      { encoding: 'utf8', timeout: 20000 },
    );
    assert.equal(r.signal, null);
    assert.equal(r.status, 2);
    assert.match(r.stderr, re);
  });
}
