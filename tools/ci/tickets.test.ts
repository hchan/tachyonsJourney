import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import {
  formatLint,
  formatReady,
  lintEntries,
  loadEntries,
  loadEntry,
  main,
  readyPack,
  STATUSES,
} from './tickets.ts';

function mk(
  id: string,
  status: string,
  files: string[],
  depends: string[] = [],
  file = `${id}-x.md`,
) {
  return loadEntry(
    file,
    `---\nid: ${id}\ntitle: t ${id}\nstatus: ${status}\ndepends: [${depends.join(', ')}]\nfiles: [${files.join(', ')}]\n---\nbody\n`,
  );
}
const ids = (l: Array<{ id: string }>): string[] => l.map((e) => e.id);

describe('tickets lint block lists', () => {
  it('reports an active ticket whose files: key parses to nothing', () => {
    const e = loadEntry(
      'T-0001-x.md',
      '---\nid: T-0001\ntitle: t\nstatus: in-progress\nfiles:\nnotalist\n---\n',
    );
    const msgs = lintEntries([e]).get('T-0001-x.md') ?? [];
    assert.ok(msgs.some((m) => m.includes('T-0001') && m.includes('files:')));
    const ok = loadEntry(
      'T-0002-x.md',
      '---\nid: T-0002\ntitle: t\nstatus: ready\nfiles:\n  - a.ts\n---\n',
    );
    assert.deepEqual(ok.files, ['a.ts']);
    assert.equal(lintEntries([ok]).has('T-0002-x.md'), false);
  });
});

describe('tickets lint unparseable depends', () => {
  it('reports a depends: block whose lines parse to nothing', () => {
    const e = loadEntry(
      'T-0001-x.md',
      '---\nid: T-0001\ntitle: t\nstatus: ready\ndepends:\nT-0002\nfiles: [a.ts]\n---\n',
    );
    const msgs = lintEntries([e]).get('T-0001-x.md') ?? [];
    assert.ok(msgs.some((m) => m.includes('T-0001') && m.includes('depends:')));
  });
  it('accepts empty, none and real depends', () => {
    for (const d of ['[]', 'none', '[T-0002]', '']) {
      const e = loadEntry('T-0001-x.md', `---\nid: T-0001\ntitle: t\nstatus: ready\ndepends: ${d}\nfiles: [a.ts]\n---\n`);
      assert.equal(e.dependsUnparsed, false, d);
    }
    const blk = loadEntry('T-0001-x.md', '---\nid: T-0001\ntitle: t\nstatus: ready\ndepends:\n  - T-0002\nfiles: [a.ts]\n---\n');
    assert.equal(blk.dependsUnparsed, false);
  });
});

describe('tickets lint dropped depends', () => {
  it('flags a live ticket that depends on a dropped one', () => {
    const e = [
      mk('T-0001', 'dropped', []),
      mk('T-0002', 'ready', ['a.ts'], ['T-0001']),
      mk('T-0003', 'done', [], ['T-0001']),
      mk('T-0004', 'dropped', [], ['T-0001']),
    ];
    const p = lintEntries(e);
    assert.ok((p.get('T-0002-x.md') ?? []).includes('depends on dropped T-0001'));
    assert.equal(p.has('T-0003-x.md'), false);
    assert.equal(p.has('T-0004-x.md'), false);
  });
});

