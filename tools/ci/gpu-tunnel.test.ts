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
  it('close ends stdin and signals only its own child', async () => {
    const a = new FakeChild();
    const b = new FakeChild();
    const s = openSession(spawnOf(a), ['x'], { timeoutMs: 1000 });
    openSession(spawnOf(b), ['x'], { timeoutMs: 1000 }).close();
    a.emit('spawn');
    await s.ready;
    let ended = false;
    a.stdin.on('finish', () => (ended = true));
    s.close();
    await tick();
    assert.deepEqual(a.signals, ['SIGTERM']);
    assert.deepEqual(b.signals, ['SIGTERM']);
    assert.ok(ended);
  });
});
