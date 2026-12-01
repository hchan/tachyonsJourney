import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { describe, it } from 'node:test';
import { TransportError } from '../gpu/transport.ts';
import { SSH_OPTS, type SpawnFn } from '../gpu/transport-ssh.ts';
import { openSession, sessionArgs } from '../gpu/tunnel.ts';

const cfg = { alias: 'gpu-host-alias', distro: 'Ubuntu-test' };

class FakeChild extends EventEmitter {
  stdout = new PassThrough();
  stderr = new PassThrough();
  stdin = new PassThrough();
  signals: string[] = [];
  kill(sig: string): boolean {
    this.signals.push(sig);
    return true;
  }
}
const spawnOf = (c: FakeChild, calls: unknown[][] = []): SpawnFn =>
  ((...a: unknown[]) => {
    calls.push(a);
    return c;
  }) as unknown as SpawnFn;
const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 5));

describe('sessionArgs', () => {
  it('orders options, forwards, alias and -N', () => {
    const a = sessionArgs(cfg, { forwards: [[9222, 9223]] });
    assert.deepEqual(a, [
      ...SSH_OPTS,
      '-o',
      'ExitOnForwardFailure=yes',
      '-L',
      '127.0.0.1:9222:127.0.0.1:9223',
      cfg.alias,
      '-N',
    ]);
  });
  it('sends the WSL command instead of -N when argv is given', () => {
    const a = sessionArgs(cfg, { argv: ['true'] });
    assert.ok(!a.includes('-N'));
    assert.equal(a[a.length - 2], cfg.alias);
    assert.ok((a[a.length - 1] as string).startsWith('wsl -d Ubuntu-test'));
  });
});

describe('openSession with a fake child', () => {
  it('resolves ready on the marker line and keeps lines', async () => {
    const c = new FakeChild();
    const s = openSession(spawnOf(c), ['x'], { marker: 'READY', timeoutMs: 1000 });
    c.stdout.write('hello\nREA');
    c.stdout.write('DY now\n');
    await s.ready;
    assert.deepEqual(s.lines, ['hello', 'READY now']);
    s.close();
  });
  it('resolves after spawn when there is no marker', async () => {
    const c = new FakeChild();
    const s = openSession(spawnOf(c), ['x'], { timeoutMs: 1000 });
    c.emit('spawn');
    await s.ready;
    s.close();
  });
  it('rejects UNREACHABLE on early exit 255', async () => {
    const c = new FakeChild();
    const s = openSession(spawnOf(c), ['x'], { marker: 'READY', timeoutMs: 1000 });
    c.stderr.write('kex_exchange_identification: read: Connection reset by peer');
    await tick();
    c.emit('close', 255);
    await assert.rejects(
      s.ready,
      (e: unknown) => e instanceof TransportError && e.code === 'UNREACHABLE',
    );
  });
  it('rejects TIMEOUT when the marker never comes', async () => {
    const c = new FakeChild();
    const s = openSession(spawnOf(c), ['x'], { marker: 'READY', timeoutMs: 10 });
    await assert.rejects(
      s.ready,
      (e: unknown) => e instanceof TransportError && e.code === 'TIMEOUT',
    );
  });
  it('close ends stdin first and sends no signal when the child exits in time', async () => {
    const c = new FakeChild();
    const s = openSession(spawnOf(c), ['x'], { timeoutMs: 1000, readyAfterMs: 0, graceMs: 200 });
    c.emit('spawn');
    await s.ready;
    let ended = false;
    c.stdin.on('finish', () => (ended = true));
    const closing = s.close();
    await tick();
    assert.ok(ended);
    assert.deepEqual(c.signals, []);
    c.emit('close', 0);
    await closing;
    assert.deepEqual(c.signals, []);
  });
  it('close sends SIGTERM after graceMs, then SIGKILL, to its own child only', async () => {
    const a = new FakeChild();
    const b = new FakeChild();
    const s = openSession(spawnOf(a), ['x'], {
      timeoutMs: 1000,
      readyAfterMs: 0,
      graceMs: 20,
      killMs: 20,
    });
    openSession(spawnOf(b), ['x'], { timeoutMs: 1000 });
    a.emit('spawn');
    await s.ready;
    const closing = s.close();
    assert.deepEqual(a.signals, []);
    await closing;
    assert.deepEqual(a.signals, ['SIGTERM', 'SIGKILL']);
    assert.deepEqual(b.signals, []);
    b.emit('close', 0);
  });
  it('closeNow signals at once', async () => {
    const c = new FakeChild();
    const s = openSession(spawnOf(c), ['x'], { timeoutMs: 1000, readyAfterMs: 0 });
    c.emit('spawn');
    await s.ready;
    s.closeNow();
    assert.deepEqual(c.signals, ['SIGTERM']);
  });
  it('an exit within the settle window rejects ready', async () => {
    const c = new FakeChild();
    const s = openSession(spawnOf(c), ['x'], { timeoutMs: 1000, readyAfterMs: 100 });
    c.emit('spawn');
    c.emit('close', 255);
    await assert.rejects(s.ready, (e: unknown) => e instanceof TransportError);
  });
  it('exited resolves on a later exit', async () => {
    const c = new FakeChild();
    const s = openSession(spawnOf(c), ['x'], { timeoutMs: 1000, readyAfterMs: 0 });
    c.emit('spawn');
    await s.ready;
    c.emit('close', 3);
    assert.deepEqual(await s.exited, { code: 3, reason: 'exit' });
  });
  describe('probePort readiness', () => {
    const probeOpts = { timeoutMs: 1000, probePort: 9222, probeEveryMs: 5, readyAfterMs: 0 };
    it('ready waits for the probe to succeed', async () => {
      const c = new FakeChild();
      let calls = 0;
      const s = openSession(spawnOf(c), ['x'], {
        ...probeOpts,
        probe: async (p) => {
          assert.equal(p, 9222);
          return ++calls >= 3;
        },
      });
      c.emit('spawn');
      await tick();
      assert.ok(calls >= 1);
      await s.ready;
      assert.equal(calls, 3);
      s.closeNow();
    });
    it('an exit before the probe succeeds rejects', async () => {
      const c = new FakeChild();
      const s = openSession(spawnOf(c), ['x'], { ...probeOpts, probe: async () => false });
      c.emit('spawn');
      await tick();
      c.emit('close', 255);
      await assert.rejects(s.ready, (e: unknown) => e instanceof TransportError);
    });
    it('a timeout rejects', async () => {
      const c = new FakeChild();
      const s = openSession(spawnOf(c), ['x'], {
        ...probeOpts,
        timeoutMs: 30,
        probe: async () => false,
      });
      c.emit('spawn');
      await assert.rejects(
        s.ready,
        (e: unknown) => e instanceof TransportError && e.code === 'TIMEOUT',
      );
    });
    it('without probePort the settle window still applies and no probe runs', async () => {
      const c = new FakeChild();
      let calls = 0;
      const s = openSession(spawnOf(c), ['x'], {
        timeoutMs: 1000,
        readyAfterMs: 10,
        probe: async () => (calls++, false),
      });
      c.emit('spawn');
      await s.ready;
      assert.equal(calls, 0);
      s.closeNow();
    });
  });
});
