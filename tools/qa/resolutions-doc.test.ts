import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { SIZES } from './resolutions.ts';

const doc = readFileSync(new URL('../../docs/qa/resolutions.md', import.meta.url), 'utf8');
const key = (name: string, dpr: number): string => `${name}@${dpr}`;
const listed = new Set(SIZES.map((s) => key(s.name, s.dpr)));

// Rows of the Results table: "| 1920x1080 @1.25 | ..." (T-0210 sizes).
const tableRows = [...doc.matchAll(/^\| (\d+x\d+) @([\d.]+) \|/gm)].map((m) =>
  key(m[1] ?? '', Number(m[2])),
);

describe('docs/qa/resolutions.md matches tools/qa/resolutions.ts', () => {
  it('states the number of sizes in SIZES', () => {
    const m = /all (\d+) sizes/.exec(doc);
    assert.ok(m, 'the doc must say "all N sizes"');
    assert.equal(Number(m[1]), SIZES.length);
  });
  it('lists every table row in SIZES', () => {
    assert.ok(tableRows.length > 0);
    for (const r of tableRows) assert.ok(listed.has(r), `table row ${r} is not in SIZES`);
  });
  it('names every size missing from the table in the prose', () => {
    const inTable = new Set(tableRows);
    for (const s of SIZES) {
      if (inTable.has(key(s.name, s.dpr))) continue;
      assert.ok(
        doc.includes(`${s.name}@${s.dpr}`),
        `SIZES has ${s.name}@${s.dpr}, which is in neither the table nor the prose`,
      );
    }
  });
  it('has no duplicate sizes', () => {
    assert.equal(listed.size, SIZES.length);
  });
  it('says the three buffer is at most the Phaser buffer and names the cap', () => {
    assert.match(doc, /pixel buffer is at most the Phaser buffer/);
    assert.ok(!doc.includes('equals the Phaser buffer within 2 px'));
    assert.ok(doc.includes('THREE_MAX_PIXEL_RATIO'));
  });
  it('mentions the start-over confirm and the opening card', () => {
    assert.ok(doc.includes('T-1416') && doc.includes('T-1419'));
    assert.match(doc, /opening card counts as the first story screen/);
  });
  it('says the cap is by design', () => {
    assert.match(doc, /also by design/);
  });
});
