import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { describe, it } from 'node:test';
import { redact, safeMessage } from '../gpu/redact.ts';
import { classifyExit, ping, TransportError } from '../gpu/transport.ts';
import { MockTransport } from '../gpu/transport-mock.ts';
import { SshTransport, makeSpawnRunner, sshArgs, type Runner } from '../gpu/transport-ssh.ts';

const cfg = { alias: 'gpu-alias.example.test', distro: 'Ubuntu-test' };
const enc = (s: string): Uint8Array => Buffer.from(s);

async function code(p: Promise<unknown>): Promise<string> {
  try {
    await p;
  } catch (e) {
    assert.ok(e instanceof TransportError);
    return e.code;
  }
  return 'none';
}

describe('classifyExit', () => {
  it('splits 255 into AUTH and UNREACHABLE, flags timeouts, passes others', () => {
    assert.equal(classifyExit(255, 'ssh: Permission denied (publickey).'), 'AUTH');
    assert.equal(classifyExit(255, 'connect: Connection timed out'), 'UNREACHABLE');
    assert.equal(classifyExit(0, '', true), 'TIMEOUT');
    assert.equal(classifyExit(1, 'Permission denied'), undefined);
  });
});

describe('sshArgs', () => {
  it('sets BatchMode and IdentitiesOnly, passes only the alias', () => {
    const a = sshArgs(cfg, ['true']);
    assert.ok(a.includes('BatchMode=yes') && a.includes('IdentitiesOnly=yes'));
    assert.equal(a[a.length - 2], cfg.alias);
    assert.ok(!(a[a.length - 1] as string).includes('\n'));
    assert.throws(() => sshArgs({ ...cfg, alias: '-oProxyCommand=x' }, ['true']));
  });
});

describe('SshTransport with a fake runner (no ssh is spawned)', () => {
  const fake =
    (
      r: { code: number; stdout?: Uint8Array; stderr?: string; timedOut?: boolean },
      seen: string[][] = [],
    ): Runner =>
    (args) => {
      seen.push([...args]);
      return Promise.resolve({
        code: r.code,
        stdout: r.stdout ?? enc(''),
        stderr: enc(r.stderr ?? ''),
        timedOut: r.timedOut ?? false,
      });
    };
  it('classifies 255, auth failure and timeout', async () => {
    assert.equal(
      await code(
        new SshTransport(cfg, fake({ code: 255, stderr: 'connection refused' })).exec(['true']),
      ),
      'UNREACHABLE',
    );
    assert.equal(
      await code(
        new SshTransport(cfg, fake({ code: 255, stderr: 'Permission denied (publickey)' })).exec([
          'true',
        ]),
      ),
      'AUTH',
    );
    assert.equal(
      await code(new SshTransport(cfg, fake({ code: 255, timedOut: true })).exec(['true'])),
      'TIMEOUT',
    );
  });
  it('put creates the parent directory first, argv-only, and refuses ".." paths', async () => {
    const seen: string[][] = [];
    const t = new SshTransport(cfg, fake({ code: 0 }, seen));
    await t.put('tj-art/job-1/in/sub/a.txt', enc('data'));
    const line = (seen[0] as string[]).at(-1) as string;
    const b64 = /echo ([A-Za-z0-9+/=]+) \|/.exec(line)?.[1] as string;
    const script = Buffer.from(b64, 'base64').toString('utf8');
    assert.match(script, /mkdir -p -- "\$\(dirname -- "\$1"\)" && cat > "\$1"/);
    assert.ok(script.includes(`'tj-art/job-1/in/sub/a.txt'`));
    await assert.rejects(t.put('a/../x', enc('d')), /escapes/);
  });
  it('returns a remote failure as a result and decodes UTF-16 output', async () => {
    const out = Buffer.from('ok', 'utf16le');
    const r = await new SshTransport(cfg, fake({ code: 3, stdout: out })).exec(['false']);
    assert.deepEqual([r.code, r.stdout], [3, 'ok']);
  });
});

