// In-memory GLB builder for tests (T-0165). Nothing is written to disk.

export interface MakeGlbOptions {
  /** Triangles in one mode-4 primitive (default 12). */
  triangles?: number;
  /** Half-size of the cube-ish extent in units; vertices span -extent/2..extent/2 (default 1). */
  extent?: number;
  /** Number of scenes (default 1). */
  scenes?: number;
  /** Put NaN in the first position. */
  nan?: boolean;
  /** Embed a PNG header of this width and height as an image. */
  texture?: { width: number; height: number };
  /** Add an image with an external uri. */
  uri?: string;
}

export function makePng(width: number, height: number): Uint8Array {
  const b = new Uint8Array(33);
  const dv = new DataView(b.buffer);
  dv.setUint32(0, 0x89504e47);
  dv.setUint32(4, 0x0d0a1a0a);
  dv.setUint32(8, 13);
  dv.setUint32(12, 0x49484452);
  dv.setUint32(16, width);
  dv.setUint32(20, height);
  return b;
}

const pad4 = (n: number): number => (n + 3) & ~3;

export function makeGlb(o: MakeGlbOptions = {}): Uint8Array {
  const tris = o.triangles ?? 12;
  const half = (o.extent ?? 1) / 2;
  const vertCount = tris * 3;
  const pos = new Float32Array(vertCount * 3);
  for (let i = 0; i < vertCount; i++) {
    // Alternate corners so the bounding box is exactly +-half on each axis.
    pos[i * 3] = i % 2 === 0 ? -half : half;
    pos[i * 3 + 1] = i % 3 === 0 ? -half : half;
    pos[i * 3 + 2] = i % 5 === 0 ? -half : half;
  }
  if (o.nan && pos.length > 0) pos[0] = Number.NaN;
  const png = o.texture ? makePng(o.texture.width, o.texture.height) : null;
  const posBytes = new Uint8Array(pos.buffer);
  const posLen = pad4(posBytes.length);
  const binLen = posLen + (png ? pad4(png.length) : 0);
  const bin = new Uint8Array(binLen);
  bin.set(posBytes, 0);
  if (png) bin.set(png, posLen);

  const json: Record<string, unknown> = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: Array.from({ length: o.scenes ?? 1 }, () => ({ nodes: [0] })),
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, mode: 4 }] }],
    accessors: [{ bufferView: 0, componentType: 5126, count: vertCount, type: 'VEC3' }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: posBytes.length }],
    buffers: [{ byteLength: binLen }],
  };
  const images: Record<string, unknown>[] = [];
  if (png) {
    (json.bufferViews as unknown[]).push({ buffer: 0, byteOffset: posLen, byteLength: png.length });
    images.push({ bufferView: 1, mimeType: 'image/png' });
  }
  if (o.uri) images.push({ uri: o.uri });
  if (images.length > 0) json.images = images;

  const jsonBytes = new TextEncoder().encode(JSON.stringify(json));
  const jsonLen = pad4(jsonBytes.length);
  const total = 12 + 8 + jsonLen + 8 + binLen;
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true);
  dv.setUint32(4, 2, true);
  dv.setUint32(8, total, true);
  dv.setUint32(12, jsonLen, true);
  dv.setUint32(16, 0x4e4f534a, true);
  out.fill(0x20, 20, 20 + jsonLen);
  out.set(jsonBytes, 20);
  const bo = 20 + jsonLen;
  dv.setUint32(bo, binLen, true);
  dv.setUint32(bo + 4, 0x004e4942, true);
  out.set(bin, bo + 8);
  return out;
}
