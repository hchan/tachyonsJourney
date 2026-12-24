import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const root = join(import.meta.dirname, '..', '..');
const read = (p: string): string => readFileSync(join(root, p), 'utf8');

describe('docs/BUNDLE-SIZE.md and the size check agree (T-1879)', () => {
  it('the doc says there are no size limits', () => {
    assert.match(read('docs/BUNDLE-SIZE.md'), /^## No size limits$/m);
  });

  it('the script exits only when there is no build', () => {
    const exits = read('tools/ci/size-check.ts').match(/process\.exit\(\d+\)/g);
    assert.deepEqual(exits, ['process.exit(2)']);
  });
});
