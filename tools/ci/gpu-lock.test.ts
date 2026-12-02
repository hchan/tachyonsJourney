import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import {
  classifyLockExit,
  GPU_LANE_LOCK,
  GPU_UTIL_CEILING,
  lockedScript,
  profileDir,
  VRAM_FREE_FLOOR_MIB,
} from '../gpu/pc-lock.ts';

describe('lockedScript text', () => {
  const s = lockedScript('echo hi', { runId: 'r1' });
  it('flocks the lane lock with -w 600 9 before TJ_LOCKED', () => {
    const a = s.indexOf('flock -w 600 9');
    const m = s.indexOf('echo TJ_LOCKED');
    assert.ok(a > 0 && m > a);
    assert.ok(s.includes('exec 9>"$HOME/.tj-gpu-lane.lock"'));
    assert.equal(GPU_LANE_LOCK, '$HOME/.tj-gpu-lane.lock');
    assert.ok(!s.includes('flock -w 600 8'));
    assert.ok(s.indexOf('echo hi') > m);
  });
  it('has the quiet-hours check, guards and exit codes', () => {
    assert.ok(s.includes('-ge 23') && s.includes('-lt 7'));
    assert.ok(s.includes('exit 76') && s.includes('exit 75'));
    assert.ok(s.includes('4194304') && s.includes('<= 20') && s.includes('sleep 5'));
    assert.ok(s.includes('/proc/loadavg') && s.includes('MemAvailable'));
  });
  it('queries nvidia-smi with the fixed constants', () => {
    assert.equal(GPU_UTIL_CEILING, 30);
    assert.equal(VRAM_FREE_FLOOR_MIB, 2048);
    assert.ok(s.includes('--query-gpu=utilization.gpu,memory.used,memory.total'));
    assert.ok(s.includes('--format=csv,noheader,nounits'));
    assert.ok(s.includes('nvidia-smi /usr/lib/wsl/lib/nvidia-smi'));
  });
  it('has no tte-offload reference and not the preflight file', () => {
    assert.ok(!s.includes('tte-offload'));
    assert.ok(!s.includes('.tj-gpu.lock'));
  });
});

describe('profileDir and classify', () => {
  it('builds under tj-qa and rejects bad run ids', () => {
    assert.equal(profileDir('a.b-1_c'), '$HOME/tj-qa/a.b-1_c');
    for (const bad of ['../x', 'a/b', '', '..', 'a b']) assert.throws(() => profileDir(bad));
  });
  it('classifies 75 and 76 only', () => {
    assert.equal(classifyLockExit(75)?.kind, 'PC_BUSY');
    assert.equal(classifyLockExit(76)?.kind, 'QUIET_HOURS');
    assert.equal(
      classifyLockExit(75)?.message,
      'The GPU PC is busy with another run; try again later.',
    );
    assert.equal(
      classifyLockExit(76)?.message,
      'The GPU PC is reserved overnight: no QA from 22:30, no art jobs from 23:00, until 07:00.',
    );
    assert.equal(classifyLockExit(0), null);
  });
  it('says which guard held us', () => {
    const gpu = classifyLockExit(75, ['TJ_BUSY 3.0 8000000 85 9000']);
    assert.equal(gpu?.guard, 'gpu');
    assert.equal(gpu?.detail, 'gpu 85% > 30%');
    const vram = classifyLockExit(75, ['TJ_BUSY 3.0 8000000 10 900']);
    assert.equal(vram?.guard, 'gpu');
    assert.equal(vram?.detail, 'vram free 900 MiB < 2048 MiB');
    const idle = classifyLockExit(75, ['TJ_BUSY 60.0 1000 5 9000']);
    assert.equal(idle?.guard, 'memory');
    const load = classifyLockExit(75, ['TJ_BUSY 28.5 8000000']);
    assert.equal(load?.guard, 'load');
    assert.equal(load?.detail, 'load 28.5 > 20 (no nvidia-smi, load fallback)');
    assert.equal(
      classifyLockExit(75, ['TJ_BUSY 28.0 8000000 - -'])?.detail,
      'load 28 > 20 (no nvidia-smi, load fallback)',
    );
    const mem = classifyLockExit(75, ['TJ_BUSY 0.5 1000 - -']);
    assert.equal(mem?.guard, 'memory');
    assert.equal(mem?.detail, 'memory 1000 kB < 4194304 kB');
    const lane = classifyLockExit(77);
    assert.equal(lane?.kind, 'PC_BUSY');
    assert.equal(lane?.guard, 'lane');
    assert.equal(lane?.detail, 'GPU lane held by another job');
  });
  it('ignores junk TJ_BUSY text', () => {
    const r = classifyLockExit(75, ['TJ_BUSY rm -rf / 5', 'TJ_BUSY 1e9 5x']);
    assert.equal(r?.kind, 'PC_BUSY');
    assert.equal(r?.guard, undefined);
    assert.ok(!r?.detail?.includes('rm'));
  });
});

