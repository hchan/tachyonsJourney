import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const root = join(import.meta.dirname, '..', '..');
const read = (p: string): string => readFileSync(join(root, p), 'utf8');
const doc = read('docs/TESTING.md');

describe('docs/TESTING.md runner claims', () => {
  it('lists the node --test globs that package.json scripts.test runs', () => {
    const script = (JSON.parse(read('package.json')) as { scripts: Record<string, string> }).scripts
      .test;
    assert.ok(script, 'package.json has a test script');
    const nodePart = script.slice(script.indexOf('node --test'));
    const scriptGlobs = [...nodePart.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    assert.ok(scriptGlobs.length > 0);
    const row = doc.split('\n').find((l) => l.includes('corepack pnpm test`'));
    assert.ok(row, 'docs has a `corepack pnpm test` row');
    assert.ok(row.includes('node --test'), 'the row names `node --test`');
    const docGlobs = [
      ...row.slice(row.indexOf('node --test') + 'node --test'.length + 1).matchAll(/`([^`]+)`/g),
    ].map((m) => m[1]);
    assert.deepEqual(docGlobs, scriptGlobs);
  });

  it('names the vite.config.ts include glob as the Vitest source', () => {
    const m = /include:\s*\['([^']+)'\]/.exec(read('vite.config.ts'));
    assert.ok(m, 'vite.config.ts has one include glob');
    assert.ok(doc.includes(`\`${m[1]}\``), `docs must mention ${m[1]}`);
  });

  it('claims an it.todo only when the contract test has one', () => {
    const contract = read('src/game/minigames/allGames.contract.test.ts');
    if (!/\bit\.todo\s*\(/.test(contract)) {
      assert.ok(!/it\.todo/.test(doc), 'docs mention it.todo but the contract test has none');
      assert.ok(!/Known gap/.test(doc), 'docs mention a Known gap that no longer exists');
    }
  });

  it('states the stuck timeout of the play suite', () => {
    const m = /stuckMs:\s*([\d_]+)/.exec(read('tools/qa/suites/playthrough.ts'));
    assert.ok(m, 'playthrough.ts sets stuckMs');
    const secs = Number((m[1] ?? '').replaceAll('_', '')) / 1000;
    assert.ok(
      doc.includes(`stuck screen reported after ${secs} s`),
      `docs must say "stuck screen reported after ${secs} s"`,
    );
  });
});
