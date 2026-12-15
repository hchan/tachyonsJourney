import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const DOC = new URL('../../docs/CHAPTER-FLOW.md', import.meta.url);
const TYPES = new URL('../story/types.ts', import.meta.url);
const SCENES = new URL('./scenes/', import.meta.url);

/** Step kinds, read from the StepRef union in types.ts (read-only). */
function stepKinds(types: string): string[] {
  const start = types.indexOf('export type StepRef');
  const end = types.indexOf('export type StepKind');
  expect(start, 'StepRef in types.ts').toBeGreaterThanOrEqual(0);
  expect(end, 'StepKind in types.ts').toBeGreaterThan(start);
  return [...types.slice(start, end).matchAll(/kind:\s*'([^']+)'/g)].map((m) => m[1] as string);
}

/** First-column cells of the step table under "## Who runs what". */
function docKinds(doc: string): string[] {
  const lines = doc.split('\n');
  const start = lines.findIndex((l) => l.startsWith('## Who runs what'));
  expect(start, 'heading Who runs what').toBeGreaterThanOrEqual(0);
  const out: string[] = [];
  for (const l of lines.slice(start + 1)) {
    if (l.startsWith('## ')) break;
    if (!l.startsWith('|')) continue;
    const cells = l.slice(1, -1).split('|').map((c) => c.trim());
    if (cells.every((c) => /^-+$/.test(c))) continue;
    out.push((cells[0] as string).replace(/`/g, ''));
  }
  return out.slice(1); // drop the header row
}

function sceneFiles(dir: URL): Set<string> {
  const found = new Set<string>();
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      for (const f of sceneFiles(new URL(`${e.name}/`, dir))) found.add(f);
    } else if (/^[A-Z]\w*Scene\.ts$/.test(e.name)) found.add(e.name.replace(/\.ts$/, ''));
  }
  return found;
}

/** Scenes the doc's step table names (backticked `...Scene`), minus the ones the doc says live elsewhere. */
function docScenes(doc: string): string[] {
  const lines = doc.split('\n');
  const start = lines.findIndex((l) => l.startsWith('## Who runs what'));
  const out = new Set<string>();
  for (const l of lines.slice(start + 1)) {
    if (l.startsWith('## ')) break;
    if (!l.startsWith('|')) continue;
    for (const m of l.matchAll(/`([A-Z]\w*Scene)`/g)) out.add(m[1] as string);
  }
  return [...out];
}

function checkChapterFlowDoc(doc: string, types: string, scenes: Set<string>): string[] {
  const problems: string[] = [];
  const want = stepKinds(types);
  const got = docKinds(doc);
  for (const k of want) if (!got.includes(k)) problems.push(`step table is missing kind ${k}`);
  for (const k of got) if (!want.includes(k)) problems.push(`step table has unknown kind ${k}`);
  if (got.join() !== want.join() && problems.length === 0) {
    problems.push(`step table order is ${got.join(', ')}, types.ts order is ${want.join(', ')}`);
  }
  for (const s of docScenes(doc)) {
    if (!scenes.has(s)) problems.push(`doc names ${s} but no ${s}.ts exists under src/game/scenes`);
  }
  return problems;
}

describe('docs/CHAPTER-FLOW.md', () => {
  const doc = readFileSync(DOC, 'utf8');
  const types = readFileSync(TYPES, 'utf8');

  it('finds the scene directory', () => {
    expect(existsSync(SCENES)).toBe(true);
    expect(sceneFiles(SCENES).has('StoryScene')).toBe(true);
  });

  it('matches the step kinds and scenes', () => {
    expect(checkChapterFlowDoc(doc, types, sceneFiles(SCENES))).toEqual([]);
  });

  it('fails for a missing kind, an extra kind and a ghost scene', () => {
    const mutated = doc
      .replace(/^\| `choice`.*\n/m, '')
      .replace('| `facts`', '| `bogus`')
      .replace('`ResultScene`', '`GhostScene`');
    const problems = checkChapterFlowDoc(mutated, types, sceneFiles(SCENES));
    expect(problems).toContain('step table is missing kind choice');
    expect(problems).toContain('step table is missing kind facts');
    expect(problems).toContain('step table has unknown kind bogus');
    expect(problems.some((p) => p.includes('GhostScene'))).toBe(true);
  });
});
