import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  changelogLine,
  fileListsOverlap,
  globsOverlap,
  hasBrace,
  nextId,
  parseTicket,
  renameNew,
  setStatus,
} from './ticketfiles.ts';

const T =
  '---\nid: T-0007\ntitle: X\nstatus: ready\ndepends: [T-0001, T-0002]\nfiles: [src/a.ts, src/b/**/*.ts]\n---\n## Goal\nhi\n';

describe('ticketfiles', () => {
  it('parses front matter and inline arrays', () => {
    const t = parseTicket(T);
    assert.equal(t.fields['status'], 'ready');
    assert.deepEqual(t.files, ['src/a.ts', 'src/b/**/*.ts']);
    assert.deepEqual(t.depends, ['T-0001', 'T-0002']);
    assert.equal(t.body, '## Goal\nhi\n');
  });
  it('parses block lists, CRLF and following keys', () => {
    const b =
      '---\nid: T-1\nstatus: ready\ndepends:\n  - T-0001\n  - "T-0002"\nfiles:\n  - src/a.ts\n    \n  - \'src/b.ts\'\n  - none\ntitle: after\n---\nx\n';
    for (const text of [b, b.replace(/\n/g, '\r\n')]) {
      const t = parseTicket(text);
      assert.deepEqual(t.files, ['src/a.ts', 'src/b.ts']);
      assert.deepEqual(t.depends, ['T-0001', 'T-0002']);
      assert.equal(t.fields['title'], 'after');
    }
    assert.deepEqual(parseTicket('---\nfiles: [x.ts]\n---\n').files, ['x.ts']);
    assert.deepEqual(parseTicket('---\nfiles:\ntitle: t\n---\n').files, []);
  });
  it('parses block lists with no indentation and ignores a lone dash', () => {
    const t = parseTicket(
      '---\nid: T-1\nfiles:\n- src/a.ts\n- src/b.ts\n-\ndepends:\n- T-0002\nstatus: ready\n---\nbody',
    );
    assert.deepEqual(t.files, ['src/a.ts', 'src/b.ts']);
    assert.deepEqual(t.depends, ['T-0002']);
    assert.equal(t.fields['status'], 'ready');
  });

  it('parses priority: present, absent (normal) and invalid (kept raw)', () => {
    assert.equal(parseTicket('---\nid: x\npriority: high\n---\n').priority, 'high');
    assert.equal(parseTicket('---\nid: x\n---\n').priority, 'normal');
    assert.equal(parseTicket('---\nid: x\npriority:\n---\n').priority, 'normal');
    assert.equal(parseTicket('---\nid: x\npriority: urgent\n---\n').priority, 'urgent');
  });
  it('sets status in place', () => {
    const out = setStatus(T, 'done');
    assert.equal(out, T.replace('status: ready', 'status: done'));
    assert.throws(() => setStatus('---\nid: x\n---\n', 'done'));
  });
  it('keeps CRLF line endings when setting status and renaming a new ticket', () => {
    const c = T.replace(/\n/g, '\r\n');
    const out = setStatus(c, 'done');
    assert.equal(out, c.replace('status: ready', 'status: done'));
    assert.ok(out.includes('status: done\r\n'));
    const r = renameNew('T-new-x.md', c.replace('T-0007', 'T-new'), 'T-0042');
    assert.equal(r.text, c.replace('T-0007', 'T-0042'));
    assert.ok(r.text.includes('id: T-0042\r\n'));
  });
  it('finds the next id after the highest', () => {
    assert.equal(nextId(['T-0001-a.md', 'T-0278-b.md', 'T-new-c.md', 'README.md']), 'T-0279');
    assert.equal(nextId([]), 'T-0001');
  });
  it('renames T-new files and rewrites id', () => {
    const r = renameNew('T-new-foo.md', '---\nid: T-new\nstatus: draft\n---\nb\n', 'T-0300');
    assert.equal(r.fileName, 'T-0300-foo.md');
    assert.equal(r.text, '---\nid: T-0300\nstatus: draft\n---\nb\n');
    assert.throws(() => renameNew('T-0001-x.md', '', 'T-0002'));
  });
  it('formats a changelog line', () => {
    assert.equal(
      changelogLine('2026-11-30', 'T-0278', 'Ticket lib', 'tools/ci/ticketfiles.ts'),
      '- 2026-11-30 T-0278 Ticket lib (tools/ci/ticketfiles.ts)',
    );
  });
  it('detects glob overlap', () => {
    assert.equal(globsOverlap('src/a.ts', 'src/a.ts'), true);
    assert.equal(globsOverlap('src/**', 'src/game/Director.ts'), true);
    assert.equal(globsOverlap('src/*.ts', 'src/game/x.ts'), false);
    assert.equal(globsOverlap('src/**/*.test.ts', 'src/core/**'), true);
    assert.equal(globsOverlap('tools/ci/*.ts', 'docs/**'), false);
    assert.equal(globsOverlap('src/a*.ts', 'src/b*.ts'), false);
    assert.equal(fileListsOverlap(['a.md', 'b/**'], ['c.md', 'b/x.ts']), true);
    assert.equal(fileListsOverlap(['a.md'], ['c.md']), false);
  });
  it('treats a trailing slash as the whole directory', () => {
    assert.equal(globsOverlap('src/a/', 'src/a/x/y.ts'), true);
    assert.equal(globsOverlap('src/a/', 'src/b/x.ts'), false);
    assert.equal(globsOverlap('src/a/', 'src/**/*.test.ts'), true);
    assert.equal(fileListsOverlap(['docs/'], ['docs/README.md']), true);
  });
  it('detects brace globs', () => {
    assert.equal(hasBrace('src/{a,b}.ts'), true);
    assert.equal(hasBrace('src/a.ts'), false);
  });
});
