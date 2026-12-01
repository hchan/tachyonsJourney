// Art provenance check (T-0114): every file under public/assets/3d/ and public/assets/sprites/
// needs art/provenance/<same path>.json (schema: art/provenance/README.md).
// Usage: node tools/ci/art-provenance.ts [repoRoot]
// Exit 0 all good, 1 any problem (one line each), 2 usage.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export interface Allowed {
  name: string;
  // Matches the stage's model repo id (or, when model is null, the tool name).
  match: RegExp;
  licences: string[];
}

export const ALLOW_LIST: Allowed[] = [
  { name: 'SDXL 1.0 base', match: /^stabilityai\/stable-diffusion-xl-base-1\.0$/i, licences: ['CreativeML Open RAIL++-M'] },
  { name: 'FLUX.1 schnell', match: /^black-forest-labs\/FLUX\.1-schnell$/i, licences: ['Apache-2.0'] },
  { name: 'TripoSR', match: /^stabilityai\/TripoSR$/i, licences: ['MIT'] },
  { name: 'rembg u2net', match: /^u2net$/i, licences: ['Apache-2.0'] },
  { name: 'rembg isnet', match: /^isnet-general-use$/i, licences: ['Apache-2.0'] },
  { name: 'BiRefNet', match: /^ZhengPeng7\/BiRefNet(_[\w-]+)?$/i, licences: ['MIT'] },
  { name: 'Stable Fast 3D', match: /^stabilityai\/stable-fast-3d$/i, licences: ['Stability AI Community License'] },
  { name: 'Blender', match: /^blender$/i, licences: ['GPL-3.0-or-later', 'GPL-3.0-only', 'GPL-2.0-or-later'] },
  { name: 'gltf-transform', match: /^(@gltf-transform\/cli|gltf-transform)$/i, licences: ['MIT'] },
  { name: 'gltfpack', match: /^gltfpack$/i, licences: ['MIT'] },
];

// A denied model is always an error, even if someone adds it to the allow-list.
export const DENY_LIST: RegExp[] = [/hunyuan3d/i, /flux\.1[-_ ]?\[?dev/i, /briaai/i, /rmbg/i];

const TIERS = ['hero', 'prop', 'sprite'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const SHA = /^[0-9a-f]{64}$/;
// Manifests never hold a host, IP, user name, local path or token.
const LEAK = /\b\d{1,3}(\.\d{1,3}){3}\b|\/Users\/|\/home\/|[A-Za-z]:\\|\bhf_[A-Za-z0-9]{10,}/;

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

const str = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

export function checkManifest(rel: string, file: string, m: Record<string, unknown>): string[] {
  const out: string[] = [];
  const bad = (msg: string) => out.push(`${rel}: ${msg}`);
  if (m.asset !== rel) bad(`asset must be "${rel}"`);
  const actual = createHash('sha256').update(readFileSync(file)).digest('hex');
  if (!str(m.sha256) || !SHA.test(m.sha256)) bad('sha256 must be 64 hex characters');
  else if (m.sha256 !== actual) bad(`sha256 mismatch (file is ${actual})`);
  if (!str(m.tier) || !TIERS.includes(m.tier)) bad(`tier must be one of ${TIERS.join(', ')}`);
  if (!str(m.prompt)) bad('prompt is empty');
  if (typeof m.negativePrompt !== 'string') bad('negativePrompt must be a string');
  if (!Array.isArray(m.seeds) || !m.seeds.every((s) => Number.isInteger(s))) bad('seeds must be an array of integers');
  if (!str(m.conceptSha256) || !SHA.test(m.conceptSha256)) bad('conceptSha256 must be 64 hex characters');
  if (!str(m.approvedBy)) bad('approvedBy is empty');
  else if (m.approvedBy !== 'owner') bad('approvedBy must be "owner"');
  if (!str(m.approvedOn) || !DATE.test(m.approvedOn)) bad('approvedOn must be YYYY-MM-DD');

  if (!Array.isArray(m.stages) || m.stages.length === 0) bad('stages must be a non-empty array');
  else {
    m.stages.forEach((raw, i) => {
      const s = (raw ?? {}) as Record<string, unknown>;
      const at = `stages[${i}]`;
      if (!str(s.stage)) bad(`${at}.stage is empty`);
      if (!str(s.tool)) bad(`${at}.tool is empty`);
      if (s.model !== null && !str(s.model)) bad(`${at}.model must be a repo id or null`);
      if (!str(s.revision)) bad(`${at}.revision is empty`);
      if (!str(s.licence)) bad(`${at}.licence is empty`);
      if (!str(s.licenceUrl)) bad(`${at}.licenceUrl is empty`);
      if (!str(s.checked) || !DATE.test(s.checked)) bad(`${at}.checked must be YYYY-MM-DD`);
      const id = str(s.model) ? s.model : str(s.tool) ? s.tool : '';
      const names = [s.model, s.tool].filter(str);
      if (names.some((n) => DENY_LIST.some((d) => d.test(n)))) {
        bad(`${at} uses denied model or tool "${names.join(' / ')}"`);
        return;
      }
      if (!id) return;
      const entry = ALLOW_LIST.find((a) => a.match.test(id));
      if (!entry) bad(`${at} model "${id}" is not on the allow-list`);
      else if (!entry.licences.includes(s.licence as string))
        bad(`${at} licence "${String(s.licence)}" does not match ${entry.name} (expected ${entry.licences.join(' or ')})`);
    });
  }
  if (LEAK.test(JSON.stringify(m))) bad('manifest contains a host, IP, user path or token');
  return out;
}

export function checkAll(root: string): string[] {
  const problems: string[] = [];
  const assets = join(root, 'public', 'assets');
  for (const sub of ['3d', 'sprites']) {
    for (const f of walk(join(assets, sub)).sort()) {
      const rel = relative(assets, f).split('\\').join('/');
      const mf = join(root, 'art', 'provenance', `${rel}.json`);
      if (!existsSync(mf) || !statSync(mf).isFile()) {
        problems.push(`${rel}: missing manifest art/provenance/${rel}.json`);
        continue;
      }
      let m: unknown;
      try {
        m = JSON.parse(readFileSync(mf, 'utf8'));
      } catch {
        problems.push(`${rel}: manifest is not valid JSON`);
        continue;
      }
      if (typeof m !== 'object' || m === null || Array.isArray(m)) problems.push(`${rel}: manifest must be an object`);
      else problems.push(...checkManifest(rel, f, m as Record<string, unknown>));
    }
  }
  return problems;
}

if (process.argv[1] === import.meta.filename) {
  if (process.argv.length > 3) {
    console.error('usage: node tools/ci/art-provenance.ts [repoRoot]');
    process.exit(2);
  }
  const root = process.argv[2] ?? join(import.meta.dirname, '..', '..');
  const problems = checkAll(root);
  for (const p of problems) console.error(`art-provenance: ${p}`);
  process.exit(problems.length ? 1 : 0);
}
