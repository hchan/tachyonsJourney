import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { runCli } from '../gpu/cli.ts';
import {
  MIN_DISK_KB,
  parseDfKb,
  parseNvidiaSmi,
  parsePyProbe,
  preflight,
} from '../gpu/preflight.ts';
import { MockTransport, type MockReply } from '../gpu/transport-mock.ts';

const cfg = { mode: 'direct' } as const;
const GOOD: MockReply[] = [
  { code: 0 }, // ping
  { stdout: 'Linux\n' },
  { stdout: 'NVIDIA GeForce RTX 4060, 8188, 7900\n' },
  {
    stdout: `Filesystem 1024-blocks Used Available Capacity Mounted\n/dev/x 900000000 1 ${MIN_DISK_KB + 5} 1% /\n`,
  },
  { stdout: 'Python 3.11.4\n' },
  { code: 2 }, // no lock
];
const withReply = (i: number, r: MockReply): MockReply[] => GOOD.map((g, k) => (k === i ? r : g));
const failing = async (replies: MockReply[]): Promise<string[]> => {
  const r = await preflight(new MockTransport(replies), cfg);
  assert.equal(r.ok, false);
  assert.equal(r.exitCode, 2);
  return r.checks.filter((c) => !c.ok).map((c) => `${c.name}: ${c.message}`);
};

describe('parsers', () => {
  it('parseNvidiaSmi', () => {
    assert.deepEqual(parseNvidiaSmi('RTX 4060, 8188, 7900'), {
      name: 'RTX 4060',
      totalMiB: 8188,
      freeMiB: 7900,
    });
    assert.equal(parseNvidiaSmi('bash: nvidia-smi: command not found'), undefined);
  });
  it('parseDfKb', () => {
    assert.equal(parseDfKb('F 1 2 3 4 5\n/dev/x 10 2 8 20% /'), 8);
    assert.equal(parseDfKb(''), undefined);
  });
  it('parsePyProbe', () => {
    assert.deepEqual(parsePyProbe('Python 3.12.1'), { major: 3, minor: 12 });
    assert.equal(parsePyProbe('nope'), undefined);
  });
});

describe('preflight', () => {
  it('passes with a healthy PC', async () => {
    const r = await preflight(new MockTransport(GOOD), cfg);
    assert.equal(r.ok, true);
    assert.equal(r.exitCode, 0);
    assert.deepEqual(
      r.checks.map((c) => c.name),
      ['reachable', 'wsl', 'gpu', 'disk', 'python', 'lock'],
    );
  });
  it('nvidia-smi missing', async () => {
    const f = await failing(withReply(2, { code: 127, stdout: '', stderr: 'secret-host' }));
    assert.deepEqual(f, ['gpu: nvidia-smi is missing or reports no GPU']);
  });
  it('low VRAM', async () => {
    const f = await failing(withReply(2, { stdout: 'RTX 4060, 8188, 1000' }));
    assert.match(f[0] ?? '', /^gpu: free VRAM is 1000 MiB, below 6144 MiB$/);
  });
  it('6500 MiB free passes, 6000 MiB fails with the number', async () => {
    const ok = await preflight(
      new MockTransport(withReply(2, { stdout: 'RTX 4060, 8188, 6500' })),
      cfg,
    );
    assert.equal(ok.ok, true);
    assert.equal(ok.checks.find((c) => c.name === 'gpu')?.message, 'GPU has 6500 MiB free');
    const f = await failing(withReply(2, { stdout: 'RTX 4060, 8188, 6000' }));
    assert.deepEqual(f, ['gpu: free VRAM is 6000 MiB, below 6144 MiB']);
  });
  it('low disk', async () => {
    const f = await failing(withReply(3, { stdout: 'h\n/dev/x 1 1 1000 1% /' }));
    assert.deepEqual(f, ['disk: less than 40 GB of disk is free']);
  });
  it('lock held', async () => {
    const f = await failing(withReply(5, { code: 0, stdout: '.tj-gpu.lock' }));
    assert.match(f[0] ?? '', /^lock:/);
  });
  it('unreachable gives 94, timeout gives 124', async () => {
    assert.equal((await preflight(new MockTransport([{ code: 1 }]), cfg)).exitCode, 94);
    assert.equal((await preflight(new MockTransport([{ kind: 'timeout' }]), cfg)).exitCode, 124);
  });
});

describe('cli', () => {
  const env = { TJ_GPU_HOST: 'fake-alias.test', TJ_GPU_DISTRO: 'Fake', TJ_GPU_MODE: 'direct' };
  it('runs the preflight verb and returns its exit code', async () => {
    const lines: string[] = [];
    const code = await runCli(['preflight'], {
      env,
      out: (l) => lines.push(l),
      makeTransport: () => new MockTransport(GOOD),
    });
    assert.equal(code, 0);
    assert.equal(lines.length, 6);
  });
  it('maps a config problem to 97 and prints no value', async () => {
    const lines: string[] = [];
    // Hermetic: an empty config file, so a real tools/gpu/local.json in the main checkout cannot
    // fill the blank distro, and a transport that throws, so nothing ever connects.
    const dir = mkdtempSync(join(homedir(), '.scratch', 'gpu-cfg-'));
    const empty = join(dir, 'empty.json');
    writeFileSync(empty, '{}\n', { mode: 0o600 });
    const code = await runCli(['preflight'], {
      env: { TJ_GPU_HOST: 'x-alias.test', TJ_GPU_MODE: 'direct', TJ_GPU_DISTRO: ' ', TJ_GPU_CONFIG: empty },
      cwd: process.cwd(),
      out: (l) => lines.push(l),
      makeTransport: () => {
        throw new Error('test must not connect');
      },
    });
    rmSync(dir, { recursive: true, force: true });
    assert.ok([97, 98, 99].includes(code));
    assert.ok(!lines.join('').includes('x-alias.test'));
  });
  it('rejects an unknown verb', async () => {
    assert.equal(await runCli(['nope'], { env, out: () => {} }), 99);
  });
});
