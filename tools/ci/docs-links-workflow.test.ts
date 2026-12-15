import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const yml = readFileSync(
  join(import.meta.dirname, '..', '..', '.github', 'workflows', 'docs-links.yml'),
  'utf8',
);

describe('docs-links.yml', () => {
  it('has no if-file guard', () => {
    assert.ok(!yml.includes('if [ -f'));
  });
  it('has no skipping text', () => {
    assert.ok(!/skipping/i.test(yml));
  });
  it('runs the docs link test directly', () => {
    assert.match(yml, /run: node --test tools\/ci\/docs-links\.test\.ts/);
  });
});
