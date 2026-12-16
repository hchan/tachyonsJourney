import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  EXIT_NODE_OLD,
  gateScript,
  GATE_LOCK,
  GATE_MEM_FLOOR_KB,
  GATE_TAR_EXCLUDES,
  isExcludedPath,
  NODE_VERSION,
  nodeCheckScript,
  nodeInstallScript,
  nodeMeetsMin,
  parseGateExit,
  parseNodeVersion,
  runRemoteGate,
  type Packer,
} from '../gpu/remote-gate.ts';
import { MockTransport, type MockReply } from '../gpu/transport-mock.ts';

const FAKE_HOST = 'fake-box.example.test';
const FAKE_USER = 'fakeuser';
const FAKE_ADDR = ['10', '1', '2', '3'].join('.');
const pack: Packer = () =>
  Promise.resolve({ data: Buffer.from('tar-bytes'), paths: ['package.json', 'src/a.ts'] });
const scripts = (t: MockTransport): string[] =>
  t.calls.flatMap((c) => (c.op === 'exec' ? [c.argv[2] ?? ''] : []));
const node22: MockReply = { stdout: 'TJ_NODE v22.18.0\n' };
const node18: MockReply = { stdout: 'TJ_NODE v18.19.0\n' };

describe('node minimum 22.18', () => {
  it('parseNodeVersion returns major and minor', () => {
    assert.deepEqual(parseNodeVersion('TJ_NODE v22.18.0\n'), { major: 22, minor: 18 });
    assert.equal(parseNodeVersion('TJ_NODE \n'), null);
  });
  it('parseNodeVersion and nodeMeetsMin edge cases', () => {
    for (const bad of ['nope', '', 'TJ_NODE v24\n', 'TJ_NODE v24.0.0-pre\n'])
      assert.equal(parseNodeVersion(bad), null, bad);
    assert.equal(nodeMeetsMin(parseNodeVersion('TJ_NODE v24.0.0-pre\n')), false);
    assert.equal(nodeMeetsMin(parseNodeVersion('nope')), false);
    assert.equal(nodeMeetsMin(parseNodeVersion('TJ_NODE v24\n')), false);
    assert.equal(nodeMeetsMin(parseNodeVersion('TJ_NODE v24.1.0\n')), true);
    assert.equal(nodeMeetsMin(parseNodeVersion('TJ_NODE v20.19.0\n')), false);
  });
  it('22.4 is too old without setup (exit 78), 22.18 and 23.0 pass', async () => {
    const old = await runRemoteGate(new MockTransport([{ stdout: 'TJ_NODE v22.4.0\n' }]), {
      key: 'k',
      pack,
    });
    assert.equal(old.status, 'node-old');
    assert.equal(old.code, EXIT_NODE_OLD);
    assert.ok(old.message.includes('22.18'));
    assert.ok(old.message.includes('found 22.4'), old.message);
    for (const v of ['22.18.0', '22.23.5', '23.0.0']) {
      const r = await runRemoteGate(
        new MockTransport([
          { stdout: `TJ_NODE v${v}\n` },
          { stdout: 'TJ_LOCKED\nTJ_GATE_EXIT 0\n' },
        ]),
        { key: 'k', pack },
      );
      assert.equal(r.status, 'passed', v);
    }
  });
  it('22.4 with setupNode runs the install', async () => {
    const t = new MockTransport([
      { stdout: 'TJ_NODE v22.4.0\n' },
      { stdout: 'TJ_NODE_INSTALLED\n' },
      { stdout: 'TJ_NODE v22.23.5\n' },
      { stdout: 'TJ_LOCKED\nTJ_GATE_EXIT 0\n' },
    ]);
    const r = await runRemoteGate(t, { key: 'k', pack, setupNode: true });
    assert.equal(r.status, 'passed');
    assert.ok(scripts(t)[1]?.includes('TJ_NODE_INSTALLED'));
  });
});

