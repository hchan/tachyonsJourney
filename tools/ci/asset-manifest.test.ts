import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { buildManifest, chaptersOf, checkManifest, collectEntries, ManifestError, renderManifest } from './asset-manifest.ts';
import { makeGlb } from './glb-fixtures.ts';

const base = join(homedir(), '.scratch');
mkdirSync(base, { recursive: true });
const made: string[] = [];
after(() => {
  for (const d of made) rmSync(d, { recursive: true, force: true });
});
const cli = join(import.meta.dirname, 'asset-manifest.ts');
const CH1 = 'ch01-she-said-yes';
const CH2 = 'ch02-lost-and-alone';

function setup(files: Record<string, Uint8Array>): { pub: string; out: string } {
  const root = mkdtempSync(join(base, 'manifest-'));
  made.push(root);
  for (const [rel, data] of Object.entries(files)) {
    const p = join(root, 'public', 'assets', 'models', rel);
    mkdirSync(join(p, '..'), { recursive: true });
    writeFileSync(p, data);
  }
  return { pub: join(root, 'public'), out: join(root, 'modelManifest.ts') };
}
const run = (args: string[], out: string) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env: { ...process.env, MODEL_MANIFEST_OUT: out } });

describe('asset manifest', () => {
  it('still runs when launched through a symlink (T-1374)', () => {
    const { pub, out } = setup({ [`${CH1}/a.glb`]: makeGlb() });
    const link = join(pub, '..', 'link-asset-manifest.ts');
    symlinkSync(cli, link);
    const r = spawnSync(process.execPath, [link, pub], { encoding: 'utf8', env: { ...process.env, MODEL_MANIFEST_OUT: out } });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /wrote modelManifest/);
  });
  it('describes each model and is deterministic', async () => {
    const { pub } = setup({ [`${CH1}/a-hero.glb`]: makeGlb(), [`${CH1}+${CH2}/b.glb`]: makeGlb({ triangles: 6 }) });
    const a = await collectEntries(pub);
    assert.deepEqual(a.map((e) => e.id), [`${CH1}+${CH2}/b`, `${CH1}/a-hero`]);
    assert.deepEqual(a[0]!.chapters, [CH1, CH2]);
    assert.equal(a[0]!.triangles, 6);
    assert.equal(a[1]!.tier, 'hero');
    assert.equal(a[1]!.status, 'ok');
    assert.match(a[1]!.sha256, /^[0-9a-f]{64}$/);
    assert.equal(renderManifest(a), renderManifest(await collectEntries(pub)));
  });

  it('marks a model over budget', async () => {
    const { pub } = setup({ [`${CH1}/big-crowd.glb`]: makeGlb({ triangles: 2000 }) });
    assert.equal((await collectEntries(pub))[0]!.status, 'over-budget');
  });

  it('rejects an unknown chapter id', async () => {
    assert.throws(() => chaptersOf('ch99-nope/x.glb'), ManifestError);
    assert.throws(() => chaptersOf('x.glb'), ManifestError);
    const { pub } = setup({ 'ch99-nope/x.glb': makeGlb() });
    await assert.rejects(collectEntries(pub), ManifestError);
    assert.equal(run([pub], join(pub, '..', 'o.ts')).status, 1);
  });

  it('--check passes when current and exits 1 on drift', async () => {
    const { pub, out } = setup({ [`${CH1}/a.glb`]: makeGlb() });
    await buildManifest(pub, out);
    assert.match(readFileSync(out, 'utf8'), /"id":"ch01-she-said-yes\/a"/);
    assert.equal(await checkManifest(pub, out), true);
    assert.equal(run(['--check', pub], out).status, 0);
    writeFileSync(join(pub, 'assets', 'models', CH1, 'b.glb'), makeGlb());
    assert.equal(await checkManifest(pub, out), false);
    assert.equal(run(['--check', pub], out).status, 1);
    assert.equal(run([pub], out).status, 0);
    assert.equal(run(['--check', pub], out).status, 0);
  });

  it('exits 2 for a file that is not a GLB', () => {
    const { pub, out } = setup({ [`${CH1}/bad.glb`]: new Uint8Array(40) });
    assert.equal(run([pub], out).status, 2);
  });
});
