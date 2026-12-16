import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { chapterOf, validateGlb, validateTotals } from './glb-budget.ts';
import { makeGlb, makePng } from './glb-fixtures.ts';
import { countTriangles, GlbError, imageSize, parseGlb, readFloats } from './glb-read.ts';

const base = join(homedir(), '.scratch');
mkdirSync(base, { recursive: true });
const made: string[] = [];
after(() => {
  for (const d of made) rmSync(d, { recursive: true, force: true });
});
const cli = join(import.meta.dirname, 'glb-budget.ts');

describe('glb reader', () => {
  it('parses and counts triangles', () => {
    assert.equal(countTriangles(parseGlb(makeGlb({ triangles: 12 })).json), 12);
  });
  it('counts strips and fans as n-2', () => {
    const g = parseGlb(makeGlb({ triangles: 4 }));
    g.json.meshes![0]!.primitives[0]!.mode = 5;
    assert.equal(countTriangles(g.json), 10);
    g.json.meshes![0]!.primitives[0]!.mode = 6;
    assert.equal(countTriangles(g.json), 10);
  });
  it('reads PNG sizes and rejects junk', () => {
    assert.deepEqual(imageSize(makePng(300, 200)), { width: 300, height: 200 });
    assert.equal(imageSize(new Uint8Array(40)), null);
    assert.throws(() => parseGlb(new Uint8Array(40)), GlbError);
  });
  it('reads JPEG and WebP sizes', () => {
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, 0x01, 0x00, 0x02, 0x00, 1, 1, 0x11, 0, 0, 0]);
    assert.deepEqual(imageSize(jpg), { width: 512, height: 256 });
    const webp = new Uint8Array(30);
    webp.set([...'RIFF'].map((c) => c.charCodeAt(0)), 0);
    webp.set([...'WEBPVP8X'].map((c) => c.charCodeAt(0)), 8);
    webp[24] = 0xff; webp[25] = 0x03; // width 1024
    webp[27] = 0xff; webp[28] = 0x01; // height 512
    assert.deepEqual(imageSize(webp), { width: 1024, height: 512 });
  });
  it('reads floats', async () => {
    const f = await readFloats(parseGlb(makeGlb({ triangles: 1, extent: 2 })), 0);
    assert.equal(f.length, 9);
    assert.ok(f.every((v) => Math.abs(v) === 1));
  });
});

describe('validateGlb', () => {
  const run = (o: Parameters<typeof makeGlb>[0], tier: 'hero' | 'prop' | 'crowd' = 'prop') =>
    validateGlb('a.glb', makeGlb(o), tier);
  it('passes a 12-triangle prop', async () => assert.deepEqual(await run({}), []));
  it('fails 5001 triangles as a prop, naming the number', async () => {
    const r = await run({ triangles: 5001 });
    assert.equal(r.length, 1);
    assert.match(r[0]!, /5001 triangles.*5000/);
  });
  it('allows 5001 triangles as a hero but not 1001 as crowd', async () => {
    assert.deepEqual(await run({ triangles: 5001 }, 'hero'), []);
    assert.match((await run({ triangles: 1001 }, 'crowd'))[0]!, /1001 triangles/);
  });
  it('fails a 2048px hero texture', async () => {
    assert.match((await run({ texture: { width: 2048, height: 1024 } }, 'hero'))[0]!, /2048x1024.*1024/);
    assert.deepEqual(await run({ texture: { width: 1024, height: 1024 } }, 'hero'), []);
    assert.match((await run({ texture: { width: 1024, height: 512 } }, 'prop'))[0]!, /1024x512.*512/);
  });
  it('fails an external uri', async () => assert.match((await run({ uri: 'tex.png' }))[0]!, /tex\.png/));
  it('fails two scenes', async () => assert.match((await run({ scenes: 2 }))[0]!, /2 scenes/));
  it('fails NaN', async () => assert.match((await run({ nan: true }))[0]!, /1 NaN/));
  it('fails a 50-unit model', async () => assert.match((await run({ extent: 50 }))[0]!, /50\.00 units/));
});

describe('validateTotals', () => {
  it('passes small totals', () => assert.deepEqual(validateTotals([{ rel: 'models/ch01/a.glb', bytes: 1000 }]), []));
  it('fails a chapter over 1.5 MB and a total over 6 MB', () => {
    const mb = 1024 * 1024;
    const r = validateTotals([
      { rel: 'models/ch01/a.glb', bytes: Math.round(1.6 * mb) },
      ...[2, 3, 4, 5].map((n) => ({ rel: `models/ch0${n}/a.glb`, bytes: Math.round(1.4 * mb) })),
    ]);
    assert.equal(r.length, 2);
    assert.match(r[0]!, /chapter ch01: \d+ bytes/);
    assert.match(r[1]!, /total: \d+ bytes/);
    assert.equal(chapterOf('models/ch03/x/y.glb'), 'ch03');
  });
});

describe('glb-budget CLI', () => {
  it('still runs when launched through a symlink (T-1374)', () => {
    const d = mkdtempSync(join(base, 'glb-budget-'));
    made.push(d);
    writeFileSync(join(d, 'bad.glb'), 'not a glb at all, just text');
    const link = join(d, 'link-glb-budget.ts');
    symlinkSync(cli, link);
    assert.equal(spawnSync(process.execPath, [link, d]).status, 2);
  });
  it('exits 2 on a non-GLB file', () => {
    const d = mkdtempSync(join(base, 'glb-budget-'));
    made.push(d);
    writeFileSync(join(d, 'bad.glb'), 'not a glb at all, just text');
    assert.equal(spawnSync(process.execPath, [cli, d]).status, 2);
  });
  it('exits 1 on a violation and 0 on a good model', () => {
    const d = mkdtempSync(join(base, 'glb-budget-'));
    made.push(d);
    writeFileSync(join(d, 'ok.glb'), makeGlb());
    assert.equal(spawnSync(process.execPath, [cli, d]).status, 0);
    writeFileSync(join(d, 'big.glb'), makeGlb({ triangles: 5001 }));
    assert.equal(spawnSync(process.execPath, [cli, d]).status, 1);
  });
  it('passes the real repo, which has no models', () => {
    assert.equal(spawnSync(process.execPath, [cli]).status, 0);
  });
  it('prints "no models" and exits 0 when the folder is missing', () => {
    const r = spawnSync(process.execPath, [cli, join(base, 'glb-budget-missing-folder')], { encoding: 'utf8' });
    assert.equal(r.status, 0);
    assert.match(r.stdout, /no models/);
  });
});