describe('script builders', () => {
  it('gate lock, memory floor and quiet-hours/lock wiring', async () => {
    assert.equal(GATE_LOCK, '$HOME/.tj-cpu-gate.lock');
    assert.equal(GATE_MEM_FLOOR_KB, 4194304);
    const t = new MockTransport([node22, { stdout: 'TJ_LOCKED\nTJ_GATE_EXIT 0\n' }]);
    await runRemoteGate(t, { key: 'k1', pack });
    const s = scripts(t)[1] ?? '';
    assert.ok(s.includes('exec 9>"$HOME/.tj-cpu-gate.lock"'));
    assert.ok(!s.includes('tj-gpu-lane') && !s.includes('nvidia-smi /usr'));
    assert.ok(s.includes('-ge 23') && s.includes('-ge 4194304 ]'));
    assert.ok(s.includes('c * 0.75'));
  });
  it('gateScript uses a per-key dir, shared store, hash skip, nice and the exit marker', () => {
    const s = gateScript('k1');
    assert.ok(s.includes('D="$B/k1"') && s.includes('--store-dir "$B/pnpm-store"'));
    assert.ok(s.includes('.tj-lock-hash') && s.includes('sha256sum pnpm-lock.yaml'));
    assert.ok(s.includes('nice -n 10 corepack pnpm gate'));
    assert.ok(s.trimEnd().endsWith('echo TJ_GATE_EXIT $?'));
    assert.ok(s.includes('$B/node/bin'));
    for (const bad of ['../x', 'a/b', '', 'a b']) assert.throws(() => gateScript(bad));
  });
  it('nodeCheckScript prefers the user-local node, then PATH', () => {
    const s = nodeCheckScript();
    assert.ok(s.indexOf('$HOME/tj-gate/node/bin') < s.indexOf('node -v'));
    assert.ok(s.includes('$P:$PATH'));
  });
  it('parseGateExit', () => {
    assert.equal(parseGateExit('x\nTJ_GATE_EXIT 3\n'), 3);
    assert.equal(parseGateExit('TJ_GATE_EXIT 0'), 0);
    assert.equal(parseGateExit('no marker'), null);
  });
  it('nodeInstallScript verifies the checksum before extracting; no sudo or rc edits', () => {
    assert.match(NODE_VERSION, /^22\.\d+\.\d+$/);
    const s = nodeInstallScript(NODE_VERSION);
    const sum = s.indexOf('sha256sum -c --ignore-missing SHASUMS256.txt');
    assert.ok(sum > 0 && sum < s.indexOf('tar -xzf'));
    assert.ok(s.includes('linux-x64') && s.includes('https://nodejs.org/dist/v$V'));
    assert.ok(s.includes('set -eu'));
    assert.ok(s.includes('ln -sfn "$B/node-v$V" "$B/node"'));
    assert.ok(!/sudo|bashrc|profile|zshrc/.test(s));
    assert.throws(() => nodeInstallScript('22; rm'));
  });
});

