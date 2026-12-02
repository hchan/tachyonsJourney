import assert from 'node:assert/strict';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import {
  createCdp,
  PageUnresponsiveError,
  parseDevToolsActivePort,
  classifyProbeError,
  type Cdp,
  pickPageTarget,
  probeUntil,
  diagnosePage,
  type WsLike,
} from './cdp.ts';
import { REPO_ROOT, launchChrome, resolveChromePath } from './chrome.ts';

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

test('parseDevToolsActivePort reads the first line only', () => {
  assert.equal(parseDevToolsActivePort('41234\n/devtools/browser/abc'), 41234);
  assert.equal(parseDevToolsActivePort('41234'), 41234);
  assert.equal(parseDevToolsActivePort(''), null);
  assert.equal(parseDevToolsActivePort('abc\n123'), null);
  assert.equal(parseDevToolsActivePort('0\n'), null);
  assert.equal(parseDevToolsActivePort('99999\n'), null);
});

test('resolveChromePath prefers flag, then CHROME_PATH', () => {
  assert.equal(resolveChromePath('/a', { CHROME_PATH: '/b' }), '/a');
  assert.equal(resolveChromePath(undefined, { CHROME_PATH: '/b' }), '/b');
});

test('cleanup kills only the spawned PID and removes the profile', async () => {
  const scratch = join(homedir(), '.scratch');
  mkdirSync(scratch, { recursive: true });
  const dir = mkdtempSync(join(scratch, 'qa-test-'));
  const fake = join(dir, 'fake-chrome.mjs');
  writeFileSync(
    fake,
    `#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
const a = process.argv.find((x) => x.startsWith('--user-data-dir='));
writeFileSync(a.slice('--user-data-dir='.length) + '/DevToolsActivePort', '40000\\n/devtools/browser/x');
setInterval(() => {}, 1000);
`,
  );
  chmodSync(fake, 0o755);
  const bystander = spawn(process.execPath, ['-e', 'setInterval(()=>{},1000)'], {
    stdio: 'ignore',
  });
  try {
    const h = await launchChrome({ chromePath: fake, outDir: dir });
    assert.equal(h.port, 40000);
    assert.ok(alive(h.pid));
    assert.ok(existsSync(h.profile));
    await h.close();
    for (let i = 0; i < 50 && alive(h.pid); i++) await new Promise((r) => setTimeout(r, 100));
    assert.equal(alive(h.pid), false, 'spawned pid is dead');
    assert.equal(alive(bystander.pid!), true, 'other processes untouched');
    assert.deepEqual(
      readdirSync(dir).filter((f) => f.startsWith('profile-')),
      [],
    );
  } finally {
    bystander.kill('SIGTERM');
    rmSync(dir, { recursive: true, force: true });
  }
});

function fakeWs(): WsLike & { sent: string[] } {
  return {
    sent: [],
    onmessage: null,
    onclose: null,
    onerror: null,
    send(d: string) {
      this.sent.push(d);
    },
    close() {},
  };
}

test('pending sends reject when the socket closes, and later sends fail fast', async () => {
  const ws = fakeWs();
  const cdp = createCdp(ws, 60_000);
  const p = cdp.send('Page.enable');
  ws.onclose?.();
  await assert.rejects(p, /closed/);
  await assert.rejects(cdp.send('Page.enable'), /closed/);
});

test('send times out when Chrome never answers', async () => {
  const cdp = createCdp(fakeWs(), 30);
  await assert.rejects(cdp.send('Page.enable'), /timed out/);
});

test('send resolves with the result when answered in time', async () => {
  const ws = fakeWs();
  const cdp = createCdp(ws, 1000);
  const p = cdp.send('X');
  ws.onmessage?.({ data: JSON.stringify({ id: 1, result: { ok: 1 } }) });
  assert.deepEqual(await p, { ok: 1 });
});

test('REPO_ROOT is the repo root regardless of cwd', () => {
  assert.ok(existsSync(join(REPO_ROOT, 'package.json')));
  assert.ok(existsSync(join(REPO_ROOT, 'tools', 'qa', 'run.ts')));
});

const fakeCdp = (send: Cdp['send']): Cdp => ({ send, on() {}, close() {} });

test('probeUntil sends Runtime.evaluate("1") and passes on the first answer', async () => {
  const calls: string[] = [];
  const c = await probeUntil(
    async () =>
      fakeCdp(async (m, p) => {
        calls.push(`${m}:${String(p?.expression)}`);
        return {};
      }),
    { deadlineMs: 500, tryMs: 20 },
  );
  assert.deepEqual(calls, ['Runtime.evaluate:1']);
  assert.equal(typeof c.pageReadyMs, 'number');
});

test('probeUntil reconnects between tries and passes with a page that answers late', async () => {
  const t0 = Date.now();
  let opens = 0;
  let closed = 0;
  const c = await probeUntil(
    async () => {
      opens++;
      return {
        ...fakeCdp(() => (Date.now() - t0 > 100 ? Promise.resolve({}) : new Promise(() => {}))),
        close: () => void closed++,
      };
    },
    { deadlineMs: 1000, tryMs: 20, pauseMs: 5 },
  );
  assert.ok(opens > 1);
  assert.equal(closed, opens - 1);
  assert.ok(c.pageReadyMs >= 100);
});

test('probeUntil waits for a page target that appears late', async () => {
  let n = 0;
  await probeUntil(
    async () => {
      if (++n < 4) throw new Error('no page target');
      return fakeCdp(() => Promise.resolve({}));
    },
    { deadlineMs: 1000, tryMs: 20, pauseMs: 5 },
  );
  assert.equal(n, 4);
});

