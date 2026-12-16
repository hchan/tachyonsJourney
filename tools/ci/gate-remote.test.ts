import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { parseArgs, runGateRemote, type GateRemoteDeps } from './gate-remote.ts';
import { MockTransport, type MockReply } from '../gpu/transport-mock.ts';
import type { Packer } from '../gpu/remote-gate.ts';

const FAKE_ALIAS = 'fake-box-alias';
const FAKE_DISTRO = 'FakeDistro';
const env = { TJ_GPU_HOST: FAKE_ALIAS, TJ_GPU_DISTRO: FAKE_DISTRO, TJ_GPU_MODE: 'direct' };
const pack: Packer = () => Promise.resolve({ data: Buffer.from('t'), paths: ['package.json'] });
const node22: MockReply = { stdout: 'TJ_NODE v22.18.0\n' };

interface Rig {
  deps: GateRemoteDeps;
  lines: string[];
  transports: MockTransport[];
  local: { n: number };
}
function rig(replies: MockReply[], load: number, over: Partial<GateRemoteDeps> = {}): Rig {
  const lines: string[] = [];
  const transports: MockTransport[] = [];
  const local = { n: 0 };
  const deps: GateRemoteDeps = {
    env,
    cwd: process.cwd(),
    out: (l) => lines.push(l),
    load: () => load,
    pack,
    runId: 'k1',
    makeTransport: () => {
      const t = new MockTransport(replies);
      transports.push(t);
      return t;
    },
    runLocal: () => {
      local.n++;
      return Promise.resolve(7);
    },
    ...over,
  };
  return { deps, lines, transports, local };
}

describe('parseArgs', () => {
  it('defaults to auto and rejects unknown flags', () => {
    assert.deepEqual(parseArgs([]), { mode: 'auto', setupNode: false, dryRun: false });
    assert.equal(parseArgs(['--pc', '--setup-node'])?.setupNode, true);
    assert.equal(parseArgs(['--bogus']), null);
  });
});

describe('gate-remote', () => {
  it('auto with low load runs locally and opens no transport', async () => {
    const r = rig([], 3);
    assert.equal(await runGateRemote([], r.deps), 7);
    assert.equal(r.transports.length, 0);
    assert.ok(r.lines.some((l) => l.includes('locally')));
  });
  it('auto with high load uses the PC and returns the gate exit code', async () => {
    const r = rig([node22, { stdout: 'TJ_LOCKED\nTJ_GATE_EXIT 0\n' }], 25);
    assert.equal(await runGateRemote([], r.deps), 0);
    assert.equal(r.local.n, 0);
    const bad = rig([node22, { stdout: 'TJ_LOCKED\nTJ_GATE_EXIT 3\n' }], 25);
    assert.equal(await runGateRemote([], bad.deps), 3);
    assert.equal(bad.local.n, 0);
  });
  const cases: [string, MockReply[], number][] = [
    ['unreachable', [{ kind: 'ssh255' }], 94],
    ['busy 75', [node22, { code: 75 }], 75],
    ['busy 77', [node22, { code: 77 }], 77],
    ['quiet hours', [node22, { code: 76 }], 76],
  ];
  for (const [name, replies, code] of cases) {
    it(`auto falls back to local when the PC is ${name}, with one reason line`, async () => {
      const r = rig(replies, 25);
      assert.equal(await runGateRemote([], r.deps), 7);
      assert.equal(r.local.n, 1);
      assert.equal(r.lines.filter((l) => l.includes('falling back')).length, 1);
      assert.ok(r.lines.some((l) => l.includes(`exit ${code}`)));
    });
    it(`--pc does not fall back when the PC is ${name}`, async () => {
      const r = rig(replies, 1);
      assert.equal(await runGateRemote(['--pc'], r.deps), code);
      assert.equal(r.local.n, 0);
    });
  }
  it('--local never touches the PC', async () => {
    const r = rig([], 99);
    assert.equal(await runGateRemote(['--local'], r.deps), 7);
    assert.equal(r.transports.length, 0);
  });
  it('--dry-run opens no transport and reads no config', async () => {
    const r = rig([], 25, { env: {}, cwd: '/nonexistent-dir-for-test' });
    assert.equal(await runGateRemote(['--dry-run'], r.deps), 0);
    assert.equal(r.transports.length, 0);
    assert.equal(r.local.n, 0);
    assert.ok(r.lines.some((l) => l.includes('on the PC')));
  });
  it('redacts the alias and distro from all output', async () => {
    const r = rig(
      [node22, { stdout: `${FAKE_ALIAS} ${FAKE_DISTRO}\nTJ_GATE_EXIT 3\n`, stderr: FAKE_ALIAS }],
      25,
    );
    await runGateRemote(['--pc'], r.deps);
    const all = r.lines.join('\n');
    assert.ok(!all.includes(FAKE_ALIAS) && !all.includes(FAKE_DISTRO));
  });
  it('usage error returns 2', async () => {
    const r = rig([], 1);
    assert.equal(await runGateRemote(['--nope'], r.deps), 2);
  });
});

describe('gate-remote launched through a symlink (T-1380)', () => {
  it('still runs and prints usage', () => {
    const base = join(homedir(), '.scratch');
    mkdirSync(base, { recursive: true });
    const dir = mkdtempSync(join(base, 'gate-remote-link-'));
    try {
      const link = join(dir, 'gate-remote.ts');
      symlinkSync(join(import.meta.dirname, 'gate-remote.ts'), link);
      const r = spawnSync(process.execPath, [link, '--nope'], {
        encoding: 'utf8',
        env: { PATH: process.env['PATH'] ?? '' },
      });
      assert.equal(r.status, 2);
      assert.match(r.stdout, /usage/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
