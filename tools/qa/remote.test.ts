import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GpuError } from '../gpu/errors.ts';
import type { ChromeHandle } from './chrome.ts';
import {
  acquireBrowser,
  browserLine,
  buildReport,
  parseMode,
  runWithDropFallback,
  type AcquireDeps,
  type Browser,
  type BrowserMode,
} from './remote.ts';
import {
  RemoteChromeError,
  type RemoteChromeCode,
  type RemoteChromeHandle,
} from './remote-chrome.ts';

const cfg = { alias: 'gpu-host-alias', distro: 'Ubuntu', mode: 'direct' as const };

function handle(name: string, log: string[]): ChromeHandle {
  return {
    pid: 0,
    port: name === 'pc' ? 1111 : 2222,
    profile: '',
    cleanup: () => log.push(`${name}:cleanup`),
    close: () => {
      log.push(`${name}:close`);
      return Promise.resolve();
    },
  };
}

function fake(mode: BrowserMode, over: Partial<AcquireDeps> = {}, dropped?: { value: boolean }) {
  const log: string[] = [];
  const deps: AcquireDeps = {
    mode,
    loadConfig: () => cfg,
    build: () => void log.push('build'),
    launchRemote: (_cfg, opts) => {
      log.push(opts?.lockWaitS === undefined ? 'remote' : `remote:lockWaitS=${opts.lockWaitS}`);
      return Promise.resolve({
        ...handle('pc', log),
        pageUrl: 'http://127.0.0.1:18080/',
        host: 'pc',
        ...(dropped ? { isDropped: () => dropped.value } : {}),
      } as RemoteChromeHandle);
    },
    launchLocal: () => {
      log.push('local');
      return Promise.resolve({ chrome: handle('local', log), pageUrl: 'http://127.0.0.1:5000/' });
    },
    readRenderer: (port) =>
      Promise.resolve(port === 1111 ? 'NVIDIA GeForce RTX 4060' : 'ANGLE (SwiftShader)'),
    ...over,
  };
  return { deps, log };
}

test('auto with no config uses the laptop, with no reason', async () => {
  const { deps, log } = fake('auto', {
    loadConfig: () => {
      throw new GpuError('NOT_SET_UP', 'x');
    },
  });
  const b = await acquireBrowser(deps);
  assert.equal(b.browserHost, 'local');
  assert.equal(b.fallbackReason, undefined);
  assert.equal(browserLine(b), 'browser: local');
  assert.ok(!log.includes('remote'));
});

test('auto with a broken config falls back with the error code', async () => {
  const { deps } = fake('auto', {
    loadConfig: () => {
      throw new GpuError('BAD_CONFIG', 'x');
    },
  });
  assert.equal((await acquireBrowser(deps)).fallbackReason, 'BAD_CONFIG');
});

test('auto uses the PC when it works', async () => {
  const { deps } = fake('auto');
  const b = await acquireBrowser(deps);
  assert.equal(b.browserHost, 'pc');
  assert.equal(b.pageUrl, 'http://127.0.0.1:18080/');
  assert.equal(b.webglRenderer, 'NVIDIA GeForce RTX 4060');
  assert.equal(browserLine(b), 'browser: pc');
});

for (const code of [
  'PC_BUSY',
  'QUIET_HOURS',
  'UNREACHABLE',
  'TIMEOUT',
  'CHROME_FAILED',
] as RemoteChromeCode[]) {
  test(`auto falls back when the PC says ${code}`, async () => {
    const { deps } = fake('auto', {
      launchRemote: () => Promise.reject(new RemoteChromeError(code, 'm')),
    });
    const b = await acquireBrowser(deps);
    assert.equal(b.browserHost, 'local');
    assert.equal(b.fallbackReason, code);
    assert.equal(browserLine(b), `browser: local (fallback: ${code})`);
  });
}

test('--remote rethrows and never falls back', async () => {
  const { deps, log } = fake('remote', {
    launchRemote: () => Promise.reject(new RemoteChromeError('PC_BUSY', 'busy')),
  });
  await assert.rejects(acquireBrowser(deps), (e: RemoteChromeError) => e.code === 'PC_BUSY');
  assert.ok(!log.includes('local'));
});

test('--remote with no config rethrows the config error', async () => {
  const { deps, log } = fake('remote', {
    loadConfig: () => {
      throw new GpuError('NOT_SET_UP', 'x');
    },
  });
  await assert.rejects(acquireBrowser(deps), GpuError);
  assert.ok(!log.includes('local'));
});

