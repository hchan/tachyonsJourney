import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

// Read-only: the scripts are never run or imported. Each claim pairs a doc pattern with a source
// marker; the exit literal that follows the marker must equal the number the doc states.
const root = join(import.meta.dirname, '..', '..');
const read = (p: string): string => readFileSync(join(root, p), 'utf8');

interface Claim {
  name: string;
  docFile: string;
  /** Group 1 is the exit code the doc states. */
  doc: RegExp;
  srcFile: string;
  /** Source text just before the exit; group 1 of `exit` is matched in the text after it. */
  marker: string;
  exit: RegExp;
}

const CLAIMS: Claim[] = [
  {
    name: 'land.ts exits 2 on a bad CI_MAX_REVERTS',
    docFile: 'docs/OPTIMISTIC-CI.md',
    doc: /must be a positive integer, else `land\.ts` exits (\d+)/,
    srcFile: 'tools/ci/land.ts',
    marker: 'CI_MAX_REVERTS must be a positive integer',
    exit: /return (\d+);/,
  },
  {
    name: 'docs-planned.ts --root with no value exits 2',
    docFile: 'docs/OPTIMISTIC-CI.md',
    doc: /a missing value exits (\d+)\)/,
    srcFile: 'tools/ci/docs-planned.ts',
    marker: "usage: docs-planned.ts [--root <dir>]",
    exit: /process\.exit\((\d+)\)/,
  },
  {
    name: 'merge.ts exits 6 for a reverted ticket id',
    docFile: 'docs/DISPATCH.md',
    doc: /refuses a reverted ticket id \(exit (\d+)\)/,
    srcFile: 'tools/ci/merge.ts',
    marker: 'Undo the revert first, then merge again',
    exit: /return (\d+);/,
  },
  {
    name: 'merge.ts exits 7 when it reverts its own merge',
    docFile: 'docs/BRANCHING.md',
    doc: /reverts the merge itself \(`git revert -m 1`, exit (\d+)\)/,
    srcFile: 'tools/ci/merge.ts',
    marker: "'NEW red: reverting the merge'",
    exit: /revertMerge\(frozen\) \? (\d+) :/,
  },
  {
    name: 'push-master.ts exits 6 when the push is rejected',
    docFile: 'docs/ci/PUSHING.md',
    doc: /hook output is printed and the script exits (\d+)\./,
    srcFile: 'tools/ci/push-master.ts',
    marker: 'push rejected or failed',
    exit: /return (\d+);/,
  },
  {
    name: 'size-check.ts exits 1 over budget',
    docFile: 'docs/BUNDLE-SIZE.md',
    doc: /exits (\d+) when a chunk is over budget/,
    srcFile: 'tools/ci/size-check.ts',
    marker: 'budget(s) exceeded',
    exit: /process\.exit\((\d+)\)/,
  },
  {
    name: 'size-check.ts exits 2 with no build',
    docFile: 'docs/BUNDLE-SIZE.md',
    doc: /\((\d+) when there is no build\)/,
    srcFile: 'tools/ci/size-check.ts',
    marker: 'run the build first',
    exit: /process\.exit\((\d+)\)/,
  },
];

/** Problems found for one claim, given the doc and source text. Empty when they agree. */
function check(c: Claim, doc: string, src: string): string[] {
  const d = c.doc.exec(doc);
  if (!d?.[1]) return [`${c.name}: ${c.docFile} no longer states this claim`];
  const at = src.indexOf(c.marker);
  if (at < 0) return [`${c.name}: marker "${c.marker}" not found in ${c.srcFile}`];
  const s = c.exit.exec(src.slice(at, at + 400));
  if (!s?.[1]) return [`${c.name}: no exit literal after the marker in ${c.srcFile}`];
  return d[1] === s[1]
    ? []
    : [`${c.name}: ${c.docFile} says exit ${d[1]} but ${c.srcFile} exits ${s[1]}`];
}

describe('exit codes the docs promise', () => {
  for (const c of CLAIMS) {
    it(c.name, () => {
      assert.deepEqual(check(c, read(c.docFile), read(c.srcFile)), []);
    });
  }

  it('reports a doc whose number was changed (temp copy)', () => {
    const c = CLAIMS[2]!;
    const doc = read(c.docFile).replace('reverted ticket id (exit 6)', 'reverted ticket id (exit 7)');
    const problems = check(c, doc, read(c.srcFile));
    assert.equal(problems.length, 1);
    assert.match(problems[0]!, /says exit 7 but .* exits 6/);
  });

  it('reports a claim the doc dropped', () => {
    const c = CLAIMS[0]!;
    assert.equal(check(c, 'nothing here', read(c.srcFile)).length, 1);
  });
});
