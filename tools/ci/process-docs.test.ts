// Guards the tool claims in the process docs against the scripts they describe.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string): string => readFileSync(join(root, rel), 'utf8');
const DOCS = ['docs/OPTIMISTIC-CI.md', 'docs/TICKETS.md', 'docs/BRANCHING.md'];
const FLAG = /--[a-z][a-z-]*/g;

/** Rows of the "Script reference" table: script file, the whole row text and its test files. */
export function scriptRows(doc: string): { script: string; row: string; tests: string[] }[] {
  const out: { script: string; row: string; tests: string[] }[] = [];
  let inSection = false;
  for (const line of doc.split('\n')) {
    if (/^## /.test(line)) inSection = /^## Script reference/.test(line);
    if (!inSection || !line.startsWith('|')) continue;
    const cells = line.split(/(?<!\\)\|/).map((c) => c.trim());
    const m = /^`([\w-]+\.ts)`$/.exec(cells[1] ?? '');
    if (!m) continue;
    const testCell = cells[cells.length - 2] ?? '';
    out.push({
      script: m[1] as string,
      row: line,
      tests: [...testCell.matchAll(/`([\w-]+\.test\.ts)`/g)].map((t) => t[1] as string),
    });
  }
  return out;
}

/** Every `node tools/ci/X.ts ...` inline span: the script and the flags it is shown with. */
export function nodeSpans(doc: string): { script: string; flags: string[] }[] {
  const out: { script: string; flags: string[] }[] = [];
  for (const m of doc.matchAll(/`node tools\/ci\/([\w-]+\.ts)([^`]*)`/g)) {
    out.push({ script: m[1] as string, flags: m[2]?.match(FLAG) ?? [] });
  }
  return out;
}

/** Exit codes in the merge.ts header comment: code -> description. */
export function headerCodes(src: string): Map<number, string> {
  const codes = new Map<number, string>();
  for (const line of src.split('\n')) {
    const m = /^\/\/\s+(\d) (.*)$/.exec(line);
    if (m) codes.set(Number(m[1]), m[2] as string);
  }
  return codes;
}

/** Codes the docs name for merge.ts: the "Exit codes:" list and "exit N" next to a revert. */
export function docCodes(doc: string): Map<number, string> {
  const codes = new Map<number, string>();
  for (const line of doc.split('\n')) {
    if (line.includes('Exit codes:')) {
      for (const m of line.slice(line.indexOf('Exit codes:')).matchAll(/(\d) ([^,|]+)/g)) {
        codes.set(Number(m[1]), (m[2] as string).trim());
      }
    }
    const r = /reverts the merge itself[^|]*?exit (\d)/.exec(line);
    if (r) codes.set(Number(r[1]), 'new red revert');
  }
  return codes;
}

/** Keyword each documented code must share with the header comment line for the same code. */
const KEYWORD: Record<number, RegExp> = {
  3: /marker/i,
  4: /test/i,
  5: /lock/i,
  6: /revert/i,
  7: /red/i,
  9: /(frozen|red)/i,
};

function check(docs: Record<string, string>, srcOf: (s: string) => string | null): string[] {
  const problems: string[] = [];
  for (const [name, text] of Object.entries(docs)) {
    for (const r of scriptRows(text)) {
      if (!existsSync(join(root, 'tools/ci', r.script)) && srcOf(r.script) === null) {
        problems.push(`${name}: script ${r.script} missing`);
        continue;
      }
      for (const t of r.tests) {
        if (srcOf(t) === null) problems.push(`${name}: test ${t} missing`);
      }
      const src = srcOf(r.script) ?? '';
      for (const f of new Set(r.row.match(FLAG) ?? [])) {
        if (!src.includes(f)) problems.push(`${name}: ${r.script} lacks ${f}`);
      }
    }
    for (const s of nodeSpans(text)) {
      const src = srcOf(s.script);
      if (src === null) {
        problems.push(`${name}: script ${s.script} missing`);
        continue;
      }
      for (const f of s.flags)
        if (!src.includes(f)) problems.push(`${name}: ${s.script} lacks ${f}`);
    }
    for (const m of text.matchAll(/`tools\/ci\/([\w-]+\.ts)`/g)) {
      if (srcOf(m[1] as string) === null) problems.push(`${name}: tools/ci/${m[1]} missing`);
    }
    const header = headerCodes(srcOf('merge.ts') ?? '');
    for (const [code, docDesc] of docCodes(text)) {
      if (code < 2) continue; // 0 and 1 are the generic ok/red codes of the check scripts
      const desc = header.get(code);
      if (desc === undefined) problems.push(`${name}: merge.ts has no exit code ${code}`);
      else if (KEYWORD[code] && !(KEYWORD[code]!.test(desc) && KEYWORD[code]!.test(docDesc))) {
        problems.push(`${name}: exit ${code} is "${desc}" in merge.ts, "${docDesc}" in the docs`);
      }
    }
  }
  return problems;
}

const realSrc = (s: string): string | null => {
  const p = join(root, 'tools/ci', s);
  return existsSync(p) ? readFileSync(p, 'utf8') : null;
};
const realDocs = (): Record<string, string> => Object.fromEntries(DOCS.map((d) => [d, read(d)]));

describe('process docs tool claims', () => {
  it('reads real rows and codes (the guard is not vacuous)', () => {
    const rows = scriptRows(read('docs/OPTIMISTIC-CI.md'));
    assert.ok(rows.length >= 5);
    assert.ok(headerCodes(realSrc('merge.ts')!).has(6));
    assert.ok(docCodes(read('docs/BRANCHING.md')).has(7));
    assert.ok(docCodes(read('docs/OPTIMISTIC-CI.md')).has(7));
  });

  it('every script, test file, flag and exit code the docs name matches the tools', () => {
    assert.deepEqual(check(realDocs(), realSrc), []);
  });

  it('merge.ts exit 6 and 7 in its header match their documented meaning', () => {
    const h = headerCodes(realSrc('merge.ts')!);
    assert.match(h.get(6) ?? '', /revert/);
    assert.match(h.get(7) ?? '', /red/);
  });

  it('ticket statuses in TICKETS.md match tickets/README.md and those tickets.ts uses', () => {
    const list = (t: string, re: RegExp): string[] =>
      (re.exec(t)?.[1] ?? '')
        .split(/[,|]\s*/)
        .map((s) => s.replace(/`/g, '').trim())
        .filter(Boolean);
    const a = list(read('docs/TICKETS.md'), /\| `status` \| ([^|]+) \|/).sort();
    const b = list(read('tickets/README.md'), /status: ([^\n]+)/)
      .flatMap((s) => s.split(/ \| /))
      .sort();
    assert.deepEqual(a, b);
    const used = readFileSync(join(root, 'tools/ci/tickets.ts'), 'utf8');
    for (const s of ['ready', 'in-progress', 'review', 'done', 'dropped']) {
      assert.ok(a.includes(s) && used.includes(`'${s}'`), s);
    }
  });

  it('self-test: mutated docs are caught', () => {
    const docs = realDocs();
    const o = 'docs/OPTIMISTIC-CI.md';
    const bad = (d: Record<string, string>) => check(d, realSrc).length > 0;
    assert.ok(bad({ ...docs, [o]: docs[o]!.replace('`no-network.ts`', '`no-such-script.ts`') }));
    assert.ok(
      bad({ ...docs, [o]: docs[o]!.replace('`gate-remote.test.ts`', '`gate-nope.test.ts`') }),
    );
    assert.ok(bad({ ...docs, [o]: docs[o]!.replace('--dry-run', '--no-such-flag') }));
    assert.ok(bad({ ...docs, [o]: docs[o]!.replace('7 new red', '5 new red') }));
    const b = 'docs/BRANCHING.md';
    assert.ok(bad({ ...docs, [b]: docs[b]!.replace('exit 7', 'exit 8') }));
    assert.ok(bad({ ...docs, [b]: docs[b]!.replace('exit 7', 'exit 4') }));
    const t = 'docs/TICKETS.md';
    assert.ok(bad({ ...docs, [t]: docs[t]!.replace('[--max 20]', '[--maximum]') }));
  });
});
