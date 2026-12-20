import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const root = join(import.meta.dirname, '..', '..');
const doc = readFileSync(join(root, 'docs', 'RELEASE-CHECKLIST.md'), 'utf8');

function section(from: string, to: string): string {
  const a = doc.indexOf(from);
  const b = doc.indexOf(to);
  assert.ok(a >= 0, `docs/RELEASE-CHECKLIST.md lost its "${from}" heading`);
  assert.ok(b > a, `docs/RELEASE-CHECKLIST.md lost its "${to}" heading (or it moved above "${from}")`);
  return doc.slice(a, b);
}

// The two ranked tables: from "## Ranked checklist" up to "## Owner decisions".
const ranked = section('## Ranked checklist', '## Owner decisions');
const rows = ranked.split('\n').filter((l) => l.startsWith('|') && /T-\d{4}/.test(l));

/** Status of a ticket, looked up in tickets/ and tickets/done/. */
function ticketStatus(id: string): string | undefined {
  for (const dir of [join(root, 'tickets'), join(root, 'tickets', 'done')]) {
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)) {
      if (!name.startsWith(`${id}-`) || !name.endsWith('.md')) continue;
      return /^status:\s*(\w+)/m.exec(readFileSync(join(dir, name), 'utf8'))?.[1];
    }
  }
  return undefined;
}

/** The row's item cell: the first cell that is not the blocker number. */
function itemCell(row: string): string {
  const cells = row.split('|').slice(1, -1).map((c) => c.trim());
  return /^\d+$/.test(cells[0] ?? '') ? (cells[1] ?? '') : (cells[0] ?? '');
}

/** The state marker: the item cell starts with `DONE:` or a struck-through `RESOLVED`. */
function markedDone(row: string): boolean {
  return /^(DONE:|~~.*~~ RESOLVED)/.test(itemCell(row));
}

describe('docs/RELEASE-CHECKLIST.md ranked tables', () => {
  it('has ranked rows', () => {
    assert.ok(rows.length > 10);
  });

  for (const row of rows) {
    const ids = [...new Set(row.match(/T-\d{4}/g))];
    const label = itemCell(row).slice(0, 50);

    it(`row "${label}" matches its tickets`, () => {
      const statuses = ids.map((id) => [id, ticketStatus(id)] as const);
      if (markedDone(row)) {
        for (const [id, status] of statuses) {
          assert.ok(
            status === 'done' || status === 'dropped',
            `update docs/RELEASE-CHECKLIST.md: row "${label}" is marked DONE but ${id} is ${status ?? 'missing'}; reopen the row or finish the ticket`,
          );
        }
      } else {
        for (const [id, status] of statuses) {
          if (status === 'done') {
            assert.ok(
              /\bdone\b/i.test(row),
              `update docs/RELEASE-CHECKLIST.md: ${id} is done, so mark row "${label}" DONE and clear its Waits on`,
            );
          } else if (status === 'dropped') {
            assert.ok(
              /\bdropped\b/i.test(row),
              `update docs/RELEASE-CHECKLIST.md: ${id} is dropped, so row "${label}" must say so`,
            );
          }
        }
      }
    });
  }

  it('has no stale phrases or dropped work', () => {
    const steps = section('## Release steps', '## Serial order');
    const row7 = rows.find((r) => r.startsWith('| 7 '));
    assert.ok(row7 && !row7.includes('T-0096'), 'update docs/RELEASE-CHECKLIST.md: row 7 names only T-0060 (T-0096 was dropped)');
    assert.ok(!/nothing below is done/i.test(doc), 'update docs/RELEASE-CHECKLIST.md: the status line is stale');
    assert.ok(steps.includes('release-todo.ts'), 'update docs/RELEASE-CHECKLIST.md: step 2 must run release-todo.ts');
    assert.ok(!/iphone/i.test(doc), 'update docs/RELEASE-CHECKLIST.md: phone play was cancelled 2026-12-17');
  });
});