describe('runRemoteGate', () => {
  it('refuses Node < 22 unless setupNode, and runs nothing else', async () => {
    const t = new MockTransport([node18]);
    const r = await runRemoteGate(t, { key: 'k1', pack });
    assert.equal(r.status, 'node-old');
    assert.equal(r.code, EXIT_NODE_OLD);
    assert.equal(t.calls.length, 1);
  });
  it('says unreadable when the Node version cannot be parsed', async () => {
    const r = await runRemoteGate(new MockTransport([{ stdout: 'TJ_NODE \n' }]), {
      key: 'k',
      pack,
    });
    assert.equal(r.status, 'node-old');
    assert.ok(r.message.includes('found unreadable'), r.message);
  });
  it('setupNode installs, rechecks, then runs the gate', async () => {
    const t = new MockTransport([
      node18,
      { stdout: 'TJ_NODE_INSTALLED\n' },
      node22,
      { stdout: 'TJ_LOCKED\nTJ_GATE_EXIT 0\n' },
    ]);
    const r = await runRemoteGate(t, { key: 'k1', pack, setupNode: true });
    assert.equal(r.status, 'passed');
    const s = scripts(t);
    assert.ok((s[1] ?? '').includes('sha256sum -c'));
    assert.ok(!(s[0] ?? '').includes('curl'));
    assert.deepEqual(
      t.calls.map((c) => c.op),
      ['exec', 'exec', 'exec', 'put', 'exec'],
    );
  });
  it('setupNode failure stops before any upload', async () => {
    const t = new MockTransport([node18, { code: 1, stderr: 'sha mismatch' }, node18]);
    const r = await runRemoteGate(t, { key: 'k1', pack, setupNode: true });
    assert.equal(r.status, 'setup-failed');
    assert.ok(!t.calls.some((c) => c.op === 'put'));
  });
  it('uploads the tar through put and passes the excludes to the packer', async () => {
    let seen: readonly string[] = [];
    const t = new MockTransport([node22, { stdout: 'TJ_LOCKED\nTJ_GATE_EXIT 0\n' }]);
    await runRemoteGate(t, {
      key: 'k1',
      pack: (ex) => {
        seen = ex;
        return pack(ex);
      },
    });
    assert.deepEqual(seen, GATE_TAR_EXCLUDES);
    for (const x of ['.env*', 'tools/gpu/local.json', '.claude/settings.local.json'])
      assert.ok((seen as readonly string[]).includes(x), x);
    assert.equal(t.files.get('tj-gate/k1.tar')?.length, 'tar-bytes'.length);
  });
  it('refuses a tar that holds an excluded path, before uploading', async () => {
    for (const p of [
      '.env',
      '.env.local',
      'a/.env.x',
      'tools/gpu/local.json',
      '.claude/settings.local.json',
    ]) {
      const t = new MockTransport([node22]);
      await assert.rejects(
        runRemoteGate(t, {
          key: 'k1',
          pack: () => Promise.resolve({ data: new Uint8Array(1), paths: ['a', p] }),
        }),
        /excluded/,
      );
      assert.ok(!t.calls.some((c) => c.op === 'put'));
    }
    assert.ok(!isExcludedPath('src/env.ts') && !isExcludedPath('tools/gpu/config.ts'));
  });
  it('maps 75, 77, 76 and ssh failures', async () => {
    const busy = new MockTransport([
      node22,
      { code: 75, stdout: 'TJ_BUSY 9.0 1000000 - - cpu 8 0.75\n' },
    ]);
    const b = await runRemoteGate(busy, { key: 'k1', pack });
    assert.deepEqual([b.status, b.code], ['busy', 75]);
    assert.ok(b.message.includes('cpu load 9 of 8 cores'));
    const lane = await runRemoteGate(new MockTransport([node22, { code: 77 }]), { key: 'k', pack });
    assert.deepEqual([lane.status, lane.code], ['busy', 77]);
    const q = await runRemoteGate(new MockTransport([node22, { code: 76 }]), { key: 'k', pack });
    assert.deepEqual([q.status, q.code], ['quiet-hours', 76]);
    const u = await runRemoteGate(new MockTransport([{ kind: 'ssh255' }]), { key: 'k', pack });
    assert.deepEqual([u.status, u.code], ['unreachable', 94]);
  });
  it('reports the gate exit code and a missing marker as failure', async () => {
    const f = await runRemoteGate(
      new MockTransport([node22, { stdout: 'TJ_LOCKED\nTJ_GATE_EXIT 2\n' }]),
      { key: 'k', pack },
    );
    assert.deepEqual([f.status, f.code], ['failed', 2]);
    const m = await runRemoteGate(new MockTransport([node22, { stdout: 'TJ_LOCKED\n' }]), {
      key: 'k',
      pack,
    });
    assert.deepEqual([m.status, m.code], ['failed', 1]);
  });
  it('real lockedScript runs end to end only through the transport (no host values leak)', async () => {
    const lines: string[] = [];
    const t = new MockTransport([
      node22,
      {
        stdout: `TJ_LOCKED\nconnected ${FAKE_USER}@${FAKE_HOST} ${FAKE_ADDR}\nTJ_GATE_EXIT 0\n`,
        stderr: `warn from ${FAKE_HOST}`,
      },
    ]);
    const r = await runRemoteGate(t, {
      key: 'k1',
      pack,
      known: [FAKE_HOST, FAKE_USER],
      onLine: (l) => lines.push(l),
    });
    const all = [...r.output, ...lines, r.message].join('\n');
    assert.ok(!all.includes(FAKE_HOST) && !all.includes(FAKE_USER) && !all.includes(FAKE_ADDR));
    assert.ok(r.output.length > 0 && lines.length === r.output.length);
    const sent = JSON.stringify(t.calls);
    assert.ok(!sent.includes(FAKE_HOST) && !sent.includes(FAKE_USER));
  });
});
