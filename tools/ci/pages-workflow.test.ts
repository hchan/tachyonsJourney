import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const text = readFileSync(join(import.meta.dirname, '..', '..', '.github', 'workflows', 'pages.yml'), 'utf8');
const build = text.slice(text.indexOf('  build:'), text.indexOf('  deploy:'));

describe('pages workflow', () => {
  it('build job only runs from master', () => {
    assert.match(build, /if: github\.ref == 'refs\/heads\/master'/);
  });
  it('runs the full gate before the VITE_BASE build', () => {
    const gate = build.indexOf('corepack pnpm gate');
    const base = build.indexOf('VITE_BASE');
    assert.ok(gate !== -1, 'gate step missing');
    assert.ok(gate < base, 'gate must come before the VITE_BASE build');
  });
  it('blocks TODO(owner) after release-assets', () => {
    const assets = build.indexOf('tools/ci/release-assets.ts');
    const todo = build.indexOf('tools/ci/release-todo.ts');
    assert.ok(assets !== -1 && todo !== -1, 'step missing');
    assert.ok(assets < todo, 'release-todo must come after release-assets');
  });
  it('deploy keeps pages and id-token write', () => {
    const deploy = text.slice(text.indexOf('  deploy:'));
    assert.match(deploy, /pages: write/);
    assert.match(deploy, /id-token: write/);
  });
});