describe('tickets ready', () => {
  it('needs all depends done and files present', () => {
    const e = [
      mk('T-0001', 'done', []),
      mk('T-0002', 'ready', ['a.ts'], ['T-0001']),
      mk('T-0003', 'ready', ['b.ts'], ['T-0009']),
      mk('T-0004', 'ready', ['c.ts'], ['T-0005']),
      mk('T-0005', 'draft', []),
      mk('T-0006', 'ready', []),
    ];
    assert.deepEqual(ids(readyPack(e)), ['T-0002']);
  });
  it('skips overlap with in-progress, review and worktree diffs', () => {
    const e = [
      mk('T-0001', 'in-progress', ['src/a/**']),
      mk('T-0002', 'review', ['b.ts']),
      mk('T-0003', 'ready', ['src/a/x.ts']),
      mk('T-0004', 'ready', ['b.ts']),
      mk('T-0005', 'ready', ['w.ts']),
      mk('T-0006', 'ready', ['ok.ts']),
    ];
    assert.deepEqual(ids(readyPack(e, { busyPaths: ['w.ts'] })), ['T-0006']);
  });
  it('packs greedily, lowest id first, file-disjoint, within max', () => {
    const e = [
      mk('T-0003', 'ready', ['a.ts']),
      mk('T-0001', 'ready', ['src/**']),
      mk('T-0002', 'ready', ['src/x.ts']),
      mk('T-0004', 'ready', ['z.ts']),
      mk('T-0005', 'ready', ['y.ts']),
    ];
    assert.deepEqual(ids(readyPack(e)), ['T-0001', 'T-0003', 'T-0004', 'T-0005']);
    assert.deepEqual(ids(readyPack(e, { max: 2 })), ['T-0001', 'T-0003']);
  });
  it('allows one writer per shared file, also via globs and busy tickets', () => {
    const e = [
      mk('T-0001', 'ready', ['CLAUDE.md', 'a.ts']),
      mk('T-0002', 'ready', ['src/game/*.ts']),
      mk('T-0003', 'ready', ['src/game/Director.ts']),
      mk('T-0004', 'ready', ['package.json']),
      mk('T-0005', 'ready', ['tsconfig.app.json']),
    ];
    assert.deepEqual(ids(readyPack(e)), ['T-0001', 'T-0002', 'T-0004', 'T-0005']);
    const busy = [
      mk('T-0009', 'in-progress', ['package.json']),
      mk('T-0010', 'ready', ['package.json']),
    ];
    assert.deepEqual(ids(readyPack(busy)), []);
  });
  it('skips tickets with a worktree branch t-NNNN', () => {
    const e = [mk('T-0001', 'ready', ['a.ts']), mk('T-0002', 'ready', ['b.ts'])];
    assert.deepEqual(ids(readyPack(e, { worktreeBranches: ['t-0001', 'other'] })), ['T-0002']);
  });
  it('lists high priority first, then normal, then low, ties by id', () => {
    const withP = (id: string, p?: string) =>
      loadEntry(
        `${id}-x.md`,
        `---\nid: ${id}\ntitle: t\nstatus: ready\n${p ? `priority: ${p}\n` : ''}files: [${id}.ts]\n---\n`,
      );
    const e = [
      withP('T-0001', 'low'),
      withP('T-0002'),
      withP('T-0003', 'high'),
      withP('T-0004', 'normal'),
      withP('T-0005', 'high'),
    ];
    assert.deepEqual(ids(readyPack(e)), ['T-0003', 'T-0005', 'T-0002', 'T-0004', 'T-0001']);
    assert.match(formatReady([withP('T-0003', 'high')])[0] ?? '', /^T-0003 \(high\) /);
  });
  it('lint reports an unknown priority with the ticket id', () => {
    const e = [
      loadEntry('T-0001-x.md', '---\nid: T-0001\nstatus: draft\npriority: urgent\n---\n'),
      loadEntry('T-0002-x.md', '---\nid: T-0002\nstatus: draft\npriority: high\n---\n'),
    ];
    const p = lintEntries(e);
    assert.match(p.get('T-0001-x.md')?.join(';') ?? '', /T-0001 has unknown priority: urgent/);
    assert.equal(p.has('T-0002-x.md'), false);
  });
  it('formats one line per ticket', () => {
    assert.deepEqual(formatReady([mk('T-0001', 'ready', ['a.ts', 'b.ts'])]), [
      'T-0001 (normal) t T-0001 [a.ts, b.ts]',
    ]);
  });
});

describe('tickets lint', () => {
  const run = (e: ReturnType<typeof mk>[]): string[] => formatLint(e, lintEntries(e));
  it('flags ready without files', () => {
    assert.deepEqual(run([mk('T-0001', 'ready', [])]), ['T-0001-x.md: ready without files:']);
  });
  it('flags unknown depends', () => {
    assert.deepEqual(run([mk('T-0001', 'draft', [], ['T-0042'])]), [
      'T-0001-x.md: unknown depends: T-0042',
    ]);
  });
  it('flags cycles on every member', () => {
    const l = run([
      mk('T-0001', 'draft', [], ['T-0002']),
      mk('T-0002', 'draft', [], ['T-0003']),
      mk('T-0003', 'draft', [], ['T-0001']),
      mk('T-0004', 'draft', [], ['T-0001']),
    ]);
    assert.equal(l.length, 3);
    assert.ok(l.every((x) => x.endsWith('depends cycle')));
  });
  it('flags duplicate ids', () => {
    const l = run([
      mk('T-0001', 'done', [], [], 'T-0001-a.md'),
      mk('T-0001', 'done', [], [], 'T-0001-b.md'),
    ]);
    assert.equal(l.length, 2);
    assert.match(l[0] ?? '', /duplicate id T-0001/);
  });
  it('flags leftover T-new files', () => {
    assert.deepEqual(run([mk('T-new', 'draft', [], [], 'T-new-foo.md')]), [
      'T-new-foo.md: leftover T-new file: needs a real id',
    ]);
  });
  it('flags drafts whose depends are all done, one line with several problems', () => {
    assert.deepEqual(
      run([
        mk('T-0001', 'done', []),
        mk('T-0002', 'draft', [], ['T-0001']),
        mk('T-0003', 'draft', [], ['T-0002']),
      ]),
      ['T-0002-x.md: draft whose depends are all done: could be ready'],
    );
    const l = run([mk('T-0001', 'ready', [], ['T-0042'])]);
    assert.equal(l.length, 1);
    assert.match(l[0] ?? '', /ready without files:; unknown depends/);
  });
  it('flags brace globs', () => {
    assert.ok(run([mk('T-0001', 'ready', ['src/{a,b}.ts'])]).length >= 1);
    assert.match(run([mk('T-0001', 'ready', ['src/{a|b}.ts'])])[0] ?? '', /brace globs/);
  });
  it('reports a clean set as nothing', () => {
    assert.deepEqual(
      run([mk('T-0001', 'done', []), mk('T-0002', 'ready', ['a.ts'], ['T-0001'])]),
      [],
    );
  });
});