test('--local never calls launchRemote or loadConfig', async () => {
  const { deps, log } = fake('local', {
    loadConfig: () => {
      throw new Error('must not load config');
    },
  });
  const b = await acquireBrowser(deps);
  assert.equal(b.browserHost, 'local');
  assert.ok(!log.includes('remote'));
});

test('a software renderer closes the remote handle and falls back', async () => {
  const { deps, log } = fake('auto', { readRenderer: () => Promise.resolve('Google SwiftShader') });
  const b = await acquireBrowser(deps);
  assert.equal(b.fallbackReason, 'SOFTWARE_RENDERER');
  assert.equal(b.browserHost, 'local');
  assert.ok(log.indexOf('pc:close') >= 0 && log.indexOf('pc:close') < log.indexOf('local'));
});

test('an AMD renderer closes the remote handle and falls back as a wrong GPU', async () => {
  const amd = 'ANGLE (Microsoft Corporation, D3D12 (AMD Radeon(TM) Graphics), OpenGL 4.6)';
  const { deps, log } = fake('auto', {
    readRenderer: (port) => Promise.resolve(port === 1111 ? amd : 'x'),
  });
  const b = await acquireBrowser(deps);
  assert.equal(b.fallbackReason, `wrong GPU: ${amd}`);
  assert.equal(b.browserHost, 'local');
  assert.ok(log.indexOf('pc:close') >= 0 && log.indexOf('pc:close') < log.indexOf('local'));
});

test('an AMD renderer with --remote closes the handle and fails', async () => {
  const { deps, log } = fake('remote', {
    readRenderer: () => Promise.resolve('AMD Radeon(TM) Graphics'),
  });
  await assert.rejects(acquireBrowser(deps), /wrong GPU/);
  assert.ok(log.includes('pc:close'));
});

test('a software renderer with --remote closes the handle and fails', async () => {
  const { deps, log } = fake('remote', { readRenderer: () => Promise.resolve('llvmpipe') });
  await assert.rejects(acquireBrowser(deps), RemoteChromeError);
  assert.ok(log.includes('pc:close'));
  assert.ok(!log.includes('local'));
});

test('a renderer read failure closes the remote handle and falls back', async () => {
  let n = 0;
  const { deps, log } = fake('auto', {
    readRenderer: () =>
      n++ === 0 ? Promise.reject(new Error('CDP closed')) : Promise.resolve('x'),
  });
  const b = await acquireBrowser(deps);
  assert.equal(b.fallbackReason, 'CHROME_FAILED');
  assert.ok(log.includes('pc:close'));
});

test('a mid-run drop closes the PC and reruns the whole list once on the laptop', async () => {
  const { deps, log } = fake('auto', {}, { value: true });
  const first = await acquireBrowser(deps);
  const seen: string[] = [];
  const tracked: Browser[] = [];
  const out = await runWithDropFallback(
    first,
    deps,
    (b) => {
      seen.push(b.browserHost);
      if (b.browserHost === 'pc') return Promise.reject(new Error('CDP connection closed'));
      return Promise.resolve('done');
    },
    (b) => tracked.push(b),
  );
  assert.deepEqual(seen, ['pc', 'local']);
  assert.equal(out.value, 'done');
  assert.equal(out.browser.fallbackReason, 'DROPPED');
  assert.ok(log.includes('pc:close'));
  assert.equal(tracked.length, 2);
});

test('a CDP timeout without a dropped session is not rerun', async () => {
  for (const d of [undefined, { value: false }]) {
    const { deps, log } = fake('auto', {}, d);
    const first = await acquireBrowser(deps);
    await assert.rejects(
      runWithDropFallback(first, deps, () =>
        Promise.reject(new Error('CDP timeout: socket closed')),
      ),
      /CDP timeout/,
    );
    assert.ok(!log.includes('local'));
  }
});

test('a dropped session is rerun exactly once', async () => {
  const { deps, log } = fake('auto', {}, { value: true });
  const first = await acquireBrowser(deps);
  let n = 0;
  await assert.rejects(
    runWithDropFallback(first, deps, () => {
      n++;
      return Promise.reject(new Error('boom'));
    }),
    /boom/,
  );
  assert.equal(n, 2);
  assert.equal(log.filter((l) => l === 'local').length, 1);
});

test('with rerun false (--update) a dropped session is not rerun', async () => {
  const { deps, log } = fake('auto', {}, { value: true });
  const first = await acquireBrowser(deps);
  await assert.rejects(
    runWithDropFallback(first, deps, () => Promise.reject(new Error('CDP closed')), undefined, {
      rerun: false,
    }),
    /CDP closed/,
  );
  assert.ok(!log.includes('local'));
});

