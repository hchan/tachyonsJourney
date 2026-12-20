import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p: string): string => readFileSync(join(root, p), 'utf8');

/** Split the gate script into step names: `corepack pnpm x` -> x, `node a/b.ts` -> b. */
export function gateSteps(script: string): string[] {
  return script
    .split('&&')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => {
      const pnpm = /^corepack pnpm (\S+)$/.exec(s);
      if (pnpm) return pnpm[1] as string;
      const node = /^node (?:\S*\/)?([^/\s]+?)\.ts$/.exec(s);
      if (node) return node[1] as string;
      throw new Error(`unrecognised gate step: ${s}`);
    });
}

/** The TESTING.md table row for `corepack pnpm gate`. */
export function testingGateRow(md: string): string {
  const row = md.split('\n').find((l) => l.startsWith('|') && l.includes('`corepack pnpm gate`'));
  assert.ok(row, 'TESTING.md has a gate row');
  return row;
}

/** The RELEASE-CHECKLIST bullet that starts with `corepack pnpm gate`. */
export function checklistGateLine(md: string): string {
  const lines = md.split('\n');
  const i = lines.findIndex((l) => l.startsWith('- `corepack pnpm gate`'));
  assert.ok(i >= 0, 'RELEASE-CHECKLIST has a gate bullet');
  const out = [lines[i] as string];
  for (let j = i + 1; j < lines.length; j++) {
    const l = lines[j] as string;
    if (l.trim() === '' || l.startsWith('- ')) break;
    out.push(l);
  }
  return out.join(' ');
}

export function missingSteps(text: string, steps: string[]): string[] {
  return steps.filter((s) => !text.includes(s));
}

const pkg = JSON.parse(read('package.json')) as { scripts: Record<string, string> };
const steps = gateSteps(pkg.scripts['gate'] as string);

describe('docs name every gate step', () => {
  it('splits the gate script into several steps', () => {
    assert.ok(steps.length >= 5);
    assert.ok(steps.includes('typecheck') && steps.includes('build'));
  });

  it('TESTING.md gate row names every step', () => {
    const row = testingGateRow(read('docs/TESTING.md'));
    assert.deepEqual(missingSteps(row, steps), []);
  });

  it('RELEASE-CHECKLIST gate line names every step', () => {
    const line = checklistGateLine(read('docs/RELEASE-CHECKLIST.md'));
    assert.deepEqual(missingSteps(line, steps), []);
  });

  it('runs the no-network dist scan after build', () => {
    const b = steps.indexOf('build');
    assert.ok(b >= 0);
    assert.ok(steps.indexOf('no-network', b) > b, 'no-network step comes after build');
  });

  it('mutation: a doc row missing a step, or a new gate step, is caught', () => {
    const row = testingGateRow(read('docs/TESTING.md'));
    const dropped = row.replace('depcruise', 'xxx');
    assert.deepEqual(missingSteps(dropped, steps), ['depcruise']);
    const extended = gateSteps(`${pkg.scripts['gate'] as string} && corepack pnpm brand-new-step`);
    assert.deepEqual(missingSteps(row, extended), ['brand-new-step']);
    const line = checklistGateLine(read('docs/RELEASE-CHECKLIST.md'));
    assert.deepEqual(missingSteps(line.replace('scan', 'xxx'), steps), ['scan']);
  });
});
