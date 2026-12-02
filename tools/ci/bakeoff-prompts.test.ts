import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ALLOWED_MODELS } from './art-job.ts';

interface Entry {
  id: string;
  prompt: string;
  negative: string;
  seed: number;
  model: string;
}

const root = new URL('../../', import.meta.url);
const entries = JSON.parse(readFileSync(new URL('art/bakeoff/prompts.json', root), 'utf8')) as Entry[];
const bible = readFileSync(new URL('docs/art/STYLE-BIBLE.md', root), 'utf8');

// Real people, studios and brands must never appear in a prompt (style bible section 9).
const FORBIDDEN = /\b(einstein|hawking|newton|disney|pixar|nintendo|pokemon|mario|marvel|lego|nasa|ghibli|star wars|minecraft|sonic)\b/i;

describe('bake-off prompt set', () => {
  it('has exactly 10 entries with unique ids', () => {
    assert.equal(entries.length, 10);
    assert.equal(new Set(entries.map((e) => e.id)).size, 10);
  });

  it('has integer seeds and an allowed model', () => {
    for (const e of entries) {
      assert.ok(Number.isInteger(e.seed), `${e.id}: seed`);
      assert.equal(e.model, 'sdxl-base-1.0', `${e.id}: model`);
      assert.ok(ALLOWED_MODELS.has(e.model), `${e.id}: model not allowed`);
    }
  });

  it('uses the fixed negative prompt from the style bible', () => {
    const m = /Negative prompt[^\n]*\n([\s\S]*?)\n```/.exec(bible);
    assert.ok(m, 'negative prompt block found');
    const fixed = (m[1] ?? '').replace(/\s*\n\s*/g, ' ').trim();
    for (const e of entries) assert.equal(e.negative, fixed, `${e.id}: negative`);
  });

  it('has non-empty prompts that name no real person or brand', () => {
    for (const e of entries) {
      assert.ok(e.prompt.length > 20, `${e.id}: prompt`);
      assert.doesNotMatch(e.prompt, FORBIDDEN, `${e.id}: forbidden name`);
    }
  });

  it('describes Tachyon with one big eye', () => {
    const t = entries.find((e) => e.id === 'tachyon');
    assert.ok(t?.prompt.includes('round yellow glowing particle with one big eye'));
  });
});
