import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { SAMPLE_MS, SETPIECES } from './suites/perf.ts';

const doc = readFileSync(new URL('../../docs/PERFORMANCE.md', import.meta.url), 'utf8');

// The "What it measures" sentence: "... samples for 3 seconds and records:".
const measures = /samples for ([\d.]+) seconds?/.exec(doc);
// Set-piece names in backticks anywhere in the doc, e.g. `setpiece-bigbang`.
const named = [...doc.matchAll(/`(setpiece-[\w-]+)`/g)].map((m) => m[1] ?? '');

describe('docs/PERFORMANCE.md matches tools/qa/suites/perf.ts', () => {
  it('states the sample window as SAMPLE_MS / 1000 seconds', () => {
    assert.ok(measures, 'the doc must say "samples for N seconds"');
    assert.equal(Number(measures[1]), SAMPLE_MS / 1000);
  });
  it('names exactly the set pieces that perf.ts samples after Title', () => {
    assert.deepEqual([...new Set(named)].sort(), SETPIECES.map((s) => s.name).sort());
  });
  it('names the output files and the build flag', () => {
    for (const s of ['perf.json', 'report.json', 'VITE_E2E=1']) {
      assert.ok(doc.includes(s), `the doc must mention ${s}`);
    }
  });
  it('documents the seeding of every set piece', () => {
    for (const sp of SETPIECES) {
      const re = new RegExp(`\`${sp.name}\`: chapter \`${sp.chapterId}\`, step index ${sp.stepIndex}\\b`);
      assert.match(doc, re, `the doc must give chapter and step index for ${sp.name}`);
    }
    for (const s of ['tachyons-journey.save', 'SEED_SAVE_VERSION', 'CHAPTER_ORDER', 'seedHasProgress']) {
      assert.ok(doc.includes(s), `the doc must mention ${s}`);
    }
    assert.match(doc, /SEED_SAVE_VERSION. is 2/);
  });
});
