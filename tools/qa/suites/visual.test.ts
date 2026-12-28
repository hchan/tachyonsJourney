import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Chapter } from '../../../src/story/types.ts';
import { seedExpression } from './visual.ts';

function seeded(expr: string): { key: string; save: Record<string, unknown> } {
  const m = /^localStorage\.setItem\((".*?"), (".*")\)$/s.exec(expr);
  assert.ok(m, expr);
  return {
    key: JSON.parse(m[1]!) as string,
    save: JSON.parse(JSON.parse(m[2]!) as string) as Record<string, unknown>,
  };
}

test('a valid chapter and step seed the earlier chapters as completed', () => {
  const { key, save } = seeded(seedExpression('ch03-birth-of-gamma-ray', 2));
  assert.equal(key, 'tachyons-journey.save');
  assert.equal(save.chapterId, 'ch03-birth-of-gamma-ray');
  assert.equal(save.stepIndex, 2);
  assert.deepEqual(save.completedChapters, ['ch01-she-said-yes', 'ch02-lost-and-alone']);
});

test('the first chapter has nothing completed', () => {
  const { save } = seeded(seedExpression('ch01-she-said-yes', 0));
  assert.deepEqual(save.completedChapters, []);
});

test('an unknown chapter completes nothing and does not throw', () => {
  const { save } = seeded(seedExpression('ch99-nope', 1));
  assert.equal(save.chapterId, 'ch99-nope');
  assert.deepEqual(save.completedChapters, []);
});

/**
 * The story's chapter ids in registry order. Node cannot import chapters/index.ts (its imports
 * have no extension), so this reads the CHAPTERS array there and imports each chapter file.
 */
async function storyOrder(): Promise<string[]> {
  const dir = new URL('../../../src/story/chapters/', import.meta.url);
  const index = readFileSync(new URL('index.ts', dir), 'utf8');
  const files = new Map(
    [...index.matchAll(/^import \{ (\w+) \} from '\.\/(ch\d\d-[\w-]+)';/gm)].map((m) => [
      m[1]!,
      m[2]!,
    ]),
  );
  const list = /export const CHAPTERS[^=]*= \[([^\]]*)\]/.exec(index);
  assert.ok(list, 'CHAPTERS array not found in src/story/chapters/index.ts');
  const ids: string[] = [];
  for (const name of list[1]!.match(/\w+/g) ?? []) {
    const file = files.get(name);
    assert.ok(file, `no import found for ${name}`);
    const module = (await import(new URL(`${file}.ts`, dir).href)) as Record<string, Chapter>;
    ids.push(module[name]!.id);
  }
  return ids;
}

test('every story chapter seeds all the chapters before it as completed', async () => {
  const order = await storyOrder();
  assert.equal(order.length, 12);
  for (const [i, id] of order.entries()) {
    const { save } = seeded(seedExpression(id, 0));
    assert.deepEqual(save.completedChapters, order.slice(0, i), id);
  }
});
