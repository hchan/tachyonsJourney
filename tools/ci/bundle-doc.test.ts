import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { BUDGETS } from './size-check.ts';

const doc = readFileSync(join(import.meta.dirname, '..', '..', 'docs', 'BUNDLE-SIZE.md'), 'utf8');
const section = doc.slice(doc.indexOf('## Budgets'), doc.indexOf('The constants live in'));

describe('docs/BUNDLE-SIZE.md budgets', () => {
  for (const [kind, bytes] of Object.entries(BUDGETS)) {
    it(`lists the ${kind} budget`, () => {
      const kb = (bytes / 1000).toFixed(2);
      assert.ok(section.includes(`${kb} kB`), `budget table must contain "${kb} kB" for ${kind}`);
    });
  }
});
