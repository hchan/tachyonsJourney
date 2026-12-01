import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, relative } from 'node:path';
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
    assert.equal(
      spawnSync(
        'git',
        [
          '-c',
          'commit.gpgsign=false',
          '-c',
          'user.name=t',
          '-c',
          'user.email=t@t.invalid',
          'commit',
          '-q',
          '--allow-empty',
          '-m',
          'x',
        ],
        { cwd: d },
      ).status,
      0,
    );
    const wt = join(d, 'wt');
    assert.equal(spawnSync('git', ['worktree', 'add', '-q', wt, '-b', 'w'], { cwd: d }).status, 0);
    assert.deepEqual(loadGpuConfig({}, { cwd: wt }), good);
  });
});

describe('loadGpuConfig edge cases', () => {
  const sibling = (d: string, mode = 0o600, body: unknown = good): string => {
    const out = mkdtempSync(join(base, 'gpu-out-'));
    dirs.push(out);
    const f = join(out, 'cfg.json');
    writeFileSync(f, JSON.stringify(body));
    chmodSync(f, mode);
    return f;
  };
  it('TJ_GPU_CONFIG outside the repo needs only mode 600', () => {
    const d = repo();
    assert.deepEqual(loadGpuConfig({ TJ_GPU_CONFIG: sibling(d) }, { cwd: d }), good);
    fails(
      () => loadGpuConfig({ TJ_GPU_CONFIG: sibling(d, 0o644) }, { cwd: d }),
      'UNSAFE_CONFIG',
      98,
    );
  });
  it('TJ_GPU_CONFIG inside the repo must be ignored and untracked', () => {
    const d = repo();
    const f = join(d, 'tools', 'gpu', 'other.json');
    writeFileSync(f, JSON.stringify(good));
    chmodSync(f, 0o600);
    fails(() => loadGpuConfig({ TJ_GPU_CONFIG: f }, { cwd: d }), 'UNSAFE_CONFIG', 98);
  });
  it('a sibling directory sharing the repo name prefix is outside', () => {
    const d = repo();
    const twin = `${d}-other`;
    mkdirSync(twin);
    dirs.push(twin);
    const f = join(twin, 'cfg.json');
    writeFileSync(f, JSON.stringify(good));
    chmodSync(f, 0o600);
    assert.deepEqual(loadGpuConfig({ TJ_GPU_CONFIG: f }, { cwd: d }), good);
  });
  it('a symlink into the repo counts as inside', () => {
    const d = repo();
    const f = join(d, 'tools', 'gpu', 'real.json');
    writeFileSync(f, JSON.stringify(good));
    chmodSync(f, 0o600);
    const link = join(mkdtempSync(join(base, 'gpu-link-')), 'link.json');
    dirs.push(join(link, '..'));
    symlinkSync(f, link);
    fails(() => loadGpuConfig({ TJ_GPU_CONFIG: link }, { cwd: d }), 'UNSAFE_CONFIG', 98);
  });
  it('a relative TJ_GPU_CONFIG resolves against opts.cwd', () => {
    const d = repo();
    const f = sibling(d);
    const rel = relative(d, f);
    assert.deepEqual(loadGpuConfig({ TJ_GPU_CONFIG: rel }, { cwd: d }), good);
  });
  it('a missing TJ_GPU_CONFIG file names the variable, not the path', () => {
    const d = repo();
    const missing = join(d, 'nope-file-xyz.json');
    const e = fails(() => loadGpuConfig({ TJ_GPU_CONFIG: missing }, { cwd: d }), 'BAD_CONFIG', 99);
    assert.match(e.message, /TJ_GPU_CONFIG/);
    assert.ok(!e.message.includes('nope-file-xyz'));
  });
  it('a bad mode exits 99', () => {
    const d = repo();
    put(d, 0o600, { ...good, mode: 'turbo' });
    fails(() => loadGpuConfig({}, { cwd: d }), 'BAD_CONFIG', 99);
  });
  it('array and null JSON exit 99', () => {
    for (const body of [[], null, 'text']) {
      const d = repo();
      put(d, 0o600, body);
      fails(() => loadGpuConfig({}, { cwd: d }), 'BAD_CONFIG', 99);
    }
  });
  it('whitespace-only env falls back to the file', () => {
    const d = repo();
    put(d, 0o600);
    assert.deepEqual(loadGpuConfig({ TJ_GPU_HOST: '   ', TJ_GPU_MODE: '' }, { cwd: d }), good);
  });
});

describe('redact', () => {
  const known = [fakeAlias, fakeUser, fakeKey];
  const raw = `ssh ${fakeUser}@${fakeIp}: denied for ${fakeAlias}, key ${fakeKey}, host ${fakeIp}, ${fakeUser}@box.example.test`;
  it('hides known values, IPv4, user@host and key paths', () => {
    const out = redact(raw, known);
    for (const s of [...known, fakeIp, 'box.example.test'])
      assert.ok(!out.includes(s), `leaked ${s.length}-char value`);
  });
  it('hides IPv4 and user@host with no known list', () => {
    const out = redact(raw);
    assert.ok(!out.includes(fakeIp));
    assert.ok(!out.includes(`${fakeUser}@`));
  });
  it('hides single-label user@host, bare known hosts (any case), and IPv6', () => {
    const host = ['Build', 'Rig'].join('');
    const out = redact(
      `${fakeUser}@lanbox failed; ${host.toUpperCase()} down; at 2001:db8::1 and fe80::abcd and ::1`,
      [host],
    );
    for (const s of [`${fakeUser}@`, host.toUpperCase(), '2001:db8', 'fe80', '::1'])
      assert.ok(!out.includes(s), 'leaked ' + s.length);
  });
  it('hides tokens', () => {
    const hex = 'a1b2c3d4'.repeat(5);
    const gh = ['ghp', 'FAKEFAKEFAKEFAKEFAKE1234'].join('_');
    const out = redact(`Authorization: Bearer abc.def-123 ${gh} api_key=sekrit42 ${hex}`);
    for (const s of ['abc.def-123', gh, 'sekrit42', hex])
      assert.ok(!out.includes(s), 'leaked ' + s.length);
  });
  it('hides Windows key paths and /Users, /root home paths', () => {
    const out = redact(
      `C:\\Users\\${fakeUser}\\.ssh\\id_fake and /Users/${fakeUser}/work and /root/work and /root/.ssh/id_x`,
    );
    for (const s of [fakeUser, 'id_fake', 'id_x', '/root/'])
      assert.ok(!out.includes(s), 'leaked ' + s.length);
  });
  it('applies known before the home-path rewrite', () => {
    const out = redact(`/home/${fakeUser}/proj`, [`/home/${fakeUser}/proj`]);
    assert.ok(!out.includes(fakeUser));
  });
  it('safeMessage never passes non-Error values through', () => {
    assert.equal(safeMessage(`stderr ${fakeIp}`), 'unknown error');
    assert.ok(!safeMessage(new Error(raw), known).includes(fakeIp));
  });
});

describe('.gitignore', () => {
  it('ignores tools/gpu/local.json', () => {
    const root = join(import.meta.dirname, '..', '..');
    assert.equal(
      spawnSync('git', ['check-ignore', '-q', 'tools/gpu/local.json'], { cwd: root }).status,
      0,
    );
  });
});
