import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Session } from '../gpu/tunnel.ts';
import { TransportError } from '../gpu/transport.ts';
import { MockTransport } from '../gpu/transport-mock.ts';
import type { SpawnFn } from '../gpu/transport-ssh.ts';
import { profileDir } from '../gpu/pc-lock.ts';
import { launchRemoteChrome, RemoteChromeError, type OpenSessionFn } from './remote-chrome.ts';

const cfg = { alias: 'gpu-host-alias', distro: 'Ubuntu' };
const spawnFn = (() => {
  throw new Error('spawn must not be called');
}) as unknown as SpawnFn;

interface Fake {
  open: OpenSessionFn;
  calls: { args: readonly string[]; marker: string | undefined }[];
  events: string[];
}

/** Fake openSession: first session is the lock, the second is the forward. */
function fake(lock: { lines: string[]; reject?: TransportError }): Fake {
  const calls: Fake['calls'] = [];
  const events: string[] = [];
  const open: OpenSessionFn = (_s, args, o) => {
    const n = calls.length;
    calls.push({ args, marker: o.marker });
    const name = n === 0 ? 'lock' : 'forward';
    const bad = n === 0 ? lock.reject : undefined;
    const session: Session = {
      ready: bad ? Promise.reject(bad) : Promise.resolve(),
      lines: n === 0 ? lock.lines : [],
      close: () => events.push(`close ${name}`),
    };
    session.ready.catch(() => undefined);
    return session;
  };
  return { open, calls, events };
}

const base = (f: Fake, t = new MockTransport()) => ({
  transport: t,
  cfg,
  openSession: f.open,
  spawnFn,
  distDir: '/dist',
  runId: 'run-1',
  freePort: () => Promise.resolve(50555),
  pack: () => Promise.resolve(new Uint8Array([1, 2, 3])),
});

const OK = ['TJ_LOCKED', 'TJ_CDP 41234', 'TJ_READY'];

/** The bash script is base64 inside the ssh line; decode it for assertions. */
function scriptOf(args: readonly string[]): string {
  const line = args[args.length - 1] ?? '';
  const m = /echo ([A-Za-z0-9+/=]+) \| base64/.exec(line);
  assert.ok(m, 'ssh line carries a base64 script');
  const cmd = Buffer.from(m[1] ?? '', 'base64').toString('utf8');
  // The command is `'bash' '-c' '<script>'` with each quote in the script written as '\\''.
  const body = cmd.slice(cmd.indexOf("'-c' '") + 6, -1);
  return body.split("'\\''").join("'");
}

test('upload path is under the run profile dir', async () => {
  const f = fake({ lines: OK });
  const t = new MockTransport();
  await launchRemoteChrome(base(f, t));
  const put = t.calls.find((c) => c.op === 'put');
  assert.ok(put && put.op === 'put');
  assert.equal(put.path, `${profileDir('run-1').replace('$HOME/', '')}/dist.tgz`);
  assert.ok(put.path.startsWith('tj-qa/run-1/'));
  assert.ok(!put.path.includes('tte-offload'));
});

test('lock script has the flocks and TJ_LOCKED before chrome, and uses the GPU', async () => {
  const f = fake({ lines: OK });
  await launchRemoteChrome(base(f));
  const call = f.calls[0];
  assert.ok(call);
  assert.equal(call.marker, 'TJ_READY');
  const s = scriptOf(call.args);
  const iLock = s.indexOf('flock -w');
  const iMark = s.indexOf('echo TJ_LOCKED');
  const iChrome = s.indexOf('google-chrome');
  assert.ok(iLock > 0 && iMark > iLock && iChrome > iMark);
  assert.ok(s.includes('short.lock') && s.includes('full.lock'));
  assert.ok(!s.toLowerCase().includes('swiftshader'));
  assert.ok(s.includes("GALLIUM_DRIVER='d3d12'"));
  assert.ok(s.includes('--use-angle=gl'));
});

test('the trap kills only captured PIDs and removes only its own run folder', async () => {
  const f = fake({ lines: OK });
  await launchRemoteChrome(base(f));
  const s = scriptOf((f.calls[0] ?? { args: [] }).args);
  assert.ok(!/pkill|killall/.test(s));
  assert.ok(s.includes('HP=$!') && s.includes('CP=$!'));
  const trap = s.split('\n').find((l) => l.startsWith("trap 'c=$?"));
  assert.ok(trap);
  assert.deepEqual(trap.match(/kill "[^"]+"/g), ['kill "$HP"', 'kill "$CP"']);
  assert.deepEqual(s.match(/rm -rf [^;\n]*/g), ['rm -rf "$P"']);
  assert.ok(s.includes('P="$HOME/tj-qa/run-1"'));
  assert.ok(!s.includes('tte-offload/run') && !s.includes('rm -rf "$HOME"'));
});

test('TJ_CDP 41234 gives a forward to 41234 and no remote command', async () => {
  const f = fake({ lines: OK });
  const h = await launchRemoteChrome(base(f));
  const args = f.calls[1]?.args ?? [];
  assert.ok(args.includes('127.0.0.1:50555:127.0.0.1:41234'));
  assert.ok(args.includes('-N'));
  assert.equal(h.port, 50555);
  assert.equal(h.host, 'pc');
  assert.equal(h.pageUrl, 'http://127.0.0.1:18080/');
});

test('lock exits map to typed errors', async () => {
  const cases: [string, string][] = [
    ['TJ_EXIT 75', 'PC_BUSY'],
    ['TJ_EXIT 76', 'QUIET_HOURS'],
  ];
  for (const [line, code] of cases) {
    const f = fake({ lines: [line], reject: new TransportError('UNREACHABLE', 'x') });
    await assert.rejects(
      launchRemoteChrome(base(f)),
      (e: unknown) => e instanceof RemoteChromeError && e.code === code,
    );
    assert.deepEqual(f.events, ['close lock']);
  }
});

test('an exit before TJ_READY rejects CHROME_FAILED; no output rejects UNREACHABLE; timeout TIMEOUT', async () => {
  const run = (lines: string[], err: TransportError): Promise<unknown> =>
    launchRemoteChrome(base(fake({ lines, reject: err }))).catch((e: unknown) => e);
  const a = await run(['TJ_LOCKED', 'TJ_EXIT 1'], new TransportError('UNREACHABLE', 'x'));
  const b = await run(['TJ_LOCKED'], new TransportError('UNREACHABLE', 'x'));
  const c = await run([], new TransportError('UNREACHABLE', 'x'));
  const d = await run([], new TransportError('TIMEOUT', 'x'));
  assert.deepEqual(
    [a, b, c, d].map((e) => (e instanceof RemoteChromeError ? e.code : 'other')),
    ['CHROME_FAILED', 'CHROME_FAILED', 'UNREACHABLE', 'TIMEOUT'],
  );
});

test('close closes the forward first, then the lock session, once', async () => {
  const f = fake({ lines: OK });
  const h = await launchRemoteChrome(base(f));
  await h.close();
  h.cleanup();
  await h.close();
  assert.deepEqual(f.events, ['close forward', 'close lock']);
});

test('error messages carry no host or address', async () => {
  const f = fake({ lines: [], reject: new TransportError('UNREACHABLE', 'x') });
  const e = await launchRemoteChrome(base(f)).catch((x: unknown) => x);
  assert.ok(e instanceof RemoteChromeError);
  assert.ok(!e.message.includes(cfg.alias));
});
