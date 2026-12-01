import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { aiRow, appendRow, parseLicences, setStatus } from './asset-licences.ts';

const script = join(import.meta.dirname, 'asset-licences.ts');
const BASE = '# L\n\n| File | Source | Author | Licence | Status |\n|---|---|---|---|---|\n| `a.png` | s | me | none | unknown |\n';
const base = join(homedir(), '.scratch');
let tmp = '';
before(() => {
  mkdirSync(base, { recursive: true });
  tmp = mkdtempSync(join(base, 'asset-licences-'));
});
after(() => rmSync(tmp, { recursive: true, force: true }));

describe('asset-licences', () => {
  it('parses existing rows', () => {
    assert.equal(parseLicences(BASE).length, 1);
  });

  it('appended row parses back, with pipes escaped', () => {
    const md = appendRow(BASE, aiRow('img/x.png', 'm|1', 'OFL', 'p-1', 'comfy'));
    const row = parseLicences(md).find((r) => r.file === 'img/x.png');
    assert.ok(row);
    assert.equal(row.status, 'ai-generated-unreviewed');
    assert.equal(row.author, 'made in repo by comfy');
    assert.ok(row.source.includes('m|1'));
    assert.equal(parseLicences(md).length, 2);
  });

  it('duplicate throws', () => {
    assert.throws(() => appendRow(BASE, aiRow('a.png', 'm', 'l', 'p', 't')), /duplicate/);
  });

  it('setStatus enforces from and never clears without owner', () => {
    assert.throws(() => setStatus(BASE, 'a.png', 'other', 'x'), /expected other/);
    assert.throws(() => setStatus(BASE, 'a.png', 'unknown', 'cleared'), /owner/);
    assert.equal(parseLicences(setStatus(BASE, 'a.png', 'unknown', 'x'))[0]?.status, 'x');
  });

  it('review without a TTY exits 1 and leaves the file alone', () => {
    const f = join(tmp, 'L.md');
    writeFileSync(f, appendRow(BASE, aiRow('b.png', 'm', 'l', 'p', 't')));
    const before = readFileSync(f, 'utf8');
    const env = { ...process.env };
    delete env.CI;
    delete env.CLAUDECODE;
    const r = spawnSync(process.execPath, [script, 'review', 'b.png', '--by', 'owner', '--licences', f], { env, input: 'b.png\n' });
    assert.equal(r.status, 1);
    assert.equal(readFileSync(f, 'utf8'), before);
  });

  it('add CLI writes a row to a temp copy', () => {
    const f = join(tmp, 'A.md');
    writeFileSync(f, BASE);
    const r = spawnSync(process.execPath, [script, 'add', '--licences', f, '--file', 'c.png', '--model', 'm', '--model-licence', 'l', '--prompt-id', 'p', '--tool', 't']);
    assert.equal(r.status, 0);
    assert.equal(parseLicences(readFileSync(f, 'utf8')).length, 2);
  });
});
