import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p: string): string => readFileSync(join(root, p), 'utf8');

/** Suite names that get a VITE_E2E=1 build, read from the `const e2e = ...` block in run.ts. */
export function e2eSuites(src: string): string[] {
  const m = /const e2e =([\s\S]*?);/.exec(src);
  assert.ok(m, 'run.ts has a `const e2e =` block');
  return [...(m[1] as string).matchAll(/suites\.includes\('([^']+)'\)/g)].map(
    (x) => x[1] as string,
  );
}

/** The TESTING.md sentence about the VITE_E2E=1 build. */
export function e2eSentence(md: string): string {
  const m = /The `[^\n]*?suites get a `VITE_E2E=1` build/.exec(md);
  assert.ok(m, 'TESTING.md has a sentence about the VITE_E2E=1 build');
  return m[0];
}

describe('TESTING.md QA claims', () => {
  const md = read('docs/TESTING.md');
  it('names every suite run.ts builds with VITE_E2E=1', () => {
    const names = e2eSuites(read('tools/qa/run.ts'));
    assert.ok(names.length >= 4, 'found the e2e suites');
    const sentence = e2eSentence(md);
    for (const n of names) assert.ok(sentence.includes(`\`${n}\``), `sentence names ${n}`);
  });
  it('fails on the old two-suite text', () => {
    const old = 'The `play` and `context-loss` suites get a `VITE_E2E=1` build.';
    const names = e2eSuites(read('tools/qa/run.ts'));
    assert.ok(!names.every((n) => e2eSentence(old).includes(`\`${n}\``)));
  });
  it('mentions textmax.test.ts, --base, --dist and smoke', () => {
    for (const t of ['textmax.test.ts', '--base', '--dist', '`smoke`'])
      assert.ok(md.includes(t), `TESTING.md mentions ${t}`);
  });
});

/** Repo-relative paths of files in `dir` whose names end with `suffix`. */
export function filesEndingWith(dir: string, suffix: string): string[] {
  return readdirSync(join(root, dir))
    .filter((f) => f.endsWith(suffix))
    .map((f) => `${dir}/${f}`);
}

describe('TESTING.md names every guard and QA suite test', () => {
  const md = read('docs/TESTING.md');
  it('names every mini-game *.contract.test.ts', () => {
    const files = filesEndingWith('src/game/minigames', '.contract.test.ts');
    assert.ok(files.length >= 20, 'found the contract tests');
    for (const f of files) assert.ok(md.includes(f), `TESTING.md names ${f}`);
  });
  it('names every tools/qa/suites/*.test.ts', () => {
    const files = filesEndingWith('tools/qa/suites', '.test.ts');
    assert.ok(files.length >= 4, 'found the suite tests');
    for (const f of files) assert.ok(md.includes(f.split('/').pop() as string), `TESTING.md names ${f}`);
  });
});
