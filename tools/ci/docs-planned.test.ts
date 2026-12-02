import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { findStalePlanned, ticketStatuses } from './docs-planned.ts';

const base = join(homedir(), '.scratch');
let tmp = '';
before(() => {
  mkdirSync(base, { recursive: true });
  tmp = mkdtempSync(join(base, 'docs-planned-'));
  mkdirSync(join(tmp, 'tickets'));
  mkdirSync(join(tmp, 'docs', 'sub'), { recursive: true });
  writeFileSync(join(tmp, 'tickets', 'T-0001-a.md'), '---\nid: T-0001\nstatus: done\n---\n');
  writeFileSync(join(tmp, 'tickets', 'T-0002-b.md'), '---\nid: T-0002\nstatus: draft\n---\n');
  writeFileSync(join(tmp, 'docs', 'ok.md'), 'x\nThing T-0002 (planned)\nT-0001 is done, no marker\n');
  writeFileSync(join(tmp, 'docs', 'sub', 'bad.md'), 'x\ny\nThing T-0001 (planned)\n');
});
after(() => rmSync(tmp, { recursive: true, force: true }));

describe('docs-planned', () => {
  it('flags a done ticket marked (planned), with file and line', () => {
    const r = findStalePlanned(join(tmp, 'docs'), ticketStatuses(join(tmp, 'tickets')));
    assert.equal(r.length, 1);
    assert.equal(r[0]?.id, 'T-0001');
    assert.equal(r[0]?.line, 3);
    assert.ok(r[0]?.file.endsWith('bad.md'));
  });

  it('passes a draft ticket', () => {
    const r = findStalePlanned(join(tmp, 'docs'), new Map([['T-0001', 'draft']]));
    assert.equal(r.length, 0);
  });
});