describe('tickets cli', () => {
  it('reads a fixture directory and exits 0', () => {
    const base = join(homedir(), '.scratch');
    mkdirSync(base, { recursive: true });
    const root = mkdtempSync(join(base, 'tickets-fixture-'));
    try {
      mkdirSync(join(root, 'tickets'));
      writeFileSync(
        join(root, 'tickets', 'T-0001-a.md'),
        '---\nid: T-0001\ntitle: A\nstatus: done\ndepends: []\nfiles: []\n---\n',
      );
      writeFileSync(
        join(root, 'tickets', 'T-0002-b.md'),
        '---\nid: T-0002\ntitle: B\nstatus: ready\ndepends: [T-0001]\nfiles: [b.ts]\n---\n',
      );
      writeFileSync(join(root, 'tickets', 'README.md'), 'not a ticket');
      assert.equal(loadEntries(join(root, 'tickets')).length, 2);
      // loadEntries also reads tickets/done/; lint flags a finished ticket outside it and an open one inside it.
      mkdirSync(join(root, 'tickets', 'done'));
      writeFileSync(
        join(root, 'tickets', 'done', 'T-0003-c.md'),
        '---\nid: T-0003\ntitle: C\nstatus: ready\ndepends: []\nfiles: [c.ts]\n---\n',
      );
      const all = loadEntries(join(root, 'tickets'));
      assert.equal(all.length, 3);
      const problems = lintEntries(all);
      assert.deepEqual(problems.get('T-0001-a.md'), ['done ticket belongs in tickets/done/']);
      assert.deepEqual(problems.get('T-0003-c.md'), ['ready ticket is in tickets/done/']);
      assert.equal(problems.has('T-0002-b.md'), false);
      rmSync(join(root, 'tickets', 'done'), { recursive: true });
      assert.equal(main(['lint'], root), 0);
      assert.equal(main(['ready', '--max', '1'], root), 0);
      assert.equal(main(['ready', '--max', 'x'], root), 2);
      assert.equal(main(['nope'], root), 2);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('tickets lint status', () => {
  it('flags an unknown status such as redy', () => {
    const e = [mk('T-0001', 'redy', ['a.ts']), mk('T-0002', 'ready', ['b.ts'])];
    const p = lintEntries(e);
    assert.match(p.get('T-0001-x.md')?.join(';') ?? '', /T-0001 has unknown status: redy/);
    assert.equal(p.has('T-0002-x.md'), false);
  });
});

describe('README status list', () => {
  it('agrees with STATUSES both ways', () => {
    const readme = readFileSync(join(import.meta.dirname, '..', '..', 'tickets', 'README.md'), 'utf8');
    const m = /^\s*status:\s*(\S.*)$/m.exec(readme);
    assert.ok(m, 'no status: line found in tickets/README.md');
    const doc = new Set(m[1]!.split('|').map((s) => s.trim()).filter(Boolean));
    const code = new Set(STATUSES);
    assert.deepEqual([...code].filter((s) => !doc.has(s)), [], 'in STATUSES but not README');
    assert.deepEqual([...doc].filter((s) => !code.has(s)), [], 'in README but not STATUSES');
  });
});

describe('tickets no front matter', () => {
  it('loads with an error, lints as unreadable and is never ready', () => {
    const e = loadEntry('T-0001-x.md', 'no fm');
    assert.equal(e.id, 'T-0001-x');
    assert.ok(e.error !== undefined);
    const msgs = lintEntries([e]).get('T-0001-x.md') ?? [];
    assert.ok(msgs.some((m) => /unreadable front matter: ticket has no front matter/.test(m)));
    assert.deepEqual(readyPack([e]), []);
  });
});

describe('tickets cli bad arguments', () => {
  it('returns 2 for --max 0, --max with no value and no command', () => {
    const base = join(homedir(), '.scratch');
    mkdirSync(base, { recursive: true });
    const root = mkdtempSync(join(base, 'tickets-badargs-'));
    try {
      mkdirSync(join(root, 'tickets'));
      assert.equal(main(['ready', '--max', '0'], root), 2);
      assert.equal(main(['ready', '--max'], root), 2);
      assert.equal(main([], root), 2);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
