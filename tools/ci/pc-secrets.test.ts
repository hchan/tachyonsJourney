import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

const script = join(import.meta.dirname, 'pc-secrets.ts');
const repoRoot = join(import.meta.dirname, '..', '..');
const base = join(homedir(), '.scratch');
let tmp = '';

before(() => {
  mkdirSync(base, { recursive: true });
  tmp = mkdtempSync(join(base, 'pc-secrets-'));
});
after(() => rmSync(tmp, { recursive: true, force: true }));

// Fixtures are assembled from pieces so this file never contains a match itself.
const fakeUser = ['ja', 'ne', 'doe'].join('');
const ip = (...o: Array<number | string>) => o.join('.');
const bs = '\\';

function run(files: Record<string, string | Buffer>, env: Record<string, string> = {}, track = true) {
  const d = mkdtempSync(join(tmp, 'r-'));
  spawnSync('git', ['init', '-q', d]);
  for (const [name, body] of Object.entries(files)) {
    mkdirSync(join(d, name, '..'), { recursive: true });
    writeFileSync(join(d, name), body);
  }
  if (track) spawnSync('git', ['-C', d, 'add', '-A']);
  const cleanEnv = { ...process.env, TJ_GPU_HOST: '', TJ_GPU_KEY: '', TJ_JOBS_SUBMIT: '', ...env };
  const r = spawnSync('node', [script, d], { encoding: 'utf8', env: cleanEnv });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}

describe('pc-secrets rules', () => {
  const cases: Array<[string, string, string]> = [
    ['private-ipv4', `host ${ip(192, 168, 1, 50)} ok`, ip(192, 168, 1, 50)],
    ['private-ipv4', `x ${ip(10, 0, 0, 7)}`, ip(10, 0, 0, 7)],
    ['private-ipv4', `x ${ip(172, 20, 3, 4)}`, ip(172, 20, 3, 4)],
    ['user-at-ipv4', `ssh ${fakeUser}@${ip(8, 8, 4, 4)}`, `${fakeUser}@${ip(8, 8, 4, 4)}`],
    ['hf-token', `t=hf_${'a1B2'.repeat(8)}`, 'hf_' + 'a1B2'.repeat(8)],
    ['private-key', ['-----BEGIN', 'OPENSSH', 'PRIVATE KEY-----'].join(' '), 'OPENSSH'],
    ['private-key', ['-----BEGIN', 'PRIVATE KEY-----'].join(' '), 'BEGIN'],
    ['windows-user-path', `C:${bs}Users${bs}${fakeUser}${bs}.ssh`, fakeUser],
    ['windows-user-path', `"C:${bs}${bs}Users${bs}${bs}${fakeUser}${bs}${bs}x"`, fakeUser],
    ['wsl-user-path', `/mnt/c/Users/${fakeUser}/work`, fakeUser],
  ];
  for (const [rule, line, secret] of cases) {
    it(`flags ${rule} and prints only file:line rule`, () => {
      const r = run({ 'a/f.txt': `ok\n${line}\n` });
      assert.equal(r.code, 1);
      assert.match(r.out, new RegExp(`^a/f\\.txt:2 ${rule}$`, 'm'));
      assert.ok(!r.out.includes(secret), 'output leaked the matched text');
    });
  }

  it('does not flag public IPs, version strings, placeholders, templates or key-regex source', () => {
    const body = [
      `dns ${ip(8, 8, 8, 8)} and v${ip(10, 2, 3, 4, 5)} and ${ip(192, 169, 1, 1)} and ${ip(172, 32, 0, 1)}`,
      `C:${bs}Users${bs}<name>${bs}x and C:${bs}Users${bs}USERNAME${bs}x and C:${bs}Users${bs}<user>${bs}x`,
      '/mnt/c/Users/<name>/x',
      'C:' + bs + bs + 'Users' + bs + bs + '${u}' + bs + bs,
      'const re = /-----BEGIN [A-Z ]*PRIVATE KEY-----/;',
      'hf_short',
    ].join('\n');
    const r = run({ 'ok.txt': body });
    assert.equal(r.code, 0, r.out);
  });

  it('skips binaries and legacy/', () => {
    const r = run({
      'bin.dat': Buffer.concat([Buffer.from([0]), Buffer.from(ip(192, 168, 0, 9))]),
      'legacy/old.txt': ip(192, 168, 0, 9),
    });
    assert.equal(r.code, 0, r.out);
  });

  it('flags env values when set, without printing them', () => {
    const fake = ['gpu', 'box', '77'].join('-');
    const r = run({ 'n.md': `line one\nconnect to ${fake} now\n` }, { TJ_GPU_HOST: fake });
    assert.equal(r.code, 1);
    assert.match(r.out, /^n\.md:2 env-TJ_GPU_HOST$/m);
    assert.ok(!r.out.includes(fake));
    assert.equal(run({ 'n.md': `connect to ${fake}\n` }).code, 0);
  });

  it('exits 2 when git fails', () => {
    const d = mkdtempSync(join(tmp, 'nogit-'));
    const r = spawnSync('node', [script, join(d, 'missing')], { encoding: 'utf8' });
    assert.equal(r.status, 2);
  });
});

describe('pc-secrets on the real repo', () => {
  it('finds nothing in tracked files', () => {
    const r = spawnSync('node', [script, repoRoot], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });
});
