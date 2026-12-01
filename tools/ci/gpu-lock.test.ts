import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { classifyLockExit, lockedScript, profileDir } from '../gpu/pc-lock.ts';

describe('lockedScript text', () => {
  const s = lockedScript('echo hi', { runId: 'r1' });
  it('flocks both lock files with -w 600 before TJ_LOCKED', () => {
    const a = s.indexOf('flock -w 600 8');
    const b = s.indexOf('flock -w 600 9');
    const m = s.indexOf('echo TJ_LOCKED');
    assert.ok(a > 0 && b > a && m > b);
    assert.ok(s.includes('exec 8>"$HOME/tte-offload/locks/short.lock"'));
    assert.ok(s.includes('exec 9>"$HOME/tte-offload/locks/full.lock"'));
    assert.ok(s.indexOf('echo hi') > m);
  });
  it('has the quiet-hours check, guards and exit codes', () => {
    assert.ok(s.includes('-ge 23') && s.includes('-lt 7'));
    assert.ok(s.includes('exit 76') && s.includes('exit 75'));
    assert.ok(s.includes('3670016') && s.includes('<= 10') && s.includes('sleep 5'));
    assert.ok(s.includes('/proc/loadavg') && s.includes('MemAvailable'));
  });
  it('touches nothing under tte-offload except the two lock files', () => {
    const paths = s.match(/tte-offload[^\s"']*/g) ?? [];
    for (const p of paths)
      assert.ok(p === 'tte-offload/locks' || /^tte-offload\/locks\/(short|full)\.lock$/.test(p), p);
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
    assert.equal(classifyLockExit(76)?.message, 'The GPU PC is reserved from 23:00 to 07:00.');
    assert.equal(classifyLockExit(0), null);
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

  const run = (opts: { hour: number; load?: string; mem?: number; waitS?: number }) => {
    writeFileSync(join(proc, 'loadavg'), `${opts.load ?? '0.50'} 0.4 0.3 1/200 99\n`);
    writeFileSync(join(proc, 'meminfo'), `MemAvailable:   ${opts.mem ?? 8000000} kB\n`);
    const script = lockedScript('echo hi', {
      runId: 'r1',
      waitS: opts.waitS,
      hour: opts.hour,
      procDir: proc,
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
    assert.equal(readFileSync(join(dir, 'flock.log'), 'utf8'), '-w 600 8\n-w 600 9\n');
  });
  it('exits 76 in quiet hours', () => {
    assert.equal(run({ hour: 23 }).status, 76);
    assert.equal(run({ hour: 3 }).status, 76);
  });
  it('exits 75 when load or memory guard times out', () => {
    assert.equal(run({ hour: 12, load: '11.0', waitS: 0 }).status, 75);
    assert.equal(run({ hour: 12, mem: 1000, waitS: 0 }).status, 75);
  });
});
