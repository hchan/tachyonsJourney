// Small PNG reader/writer on node:zlib plus a pixel diff. No dependencies.
// Reads 8-bit greyscale/RGB/RGBA (colour types 0, 2, 6), non-interlaced. Output is always RGBA.
import { deflateSync, inflateSync } from 'node:zlib';

export interface Image {
  width: number;
  height: number;
  /** RGBA, 4 bytes per pixel, row-major. */
  data: Uint8Array;
}

const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function decodePng(buf: Uint8Array): Image {
  const b = Buffer.from(buf);
  if (b.length < 8 || !b.subarray(0, 8).equals(SIG)) throw new Error('not a PNG');
  let pos = 8;
  let width = 0;
  let height = 0;
  let colorType = -1;
  const idat: Buffer[] = [];
  while (pos + 8 <= b.length) {
    const len = b.readUInt32BE(pos);
    const type = b.toString('latin1', pos + 4, pos + 8);
    const body = b.subarray(pos + 8, pos + 8 + len);
    if (body.length !== len) throw new Error('truncated PNG');
    pos += 12 + len;
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      colorType = body[9]!;
      if (body[8] !== 8) throw new Error(`unsupported bit depth ${body[8]}`);
      if (body[12] !== 0) throw new Error('interlaced PNG not supported');
      if (colorType !== 0 && colorType !== 2 && colorType !== 6)
        throw new Error(`unsupported colour type ${colorType}`);
    } else if (type === 'IDAT') idat.push(body);
    else if (type === 'IEND') break;
  }
  if (width === 0 || height === 0) throw new Error('missing IHDR');
  const bpp = colorType === 0 ? 1 : colorType === 2 ? 3 : 4;
  const stride = width * bpp;
  const raw = inflateSync(Buffer.concat(idat));
  if (raw.length < (stride + 1) * height) throw new Error('short image data');
  const px = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const ft = raw[y * (stride + 1)]!;
    const src = y * (stride + 1) + 1;
    const row = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[row + x - bpp]! : 0;
      const up = y > 0 ? px[row - stride + x]! : 0;
      const c = x >= bpp && y > 0 ? px[row - stride + x - bpp]! : 0;
      let v = raw[src + x]!;
      if (ft === 1) v += a;
      else if (ft === 2) v += up;
      else if (ft === 3) v += (a + up) >> 1;
      else if (ft === 4) {
        const p = a + up - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c;
      } else if (ft !== 0) throw new Error(`bad filter ${ft}`);
      px[row + x] = v & 255;
    }
  }
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    if (bpp === 1) {
      data.set([px[i]!, px[i]!, px[i]!, 255], i * 4);
    } else if (bpp === 3) {
      data.set([px[i * 3]!, px[i * 3 + 1]!, px[i * 3 + 2]!, 255], i * 4);
    } else data.set(px.subarray(i * 4, i * 4 + 4), i * 4);
  }
  return { width, height, data };
}

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const x of buf) c = CRC[(c ^ x) & 255]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, body: Buffer): Buffer {
  const out = Buffer.alloc(12 + body.length);
  out.writeUInt32BE(body.length, 0);
  out.write(type, 4, 'latin1');
  body.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + body.length)), 8 + body.length);
  return out;
}

/** Encode RGBA as an unfiltered 8-bit RGBA PNG. */
export function encodePng(img: Image): Buffer {
  const { width, height, data } = img;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++)
    Buffer.from(data.buffer, data.byteOffset + y * width * 4, width * 4).copy(
      raw,
      y * (width * 4 + 1) + 1,
    );
  return Buffer.concat([
    SIG,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DiffOptions {
  /** A pixel differs when any channel differs by MORE than this (0-255). Default 8. */
  tolerance?: number;
  /** Pass while differing pixels <= this. Default 0. */
  maxDiffPixels?: number;
  /** Regions ignored in both images (e.g. the 3D canvas). */
  masks?: Rect[];
}

export interface DiffResult {
  ok: boolean;
  diffPixels: number;
  sizeMismatch: boolean;
  /** Red where different, dimmed baseline elsewhere, blue-grey in masks. */
  diffImage: Image;
}

export function diffImages(a: Image, b: Image, opts: DiffOptions = {}): DiffResult {
  const tol = opts.tolerance ?? 8;
  const budget = opts.maxDiffPixels ?? 0;
  if (a.width !== b.width || a.height !== b.height) {
    const w = Math.max(a.width, b.width);
    const h = Math.max(a.height, b.height);
    const d = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i++) d.set([255, 0, 0, 255], i * 4);
    return { ok: false, diffPixels: w * h, sizeMismatch: true, diffImage: { width: w, height: h, data: d } };
  }
  const { width, height } = a;
  const out = new Uint8Array(width * height * 4);
  const masked = (x: number, y: number): boolean =>
    (opts.masks ?? []).some((m) => x >= m.x && x < m.x + m.w && y >= m.y && y < m.y + m.h);
  let diffPixels = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (masked(x, y)) {
        out.set([90, 100, 140, 255], i);
        continue;
      }
      let differs = false;
      for (let c = 0; c < 4; c++) if (Math.abs(a.data[i + c]! - b.data[i + c]!) > tol) differs = true;
      if (differs) {
        diffPixels++;
        out.set([255, 0, 0, 255], i);
      } else {
        const g = Math.round(a.data[i]! * 0.3 + a.data[i + 1]! * 0.4 + a.data[i + 2]! * 0.3) >> 1;
        out.set([g, g, g, 255], i);
      }
    }
  }
  return { ok: diffPixels <= budget, diffPixels, sizeMismatch: false, diffImage: { width, height, data: out } };
}
