import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const text = readFileSync(
  join(import.meta.dirname, '..', '..', '.github', 'workflows', 'ci.yml'),
  'utf8',
);
const start = text.indexOf('  qa-smoke:');
const rest = start === -1 ? '' : text.slice(start + 1);
const next = rest.search(/\n {2}\w[\w-]*:/);
const job = start === -1 ? '' : rest.slice(0, next === -1 ? undefined : next);

describe('ci workflow qa-smoke job', () => {
  it('exists and waits for gate', () => {
    assert.ok(start !== -1, 'qa-smoke job missing');
    assert.match(job, /needs: gate/);
  });
  it('runs the QA runner with --local, smoke and matrix only', () => {
    const line = job.split('\n').find((l) => l.includes('pnpm qa'));
    assert.ok(line, 'qa step missing');
    assert.match(line, /--local/);
    assert.match(line, /\bsmoke\b/);
    assert.match(line, /\bmatrix\b/);
    assert.doesNotMatch(line, /\bvisual\b/);
    assert.doesNotMatch(line, /--remote/);
  });
  it('uploads qa-artifacts/ even on failure', () => {
    const i = job.indexOf('actions/upload-artifact');
    assert.ok(i !== -1, 'upload step missing');
    const step = job.slice(i);
    assert.match(step, /if: always\(\)/);
    assert.match(step, /path: qa-artifacts\//);
  });
  it('fails clearly when google-chrome is missing', () => {
    assert.match(job, /command -v google-chrome \|\|/);
  });
  it('keeps the gate job', () => {
    assert.match(text, /\n {2}gate:\n/);
  });
});