describe('lockedScript under local bash (fake HOME, fake proc, flock shim)', () => {
  let dir = '';
  let proc = '';
  let home = '';
  let bin = '';
  before(() => {
    const base = join(homedir(), '.scratch');
    mkdirSync(base, { recursive: true });
    dir = mkdtempSync(join(base, 'gpulock-'));
    proc = join(dir, 'proc');
    home = join(dir, 'home');
    bin = join(dir, 'bin');
    for (const d of [proc, home, bin]) mkdirSync(d);
    // macOS has no flock: a shim that records its arguments stands in for it.
    writeFileSync(join(bin, 'flock'), `#!/bin/bash\necho "$@" >> "${dir}/flock.log"\n`);
    chmodSync(join(bin, 'flock'), 0o755);
  });
  after(() => rmSync(dir, { recursive: true, force: true }));

  const run = (opts: {
    hour: number;
    minute?: number;
    load?: string;
    mem?: number;
    waitS?: number;
    /** nvidia-smi stdout; undefined = no nvidia-smi on this machine. */
    smi?: string;
    cpuFraction?: number;
    cores?: number;
  }) => {
    const smiPath = join(bin, 'nvidia-smi');
    rmSync(smiPath, { force: true });
    if (opts.smi !== undefined) {
      writeFileSync(smiPath, `#!/bin/bash\necho "${opts.smi}"\n`);
      chmodSync(smiPath, 0o755);
    }
    writeFileSync(join(proc, 'loadavg'), `${opts.load ?? '0.50'} 0.4 0.3 1/200 99\n`);
    writeFileSync(join(proc, 'meminfo'), `MemAvailable:   ${opts.mem ?? 8000000} kB\n`);
    const script = lockedScript('echo hi', {
      runId: 'r1',
      waitS: opts.waitS,
      hour: opts.hour,
      ...(opts.minute === undefined ? {} : { minute: opts.minute }),
      procDir: proc,
      smiBin: opts.smi === undefined ? '' : smiPath,
      ...(opts.cpuFraction === undefined ? {} : { cpuFraction: opts.cpuFraction }),
      ...(opts.cores === undefined ? {} : { cores: opts.cores }),
    });
    return spawnSync('/bin/bash', ['-c', script], {
      encoding: 'utf8',
      env: { PATH: `${bin}:/usr/bin:/bin`, HOME: home },
    });
  };

  it('prints TJ_LOCKED then hi', () => {
    const r = run({ hour: 12 });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'TJ_LOCKED\nhi\n');
    assert.equal(readFileSync(join(dir, 'flock.log'), 'utf8'), '-w 600 9\n');
  });
  it('exits 76 in quiet hours', () => {
    assert.equal(run({ hour: 23 }).status, 76);
    assert.equal(run({ hour: 3 }).status, 76);
  });
  it('QA (cpuFraction) is refused from 22:30, art jobs from 23:00', () => {
    const qa = (hour: number, minute: number) =>
      run({ hour, minute, cpuFraction: 1, cores: 8, waitS: 0 }).status;
    assert.equal(qa(22, 29), 0);
    assert.equal(qa(22, 30), 76);
    assert.equal(qa(6, 59), 76);
    assert.equal(qa(7, 0), 0);
    assert.equal(run({ hour: 22, minute: 45 }).status, 0);
    assert.equal(run({ hour: 23, minute: 0 }).status, 76);
  });
  it('memory floor is 4096 MiB: 4000 MiB free refused, 4096 MiB allowed', () => {
    assert.equal(run({ hour: 12, mem: 4000 * 1024, waitS: 0 }).status, 75);
    assert.equal(run({ hour: 12, mem: 4096 * 1024, waitS: 0 }).status, 0);
  });
  it('without nvidia-smi falls back to the load and memory checks', () => {
    const l = run({ hour: 12, load: '21.0', waitS: 0 });
    assert.equal(l.status, 75);
    assert.ok(l.stdout.includes('TJ_BUSY 21.0 8000000 - -'));
    const m = run({ hour: 12, mem: 1000, waitS: 0 });
    assert.equal(m.status, 75);
    assert.ok(m.stdout.includes('TJ_BUSY 0.50 1000 - -'));
  });
  it('high CPU load with an idle GPU passes', () => {
    assert.equal(run({ hour: 12, load: '58.0', smi: '5, 1000, 8188', waitS: 0 }).status, 0);
  });
  it('a busy GPU (util 85) is refused with guard gpu', () => {
    const r = run({ hour: 12, load: '1.0', smi: '85, 1000, 8188', waitS: 0 });
    assert.equal(r.status, 75);
    assert.ok(r.stdout.includes('TJ_BUSY 1.0 8000000 85 7188'));
    assert.equal(classifyLockExit(75, r.stdout.split('\n'))?.guard, 'gpu');
  });
  it('low free VRAM is refused', () => {
    const r = run({ hour: 12, smi: '5, 7288, 8188', waitS: 0 });
    assert.equal(r.status, 75);
    assert.equal(
      classifyLockExit(75, r.stdout.split('\n'))?.detail,
      'vram free 900 MiB < 2048 MiB',
    );
  });
  it('unparseable nvidia-smi output falls back to load', () => {
    assert.equal(run({ hour: 12, smi: 'garbage', waitS: 0 }).status, 0);
    assert.equal(run({ hour: 12, load: '30.0', smi: 'garbage', waitS: 0 }).status, 75);
  });
  it('cpuFraction is opt-in: load 10 of 8 cores passes without it, is refused with it', () => {
    const smi = '5, 1000, 8188';
    assert.equal(run({ hour: 12, load: '10.0', smi, waitS: 0, cores: 8 }).status, 0);
    const r = run({ hour: 12, load: '10.0', smi, waitS: 0, cores: 8, cpuFraction: 0.75 });
    assert.equal(r.status, 75);
    const c = classifyLockExit(75, r.stdout.split('\n'));
    assert.equal(c?.guard, 'cpu');
    assert.equal(c?.detail, 'cpu load 10 of 8 cores');
  });
  it('cpuFraction passes at or below nproc x fraction', () => {
    const smi = '5, 1000, 8188';
    assert.equal(
      run({ hour: 12, load: '6.0', smi, waitS: 0, cores: 8, cpuFraction: 0.75 }).status,
      0,
    );
    assert.equal(
      run({ hour: 12, load: '6.1', smi, waitS: 0, cores: 8, cpuFraction: 0.75 }).status,
      75,
    );
  });
  it('classifies the cpu field and rejects bad cpuFraction', () => {
    assert.equal(
      classifyLockExit(75, ['TJ_BUSY 7.0 8000000 5 9000 cpu 8 0.75'])?.detail,
      'cpu load 7 of 8 cores',
    );
    assert.equal(classifyLockExit(75, ['TJ_BUSY 5.0 8000000 5 9000 cpu 8 0.75'])?.guard, undefined);
    assert.throws(() => lockedScript('x', { runId: 'r', cpuFraction: 0 }));
    assert.throws(() => lockedScript('x', { runId: 'r', cpuFraction: 2 }));
  });
  it('passes at load 19.0', () => {
    assert.equal(run({ hour: 12, load: '19.0', waitS: 0 }).status, 0);
  });
  it('exits 77 when the lane flock fails', () => {
    writeFileSync(join(bin, 'flock'), '#!/bin/bash\nexit 1\n');
    try {
      assert.equal(run({ hour: 12, waitS: 0 }).status, 77);
    } finally {
      writeFileSync(join(bin, 'flock'), `#!/bin/bash\necho "$@" >> "${dir}/flock.log"\n`);
    }
  });
});

