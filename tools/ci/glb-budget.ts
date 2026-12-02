// GLB budget validator (T-0165). Checks every .glb under public/assets/models against per-tier
// triangle, texture and size budgets. Exits 1 on a violation, 2 when a file is not a GLB.
// OWNER DECISION: these budgets differ from GPU-ART s4 and T-0113 (5k hero / 2k prop); the owner
// confirms. Part of `gate` (T-0838).
// Usage: node tools/ci/glb-budget.ts [dirOrFile]
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { countTriangles, GlbError, imageBytes, imageSize, parseGlb, readFloats } from './glb-read.ts';

export type Tier = 'hero' | 'prop' | 'crowd';

export const TRIANGLE_BUDGET: Record<Tier, number> = { hero: 15000, prop: 5000, crowd: 1000 };
export const TEXTURE_BUDGET: Record<Tier, number> = { hero: 1024, prop: 512, crowd: 512 };
export const MAX_EXTENT = 10; // units; the largest bounding-box side of a sane model
export const MIN_EXTENT = 0.001;
export const CHAPTER_BYTES = 1.5 * 1024 * 1024;
export const TOTAL_BYTES = 6 * 1024 * 1024;

export function tierOf(rel: string): Tier {
  const name = rel.toLowerCase();
  if (name.includes('hero')) return 'hero';
  if (name.includes('crowd')) return 'crowd';
  return 'prop';
}

export async function validateGlb(rel: string, buf: Uint8Array, tier: Tier): Promise<string[]> {
  const glb = parseGlb(buf); // throws GlbError on a non-GLB
  const { json } = glb;
  const out: string[] = [];
  const say = (m: string): number => out.push(`${rel}: ${m}`);

  const scenes = json.scenes?.length ?? 0;
  if (scenes !== 1) say(`has ${scenes} scenes, expected exactly 1`);

  for (const b of json.buffers ?? []) if (b.uri !== undefined && !b.uri.startsWith('data:')) say(`buffer uses external uri "${b.uri}"`);
  for (const img of json.images ?? []) if (img.uri !== undefined) say(`image uses external uri "${img.uri.slice(0, 60)}"`);

  const tris = countTriangles(json);
  if (tris > TRIANGLE_BUDGET[tier]) say(`${tris} triangles exceeds the ${tier} budget of ${TRIANGLE_BUDGET[tier]}`);

  const maxTex = TEXTURE_BUDGET[tier];
  (json.images ?? []).forEach((_, i) => {
    const bytes = imageBytes(glb, i);
    if (!bytes) return;
    const size = imageSize(bytes);
    if (!size) return say(`image ${i} has an unrecognised format`);
    if (Math.max(size.width, size.height) > maxTex) say(`texture ${size.width}x${size.height} exceeds the ${tier} limit of ${maxTex}px`);
  });

  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let nonFinite = 0;
  for (const mesh of json.meshes ?? []) {
    for (const p of mesh.primitives) {
      for (const [attr, idx] of Object.entries(p.attributes)) {
        const f = await readFloats(glb, idx);
        for (const v of f) if (!Number.isFinite(v)) nonFinite++;
        if (attr !== 'POSITION') continue;
        for (let i = 0; i + 2 < f.length; i += 3) {
          for (let c = 0; c < 3; c++) {
            const v = f[i + c] as number;
            if (!Number.isFinite(v)) continue;
            if (v < (min[c] as number)) min[c] = v;
            if (v > (max[c] as number)) max[c] = v;
          }
        }
      }
    }
  }
  if (nonFinite > 0) say(`${nonFinite} NaN or Infinity value(s) in vertex data`);
  if (Number.isFinite(min[0])) {
    const ext = [0, 1, 2].map((c) => (max[c] as number) - (min[c] as number));
    const biggest = Math.max(...ext);
    if (biggest > MAX_EXTENT) say(`bounding box is ${biggest.toFixed(2)} units across, over the ${MAX_EXTENT} unit limit`);
    else if (biggest < MIN_EXTENT) say(`bounding box is ${biggest} units across, under the ${MIN_EXTENT} unit minimum`);
  }
  return out;
}

export interface SizedFile {
  rel: string;
  bytes: number;
}

/** Chapter is the first folder under `models/` (or the first folder when there is no `models/`). */
export function chapterOf(rel: string): string {
  const parts = rel.split(/[\\/]/);
  const i = parts.indexOf('models');
  return parts.length > i + 2 ? (parts[i + 1] as string) : '(none)';
}

export function validateTotals(files: SizedFile[]): string[] {
  const out: string[] = [];
  const per = new Map<string, number>();
  let total = 0;
  for (const f of files) {
    total += f.bytes;
    const c = chapterOf(f.rel);
    per.set(c, (per.get(c) ?? 0) + f.bytes);
  }
  for (const [c, n] of per) if (n > CHAPTER_BYTES) out.push(`chapter ${c}: ${n} bytes exceeds the ${CHAPTER_BYTES} byte budget`);
  if (total > TOTAL_BYTES) out.push(`total: ${total} bytes exceeds the ${TOTAL_BYTES} byte budget`);
  return out;
}

function findGlbs(path: string): string[] {
  if (!existsSync(path)) return [];
  if (statSync(path).isFile()) return [path];
  return readdirSync(path, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? findGlbs(join(path, e.name)) : e.name.endsWith('.glb') ? [join(path, e.name)] : []))
    .sort();
}

if (import.meta.filename === process.argv[1]) {
  const root = join(import.meta.dirname, '..', '..');
  const target = process.argv[2] ?? join(root, 'public', 'assets', 'models');
  const base = statSync(target, { throwIfNoEntry: false })?.isDirectory() ? target : join(target, '..');
  const files = findGlbs(target);
  const problems: string[] = [];
  const sized: SizedFile[] = [];
  let bad = false;
  for (const file of files) {
    const rel = relative(base, file).split(sep).join('/');
    const buf = readFileSync(file);
    sized.push({ rel: `models/${rel}`, bytes: buf.length });
    try {
      problems.push(...(await validateGlb(rel, buf, tierOf(rel))));
    } catch (e) {
      if (!(e instanceof GlbError)) throw e;
      console.error(`glb-budget: ${rel}: ${e.message}`);
      bad = true;
    }
  }
  if (bad) process.exit(2);
  problems.push(...validateTotals(sized));
  for (const p of problems) console.error(`glb-budget: ${p}`);
  if (problems.length > 0) process.exit(1);
  if (files.length === 0) console.log('glb-budget: no models');
  else console.log(`glb-budget: ${files.length} model(s) within budget`);
}
