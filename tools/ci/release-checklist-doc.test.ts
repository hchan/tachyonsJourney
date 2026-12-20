import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const root = join(import.meta.dirname, '..', '..');
const doc = readFileSync(join(root, 'docs', 'RELEASE-CHECKLIST.md'), 'utf8');

// The two ranked tables: from "## Ranked checklist" up to "## Owner decisions".
const ranked = doc.slice(doc.indexOf('## Ranked checklist'), doc.indexOf('## Owner decisions'));
const rows = ranked.split('\n').filter((l) => l.startsWith('|') && /T-\d{4}/.test(l));

function doneStatus(id: string): string | undefined {
  const dir = join(root, 'tickets', 'done');
  for (const name of existsSync(dir) ? readdirSync(dir) : []) {
    if (!name.startsWith(`${id}-`)) continue;
    const m = /^status:\s*(\w+)/m.exec(readFileSync(join(dir, name), 'utf8'));
    return m?.[1];
  }
  return undefined;
}

describe('docs/RELEASE-CHECKLIST.md ranked tables', () => {
  it('has ranked rows', () => {
    assert.ok(rows.length > 10);
  });

  for (const row of rows) {
    for (const id of new Set(row.match(/T-\d{4}/g))) {
      const status = doneStatus(id);
      if (status !== 'done' && status !== 'dropped') continue;
      it(`row for ${id} says ${status}`, () => {
        const ok = status === 'done' ? /\bdone\b|\bresolved\b/i.test(row) : /\bdropped\b/i.test(row);
        assert.ok(ok, `${id} is ${status} in tickets/done/ but its row does not say so: ${row}`);
      });
    }
  }

  it('does not claim nothing is done', () => {
    assert.ok(!/nothing below is done/i.test(doc));
  });

  it('does not name the dropped T-0096 as pending work', () => {
    const row7 = rows.find((r) => r.startsWith('| 7 '));
    assert.ok(row7 && !row7.includes('T-0096'));
  });

  it('release step 2 runs release-todo.ts', () => {
    assert.ok(doc.slice(doc.indexOf('## Release steps')).includes('release-todo.ts'));
  });

  it('release step 4 no longer mentions a real iPhone', () => {
    const steps = doc.slice(doc.indexOf('## Release steps'), doc.indexOf('## Serial order'));
    assert.ok(!/iphone/i.test(steps));
  });
});
