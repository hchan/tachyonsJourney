// Minimal GLB reader for the budget validator (T-0165). Node only, no dependency beyond three's
// bundled meshopt decoder. Not part of `gate` yet.
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export interface GltfJson {
  asset?: { version?: string };
  scene?: number;
  scenes?: unknown[];
  buffers?: { uri?: string; byteLength: number; extensions?: Record<string, unknown> }[];
  bufferViews?: GltfBufferView[];
  accessors?: GltfAccessor[];
  meshes?: { primitives: GltfPrimitive[] }[];
  images?: { uri?: string; bufferView?: number; mimeType?: string }[];
  [key: string]: unknown;
}
export interface GltfBufferView {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
  byteStride?: number;
  extensions?: { EXT_meshopt_compression?: MeshoptExt };
}
export interface MeshoptExt {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
  byteStride: number;
  mode: 'ATTRIBUTES' | 'TRIANGLES' | 'INDICES';
  count: number;
  filter?: 'NONE' | 'OCTAHEDRAL' | 'QUATERNION' | 'EXPONENTIAL';
}
export interface GltfAccessor {
  bufferView?: number;
  byteOffset?: number;
  componentType: number;
  normalized?: boolean;
  count: number;
  type: string;
  min?: number[];
  max?: number[];
}
export interface GltfPrimitive {
  attributes: Record<string, number>;
  indices?: number;
  mode?: number;
}
export interface Glb {
  json: GltfJson;
  bin: Uint8Array | null;
}

export class GlbError extends Error {}

const MAGIC = 0x46546c67;
const CHUNK_JSON = 0x4e4f534a;
const CHUNK_BIN = 0x004e4942;

export function parseGlb(buf: Uint8Array): Glb {
  if (buf.length < 20) throw new GlbError(`not a GLB: only ${buf.length} bytes`);
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (dv.getUint32(0, true) !== MAGIC) throw new GlbError('not a GLB: bad magic');
  if (dv.getUint32(4, true) !== 2) throw new GlbError(`unsupported GLB version ${dv.getUint32(4, true)}`);
  const total = dv.getUint32(8, true);
  if (total > buf.length) throw new GlbError(`GLB header says ${total} bytes, file has ${buf.length}`);
  let json: GltfJson | null = null;
  let bin: Uint8Array | null = null;
  let off = 12;
  while (off + 8 <= total) {
    const len = dv.getUint32(off, true);
    const type = dv.getUint32(off + 4, true);
    const start = off + 8;
    if (start + len > total) throw new GlbError('GLB chunk runs past the end of the file');
    if (type === CHUNK_JSON && json === null) {
      try {
        json = JSON.parse(new TextDecoder().decode(buf.subarray(start, start + len))) as GltfJson;
      } catch {
        throw new GlbError('GLB JSON chunk is not valid JSON');
      }
    } else if (type === CHUNK_BIN && bin === null) {
      bin = buf.subarray(start, start + len);
    }
    off = start + len;
  }
  if (json === null) throw new GlbError('GLB has no JSON chunk');
  return { json, bin };
}

function accessorCountFor(json: GltfJson, p: GltfPrimitive): number {
  const idx = p.indices !== undefined ? json.accessors?.[p.indices] : json.accessors?.[p.attributes['POSITION'] ?? -1];
  return idx?.count ?? 0;
}

/** Mode 4 (triangles) is count/3; 5 (strip) and 6 (fan) are count-2; other modes draw no triangles. */
export function countTriangles(json: GltfJson): number {
  let tris = 0;
  for (const mesh of json.meshes ?? []) {
    for (const p of mesh.primitives) {
      const n = accessorCountFor(json, p);
      const mode = p.mode ?? 4;
      if (mode === 4) tris += Math.floor(n / 3);
      else if (mode === 5 || mode === 6) tris += Math.max(n - 2, 0);
    }
  }
  return tris;
}

