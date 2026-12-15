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
  it('runs the QA smoke at the base path after the build and release-assets', () => {
    const step = build.split('\n').find((l) => l.includes('pnpm qa smoke'));
    assert.ok(step, 'qa smoke step missing');
    assert.match(step, /--local/);
    assert.match(step, /--base "\/\$\{\{ github\.event\.repository\.name \}\}\/"/);
    assert.match(step, /--dist dist(\s|$)/, 'smoke must serve the dist that gets uploaded');
    const at = build.indexOf('pnpm qa smoke');
    assert.ok(build.indexOf('corepack pnpm build') < at, 'smoke must come after the build');
    assert.ok(build.indexOf('tools/ci/release-assets.ts') < at, 'smoke must come after release-assets');
    assert.ok(at < build.indexOf('upload-pages-artifact'), 'smoke must come before the upload');
  });
  it('scans the built dist for network calls and bad refs before the upload', () => {
    const built = build.indexOf('corepack pnpm build');
    const upload = build.indexOf('upload-pages-artifact');
    const net = build.indexOf('node tools/ci/no-network.ts');
    const refs = build.indexOf('node tools/ci/dist-refs.ts dist "/${{ github.event.repository.name }}/"');
    assert.ok(net !== -1, 'no-network step missing');
    assert.ok(refs !== -1, 'dist-refs step missing (needs dist and the repo base path)');
    assert.ok(built < net && net < upload, 'no-network must run after the build and before the upload');
    assert.ok(built < refs && refs < upload, 'dist-refs must run after the build and before the upload');
  });
  it('deploy keeps pages and id-token write', () => {
    const deploy = text.slice(text.indexOf('  deploy:'));
    assert.match(deploy, /pages: write/);
    assert.match(deploy, /id-token: write/);
  });
});
