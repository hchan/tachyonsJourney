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
  type ProbeDebug,
  probePage,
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

test('probePage sends Runtime.evaluate("1") and passes on the first answer', async () => {
  const calls: string[] = [];
  await probePage({
    send: async (m, p) => {
      calls.push(`${m}:${String(p?.expression)}`);
      return {};
    },
  });
  assert.deepEqual(calls, ['Runtime.evaluate:1']);
});

test('probePage retries once after a timeout, then passes', async () => {
  let n = 0;
  await probePage({ send: () => (++n === 1 ? new Promise(() => {}) : Promise.resolve({})) }, 20);
  assert.equal(n, 2);
});

test('probePage raises PageUnresponsiveError (CHROME_FAILED) after two failures', async () => {
  let n = 0;
  await assert.rejects(
    probePage({ send: () => (++n, new Promise(() => {})) }, 20),
    (e: unknown) => e instanceof PageUnresponsiveError && e.code === 'CHROME_FAILED',
  );
  assert.equal(n, 2);
  let m = 0;
  await assert.rejects(
    probePage({ send: () => (++m, Promise.reject(new Error('closed'))) }, 20),
    PageUnresponsiveError,
  );
  assert.equal(m, 2);
});

function dbgDir(): ProbeDebug & { root: string } {
  const root = mkdtempSync(join(homedir(), '.scratch', 'tj-cdp-'));
  return { root, dir: join(root, 'debug'), recoverWindowMs: 300, pollMs: 10 };
}

test('probePage with debug writes probe.json with a timestamp per try', async () => {
  const d = dbgDir();
  try {
    await probePage({ send: () => Promise.resolve({}) }, 20, d);
    const j = JSON.parse(readFileSync(join(d.dir, 'probe.json'), 'utf8'));
    assert.equal(j.tries.length, 1);
    assert.ok(!Number.isNaN(Date.parse(j.tries[0])));
  } finally {
    rmSync(d.root, { recursive: true, force: true });
  }
});

test('probePage with debug records the time to the first late answer', async () => {
  const d = dbgDir();
  const t0 = Date.now();
  try {
    await assert.rejects(
      probePage(
        { send: () => (Date.now() - t0 > 120 ? Promise.resolve({}) : new Promise(() => {})) },
        20,
        d,
      ),
      PageUnresponsiveError,
    );
    const j = JSON.parse(readFileSync(join(d.dir, 'probe.json'), 'utf8'));
    assert.equal(j.tries.length, 2);
    assert.equal(typeof j.recoveredAfterMs, 'number');
  } finally {
    rmSync(d.root, { recursive: true, force: true });
  }
});

test('probePage with debug records "none" for a hung page', async () => {
  const d = dbgDir();
  try {
    await assert.rejects(
      probePage({ send: () => new Promise(() => {}) }, 20, d),
      PageUnresponsiveError,
    );
    assert.equal(
      JSON.parse(readFileSync(join(d.dir, 'probe.json'), 'utf8')).recoveredAfterMs,
      'none',
    );
  } finally {
    rmSync(d.root, { recursive: true, force: true });
  }
});

test('probePage without debug writes nothing', async () => {
  await probePage({ send: () => Promise.resolve({}) }, 20);
});