describe('MockTransport', () => {
  it('records calls and keeps a file store', async () => {
    const m = new MockTransport([{ stdout: 'hi' }]);
    assert.equal((await m.exec(['echo', 'hi'])).stdout, 'hi');
    await m.put('/job/a.txt', enc('data'));
    assert.equal(Buffer.from(await m.get('/job/a.txt')).toString(), 'data');
    assert.deepEqual(
      m.calls.map((c) => c.op),
      ['exec', 'put', 'get'],
    );
  });
  it('put records the parent directories like mkdir -p', async () => {
    const m = new MockTransport();
    await m.put('tj-art/job-1/in/a.txt', enc('d'));
    assert.deepEqual([...m.dirs], ['tj-art', 'tj-art/job-1', 'tj-art/job-1/in']);
  });
  it('simulates timeout, 255 and UTF-16 output', async () => {
    assert.equal(await code(new MockTransport([{ kind: 'timeout' }]).exec(['x'])), 'TIMEOUT');
    assert.equal(await code(new MockTransport([{ kind: 'ssh255' }]).exec(['x'])), 'UNREACHABLE');
    assert.equal(
      await code(new MockTransport([{ kind: 'ssh255', stderr: 'Permission denied' }]).exec(['x'])),
      'AUTH',
    );
    for (const utf16 of [true, 'bom'] as const)
      assert.equal(
        (await new MockTransport([{ stdout: 'wörld', utf16 }]).exec(['x'])).stdout,
        'wörld',
      );
  });
  it('ping is false on unreachable, true on success', async () => {
    assert.equal(await ping(new MockTransport([{ kind: 'ssh255' }])), false);
    assert.equal(await ping(new MockTransport()), true);
  });
  it('error messages stay free of config values', () => {
    const e = new TransportError('UNREACHABLE', `cannot reach ${cfg.alias}`);
    assert.ok(!safeMessage(e, [cfg.alias]).includes(cfg.alias));
    assert.ok(!redact(`x ${cfg.alias}`, [cfg.alias]).includes(cfg.alias));
  });
});

describe('spawnRunner stdin errors', () => {
  it('turns an early-closed stdin into a TransportError, not an uncaught EPIPE', async () => {
    const fakeSpawn = (() => {
      const child = new EventEmitter() as EventEmitter & Record<string, unknown>;
      const stdin = new PassThrough();
      stdin.end = ((): PassThrough => {
        queueMicrotask(() => stdin.emit('error', new Error('write EPIPE')));
        return stdin;
      }) as PassThrough['end'];
      child.stdin = stdin;
      child.stdout = new PassThrough();
      child.stderr = new PassThrough();
      child.kill = () => true;
      return child;
    }) as unknown as Parameters<typeof makeSpawnRunner>[0];
    const t = new SshTransport(cfg, makeSpawnRunner(fakeSpawn));
    assert.equal(await code(t.put('/x', enc('data'))), 'UNREACHABLE');
  });
});

describe('SshTransport retries kex resets (fake runner and sleep)', () => {
  const reset = 'kex_exchange_identification: read: Connection reset by peer';
  const seq = (
    results: { code: number; stderr?: string }[],
  ): { run: Runner; calls: () => number } => {
    let n = 0;
    return {
      calls: () => n,
      run: () => {
        const r = results[Math.min(n++, results.length - 1)] as { code: number; stderr?: string };
        return Promise.resolve({
          code: r.code,
          stdout: enc('ok'),
          stderr: enc(r.stderr ?? ''),
          timedOut: false,
        });
      },
    };
  };
  it('two resets then success makes 3 calls with 1 s then 2 s waits', async () => {
    const s = seq([{ code: 255, stderr: reset }, { code: 255, stderr: reset }, { code: 0 }]);
    const waits: number[] = [];
    const t = new SshTransport(cfg, s.run, 1000, (ms) => {
      waits.push(ms);
      return Promise.resolve();
    });
    assert.equal((await t.exec(['true'])).code, 0);
    assert.equal(s.calls(), 3);
    assert.deepEqual(waits, [1000, 2000]);
  });
  it('gives up after 3 retries', async () => {
    const s = seq([{ code: 255, stderr: reset }]);
    const waits: number[] = [];
    const t = new SshTransport(cfg, s.run, 1000, (ms) => {
      waits.push(ms);
      return Promise.resolve();
    });
    assert.equal(await code(t.exec(['true'])), 'UNREACHABLE');
    assert.equal(s.calls(), 4);
    assert.deepEqual(waits, [1000, 2000, 4000]);
  });
  it('does not retry an auth failure', async () => {
    const s = seq([{ code: 255, stderr: 'Permission denied (publickey).' }]);
    const t = new SshTransport(cfg, s.run, 1000, () => Promise.resolve());
    assert.equal(await code(t.get('/x')), 'AUTH');
    assert.equal(s.calls(), 1);
  });
});