test('probeUntil fails with PageUnresponsiveError (CHROME_FAILED) at the deadline', async () => {
  const t0 = Date.now();
  await assert.rejects(
    probeUntil(async () => fakeCdp(() => new Promise(() => {})), {
      deadlineMs: 150,
      tryMs: 20,
      pauseMs: 5,
    }),
    (e: unknown) => e instanceof PageUnresponsiveError && e.code === 'CHROME_FAILED',
  );
  const took = Date.now() - t0;
  assert.ok(took >= 140 && took < 600, `took ${took}`);
});

test('probeUntil with debug writes probe.json with a timestamp per try', async () => {
  const root = mkdtempSync(join(homedir(), '.scratch', 'tj-cdp-'));
  const dir = join(root, 'debug');
  try {
    await assert.rejects(
      probeUntil(async () => fakeCdp(() => Promise.reject(new Error('closed'))), {
        deadlineMs: 80,
        tryMs: 20,
        pauseMs: 5,
        debug: { dir },
      }),
      PageUnresponsiveError,
    );
    const j = JSON.parse(readFileSync(join(dir, 'probe.json'), 'utf8'));
    assert.equal(j.ok, false);
    assert.ok(j.tries.length > 1);
    assert.ok(!Number.isNaN(Date.parse(j.tries[0])));
    assert.equal(j.errors.length, j.tries.length);
    assert.match(j.errors[0], /^probe: no answer|^open: /);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('probeUntil without debug writes nothing', async () => {
  await probeUntil(async () => fakeCdp(() => Promise.resolve({})), { deadlineMs: 100 });
});

test('pickPageTarget: pages only, never devtools or extension pages', () => {
  const t = (type: string, url: string) => ({ type, url });
  assert.equal(pickPageTarget([t('service_worker', 'about:blank')]), null);
  assert.equal(pickPageTarget([t('page', 'devtools://devtools/x')]), null);
  assert.equal(pickPageTarget([t('page', 'chrome-extension://abc/p.html')]), null);
  assert.equal(pickPageTarget([]), null);
});

test('pickPageTarget prefers about:blank or the app origin, else the first page', () => {
  const t = (type: string, url: string) => ({ type, url });
  const other = t('page', 'https://example.test/');
  const blank = t('page', 'about:blank');
  const app = t('page', 'http://127.0.0.1:4173/play');
  assert.equal(pickPageTarget([t('page', 'devtools://x'), other, blank]), blank);
  assert.equal(pickPageTarget([other, app], 'http://127.0.0.1:4173'), app);
  assert.equal(pickPageTarget([other, t('page', 'https://b.test/')]), other);
});

test('probeUntil with debug records why an open failed and the diag of an unresponsive page', async () => {
  const root = mkdtempSync(join(homedir(), '.scratch', 'tj-cdp-'));
  const dir = join(root, 'debug');
  try {
    await assert.rejects(
      probeUntil(
        async () => {
          throw new Error('no page target');
        },
        { deadlineMs: 60, tryMs: 20, pauseMs: 5, debug: { dir } },
      ),
      PageUnresponsiveError,
    );
    const j = JSON.parse(readFileSync(join(dir, 'probe.json'), 'utf8'));
    assert.equal(j.errors[0], 'open: no page target');
    await assert.rejects(
      probeUntil(
        async () =>
          fakeCdp((m) => (m === 'Runtime.evaluate' ? new Promise(() => {}) : Promise.resolve({}))),
        { deadlineMs: 150, tryMs: 20, pauseMs: 5, debug: { dir } },
      ),
      PageUnresponsiveError,
    );
    const k = JSON.parse(readFileSync(join(dir, 'probe.json'), 'utf8'));
    assert.equal(k.errors[0], 'probe: no answer');
    const bv = k.diag.find((d: { method: string }) => d.method === 'Browser.getVersion');
    assert.equal(bv.ok, true);
    assert.ok(
      k.diag.some((d: { method: string; ok: boolean }) => d.method === 'Runtime.evaluate' && !d.ok),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('diagnosePage reports each call separately, with its own timeout', async () => {
  const r = await diagnosePage(
    fakeCdp((m) => (m === 'Page.navigate' ? new Promise(() => {}) : Promise.resolve({}))),
    10,
  );
  assert.equal(r.find((d) => d.method === 'Page.navigate')?.ok, false);
  assert.equal(r.find((d) => d.method === 'Page.enable')?.ok, true);
});

test('PageUnresponsiveError keeps the last try kind: timeout, wrong-target, refused', async () => {
  const run = (open: () => Promise<Cdp>) =>
    probeUntil(open, { deadlineMs: 60, tryMs: 20, pauseMs: 5 }).catch((e: unknown) => e);
  const t = (await run(async () => fakeCdp(() => new Promise(() => {})))) as PageUnresponsiveError;
  assert.equal(t.lastKind, 'timeout');
  const w = (await run(async () => {
    throw new Error('no page target');
  })) as PageUnresponsiveError;
  assert.equal(w.lastKind, 'wrong-target');
  const r = (await run(async () => {
    throw new Error('fetch failed');
  })) as PageUnresponsiveError;
  assert.equal(r.lastKind, 'refused');
  assert.match(r.message, /Last try: refused/);
  assert.equal(classifyProbeError('something odd'), 'unknown');
});

test('a socket that connects after the probe deadline is closed', async () => {
  let closed = 0;
  const releases: Array<(c: Cdp) => void> = [];
  await assert.rejects(
    probeUntil(() => new Promise<Cdp>((res) => releases.push(res)), {
      deadlineMs: 60,
      tryMs: 20,
      pauseMs: 5,
    }),
    PageUnresponsiveError,
  );
  assert.ok(releases.length > 0);
  assert.equal(closed, 0);
  for (const r of releases)
    r({ ...fakeCdp(() => Promise.resolve({})), close: () => void closed++ });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(closed, releases.length);
});
