import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import {
  staleInRoot,
  findDroppedPlanned,
  findUnknownPlanned,
  findStalePlanned,
  ticketStatuses,
  hasPlannedMarker,
} from './docs-planned.ts';

const base = join(homedir(), '.scratch');
let tmp = '';
before(() => {
  mkdirSync(base, { recursive: true });
  tmp = mkdtempSync(join(base, 'docs-planned-'));
  mkdirSync(join(tmp, 'tickets'));
  mkdirSync(join(tmp, 'docs', 'sub'), { recursive: true });
  writeFileSync(join(tmp, 'tickets', 'T-0001-a.md'), '---\nid: T-0001\nstatus: done\n---\n');
  writeFileSync(join(tmp, 'tickets', 'T-0002-b.md'), '---\nid: T-0002\nstatus: draft\n---\n');
  writeFileSync(
    join(tmp, 'docs', 'ok.md'),
    'x\nThing T-0002 (planned)\nT-0001 is done, no marker\n',
  );
  writeFileSync(join(tmp, 'docs', 'sub', 'bad.md'), 'x\ny\nThing T-0001 (planned)\n');
});
after(() => rmSync(tmp, { recursive: true, force: true }));

describe('docs-planned', () => {
  it('matches the comma and open forms of the planned marker', () => {
    assert.ok(hasPlannedMarker('x (planned)'));
    assert.ok(hasPlannedMarker('x (planned, T-0001)'));
    assert.ok(hasPlannedMarker('x (planned T-0001)'));
    assert.ok(!hasPlannedMarker('x (plannedness)'));
  });

  it('exits 1 and prints the stale line for (planned, T-NNNN) of a done ticket', () => {
    const root = mkdtempSync(join(base, 'docs-planned-comma-'));
    const env = { ...process.env };
    delete env.CI_SKIP_DOCS_PLANNED;
    try {
      mkdirSync(join(root, 'tickets'));
      mkdirSync(join(root, 'docs'));
      writeFileSync(join(root, 'tickets', 'T-0001-a.md'), '---\nid: T-0001\nstatus: done\n---\n');
      writeFileSync(join(root, 'docs', 'c.md'), 'x\nThing (planned, T-0001)\n');
      const r = spawnSync(
        process.execPath,
        [join(import.meta.dirname, 'docs-planned.ts'), '--root', root],
        { encoding: 'utf8', env },
      );
      assert.equal(r.status, 1);
      assert.match(r.stderr, /c\.md:2: \(planned\) but T-0001 is done/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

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

  it('flags a (planned) line when its ticket is assumed done', () => {
    const docs = join(tmp, 'docs');
    writeFileSync(join(docs, 'assume.md'), 'Thing (planned) (T-0118)\n');
    const statuses = new Map([['T-0118', 'ready']]);
    assert.equal(findStalePlanned(docs, statuses).filter((s) => s.id === 'T-0118').length, 0);
    const r = findStalePlanned(docs, statuses, 'T-0118').filter((s) => s.id === 'T-0118');
    assert.equal(r.length, 1);
    assert.equal(statuses.get('T-0118'), 'ready');
  });

  it('ticketStatuses reads tickets/done/ as well', () => {
    const root = mkdtempSync(join(base, 'docs-planned-done-'));
    try {
      mkdirSync(join(root, 'tickets', 'done'), { recursive: true });
      writeFileSync(join(root, 'tickets', 'T-0002-b.md'), '---\nid: T-0002\nstatus: ready\n---\n');
      writeFileSync(join(root, 'tickets', 'done', 'T-0001-a.md'), '---\nid: T-0001\nstatus: done\n---\n');
      const m = ticketStatuses(join(root, 'tickets'));
      assert.equal(m.get('T-0001'), 'done');
      assert.equal(m.get('T-0002'), 'ready');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('a missing docs/ or tickets/ folder is nothing stale', () => {
    const empty = mkdtempSync(join(base, 'docs-planned-empty-'));
    try {
      assert.deepEqual(staleInRoot(empty), []);
      mkdirSync(join(empty, 'docs'));
      writeFileSync(join(empty, 'docs', 'a.md'), 'T-0001 (planned)\n');
      assert.deepEqual(staleInRoot(empty), []);
      assert.equal(ticketStatuses(join(empty, 'nope')).size, 0);
      assert.deepEqual(findStalePlanned(join(empty, 'nope'), new Map([['T-0001', 'done']])), []);
    } finally {
      rmSync(empty, { recursive: true, force: true });
    }
  });

  it('staleInRoot reports files relative to the root', () => {
    const r = staleInRoot(tmp);
    assert.equal(r.length, 1);
    assert.equal(r[0]?.file, join('docs', 'sub', 'bad.md'));
  });

  it('--root with no value or a flag exits 2 with a usage line', () => {
    const env = { ...process.env };
    delete env.CI_SKIP_DOCS_PLANNED;
    for (const args of [['--root'], ['--root', '--x']]) {
      const r = spawnSync(
        process.execPath,
        [join(import.meta.dirname, 'docs-planned.ts'), ...args],
        {
          encoding: 'utf8',
          env,
        },
      );
      assert.equal(r.status, 2);
      assert.match(r.stderr, /usage: docs-planned\.ts/);
    }
  });

  it('CI_SKIP_DOCS_PLANNED=1 exits 0 even with a stale line', () => {
    const env = { ...process.env, CI_SKIP_DOCS_PLANNED: '1' };
    const r = spawnSync(
      process.execPath,
      [join(import.meta.dirname, 'docs-planned.ts'), '--root', tmp],
      {
        encoding: 'utf8',
        env,
      },
    );
    assert.equal(r.status, 0);
  });

  it('warns, without failing, on (planned) next to a dropped ticket', () => {
    const root = mkdtempSync(join(base, 'docs-planned-drop-'));
    try {
      mkdirSync(join(root, 'tickets'));
      mkdirSync(join(root, 'docs'));
      writeFileSync(
        join(root, 'tickets', 'T-0001-a.md'),
        '---\nid: T-0001\nstatus: dropped\n---\n',
      );
      writeFileSync(join(root, 'docs', 'a.md'), 'x\nThing (planned) T-0001\n');
      const r = findDroppedPlanned(join(root, 'docs'), ticketStatuses(join(root, 'tickets')));
      assert.equal(r.length, 1);
      assert.equal(r[0]?.line, 2);
      const env = { ...process.env };
      delete env.CI_SKIP_DOCS_PLANNED;
      const p = spawnSync(
        process.execPath,
        [join(import.meta.dirname, 'docs-planned.ts'), '--root', root],
        { encoding: 'utf8', env },
      );
      assert.equal(p.status, 0);
      assert.match(p.stderr, /docs-planned: warn: .*dropped/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('warns, without failing, on (planned) citing an id with no ticket', () => {
    const root = mkdtempSync(join(base, 'docs-planned-unknown-'));
    try {
      mkdirSync(join(root, 'tickets'));
      mkdirSync(join(root, 'docs'));
      writeFileSync(join(root, 'docs', 'a.md'), 'x\nThing (planned) T-9999\n');
      const statuses = ticketStatuses(join(root, 'tickets'));
      assert.equal(findUnknownPlanned(join(root, 'docs'), statuses).length, 1);
      assert.equal(findUnknownPlanned(join(root, 'docs'), statuses, new Set(['T-9999'])).length, 0);
      const env = { ...process.env };
      delete env.CI_SKIP_DOCS_PLANNED;
      const p = spawnSync(
        process.execPath,
        [join(import.meta.dirname, 'docs-planned.ts'), '--root', root],
        { encoding: 'utf8', env },
      );
      assert.equal(p.status, 0);
      assert.match(p.stderr, /docs-planned: warn: .*a\.md:2.*T-9999/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
