import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Session } from '../gpu/tunnel.ts';
import { TransportError } from '../gpu/transport.ts';
import { MockTransport } from '../gpu/transport-mock.ts';
import type { SpawnFn } from '../gpu/transport-ssh.ts';
import { profileDir } from '../gpu/pc-lock.ts';
import {
  defaultTimeoutMs,
  innerScript,
  launchRemoteChrome,
  RemoteChromeError,
  type OpenSessionFn,
} from './remote-chrome.ts';

const cfg = { alias: 'gpu-host-alias', distro: 'Ubuntu' };
const spawnFn = (() => {
  throw new Error('spawn must not be called');
}) as unknown as SpawnFn;

interface Fake {
  open: OpenSessionFn;
  calls: { args: readonly string[]; marker: string | undefined; timeoutMs: number }[];
  events: string[];
}

/** Fake openSession: first session is the lock, the second is the forward. */
function fake(lock: { lines: string[]; reject?: TransportError }): Fake {
  const calls: Fake['calls'] = [];
  const events: string[] = [];
  const open: OpenSessionFn = (_s, args, o) => {
    const n = calls.length;
    calls.push({ args, marker: o.marker, timeoutMs: o.timeoutMs });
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
  const trap = s.split('\n').find((l) => l.startsWith("trap 'c=$?") && l.includes('tj_stop'));
  assert.ok(trap);
  assert.deepEqual(trap.match(/tj_stop "[^"]+"/g), ['tj_stop "$CP"', 'tj_stop "$HP"']);
  const rms = s.match(/rm -rf [^;\n]*/g) ?? [];
  assert.ok(rms.length >= 3 && rms.every((r) => r.startsWith('rm -rf "$P')));
  assert.ok(!/kill[^\n]*\$\(/.test(s));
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

const innerOf = (f: Fake): string => {
  const s = scriptOf((f.calls[0] ?? { args: [] }).args);
  return s.slice(s.indexOf('echo TJ_LOCKED'));
};

test('the hold is bounded on the PC and children do not inherit the lock fds', async () => {
  const f = fake({ lines: OK });
  await launchRemoteChrome(base(f));
  const s = innerOf(f);
  assert.ok(s.includes('MAX_HOLD_S=1800'));
  assert.ok(s.trimEnd().endsWith('timeout "$MAX_HOLD_S" cat <&3 >/dev/null &\nHOLD=$!\nwait "$HOLD"'));
  assert.ok(/setsid google-chrome [^\n]* 8>&- 9>&- [^\n]*&\n/.test(s));
  assert.ok(/setsid python3 [^\n]* 8>&- 9>&- /.test(s));
});

test('maxHoldS is range-checked', () => {
  for (const bad of [0, 5, 86401, 1.5, Number.NaN])
    assert.throws(() => innerScript('r', 18080, bad), RemoteChromeError);
  assert.ok(innerScript('r', 18080, 60).includes('MAX_HOLD_S=60'));
});

test('the trap sends TERM, polls kill -0 for a bounded time, sends KILL, then removes the folder', async () => {
  const f = fake({ lines: OK });
  await launchRemoteChrome(base(f));
  const s = innerOf(f);
  const iTerm = s.indexOf('kill -TERM -- -"$1"');
  const iPoll = s.indexOf('tj_alive "$1" ||');
  assert.ok(s.includes('tj_alive() { kill -0 -- -"$1"'));
  const iLoop = s.indexOf('seq 1 100');
  const iKill = s.indexOf('kill -KILL -- -"$1"');
  const iTrap = s.indexOf("trap 'c=$?; [ -n \"$HOLD\" ]");
  assert.ok(s.slice(iTrap, s.indexOf('\n', iTrap)).includes('kill "$HOLD"'));
  const iRm = s.indexOf('rm -rf "$P"', iTrap);
  assert.ok(iTerm > 0 && iPoll > iTerm && iLoop > iTerm && iKill > iPoll && iTrap > iKill && iRm > iTrap);
  const trap = s.slice(iTrap, s.indexOf('\n', iTrap));
  assert.ok(trap.indexOf('tj_stop "$CP"') < trap.indexOf('tj_stop "$HP"'));
  assert.ok(trap.indexOf('tj_stop "$HP"') < trap.indexOf('rm -rf "$P"'));
});

test('the outer trap removes the run folder, so a busy exit leaves nothing', async () => {
  const f = fake({ lines: OK });
  await launchRemoteChrome(base(f));
  const s = scriptOf((f.calls[0] ?? { args: [] }).args);
  const head = s.slice(0, s.indexOf('set -u'));
  assert.ok(head.includes('P="$HOME/tj-qa/run-1"'));
  assert.ok(head.includes('rm -rf "$P"') && head.includes('TJ_EXIT'));
});

test('stale state is cleared, tar is checked, and readiness probes the http port', async () => {
  const f = fake({ lines: OK });
  await launchRemoteChrome(base(f));
  const s = innerOf(f);
  assert.ok(s.indexOf('rm -rf "$P/profile" "$P/site"') < s.indexOf('mkdir -p'));
  assert.ok(s.includes('-C "$P/site" || {'));
  const iProbe = s.indexOf('urllib.request');
  assert.ok(iProbe > 0 && iProbe < s.indexOf('echo TJ_READY'));
  assert.ok(s.indexOf('kill -0 "$HP"') < s.indexOf('echo TJ_READY'));
});

test('default timeout covers three lock waits plus 90 s', async () => {
  assert.equal(defaultTimeoutMs(600), 1_890_000);
  const f = fake({ lines: OK });
  await launchRemoteChrome({ ...base(f), lockWaitS: 600 });
  assert.ok((f.calls[0]?.timeoutMs ?? 0) >= 1_890_000);
  const g = fake({ lines: OK });
  await launchRemoteChrome({ ...base(g), lockWaitS: 10 });
  assert.equal(g.calls[0]?.timeoutMs, 120_000);
});

test('a bad runId rejects CHROME_FAILED', async () => {
  for (const runId of ['a/b', '..', 'x y', '']) {
    await assert.rejects(
      launchRemoteChrome({ ...base(fake({ lines: OK })), runId }),
      (e: unknown) => e instanceof RemoteChromeError && e.code === 'CHROME_FAILED',
    );
  }
});

/** Fake HOME with shim chrome, python3 and setsid on PATH; the inner script runs under local bash. */
function rig(probeOk: boolean): { home: string; env: NodeJS.ProcessEnv; runId: string; done: () => void } {
  const scratch = join(homedir(), '.scratch');
  mkdirSync(scratch, { recursive: true });
  const home = mkdtempSync(join(scratch, 'tj-rc-test-'));
  const runId = 'rig-run';
  const bin = join(home, 'bin');
  mkdirSync(bin);
  const shim = (name: string, body: string): void => {
    writeFileSync(join(bin, name), `#!/bin/bash\n${body}\n`);
    chmodSync(join(bin, name), 0o755);
  };
  shim('setsid', 'exec "$@"');
  shim(
    'google-chrome',
    `echo $$ > "$HOME/chrome.pid"\nprintf '41234\\n/devtools\\n' > "$HOME/tj-qa/${runId}/profile/DevToolsActivePort"\nexec sleep 300`,
  );
  shim(
    'python3',
    `if [ "$1" = "-c" ]; then exit ${probeOk ? 0 : 1}; fi\necho $$ > "$HOME/python.pid"\nexec sleep 300`,
  );
  mkdirSync(join(home, 'tj-qa', runId), { recursive: true });
  const tgzSrc = join(home, 'src');
  mkdirSync(tgzSrc);
  writeFileSync(join(tgzSrc, 'index.html'), 'x');
  spawnSync('tar', ['-czf', join(home, 'tj-qa', runId, 'dist.tgz'), '-C', tgzSrc, '.']);
  const env = { PATH: `${bin}:${process.env.PATH ?? ''}`, HOME: home };
  return { home, env, runId, done: () => rmSync(home, { recursive: true, force: true }) };
}

const alive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

test('under local bash the trap kills both children and removes the folder', async () => {
  const r = rig(true);
  try {
    const child = spawn('bash', ['-c', innerScript(r.runId, 18080)], {
      env: r.env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let out = '';
    child.stdout.on('data', (d: Buffer) => (out += d.toString()));
    const exited = new Promise<void>((res) => child.once('exit', () => res()));
    for (let i = 0; i < 100 && !out.includes('TJ_READY'); i++)
      await new Promise((res) => setTimeout(res, 100));
    assert.ok(out.includes('TJ_READY'), out);
    const cpid = Number(readFileSync(join(r.home, 'chrome.pid'), 'utf8'));
    const hpid = Number(readFileSync(join(r.home, 'python.pid'), 'utf8'));
    assert.ok(alive(cpid) && alive(hpid));
    child.stdin.end(); // the ssh session closing looks like EOF on stdin
    await exited;
    assert.ok(!alive(cpid) && !alive(hpid));
    assert.ok(!existsSync(join(r.home, 'tj-qa', r.runId)));
    assert.ok(out.includes('TJ_EXIT 0'), out);
  } finally {
    r.done();
  }
});

test('under local bash a failing http probe exits before TJ_READY and cleans up', () => {
  const r = rig(false);
  try {
    const res = spawnSync('bash', ['-c', innerScript(r.runId, 18080)], {
      env: r.env,
      encoding: 'utf8',
      input: '',
      timeout: 60_000,
    });
    assert.ok(!res.stdout.includes('TJ_READY'));
    assert.ok(res.stdout.includes('TJ_EXIT 1'), res.stdout + res.stderr);
    assert.ok(!existsSync(join(r.home, 'tj-qa', r.runId)));
  } finally {
    r.done();
  }
});

test('under local bash a TERM with stdin still open cleans up at once', async () => {
  const r = rig(true);
  try {
    const child = spawn('bash', ['-c', innerScript(r.runId, 18080)], {
      env: r.env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let out = '';
    child.stdout.on('data', (d: Buffer) => (out += d.toString()));
    const exited = new Promise<void>((res) => child.once('exit', () => res()));
    try {
      for (let i = 0; i < 100 && !out.includes('TJ_READY'); i++)
        await new Promise((res) => setTimeout(res, 100));
      assert.ok(out.includes('TJ_READY'), out);
      const cpid = Number(readFileSync(join(r.home, 'chrome.pid'), 'utf8'));
      const hpid = Number(readFileSync(join(r.home, 'python.pid'), 'utf8'));
      assert.ok(alive(cpid) && alive(hpid));
      const t0 = Date.now();
      child.kill('SIGTERM'); // stdin stays open
      await Promise.race([
        exited,
        new Promise((_, rej) => setTimeout(() => rej(new Error('cleanup took over 15 s')), 15_000)),
      ]);
      assert.ok(Date.now() - t0 < 15_000);
      assert.ok(!alive(cpid) && !alive(hpid));
      assert.ok(!existsSync(join(r.home, 'tj-qa', r.runId)));
      assert.ok(out.includes('TJ_EXIT 143'), out);
    } finally {
      child.kill('SIGKILL');
      child.stdin.destroy();
    }
  } finally {
    r.done();
  }
});