test('auto passes lockWaitS 60 to the remote launch; --remote does not', async () => {
  const a = fake('auto');
  await acquireBrowser(a.deps);
  assert.ok(a.log.includes('remote:lockWaitS=60'));
  const r = fake('remote');
  await acquireBrowser(r.deps);
  assert.ok(r.log.includes('remote'));
  assert.ok(!r.log.some((l) => l.startsWith('remote:lockWaitS')));
});

test('a failure that is not a drop is not rerun', async () => {
  const { deps, log } = fake('auto');
  const first = await acquireBrowser(deps);
  await assert.rejects(
    runWithDropFallback(first, deps, () => Promise.reject(new Error('assertion broke'))),
    /assertion broke/,
  );
  assert.ok(!log.includes('local'));
});

test('a drop on the laptop is not rerun', async () => {
  const { deps } = fake('local');
  const first = await acquireBrowser(deps);
  let n = 0;
  await assert.rejects(
    runWithDropFallback(first, deps, () => {
      n++;
      return Promise.reject(new Error('CDP connection closed'));
    }),
  );
  assert.equal(n, 1);
});

test('parseMode: neither is auto, both is an error', () => {
  assert.deepEqual(parseMode(['smoke']), { mode: 'auto' });
  assert.deepEqual(parseMode(['--local']), { mode: 'local' });
  assert.deepEqual(parseMode(['--remote']), { mode: 'remote' });
  assert.ok('error' in parseMode(['--remote', '--local']));
});

test('buildReport carries the browser fields', () => {
  const b: Browser = {
    chrome: handle('local', []),
    pageUrl: 'u',
    browserHost: 'local',
    fallbackReason: 'PC_BUSY',
    webglRenderer: 'R',
  };
  const r = buildReport('u', [], b);
  assert.equal(r['browserHost'], 'local');
  assert.equal(r['fallbackReason'], 'PC_BUSY');
  assert.equal(r['webglRenderer'], 'R');
  const plain: Browser = { chrome: b.chrome, pageUrl: 'u', browserHost: 'pc' };
  assert.ok(!('fallbackReason' in buildReport('u', [], plain)));
});

test('auto fallback carries the PC busy detail into the line and the report', async () => {
  const { deps } = fake('auto', {
    launchRemote: () =>
      Promise.reject(new RemoteChromeError('PC_BUSY', 'PC busy: load 28 > 20', 'load 28 > 20')),
  });
  const b = await acquireBrowser(deps);
  assert.equal(b.fallbackReason, 'PC_BUSY');
  assert.equal(b.fallbackDetail, 'PC busy: load 28 > 20');
  assert.equal(browserLine(b), 'browser: local (fallback: PC_BUSY, PC busy: load 28 > 20)');
  assert.equal(buildReport('u', [], b)['fallbackDetail'], 'PC busy: load 28 > 20');
});

test('auto: an unresponsive PC page falls back to local, closes the PC handle and records it', async () => {
  const { PageUnresponsiveError } = await import('./cdp.ts');
  const { deps, log } = fake('auto');
  const lines: string[] = [];
  deps.log = (l) => lines.push(l);
  const first = await acquireBrowser(deps);
  const out = await runWithDropFallback(
    first,
    deps,
    (b) =>
      b.browserHost === 'pc' ? Promise.reject(new PageUnresponsiveError()) : Promise.resolve('ok'),
    () => {},
    { mode: 'auto' },
  );
  assert.equal(out.value, 'ok');
  assert.equal(out.browser.browserHost, 'local');
  assert.ok(log.includes('pc:close'));
  assert.ok(lines.includes('remote browser unresponsive; falling back to local'));
  const r = buildReport('u', [], out.browser);
  assert.equal(r.browser, 'local (fallback)');
});

test('remote: an unresponsive PC page fails and never launches the laptop', async () => {
  const { PageUnresponsiveError } = await import('./cdp.ts');
  const { deps, log } = fake('remote');
  const first = await acquireBrowser(deps);
  let ranLocal = false;
  await assert.rejects(
    runWithDropFallback(
      first,
      deps,
      (b) => {
        if (b.browserHost === 'local') ranLocal = true;
        return Promise.reject(new PageUnresponsiveError());
      },
      () => {},
      { mode: 'remote' },
    ),
    PageUnresponsiveError,
  );
  assert.equal(ranLocal, false);
  assert.ok(!log.includes('local'));
});

