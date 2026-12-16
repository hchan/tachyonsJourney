import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { ImportError, importArt } from './art-import.ts';
import { makeGlb } from './glb-fixtures.ts';
import { CHAPTER_IDS } from '../../src/story/types.ts';

const base = join(homedir(), '.scratch');
let tmp = '';
const chapter = CHAPTER_IDS[0] as string;
const rel = `models/${chapter}/acorn-prop.glb`;
const licBefore =
  '# Licences\n\n| File | Source | Author | Licence | Status |\n|---|---|---|---|---|\n| `a.png` | x | y | z | cleared |\n';
const sha = (b: Uint8Array | string) => createHash('sha256').update(b).digest('hex');

before(() => {
  mkdirSync(base, { recursive: true });
  tmp = mkdtempSync(join(base, 'art-import-'));
});
after(() => rmSync(tmp, { recursive: true, force: true }));

type Obj = Record<string, unknown>;
const manifest = (glb: Uint8Array, over: Obj = {}): Obj => ({
  asset: rel,
  sha256: sha(glb),
  tier: 'prop',
  stages: [
    {
      stage: 'mesh',
      tool: 'diffusers',
      model: 'stabilityai/TripoSR',
      revision: 'abc',
      licence: 'MIT',
      licenceUrl: 'https://example.org/l',
      checked: '2026-11-30',
    },
  ],
  prompt: 'a friendly acorn',
  negativePrompt: 'text',
  seeds: [1],
  conceptSha256: sha('concept'),
  approvedBy: 'owner',
  approvedOn: '2026-11-30',
  ...over,
});

function setup(glb: Uint8Array, m: Obj) {
  const d = mkdtempSync(join(tmp, 'r-'));
  const root = join(d, 'repo');
  mkdirSync(join(root, 'public', 'assets'), { recursive: true });
  writeFileSync(join(root, 'public', 'assets', 'LICENSES.md'), licBefore);
  const g = join(d, 'in.glb');
  const p = join(d, 'in.json');
  writeFileSync(g, glb);
  writeFileSync(p, JSON.stringify(m));
  return { root, g, p };
}

describe('art-import', () => {
  it('still runs when launched through a symlink (T-1375)', () => {
    const link = join(mkdtempSync(join(tmp, 'link-')), 'art-import.ts');
    symlinkSync(join(import.meta.dirname, 'art-import.ts'), link);
    const r = spawnSync(process.execPath, [link], { encoding: 'utf8' });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /usage/);
  });
  it('imports a good GLB: copy, provenance, licence row, manifest', async () => {
    const glb = makeGlb();
    const { root, g, p } = setup(glb, manifest(glb));
    const r = await importArt(root, g, p);
    assert.equal(r.asset, rel);
    assert.deepEqual(readFileSync(join(root, 'public', 'assets', rel)), Buffer.from(glb));
    assert.equal(
      JSON.parse(readFileSync(join(root, 'art', 'provenance', `${rel}.json`), 'utf8')).asset,
      rel,
    );
    const lic = readFileSync(join(root, 'public', 'assets', 'LICENSES.md'), 'utf8');
    assert.match(lic, /`models\/[^`]+acorn-prop\.glb`.*ai-generated-unreviewed/);
    assert.match(lic, /`a\.png`/);
    const man = readFileSync(join(root, 'src', 'three', 'assets', 'modelManifest.ts'), 'utf8');
    assert.ok(man.includes(`"id":"${chapter}/acorn-prop"`));
  });

  it('refuses an over-budget GLB and writes nothing', async () => {
    const glb = makeGlb({ triangles: 9000 });
    const { root, g, p } = setup(glb, manifest(glb));
    await assert.rejects(
      importArt(root, g, p),
      (e: unknown) => e instanceof ImportError && /triangles/.test(e.message),
    );
    assert.equal(existsSync(join(root, 'public', 'assets', rel)), false);
    assert.equal(existsSync(join(root, 'art')), false);
    assert.equal(existsSync(join(root, 'src')), false);
    assert.equal(readFileSync(join(root, 'public', 'assets', 'LICENSES.md'), 'utf8'), licBefore);
  });

  it('refuses when an existing GLB in models/ is bad, and writes nothing', async () => {
    const glb = makeGlb();
    const { root, g, p } = setup(glb, manifest(glb));
    const badDir = join(root, 'public', 'assets', 'models', chapter);
    mkdirSync(badDir, { recursive: true });
    writeFileSync(join(badDir, 'broken.glb'), 'not a glb');
    await assert.rejects(importArt(root, g, p), (e: unknown) => e instanceof ImportError);
    assert.equal(existsSync(join(root, 'public', 'assets', rel)), false);
    assert.equal(existsSync(join(root, 'art')), false);
    assert.equal(existsSync(join(root, 'src')), false);
    assert.equal(readFileSync(join(root, 'public', 'assets', 'LICENSES.md'), 'utf8'), licBefore);
  });

  it('reports a missing GLB or provenance file as cannot read', async () => {
    const glb = makeGlb();
    const a = setup(glb, manifest(glb));
    await assert.rejects(
      importArt(a.root, join(a.root, 'missing.glb'), a.p),
      (e: unknown) => e instanceof ImportError && /missing\.glb: cannot read/.test(e.message),
    );
    await assert.rejects(
      importArt(a.root, a.g, join(a.root, 'missing.json')),
      (e: unknown) => e instanceof ImportError && /missing\.json: cannot read/.test(e.message),
    );
  });

  it('refuses when the provenance destination already exists', async () => {
    const glb = makeGlb();
    const { root, g, p } = setup(glb, manifest(glb));
    const pd = join(root, 'art', 'provenance', `${rel}.json`);
    mkdirSync(join(pd, '..'), { recursive: true });
    writeFileSync(pd, '{}');
    await assert.rejects(importArt(root, g, p), /already imported/);
    assert.equal(existsSync(join(root, 'public', 'assets', rel)), false);
  });

  it('refuses bad provenance, an unknown chapter and a repeat import', async () => {
    const glb = makeGlb();
    const bad = setup(glb, manifest(glb, { approvedBy: 'me' }));
    await assert.rejects(importArt(bad.root, bad.g, bad.p), /approvedBy/);
    const ch = setup(glb, manifest(glb, { asset: 'models/nope/x.glb' }));
    await assert.rejects(importArt(ch.root, ch.g, ch.p), /unknown chapter id/);
    const ok = setup(glb, manifest(glb));
    await importArt(ok.root, ok.g, ok.p);
    await assert.rejects(importArt(ok.root, ok.g, ok.p), /already imported/);
  });
});