describe('lockedScript lockPath and memFloorKb options', () => {
  it('defaults stay the GPU lane lock and MEM_FLOOR_KB', () => {
    const a = lockedScript('x', { runId: 'r1' });
    const b = lockedScript('x', { runId: 'r1', lockPath: GPU_LANE_LOCK, memFloorKb: 4194304 });
    assert.equal(a, b);
  });
  it('uses a custom lock path and memory floor', () => {
    const s = lockedScript('x', {
      runId: 'r1',
      lockPath: '$HOME/.tj-cpu-gate.lock',
      memFloorKb: 5000000,
    });
    assert.ok(s.includes('exec 9>"$HOME/.tj-cpu-gate.lock"'));
    assert.ok(!s.includes('tj-gpu-lane') && !s.includes('4194304'));
    assert.ok(s.includes('-ge 5000000 ]'));
  });
  it('rejects a lock path outside $HOME dotfile locks and a bad floor', () => {
    for (const bad of [
      '/tmp/x.lock',
      '$HOME/x.lock',
      '$HOME/.a/b.lock',
      '$HOME/.A.lock',
      '$HOME/.a.txt',
      '$HOME/.a.lock"; rm',
    ])
      assert.throws(() => lockedScript('x', { runId: 'r1', lockPath: bad }), /lockPath/);
    for (const bad of [0, -1, 1.5, Number.NaN])
      assert.throws(() => lockedScript('x', { runId: 'r1', memFloorKb: bad }), /memFloorKb/);
  });
});
