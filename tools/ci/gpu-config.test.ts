import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
// @ts-expect-error TS5097: node needs the .ts extension; tsconfig does not allow it (see tickets/T-new-tools-ts-extensions.md)
import { loadGpuConfig } from '../gpu/config.ts';
// @ts-expect-error TS5097: node needs the .ts extension; tsconfig does not allow it (see tickets/T-new-tools-ts-extensions.md)
import { GpuError } from '../gpu/errors.ts';
// @ts-expect-error TS5097: node needs the .ts extension; tsconfig does not allow it (see tickets/T-new-tools-ts-extensions.md)
import { redact, safeMessage } from '../gpu/redact.ts';

// Fake values built at runtime so no literal address or alias sits in the repo.
const fakeAlias = ['gpu', 'box'].join('-');
const fakeUser = ['fake', 'user'].join('');
const fakeIp = [10, 9, 8, 7].join('.');
const fakeKey = ['', 'home', fakeUser, '.ssh', 'id_fake'].join('/');
const good = { alias: fakeAlias, distro: 'Ubuntu-test', mode: 'direct' };

const base = join(homedir(), '.scratch');
mkdirSync(base, { recursive: true });
const dirs: string[] = [];
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

function repo(): string {
  const d = mkdtempSync(join(base, 'gpu-config-'));
  dirs.push(d);
  const run = (...a: string[]) => assert.equal(spawnSync('git', a, { cwd: d }).status, 0);
  run('init', '-q');
  writeFileSync(join(d, '.gitignore'), 'tools/gpu/local.json\n');
  mkdirSync(join(d, 'tools', 'gpu'), { recursive: true });
  return d;
}
function put(d: string, mode: number, body: unknown = good): string {
  const f = join(d, 'tools', 'gpu', 'local.json');
  writeFileSync(f, JSON.stringify(body));
  chmodSync(f, mode);
  return f;
}
function fails(fn: () => unknown, code: string, exit: number): GpuError {
  try {
    fn();
  } catch (e) {
    assert.ok(e instanceof GpuError);
    assert.equal(e.code, code);
    assert.equal(e.exitCode, exit);
    return e;
  }
  assert.fail('expected GpuError');
}

describe('loadGpuConfig', () => {
  it('reads the gitignored file', () => {
    const d = repo();
    put(d, 0o600);
    assert.deepEqual(loadGpuConfig({}, { cwd: d }), good);
  });
  it('env beats file', () => {
    const d = repo();
    put(d, 0o600);
    const c = loadGpuConfig({ TJ_GPU_HOST: 'other-alias', TJ_GPU_MODE: 'queued' }, { cwd: d });
    assert.equal(c.alias, 'other-alias');
    assert.equal(c.mode, 'queued');
    assert.equal(c.distro, 'Ubuntu-test');
  });
  it('full env needs no file', () => {
    const d = repo();
    const env = { TJ_GPU_HOST: fakeAlias, TJ_GPU_DISTRO: 'D', TJ_GPU_MODE: 'queued' };
    assert.equal(loadGpuConfig(env, { cwd: d }).distro, 'D');
  });
  it('missing value exits 97 naming only the key', () => {
    const d = repo();
    put(d, 0o600, { alias: fakeAlias, mode: 'direct' });
    const e = fails(() => loadGpuConfig({}, { cwd: d }), 'NOT_SET_UP', 97);
    assert.match(e.message, /"distro"/);
    assert.ok(!e.message.includes(fakeAlias));
  });
  it('no file and no env exits 97', () => {
    fails(() => loadGpuConfig({}, { cwd: repo() }), 'NOT_SET_UP', 97);
  });
  it('refuses a file looser than 600', () => {
    for (const m of [0o644, 0o660, 0o606]) {
      const d = repo();
      put(d, m);
      fails(() => loadGpuConfig({}, { cwd: d }), 'UNSAFE_CONFIG', 98);
    }
  });
  it('refuses a file that is not ignored', () => {
    const d = repo();
    writeFileSync(join(d, '.gitignore'), '');
    put(d, 0o600);
    fails(() => loadGpuConfig({}, { cwd: d }), 'UNSAFE_CONFIG', 98);
  });
  it('refuses a tracked file', () => {
    const d = repo();
    const f = put(d, 0o600);
    assert.equal(spawnSync('git', ['add', '-f', f], { cwd: d }).status, 0);
    fails(() => loadGpuConfig({}, { cwd: d }), 'UNSAFE_CONFIG', 98);
  });
  it('bad JSON does not echo file content', () => {
    const d = repo();
    const f = put(d, 0o600);
    writeFileSync(f, `{"alias": "${fakeAlias}" oops`);
    const e = fails(() => loadGpuConfig({}, { cwd: d }), 'BAD_CONFIG', 99);
    assert.ok(!e.message.includes(fakeAlias));
  });
  it('a worktree finds the main checkout file', () => {
    const d = repo();
    put(d, 0o600);
    assert.equal(spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t.invalid', 'commit', '-q', '--allow-empty', '-m', 'x'], { cwd: d }).status, 0);
    const wt = join(d, 'wt');
    assert.equal(spawnSync('git', ['worktree', 'add', '-q', wt, '-b', 'w'], { cwd: d }).status, 0);
    assert.deepEqual(loadGpuConfig({}, { cwd: wt }), good);
  });
});

describe('redact', () => {
  const known = [fakeAlias, fakeUser, fakeKey];
  const raw = `ssh ${fakeUser}@${fakeIp}: denied for ${fakeAlias}, key ${fakeKey}, host ${fakeIp}, ${fakeUser}@box.example.test`;
  it('hides known values, IPv4, user@host and key paths', () => {
    const out = redact(raw, known);
    for (const s of [...known, fakeIp, 'box.example.test']) assert.ok(!out.includes(s), `leaked ${s.length}-char value`);
  });
  it('hides IPv4 and user@host with no known list', () => {
    const out = redact(raw);
    assert.ok(!out.includes(fakeIp));
    assert.ok(!out.includes(`${fakeUser}@`));
  });
  it('safeMessage never passes non-Error values through', () => {
    assert.equal(safeMessage(`stderr ${fakeIp}`), 'unknown error');
    assert.ok(!safeMessage(new Error(raw), known).includes(fakeIp));
  });
});

describe('.gitignore', () => {
  it('ignores tools/gpu/local.json', () => {
    const root = join(import.meta.dirname, '..', '..');
    assert.equal(spawnSync('git', ['check-ignore', '-q', 'tools/gpu/local.json'], { cwd: root }).status, 0);
  });
});
