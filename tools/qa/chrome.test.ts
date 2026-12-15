import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { spawn } from 'node:child_process';
import { launchChrome, resolveChromePath } from './chrome.ts';

class FakeChild extends EventEmitter {
  pid = 4242;
  exitCode: number | null = null;
  stderr = new EventEmitter();
  signals: string[] = [];
  kill(sig: string): boolean {
    this.signals.push(sig);
    this.exitCode = 0;
    this.emit('exit', 0, sig);
    return true;
  }
}

function setup(writePort = true) {
  const base = join(homedir(), '.scratch');
  mkdirSync(base, { recursive: true });
  const outDir = mkdtempSync(join(base, 'chrome-test-'));
  const child = new FakeChild();
  const calls: { cmd: string; args: string[] }[] = [];
  const spawnFn = ((cmd: string, args: string[]) => {
    calls.push({ cmd, args });
    if (writePort)
      writeFileSync(
        join(outDir, `profile-${process.pid}`, 'DevToolsActivePort'),
        '9333\n/devtools/browser/x\n',
      );
    return child;
  }) as unknown as typeof spawn;
  return { outDir, child, calls, spawnFn };
}

test('resolveChromePath prefers flag, then env', () => {
  assert.equal(resolveChromePath('/a', { CHROME_PATH: '/b' }), '/a');
  assert.equal(resolveChromePath(undefined, { CHROME_PATH: '/b' }), '/b');
});

test('launch returns the fake pid and port, close kills only the child and removes the profile', async () => {
  const { outDir, child, calls, spawnFn } = setup();
  const realKill = process.kill;
  const stray: unknown[] = [];
  process.kill = ((...a: unknown[]) => (stray.push(a), true)) as typeof process.kill;
  try {
    const h = await launchChrome({ chromePath: '/fake/chrome', outDir, spawnFn });
    assert.equal(calls[0]?.cmd, '/fake/chrome');
    assert.equal(h.pid, 4242);
    assert.equal(h.port, 9333);
    assert.ok(existsSync(h.profile));
    await h.close();
    assert.deepEqual(child.signals, ['SIGTERM']);
    assert.equal(existsSync(h.profile), false);
    await h.close();
    h.cleanup();
    assert.deepEqual(child.signals, ['SIGTERM']);
    assert.deepEqual(stray, []);
  } finally {
    process.kill = realKill;
    rmSync(outDir, { recursive: true, force: true });
  }
});

test('cleanup (exit handler path) kills the child once and writes the stderr log', async () => {
  const { outDir, child, spawnFn } = setup();
  try {
    const h = await launchChrome({ chromePath: 'x', outDir, spawnFn });
    child.stderr.emit('data', Buffer.from('boom'));
    h.cleanup();
    h.cleanup();
    assert.deepEqual(child.signals, ['SIGTERM']);
    assert.equal(readFileSync(join(outDir, 'chrome-stderr.log'), 'utf8'), 'boom');
    assert.equal(existsSync(h.profile), false);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test('a crash before the port file rejects and cleans up without killing the dead child', async () => {
  const { outDir, child, spawnFn } = setup(false);
  try {
    child.exitCode = 1;
    await assert.rejects(launchChrome({ chromePath: 'x', outDir, spawnFn }), /DevToolsActivePort/);
    assert.deepEqual(child.signals, []);
    assert.equal(existsSync(join(outDir, `profile-${process.pid}`)), false);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test('a timeout kills the child and rejects', async () => {
  const { outDir, child, spawnFn } = setup(false);
  try {
    await assert.rejects(
      launchChrome({ chromePath: 'x', outDir, spawnFn, timeoutMs: 150 }),
      /DevToolsActivePort/,
    );
    assert.deepEqual(child.signals, ['SIGTERM']);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test('close after the child already exited does not signal it', async () => {
  const { outDir, child, spawnFn } = setup();
  try {
    const h = await launchChrome({ chromePath: 'x', outDir, spawnFn });
    child.exitCode = 0;
    child.emit('exit', 0, null);
    await h.close();
    assert.deepEqual(child.signals, []);
    assert.equal(existsSync(h.profile), false);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test('a spawn error (ENOENT) rejects with a clear message', async () => {
  const { outDir, child } = setup(false);
  const spawnFn = (() => {
    setImmediate(() => child.emit('error', new Error('spawn /nope ENOENT')));
    return child;
  }) as unknown as typeof spawn;
  try {
    await assert.rejects(
      launchChrome({ chromePath: '/nope', outDir, spawnFn, timeoutMs: 5000 }),
      /Could not start Chrome at "\/nope".*ENOENT/,
    );
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test('a child killed by a signal rejects well before the timeout', async () => {
  const { outDir, child } = setup(false);
  const spawnFn = (() => {
    setImmediate(() => {
      Object.assign(child, { signalCode: 'SIGSEGV' });
      child.emit('exit', null, 'SIGSEGV');
    });
    return child;
  }) as unknown as typeof spawn;
  const t0 = Date.now();
  try {
    await assert.rejects(
      launchChrome({ chromePath: 'x', outDir, spawnFn, timeoutMs: 20_000 }),
      /SIGSEGV/,
    );
    assert.ok(Date.now() - t0 < 3000);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test('a kill() error event with a pid does not cancel the SIGKILL fallback', async () => {
  const { outDir, child, spawnFn } = setup();
  const killed: string[] = [];
  child.kill = (sig: string): boolean => {
    killed.push(sig);
    if (sig === 'SIGTERM') {
      child.emit('error', new Error('kill failed'));
      return false;
    }
    child.exitCode = null;
    Object.assign(child, { signalCode: 'SIGKILL' });
    child.emit('exit', null, 'SIGKILL');
    return true;
  };
  const realSetTimeout = globalThis.setTimeout;
  globalThis.setTimeout = ((fn: () => void, ms?: number) =>
    realSetTimeout(fn, ms === 5000 ? 20 : ms)) as typeof setTimeout;
  try {
    const h = await launchChrome({ chromePath: 'x', outDir, spawnFn });
    await h.close();
    assert.deepEqual(killed, ['SIGTERM', 'SIGKILL']);
  } finally {
    globalThis.setTimeout = realSetTimeout;
    rmSync(outDir, { recursive: true, force: true });
  }
});

test('cleanup does not signal a child already ended by a signal', async () => {
  const { outDir, child, spawnFn } = setup();
  try {
    const h = await launchChrome({ chromePath: 'x', outDir, spawnFn });
    Object.assign(child, { signalCode: 'SIGSEGV' });
    h.cleanup();
    assert.deepEqual(child.signals, []);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});
