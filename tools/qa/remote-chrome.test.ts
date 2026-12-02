import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { TunnelSession } from '../gpu/tunnel.ts';
import { TransportError } from '../gpu/transport.ts';
import { MockTransport } from '../gpu/transport-mock.ts';
import type { SpawnFn } from '../gpu/transport-ssh.ts';
import { GPU_LANE_LOCK, profileDir } from '../gpu/pc-lock.ts';
import {
  defaultTimeoutMs,
  GPU_RETRY_LINE,
  GPU_RETRY_WAIT_S,
  GPU_SETTLE_S,
  GPU_START_S,
  innerScript,
  launchRemoteChrome,
  remoteScript,
  RemoteChromeError,
  type OpenSessionFn,
} from './remote-chrome.ts';

const cfg = { alias: 'gpu-host-alias', distro: 'Ubuntu' };
const spawnFn = (() => {
  throw new Error('spawn must not be called');
}) as unknown as SpawnFn;

interface Fake {
  open: OpenSessionFn;
  calls: {
    args: readonly string[];
    marker: string | undefined;
    timeoutMs: number;
    probePort: number | undefined;
  }[];
  /** Resolve a session's exited promise (named lock or forward). */
  exit: Record<string, () => void>;
  events: string[];
  now: string[];
  /** When set, each session's close() waits on its gate. */
  gates?: Record<string, Promise<void>>;
}

