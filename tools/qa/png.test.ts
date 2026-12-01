import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crc32, deflateSync } from 'node:zlib';
import { decodePng, diffImages, encodePng, type Image } from './png.ts';

function solid(w: number, h: number, rgba: [number, number, number, number]): Image {
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set(rgba, i * 4);
  return { width: w, height: h, data };
}
const clone = (i: Image): Image => ({ ...i, data: i.data.slice() });

test('encode then decode round-trips', () => {
  const img = solid(5, 3, [10, 20, 30, 255]);
  img.data.set([200, 100, 50, 128], 4 * 7);
  const back = decodePng(encodePng(img));
  assert.equal(back.width, 5);
  assert.equal(back.height, 3);
  assert.deepEqual([...back.data], [...img.data]);
});

function framed(type: string, body: Buffer): Buffer {
  const out = Buffer.alloc(12 + body.length);
  out.writeUInt32BE(body.length, 0);
  out.write(type, 4, 'latin1');
  body.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + body.length)), 8 + body.length);
  return out;
}

test('decodes filtered rows and RGB (hand-built Sub filter, colour type 2)', () => {
  // 2x1 RGB, filter 1 (Sub): the second pixel is stored as a delta from the first.
  const raw = Buffer.from([1, 10, 20, 30, 5, 5, 5]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(2, 0);
  ihdr.writeUInt32BE(1, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    framed('IHDR', ihdr),
    framed('IDAT', deflateSync(raw)),
    framed('IEND', Buffer.alloc(0)),
  ]);
  assert.deepEqual([...decodePng(png).data], [10, 20, 30, 255, 15, 25, 35, 255]);
});

test('rejects non-PNG input', () => {
  assert.throws(() => decodePng(Buffer.from('hello world')), /not a PNG/);
});

test('identical images pass', () => {
  const a = solid(20, 20, [1, 2, 3, 255]);
  const r = diffImages(a, clone(a));
  assert.equal(r.ok, true);
  assert.equal(r.diffPixels, 0);
});

test('a 1-pixel change is caught', () => {
  const a = solid(20, 20, [1, 2, 3, 255]);
  const b = clone(a);
  b.data.set([255, 255, 255, 255], (7 * 20 + 9) * 4);
  const r = diffImages(a, b);
  assert.equal(r.ok, false);
  assert.equal(r.diffPixels, 1);
  assert.deepEqual([...r.diffImage.data.subarray((7 * 20 + 9) * 4, (7 * 20 + 9) * 4 + 4)], [255, 0, 0, 255]);
});

test('sub-threshold noise is ignored', () => {
  const a = solid(20, 20, [100, 100, 100, 255]);
  const b = clone(a);
  for (let i = 0; i < 400; i++) b.data[i * 4] = 100 + (i % 2 ? 8 : -8);
  assert.equal(diffImages(a, b, { tolerance: 8 }).ok, true);
  assert.equal(diffImages(a, b, { tolerance: 7 }).ok, false);
});

test('pixel budget allows a few differing pixels', () => {
  const a = solid(10, 10, [0, 0, 0, 255]);
  const b = clone(a);
  b.data.set([255, 0, 0, 255], 0);
  b.data.set([255, 0, 0, 255], 4);
  assert.equal(diffImages(a, b, { maxDiffPixels: 2 }).ok, true);
  assert.equal(diffImages(a, b, { maxDiffPixels: 1 }).ok, false);
});

test('masked regions are ignored; size mismatch fails', () => {
  const a = solid(10, 10, [0, 0, 0, 255]);
  const b = clone(a);
  b.data.set([255, 255, 255, 255], (5 * 10 + 5) * 4);
  assert.equal(diffImages(a, b, { masks: [{ x: 4, y: 4, w: 3, h: 3 }] }).ok, true);
  const r = diffImages(a, solid(11, 10, [0, 0, 0, 255]));
  assert.equal(r.ok, false);
  assert.equal(r.sizeMismatch, true);
});
