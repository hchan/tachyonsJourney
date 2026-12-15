import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { makeGlb, makePng } from './glb-fixtures.ts';
import { countTriangles, GlbError, imageBytes, imageSize, parseGlb, readFloats } from './glb-read.ts';

/** Smallest JPEG-shaped header: SOI, an APP0 segment to skip, then SOF0 with height and width. */
function makeJpeg(width: number, height: number): Uint8Array {
  const b = new Uint8Array(2 + 6 + 19);
  const dv = new DataView(b.buffer);
  dv.setUint16(0, 0xffd8);
  dv.setUint16(2, 0xffe0);
  dv.setUint16(4, 4); // APP0 length, counts itself
  dv.setUint16(8, 0xffc0);
  dv.setUint16(10, 17);
  b[12] = 8;
  dv.setUint16(13, height);
  dv.setUint16(15, width);
  return b;
}

const err = (re: RegExp) => (e: unknown): boolean => e instanceof GlbError && re.test(e.message);

describe('parseGlb errors', () => {
  it('rejects a tiny file', () => {
    assert.throws(() => parseGlb(new Uint8Array(10)), err(/only 10 bytes/));
  });
  it('rejects bad magic', () => {
    const g = makeGlb();
    g[0] = 0;
    assert.throws(() => parseGlb(g), err(/bad magic/));
  });
  it('rejects an unsupported version', () => {
    const g = makeGlb();
    new DataView(g.buffer).setUint32(4, 1, true);
    assert.throws(() => parseGlb(g), err(/unsupported GLB version 1/));
  });
  it('rejects a truncated file', () => {
    const g = makeGlb();
    assert.throws(() => parseGlb(g.subarray(0, g.length - 4)), err(/header says/));
  });
  it('rejects a chunk that runs past the end', () => {
    const g = makeGlb();
    new DataView(g.buffer).setUint32(12, 0xfffff, true);
    assert.throws(() => parseGlb(g), err(/runs past the end/));
  });
  it('rejects bad JSON', () => {
    const g = makeGlb();
    g[20] = 0x7b; // '{{' is not JSON
    g[21] = 0x7b;
    assert.throws(() => parseGlb(g), err(/not valid JSON/));
  });
  it('rejects a GLB with no JSON chunk', () => {
    const g = makeGlb();
    new DataView(g.buffer).setUint32(16, 0x004e4942, true); // relabel JSON chunk as BIN
    assert.throws(() => parseGlb(g), err(/no JSON chunk/));
  });
});

describe('readFloats', () => {
  it('reads the position accessor', async () => {
    const g = parseGlb(makeGlb({ triangles: 2, extent: 4 }));
    const f = await readFloats(g, 0);
    assert.equal(f.length, 18);
    assert.ok(f.every((v) => Math.abs(v) === 2));
  });
  it('reports NaN as is', async () => {
    const f = await readFloats(parseGlb(makeGlb({ nan: true })), 0);
    assert.ok(Number.isNaN(f[0]));
  });
  it('throws on a missing accessor', async () => {
    await assert.rejects(readFloats(parseGlb(makeGlb()), 5), err(/accessor 5 does not exist/));
  });
  it('throws on a missing buffer view', async () => {
    const g = parseGlb(makeGlb());
    g.json.accessors![0]!.bufferView = 9;
    await assert.rejects(readFloats(g, 0), err(/buffer view 9 does not exist/));
  });
  it('throws on an unknown type', async () => {
    const g = parseGlb(makeGlb());
    g.json.accessors![0]!.type = 'VEC9';
    await assert.rejects(readFloats(g, 0), err(/unknown type/));
  });
  it('throws when reading past the view', async () => {
    const g = parseGlb(makeGlb());
    g.json.accessors![0]!.count += 100;
    await assert.rejects(readFloats(g, 0), err(/past its buffer view/));
  });
  it('scales normalised integers', async () => {
    const bin = new Uint8Array([255, 0, 0, 0]);
    const g = {
      json: {
        accessors: [{ bufferView: 0, componentType: 5121, normalized: true, count: 2, type: 'SCALAR' }],
        bufferViews: [{ buffer: 0, byteLength: 2 }],
      },
      bin,
    };
    assert.deepEqual([...(await readFloats(g, 0))], [1, 0]);
  });
});

describe('countTriangles', () => {
  it('counts mode 4, strips, fans and ignores points', () => {
    const g = parseGlb(makeGlb({ triangles: 4 })); // 12 vertices
    const p = g.json.meshes![0]!.primitives[0]!;
    assert.equal(countTriangles(g.json), 4);
    p.mode = 5;
    assert.equal(countTriangles(g.json), 10);
    p.mode = 6;
    assert.equal(countTriangles(g.json), 10);
    p.mode = 0;
    assert.equal(countTriangles(g.json), 0);
  });
  it('is zero without meshes', () => {
    assert.equal(countTriangles({}), 0);
  });
});

describe('imageSize', () => {
  it('reads PNG', () => {
    assert.deepEqual(imageSize(makePng(256, 128)), { width: 256, height: 128 });
  });
  it('reads JPEG past an APP0 segment', () => {
    assert.deepEqual(imageSize(makeJpeg(640, 480)), { width: 640, height: 480 });
  });
  it('returns null for junk', () => {
    assert.equal(imageSize(new Uint8Array(40)), null);
  });
  it('reads an embedded PNG through imageBytes', () => {
    const g = parseGlb(makeGlb({ texture: { width: 32, height: 16 } }));
    assert.deepEqual(imageSize(imageBytes(g, 0)!), { width: 32, height: 16 });
    assert.equal(imageBytes(g, 7), null);
  });
});