test('remote: a dropped PC connection fails and never reruns on the laptop', async () => {
  const { deps } = fake('remote');
  const first = await acquireBrowser(deps);
  first.isDropped = () => true;
  let runs = 0;
  await assert.rejects(
    runWithDropFallback(
      first,
      deps,
      () => (++runs, Promise.reject(new Error('CDP connection closed'))),
      () => {},
      { mode: 'remote' },
    ),
    /closed/,
  );
  assert.equal(runs, 1);
});

test('remote: a PC page that never answers during acquire fails, not local', async () => {
  const { PageUnresponsiveError } = await import('./cdp.ts');
  const { deps, log } = fake('remote', {
    readRenderer: () => Promise.reject(new PageUnresponsiveError()),
  });
  await assert.rejects(acquireBrowser(deps), (e: unknown) => e instanceof RemoteChromeError);
  assert.ok(!log.includes('local'));
});

test('auto: a PC page that never answers during acquire falls back to local', async () => {
  const { PageUnresponsiveError } = await import('./cdp.ts');
  const { deps } = fake('auto', {
    readRenderer: (port) =>
      port === 1111 ? Promise.reject(new PageUnresponsiveError()) : Promise.resolve('ok'),
  });
  const b = await acquireBrowser(deps);
  assert.equal(b.browserHost, 'local');
  assert.equal(b.fallbackReason, 'PAGE_UNRESPONSIVE');
});

test('buildReport records pageReadyMs when given', () => {
  const chrome = { pid: 0, port: 1, profile: '', cleanup() {}, close: () => Promise.resolve() };
  const b: Browser = { chrome, pageUrl: 'u', browserHost: 'pc' };
  assert.equal(buildReport('u', [], b, 20000)['pageReadyMs'], 20000);
  assert.ok(!('pageReadyMs' in buildReport('u', [], b)));
});

test('the probe deadlines are 60 s remote and 10 s local', async () => {
  const { REMOTE_DEADLINE_MS, LOCAL_DEADLINE_MS } = await import('./cdp.ts');
  assert.equal(REMOTE_DEADLINE_MS, 60_000);
  assert.equal(LOCAL_DEADLINE_MS, 10_000);
});

test('an unresponsive PC page with --update does not rerun', async () => {
  const { PageUnresponsiveError } = await import('./cdp.ts');
  const { deps } = fake('auto');
  const first = await acquireBrowser(deps);
  await assert.rejects(
    runWithDropFallback(
      first,
      deps,
      () => Promise.reject(new PageUnresponsiveError()),
      () => {},
      {
        rerun: false,
      },
    ),
    /did not answer/,
  );
});

test('a remote probe that times out leaves a failure report: ok false, stage renderer, an error code', async () => {
  const { probeUntil } = await import('./cdp.ts');
  const { buildFailureReport } = await import('./remote.ts');
  let stage = '';
  const { deps } = fake('remote', {
    onStage: (s) => {
      stage = s;
    },
    readRenderer: async () => {
      await probeUntil(async () => ({ send: () => new Promise(() => {}), on() {}, close() {} }), {
        deadlineMs: 80,
        tryMs: 20,
        pauseMs: 5,
      });
      return 'x';
    },
  });
  let caught: unknown;
  try {
    await acquireBrowser(deps);
  } catch (e) {
    caught = e;
  }
  assert.ok(caught, 'acquire must fail');
  assert.equal(stage, 'renderer');
  const r = buildFailureReport('remote', stage, caught, [{ suite: 'smoke', ok: true }]);
  assert.equal(r['ok'], false);
  assert.equal(r['stage'], 'renderer');
  assert.equal(r['errorCode'], 'CHROME_FAILED');
  assert.equal(r['mode'], 'remote');
  assert.match(String(r['error']), /Last try: timeout/);
  assert.deepEqual(r['results'], [{ suite: 'smoke', ok: true }]);
  assert.doesNotMatch(JSON.stringify(r), /gpu-host-alias/);
});

test('failure report: a build failure is stage build with BUILD_FAILED; hosts are redacted', async () => {
  const { buildFailureReport } = await import('./remote.ts');
  const r = buildFailureReport('auto', 'build', new Error('build failed'), []);
  assert.equal(r['stage'], 'build');
  assert.equal(r['errorCode'], 'BUILD_FAILED');
  const s = buildFailureReport(
    'auto',
    'suite:play',
    new Error(`ssh ${['u', 'h'].join('@')}.${[10, 1, 2, 3].join('.')} failed`),
    [],
  );
  assert.equal(s['stage'], 'suite:play');
  assert.doesNotMatch(JSON.stringify(s), /10\.1\.2\.3|u@h/);
});