/** Fake openSession: first session is the lock, the second is the forward. */
function fake(lock: { lines: string[]; reject?: TransportError }): Fake {
  const calls: Fake['calls'] = [];
  const events: string[] = [];
  const now: string[] = [];
  const exit: Fake['exit'] = {};
  const out: Fake = { open: undefined as unknown as OpenSessionFn, calls, events, now, exit };
  const open: OpenSessionFn = (_s, args, o) => {
    const n = calls.length;
    calls.push({ args, marker: o.marker, timeoutMs: o.timeoutMs, probePort: o.probePort });
    const name = n === 0 ? 'lock' : 'forward';
    const bad = n === 0 ? lock.reject : undefined;
    const session: TunnelSession = {
      ready: bad ? Promise.reject(bad) : Promise.resolve(),
      lines: n === 0 ? lock.lines : [],
      exited: new Promise((res) => {
        exit[name] = () => res({ code: 255, reason: 'exit' });
      }),
      close: () => {
        events.push(`close ${name}`);
        return out.gates?.[name] ?? Promise.resolve();
      },
      closeNow: () => {
        now.push(name);
      },
    };
    session.ready.catch(() => undefined);
    return session;
  };
  out.open = open;
  return out;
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

test('inner script uses EGL (no X display) and stops early when the GPU process exits', () => {
  const s = innerScript('r', 18080);
  assert.ok(s.includes("'--use-angle=gl-egl'"));
  assert.ok(!s.includes("'--use-angle=gl'"));
  assert.ok(s.includes('Exiting GPU process'));
  assert.ok(s.indexOf('Exiting GPU process') < s.indexOf('TJ_READY'));
});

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
  assert.ok(s.includes('.tj-gpu-lane.lock') && s.includes('flock -w 600 9'));
  assert.ok(s.includes(`exec 9>"${GPU_LANE_LOCK}"`));
  assert.ok(s.includes('cat <&3 >/dev/null 9>&- &'));
  assert.ok(!s.includes('short.lock') && !s.includes('full.lock'));
  assert.ok(!s.toLowerCase().includes('swiftshader'));
  assert.ok(s.includes("GALLIUM_DRIVER='d3d12'"));
  assert.ok(s.includes("MESA_D3D12_DEFAULT_ADAPTER_NAME='NVIDIA'"));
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

test('PC_BUSY carries which guard stopped the run; QUIET_HOURS keeps its message', async () => {
  const run = (lines: string[]): Promise<RemoteChromeError> =>
    launchRemoteChrome(base(fake({ lines, reject: new TransportError('UNREACHABLE', 'x') }))).then(
      () => assert.fail('should reject'),
      (e: unknown) => e as RemoteChromeError,
    );
  const lane = await run(['TJ_EXIT 77']);
  assert.equal(lane.code, 'PC_BUSY');
  assert.equal(lane.detail, 'GPU lane held by another job');
  assert.equal(lane.message, 'PC busy: GPU lane held by another job');
  const gpu = await run(['TJ_BUSY 28.0 9000000 85 9000', 'TJ_EXIT 75']);
  assert.equal(gpu.detail, 'gpu 85% > 30%');
  assert.equal(gpu.message, 'PC busy: gpu 85% > 30%');
  const quiet = await run(['TJ_EXIT 76']);
  assert.equal(quiet.code, 'QUIET_HOURS');
  assert.equal(quiet.detail, undefined);
  assert.equal(
    quiet.message,
    'The GPU PC is reserved overnight: no QA from 22:30, no art jobs from 23:00, until 07:00.',
  );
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
  await h.close();
  assert.deepEqual(f.events, ['close forward', 'close lock']);
});

test('close resolves only after both sessions close', async () => {
  const f = fake({ lines: OK });
  let openFwd = (): void => undefined;
  let openLock = (): void => undefined;
  f.gates = {
    forward: new Promise<void>((res) => (openFwd = res)),
    lock: new Promise<void>((res) => (openLock = res)),
  };
  const h = await launchRemoteChrome(base(f));
  let done = false;
  const p = h.close().then(() => (done = true));
  openFwd();
  await new Promise((res) => setTimeout(res, 20));
  assert.equal(done, false);
  openLock();
  await p;
  assert.equal(done, true);
});

test('cleanup calls closeNow on both sessions, once', async () => {
  const f = fake({ lines: OK });
  const h = await launchRemoteChrome(base(f));
  h.cleanup();
  h.cleanup();
  assert.deepEqual(f.now, ['forward', 'lock']);
  assert.deepEqual(f.events, []);
});

test('the outer script traps PIPE, TERM, HUP and INT before the lock', async () => {
  const f = fake({ lines: OK });
  await launchRemoteChrome(base(f));
  const s = scriptOf((f.calls[0] ?? { args: [] }).args);
  const head = s.slice(0, s.indexOf('set -u'));
  assert.ok(head.includes("trap 'exec >/dev/null 2>&1; exit 141' PIPE"));
  assert.ok(head.includes("trap 'exit 143' TERM HUP INT"));
  assert.ok(innerScript('r', 18080).includes("trap 'exec >/dev/null 2>&1; exit 141' PIPE"));
});

test('the deadline covers tar, Chrome start and the probe loop', () => {
  assert.ok(defaultTimeoutMs(0) >= (60 + 60 + 110) * 1000);
  const retryS = 2 * GPU_START_S + GPU_RETRY_WAIT_S + GPU_SETTLE_S + 60;
  assert.equal(defaultTimeoutMs(10), (20 + 60 + 60 + 110 + retryS + 30) * 1000);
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
  assert.ok(
    s.trimEnd().endsWith('timeout "$MAX_HOLD_S" cat <&3 >/dev/null 9>&- &\nHOLD=$!\nwait "$HOLD"'),
  );
  assert.ok(/setsid google-chrome [^\n]* 9>&- [^\n]*&\n/.test(s));
  assert.ok(/setsid python3 [^\n]* 9>&- /.test(s));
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
  const iTrap = s.indexOf('trap \'c=$?; [ -n "$HOLD" ]');
  assert.ok(s.slice(iTrap, s.indexOf('\n', iTrap)).includes('kill "$HOLD"'));
  const iRm = s.indexOf('rm -rf "$P"', iTrap);
  assert.ok(
    iTerm > 0 && iPoll > iTerm && iLoop > iTerm && iKill > iPoll && iTrap > iKill && iRm > iTrap,
  );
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

test('default timeout covers two lock waits plus the PC steps', async () => {
  // 1_460_000 ms of PC steps plus one GPU retry (2 x GPU_START_S + GPU_RETRY_WAIT_S + GPU_SETTLE_S + CHROME_START_S).
  const retryMs = (2 * GPU_START_S + GPU_RETRY_WAIT_S + GPU_SETTLE_S + 60) * 1000;
  assert.equal(defaultTimeoutMs(600), 1_460_000 + retryMs);
  const f = fake({ lines: OK });
  await launchRemoteChrome({ ...base(f), lockWaitS: 600 });
  assert.ok((f.calls[0]?.timeoutMs ?? 0) >= 1_460_000 + retryMs);
  const g = fake({ lines: OK });
  await launchRemoteChrome({ ...base(g), lockWaitS: 10 });
  assert.equal(g.calls[0]?.timeoutMs, 280_000 + retryMs);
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
function rig(
  probeOk: boolean,
  gpu: 'always' | 'never' | 'second' = 'always',
): {
  home: string;
  env: NodeJS.ProcessEnv;
  runId: string;
  done: () => void;
} {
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
  // Like the real setsid, the child gets its own process group, so one group TERM reaches its helpers.
  shim('setsid', `exec perl -e 'use POSIX; POSIX::setsid(); exec @ARGV' "$@"`);
  shim(
    'google-chrome',
    `echo $$ > "$HOME/chrome.pid"\necho x >> "$HOME/starts"\nN=$(wc -l < "$HOME/starts" | tr -d " ")\nls "$HOME/tj-qa/${runId}/profile" > "$HOME/profile-at-start-$N"\nprintf '41234\\n/devtools\\n' > "$HOME/tj-qa/${runId}/profile/DevToolsActivePort"\ntouch "$HOME/tj-qa/${runId}/profile/stale-$N"\n` +
      (gpu === 'never' ? 'if false; then\n' : gpu === 'second' ? 'if [ "$N" -ge 2 ]; then\n' : '') +
      `echo '[1:1:1201/000000.000000:WARNING:sandbox_linux.cc(430)] InitializeSandbox() called with multiple threads in process gpu-process.'\n` +
      (gpu === 'always' ? '' : 'fi\n') +
      `exec sleep 300`,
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

test('under local bash a closed stdout reader after TJ_LOCKED kills the shims and removes the folder', async () => {
  const r = rig(true);
  try {
    const bin = join(r.home, 'bin');
    const shim = (name: string, body: string): void => {
      writeFileSync(join(bin, name), `#!/bin/bash\n${body}\n`);
      chmodSync(join(bin, name), 0o755);
    };
    // The load fallback guard reads /proc, which a laptop lacks: fake the readers and the lock.
    shim('flock', 'exit 0');
    shim('cut', 'echo 0');
    shim('awk', 'case "$*" in *MemAvailable*) echo 99999999;; *) exit 0;; esac');
    const base = remoteScript(r.runId, 18080, 5);
    const script = base.replace('HM=$(date +%H:%M)', 'HM=12:00');
    assert.notEqual(script, base, 'the clock line was not rewritten');
    // A real pipe to `head -n 1` (node's own stdio is a socket, which gives EPIPE and no SIGPIPE).
    // Node starts children with SIGPIPE ignored and an ignored signal cannot be trapped, so perl
    // resets it (as sshd does) before bash starts.
    const child = spawn(
      'bash',
      [
        '-c',
        `perl -e '$SIG{PIPE}="DEFAULT"; exec "bash","-c",$ARGV[0]' "$1" | head -n 1`,
        'x',
        script,
      ],
      { env: r.env, stdio: ['pipe', 'pipe', 'pipe'] },
    );
    const exited = new Promise<void>((res) => child.once('exit', () => res()));
    let out = '';
    child.stdout.on('data', (d: Buffer) => {
      out += d.toString();
    });
    let err = '';
    child.stderr.on('data', (d: Buffer) => (err += d.toString()));
    try {
      await Promise.race([
        exited,
        new Promise((_, rej) =>
          setTimeout(() => rej(new Error('script outlived its reader')), 40_000),
        ),
      ]);
      await new Promise((res) => setTimeout(res, 500));
      assert.ok(out.includes('TJ_LOCKED'), out + err);
      for (const f of ['chrome.pid', 'python.pid']) {
        const p = join(r.home, f);
        assert.ok(existsSync(p), `${f} written: ${err}`);
        assert.ok(!alive(Number(readFileSync(p, 'utf8'))), `${f} alive; out=${out} err=${err}`);
      }
      assert.ok(!existsSync(join(r.home, 'tj-qa', r.runId)));
    } finally {
      child.kill('SIGKILL');
    }
  } finally {
    r.done();
  }
});

const tick = (): Promise<void> => new Promise((r) => setImmediate(r));

test('the forward session is opened with probePort set to the local port', async () => {
  const f = fake({ lines: OK });
  await launchRemoteChrome(base(f));
  assert.equal(f.calls[1]?.probePort, 50555);
  assert.equal(f.calls[0]?.probePort, undefined);
});

test('isDropped is false while both sessions are alive', async () => {
  const f = fake({ lines: OK });
  const h = await launchRemoteChrome(base(f));
  await tick();
  assert.equal(h.isDropped(), false);
});

for (const who of ['lock', 'forward']) {
  test(`isDropped becomes true when the ${who} session exits early`, async () => {
    const f = fake({ lines: OK });
    const h = await launchRemoteChrome(base(f));
    f.exit[who]?.();
    await tick();
    assert.equal(h.isDropped(), true);
  });
}

test('isDropped stays false after a normal close()', async () => {
  const f = fake({ lines: OK });
  const h = await launchRemoteChrome(base(f));
  await h.close();
  f.exit['lock']?.();
  f.exit['forward']?.();
  await tick();
  assert.equal(h.isDropped(), false);
});

test('isDropped stays false after cleanup()', async () => {
  const f = fake({ lines: OK });
  const h = await launchRemoteChrome(base(f));
  h.cleanup();
  f.exit['lock']?.();
  await tick();
  assert.equal(h.isDropped(), false);
});

test('--debug: Chrome always logs to stderr and the PC echoes the log tail before it removes the profile', () => {
  const on = innerScript('run-1', 18080, 600, true);
  assert.match(on, /--enable-logging=stderr/);
  assert.match(on, /tail -n 200 "\$P\/chrome\.log" \| sed 's\/\^\/TJ_LOG \/'/);
  assert.ok(on.indexOf('tj_log; rm -rf') > 0);
  const off = innerScript('run-1', 18080, 600);
  assert.ok(off.includes('enable-logging=stderr'), 'the GPU-start check needs the log');
  assert.ok(!off.includes('TJ_LOG'));
  assert.equal(off, innerScript('run-1', 18080, 600, false));
});

const ADDR = ['10', '1', '2', '3'].join('.');

test('--debug: TJ_LOG lines are redacted and saved to session.log on close', async () => {
  const dir = mkdtempSync(join(homedir(), '.scratch', 'tj-dbg-'));
  try {
    const lines = [
      ...OK,
      `TJ_LOG [1] connect to ${ADDR} failed`,
      'TJ_LOG ok /home/someone/x',
      'other',
    ];
    const f = fake({ lines });
    const h = await launchRemoteChrome({ ...base(f), debugDir: join(dir, 'debug') });
    await h.close();
    const log = readFileSync(join(dir, 'debug', 'session.log'), 'utf8');
    assert.ok(!log.includes(ADDR));
    assert.ok(!log.includes('someone'));
    assert.ok(!log.includes('TJ_LOG'));
    assert.ok(!log.includes('other'));
    assert.match(log, /connect to <addr> failed/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('without debugDir nothing is written and the script is unchanged', async () => {
  const f = fake({ lines: [...OK, 'TJ_LOG x'] });
  const h = await launchRemoteChrome(base(f));
  await h.close();
  assert.ok(!scriptOf(f.calls[0]!.args).includes('TJ_LOG'));
});

test('under local bash the teardown reaps a helper outside the process group before it reports TJ_EXIT', async () => {
  const r = rig(true);
  try {
    // A helper in its own session (like a Chrome GPU process) that carries the run folder in its argv.
    writeFileSync(
      join(r.home, 'bin', 'google-chrome'),
      `#!/bin/bash\nprintf '41234\\n/devtools\\n' > "$HOME/tj-qa/${r.runId}/profile/DevToolsActivePort"\n` +
        `echo 'InitializeSandbox() called with multiple threads in process gpu-process.'\n` +
        `perl -e 'use POSIX; POSIX::setsid(); exec @ARGV' sleep 301 "$HOME/tj-qa/${r.runId}/profile/helper" 9>&- >/dev/null 2>&1 &\necho $! > "$HOME/helper.pid"\nexec sleep 300\n`,
    );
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
    const hpid = Number(readFileSync(join(r.home, 'helper.pid'), 'utf8'));
    assert.ok(alive(hpid));
    child.stdin.end();
    await exited;
    assert.ok(out.includes('TJ_EXIT 0'), out);
    assert.ok(!alive(hpid), 'the helper outlived the teardown');
  } finally {
    r.done();
  }
});

test('the teardown reaps by run folder, then idles GPU_SETTLE_S before the lane lock is released', () => {
  const s = innerScript('r', 18080);
  const iTrap = s.indexOf('trap \'c=$?; [ -n "$HOLD"');
  const trap = s.slice(iTrap, s.indexOf('\n', iTrap));
  assert.ok(trap.indexOf('tj_stop "$HP"') < trap.indexOf('tj_reap'));
  assert.ok(trap.indexOf('tj_reap') < trap.indexOf('rm -rf "$P"'));
  assert.ok(s.includes('for p in $(pgrep -f -- "$P/"'));
  assert.ok(s.includes(`sleep ${GPU_SETTLE_S}`));
});

/** Runs the script under local bash with short retry timing; resolves with its stdout and stderr. */
function runRetry(
  r: ReturnType<typeof rig>,
  keepOpen: boolean,
): Promise<{ out: string; err: string }> {
  return new Promise((resolve) => {
    const child = spawn(
      'bash',
      ['-c', innerScript(r.runId, 18080, undefined, false, { startS: 2, waitS: 1 })],
      { env: r.env, stdio: ['pipe', 'pipe', 'pipe'] },
    );
    let out = '';
    let err = '';
    child.stdout.on('data', (d: Buffer) => {
      out += d.toString();
      if (keepOpen && out.includes('TJ_READY')) child.stdin.end();
    });
    child.stderr.on('data', (d: Buffer) => (err += d.toString()));
    child.once('exit', () => resolve({ out, err }));
  });
}
const starts = (r: ReturnType<typeof rig>): number =>
  existsSync(join(r.home, 'starts'))
    ? readFileSync(join(r.home, 'starts'), 'utf8').split('\n').filter(Boolean).length
    : 0;
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;

test('retry: a GPU process that never starts gives one more Chrome start after a wait, with a fresh profile', async () => {
  const r = rig(true, 'second');
  try {
    const { out } = await runRetry(r, true);
    assert.equal(count(out, GPU_RETRY_LINE), 1, out);
    assert.ok(out.includes('TJ_READY') && out.includes('TJ_EXIT 0'), out);
    assert.equal(starts(r), 2);
    assert.ok(!readFileSync(join(r.home, 'profile-at-start-2'), 'utf8').includes('stale-1'));
  } finally {
    r.done();
  }
});

test('retry: at most one retry, then it fails before TJ_READY', async () => {
  const r = rig(true, 'never');
  try {
    const { out, err } = await runRetry(r, false);
    assert.equal(count(out, GPU_RETRY_LINE), 1, out);
    assert.equal(starts(r), 2);
    assert.ok(!out.includes('TJ_READY'));
    assert.ok(err.includes('GPU process did not start'), err);
    assert.ok(out.includes('TJ_EXIT 1'), out);
    assert.ok(!existsSync(join(r.home, 'tj-qa', r.runId)));
  } finally {
    r.done();
  }
});

test('retry: no retry when the GPU process starts, or when the failure is another kind', async () => {
  const ok = rig(true, 'always');
  try {
    const { out } = await runRetry(ok, true);
    assert.ok(!out.includes(GPU_RETRY_LINE), out);
    assert.equal(starts(ok), 1);
    assert.ok(out.includes('TJ_READY'));
  } finally {
    ok.done();
  }
  const probe = rig(false, 'always'); // the http probe fails, the GPU process is fine
  try {
    const { out } = await runRetry(probe, false);
    assert.ok(!out.includes(GPU_RETRY_LINE), out);
    assert.equal(starts(probe), 1);
    assert.ok(out.includes('TJ_EXIT 1'));
  } finally {
    probe.done();
  }
});

test('retry: the wait sits inside the lane lock hold and the timing is range-checked', () => {
  const s = remoteScript('r', 18080);
  const iLock = s.indexOf('flock -w');
  const iRetry = s.indexOf(GPU_RETRY_LINE);
  const iWait = s.indexOf(`sleep ${GPU_RETRY_WAIT_S}`);
  assert.ok(iLock > 0 && iRetry > iLock && iWait > iRetry);
  assert.ok(iWait < s.indexOf('echo TJ_READY'));
  assert.ok(
    s.indexOf('trap \'c=$?; [ -n "$HOLD"') < iRetry,
    'the cleanup trap is set before the retry',
  );
  assert.throws(() => innerScript('r', 18080, undefined, false, { startS: 0, waitS: 1 }));
  assert.throws(() => innerScript('r', 18080, undefined, false, { startS: 2, waitS: -1 }));
});
