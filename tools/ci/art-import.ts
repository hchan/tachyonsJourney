// Art import (T-0169): bring ONE approved GLB into the repo.
// Order: validate (T-0165) and check provenance (T-0114) and the licence row first, so a bad input
// writes nothing; then copy the GLB, write its provenance manifest, append the LICENSES.md row
// (T-0166) and rewrite the model manifest (T-0168). All texts, including the manifest (which also
// checks every GLB already in models/), are built before the first write; if a write fails the new
// GLB and provenance file are removed again.
// Usage: node tools/ci/art-import.ts <file.glb> <provenance.json> [--root <repoRoot>]
// The chapter id and file name come from the provenance "asset" field: models/<chapter>/<name>.glb.
// Run by hand this writes the real public/assets/LICENSES.md; tests pass a temp root.
// Exit 0 imported, 1 refused (one line per problem), 2 usage.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checkManifest as checkProvenance } from './art-provenance.ts';
import { aiRow, appendRow } from './asset-licences.ts';
import { chaptersOf, collectEntries, ManifestError, renderManifest } from './asset-manifest.ts';
import { tierOf, validateGlb } from './glb-budget.ts';
import { GlbError } from './glb-read.ts';

export class ImportError extends Error {
  problems: string[];
  constructor(problems: string[]) {
    super(problems.join('\n'));
    this.problems = problems;
  }
}

export interface ImportResult {
  asset: string;
  glb: string;
  provenance: string;
}

export async function importArt(
  root: string,
  glbFile: string,
  provenanceFile: string,
): Promise<ImportResult> {
  const fail = (...p: string[]): never => {
    throw new ImportError(p);
  };
  let m: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(readFileSync(provenanceFile, 'utf8'));
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))
      return fail('provenance must be a JSON object');
    m = parsed as Record<string, unknown>;
  } catch (e) {
    if (e instanceof ImportError) throw e;
    if (e instanceof SyntaxError) return fail('provenance is not readable JSON');
    return fail(`${provenanceFile}: cannot read`);
  }
  const asset = m['asset'];
  const match = typeof asset === 'string' ? /^models\/([^/]+)\/([\w.-]+\.glb)$/.exec(asset) : null;
  if (!match) return fail('provenance asset must be models/<chapter-id>/<name>.glb');
  const rel = asset as string;
  const inModels = rel.slice('models/'.length);

  try {
    chaptersOf(inModels);
  } catch (e) {
    if (e instanceof ManifestError) return fail(e.message);
    throw e;
  }

  let buf: Buffer;
  try {
    buf = readFileSync(glbFile);
  } catch {
    return fail(`${glbFile}: cannot read`);
  }
  let problems: string[];
  try {
    problems = await validateGlb(inModels, buf, tierOf(inModels));
  } catch (e) {
    if (e instanceof GlbError) return fail(`${rel}: ${e.message}`);
    throw e;
  }
  problems.push(...checkProvenance(rel, glbFile, m));

  const dest = join(root, 'public', 'assets', rel);
  const provDest = join(root, 'art', 'provenance', `${rel}.json`);
  if (existsSync(dest) || existsSync(provDest)) problems.push(`${rel}: already imported`);
  const licFile = join(root, 'public', 'assets', 'LICENSES.md');
  // Safe: the cast only types the value; every field is read through typeof/String() below and an
  // absent or non-object stage is caught by checkProvenance, which adds a problem before any write.
  const stage = (Array.isArray(m['stages']) ? m['stages'][0] : undefined) as
    Record<string, unknown> | undefined;
  const md = existsSync(licFile) ? readFileSync(licFile, 'utf8') : '';
  let newMd = md;
  if (problems.length === 0 && stage) {
    try {
      const model = typeof stage['model'] === 'string' ? stage['model'] : String(stage['tool']);
      newMd = appendRow(
        md,
        aiRow(
          rel,
          model,
          String(stage['licence']),
          `art/provenance/${rel}.json`,
          String(stage['tool']),
        ),
      );
    } catch (e) {
      problems.push(`${rel}: ${(e as Error).message}`);
    }
  }
  if (problems.length > 0) throw new ImportError(problems);

  // Build the manifest text first: existing GLBs are checked, the new one is read from a scratch dir.
  let manifestText: string;
  const stageDir = mkdtempSync(join(tmpdir(), 'art-import-'));
  try {
    const staged = join(stageDir, 'assets', rel);
    mkdirSync(dirname(staged), { recursive: true });
    writeFileSync(staged, buf);
    const entries = [
      ...(await collectEntries(join(root, 'public'))),
      ...(await collectEntries(stageDir)),
    ].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
    manifestText = renderManifest(entries);
  } catch (e) {
    if (e instanceof ManifestError || e instanceof GlbError) return fail(`models: ${e.message}`);
    throw e;
  } finally {
    rmSync(stageDir, { recursive: true, force: true });
  }

  const out = join(root, 'src', 'three', 'assets', 'modelManifest.ts');
  try {
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(glbFile, dest);
    mkdirSync(dirname(provDest), { recursive: true });
    writeFileSync(provDest, `${JSON.stringify(m, null, 2)}\n`);
    mkdirSync(dirname(licFile), { recursive: true });
    writeFileSync(licFile, newMd);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, manifestText);
  } catch (e) {
    rmSync(dest, { force: true });
    rmSync(provDest, { force: true });
    throw e;
  }
  return { asset: rel, glb: dest, provenance: provDest };
}

if (import.meta.filename === process.argv[1]) {
  const args = process.argv.slice(2);
  let root = join(import.meta.dirname, '..', '..');
  const i = args.indexOf('--root');
  if (i >= 0) {
    root = args[i + 1] ?? '';
    args.splice(i, 2);
  }
  if (args.length !== 2 || root === '') {
    console.error(
      'usage: node tools/ci/art-import.ts <file.glb> <provenance.json> [--root <repoRoot>]',
    );
    process.exit(2);
  }
  try {
    const r = await importArt(root, args[0] as string, args[1] as string);
    console.log(`art-import: imported ${r.asset}`);
  } catch (e) {
    if (!(e instanceof ImportError)) throw e;
    for (const p of e.problems) console.error(`art-import: ${p}`);
    process.exit(1);
  }
}
