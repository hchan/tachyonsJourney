import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { DEFAULT_OPTIONS } from './suites/playthrough.ts';

const read = (p: string): string => readFileSync(new URL(p, import.meta.url), 'utf8');
const doc = read('../../docs/qa/PLAY-BOT.md');
const helpers = read('./helpers.ts');

/** Every `kind = 'mg-...'` the screen classifier can return. */
export function classifierKinds(src: string): string[] {
  return [...new Set([...src.matchAll(/kind = '(mg-[\w-]+)'/g)].map((m) => m[1] ?? ''))].sort();
}

/** Every `mg-...` named in the first column of the doc's table rows. */
export function tableKinds(md: string): string[] {
  const kinds: string[] = [];
  for (const line of md.split('\n')) {
    const cell = /^\|\s*([^|]*?)\s*\|/.exec(line)?.[1] ?? '';
    for (const m of cell.matchAll(/`(mg-[\w-]+)`/g)) kinds.push(m[1] ?? '');
  }
  return [...new Set(kinds)].sort();
}

/** Problems found when the doc and the classifier disagree. */
export function kindProblems(md: string, src: string): string[] {
  const code = classifierKinds(src);
  const rows = tableKinds(md);
  return [
    ...code.filter((k) => !rows.includes(k)).map((k) => `classifier kind ${k} has no table row`),
    ...rows.filter((k) => !code.includes(k)).map((k) => `table row ${k} has no classifier kind`),
  ];
}

/** Problems found when the doc's stated numbers differ from DEFAULT_OPTIONS. */
export function numbersProblems(md: string): string[] {
  const out: string[] = [];
  if (!md.includes(`${DEFAULT_OPTIONS.stuckMs / 1000} s (\`stuckMs\`)`)) out.push('stuck time');
  if (!md.includes(`${DEFAULT_OPTIONS.maxMs / 60_000} minutes by default`)) out.push('run limit');
  if (!md.includes(`${DEFAULT_OPTIONS.cycles} Title enter/exit cycles`)) out.push('cycles');
  return out;
}

describe('docs/qa/PLAY-BOT.md matches the play bot', () => {
  it('has a table row for every classifier kind and no row without a kind', () => {
    assert.ok(classifierKinds(helpers).length > 0);
    assert.deepEqual(kindProblems(doc, helpers), []);
  });
  it('catches a missing row, an extra row and a missing kind (self-test)', () => {
    const noRow = doc
      .split('\n')
      .filter((l) => !l.startsWith('| `mg-kitchen`'))
      .join('\n');
    assert.deepEqual(kindProblems(noRow, helpers), ['classifier kind mg-kitchen has no table row']);
    const extra = `${doc}\n| \`mg-bogus\` | Nothing. |\n`;
    assert.deepEqual(kindProblems(extra, helpers), ['table row mg-bogus has no classifier kind']);
    const noKind = helpers.replace("kind = 'mg-fossil'", "kind = 'unknown'");
    assert.deepEqual(kindProblems(doc, noKind), ['table row mg-fossil has no classifier kind']);
  });
  it('states the stuck time, run limit and cycle count from DEFAULT_OPTIONS', () => {
    assert.deepEqual(numbersProblems(doc), []);
  });
  it('fails when the doc numbers are mutated (self-test)', () => {
    const mutated = doc.replace('120 s (`stuckMs`)', '90 s (`stuckMs`)');
    assert.notEqual(mutated, doc);
    assert.deepEqual(numbersProblems(mutated), ['stuck time']);
  });
});