/** Width and height of a PNG, JPEG or WebP, read from the header. Null when unrecognised. */
export function imageSize(b: Uint8Array): { width: number; height: number } | null {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b.length >= 24 && dv.getUint32(0) === 0x89504e47 && dv.getUint32(4) === 0x0d0a1a0a) {
    return { width: dv.getUint32(16), height: dv.getUint32(20) };
  }
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    let o = 2;
    while (o + 9 < b.length) {
      if (b[o] !== 0xff) {
        o++;
        continue;
      }
      const m = b[o + 1] as number;
      if (m === 0xff || m === 0x00 || m === 0x01 || (m >= 0xd0 && m <= 0xd8)) {
        o += m === 0xff ? 1 : 2;
        continue;
      }
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
        return { height: dv.getUint16(o + 5), width: dv.getUint16(o + 7) };
      }
      o += 2 + dv.getUint16(o + 2);
    }
    return null;
  }
  const tag = (o: number): string => String.fromCharCode(...b.subarray(o, o + 4));
  if (b.length >= 30 && tag(0) === 'RIFF' && tag(8) === 'WEBP') {
    const kind = tag(12);
    if (kind === 'VP8 ') return { width: dv.getUint16(26, true) & 0x3fff, height: dv.getUint16(28, true) & 0x3fff };
    if (kind === 'VP8L') {
      const bits = dv.getUint32(21, true);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (kind === 'VP8X') {
      const u24 = (o: number): number => (b[o] as number) | ((b[o + 1] as number) << 8) | ((b[o + 2] as number) << 16);
      return { width: u24(24) + 1, height: u24(27) + 1 };
    }
  }
  return null;
}

const COMPONENTS: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
const CT_SIZE: Record<number, number> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };

function viewBytes(glb: Glb, view: GltfBufferView): { data: Uint8Array; stride: number | undefined } {
  const ext = view.extensions?.EXT_meshopt_compression;
  if (ext) {
    if (!glb.bin) throw new GlbError('meshopt buffer view but no BIN chunk');
    const src = glb.bin.subarray(ext.byteOffset ?? 0, (ext.byteOffset ?? 0) + ext.byteLength);
    const out = new Uint8Array(ext.count * ext.byteStride);
    MeshoptDecoder.decodeGltfBuffer(out, ext.count, ext.byteStride, src, ext.mode, ext.filter ?? 'NONE');
    return { data: out, stride: ext.byteStride };
  }
  if (!glb.bin) throw new GlbError('buffer view but no BIN chunk');
  const o = view.byteOffset ?? 0;
  return { data: glb.bin.subarray(o, o + view.byteLength), stride: view.byteStride };
}

/** All values of an accessor as floats (normalised integers are scaled to 0..1 / -1..1). */
export async function readFloats(glb: Glb, accessorIndex: number): Promise<Float32Array> {
  await MeshoptDecoder.ready;
  const acc = glb.json.accessors?.[accessorIndex];
  if (!acc) throw new GlbError(`accessor ${accessorIndex} does not exist`);
  const comps = COMPONENTS[acc.type];
  const size = CT_SIZE[acc.componentType];
  if (comps === undefined || size === undefined) throw new GlbError(`accessor ${accessorIndex} has an unknown type`);
  const out = new Float32Array(acc.count * comps);
  if (acc.bufferView === undefined) return out;
  const view = glb.json.bufferViews?.[acc.bufferView];
  if (!view) throw new GlbError(`buffer view ${acc.bufferView} does not exist`);
  const { data, stride } = viewBytes(glb, view);
  const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const step = stride ?? size * comps;
  const base = acc.byteOffset ?? 0;
  const norm = acc.normalized === true;
  for (let i = 0; i < acc.count; i++) {
    for (let c = 0; c < comps; c++) {
      const o = base + i * step + c * size;
      if (o + size > data.length) throw new GlbError(`accessor ${accessorIndex} reads past its buffer view`);
      let v: number;
      switch (acc.componentType) {
        case 5126: v = dv.getFloat32(o, true); break;
        case 5120: v = dv.getInt8(o); if (norm) v = Math.max(v / 127, -1); break;
        case 5121: v = dv.getUint8(o); if (norm) v /= 255; break;
        case 5122: v = dv.getInt16(o, true); if (norm) v = Math.max(v / 32767, -1); break;
        case 5123: v = dv.getUint16(o, true); if (norm) v /= 65535; break;
        default: v = dv.getUint32(o, true);
      }
      out[i * comps + c] = v;
    }
  }
  return out;
}

/** Bytes of image `i` stored in the BIN chunk; null when it has no buffer view. */
export function imageBytes(glb: Glb, i: number): Uint8Array | null {
  const img = glb.json.images?.[i];
  if (!img || img.bufferView === undefined || !glb.bin) return null;
  const v = glb.json.bufferViews?.[img.bufferView];
  if (!v) return null;
  const o = v.byteOffset ?? 0;
  return glb.bin.subarray(o, o + v.byteLength);
}
