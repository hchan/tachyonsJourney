// Guards the tool claims in the process docs against the scripts they describe.
// Scope: flags are checked where the docs show them in code (the Script reference rows and
// `node tools/ci/X.ts ...` spans), not where they are mentioned in free prose.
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
function scriptRows(doc: string): { script: string; row: string; tests: string[] }[] {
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
function nodeSpans(doc: string): { script: string; flags: string[] }[] {
  const out: { script: string; flags: string[] }[] = [];
  for (const m of doc.matchAll(/`node tools\/ci\/([\w-]+\.ts)([^`]*)`/g)) {
    out.push({ script: m[1] as string, flags: m[2]?.match(FLAG) ?? [] });
  }
  return out;
}

/** Exit codes in the merge.ts header comment: code -> description. */
function headerCodes(src: string): Map<number, string> {
  const codes = new Map<number, string>();
  for (const line of src.split('\n')) {
    if (!line.startsWith('//')) break; // only the leading header comment block
    const m = /^\/\/\s+(\d+) (.*)$/.exec(line);
    if (m) codes.set(Number(m[1]), m[2] as string);
  }
  return codes;
}

/** Codes the docs name for merge.ts: the "Exit codes:" list and "exit N" next to a revert. */
function docCodes(doc: string): Map<number, string> {
  const codes = new Map<number, string>();
  for (const line of doc.split('\n')) {
    if (!/merge/.test(line)) continue; // only lines about merge.ts
    if (line.includes('Exit codes:')) {
      for (const m of line.slice(line.indexOf('Exit codes:')).matchAll(/(\d+) ([^,|]+)/g)) {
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
  10: /(error|signal)/i,
};

const hasFlag = (src: string, f: string): boolean =>
  new RegExp(`${f.replace(/[.*+?^${'$'}{}()|[\]\\]/g, '\\$&')}(?![\\w-])`).test(src);

/** Statuses listed in TICKETS.md, tickets/README.md and used by tickets.ts must agree. */
function statusProblems(tickets: string, readme: string, used: string): string[] {
  const list = (t: string, re: RegExp): string[] =>
    (re.exec(t)?.[1] ?? '')
      .split(/[,|]\s*/)
      .map((s) => s.replace(/`/g, '').trim())
      .filter(Boolean);
  const a = list(tickets, /\| `status` \| ([^|]+) \|/).sort();
  const b = list(readme, /^\s+status: (.+)$/m).sort();
  const problems: string[] = [];
  if (a.join() !== b.join()) problems.push(`TICKETS.md statuses [${a}] differ from README [${b}]`);
  // tickets.ts is the source: it is the code that reads and writes the status field.
  for (const s of ['ready', 'in-progress', 'review', 'done', 'dropped']) {
    if (!a.includes(s) || !used.includes(`'${s}'`)) problems.push(`status ${s} not in sync`);
  }
  return problems;
}

function check(
  docs: Record<string, string>,
  srcOf: (s: string) => string | null,
  readme: string,
): string[] {
  const problems: string[] = [];
  const ticketsDoc = docs['docs/TICKETS.md'];
  if (ticketsDoc !== undefined) {
    problems.push(...statusProblems(ticketsDoc, readme, srcOf('tickets.ts') ?? ''));
  }
  for (const [name, text] of Object.entries(docs)) {
    for (const r of scriptRows(text)) {
      if (srcOf(r.script) === null) {
        problems.push(`${name}: script ${r.script} missing`);
        continue;
      }
      for (const t of r.tests) {
        if (srcOf(t) === null) problems.push(`${name}: test ${t} missing`);
      }
      const src = srcOf(r.script) ?? '';
      for (const f of new Set(r.row.match(FLAG) ?? [])) {
        if (!hasFlag(src, f)) problems.push(`${name}: ${r.script} lacks ${f}`);
      }
    }
    for (const s of nodeSpans(text)) {
      const src = srcOf(s.script);
      if (src === null) {
        problems.push(`${name}: script ${s.script} missing`);
        continue;
      }
      for (const f of s.flags)
        if (!hasFlag(src, f)) problems.push(`${name}: ${s.script} lacks ${f}`);
    }
    for (const m of text.matchAll(/`tools\/ci\/([\w-]+\.ts)`/g)) {
      if (srcOf(m[1] as string) === null) problems.push(`${name}: tools/ci/${m[1]} missing`);
    }
    const header = headerCodes(srcOf('merge.ts') ?? '');
    if (name === 'docs/OPTIMISTIC-CI.md') {
      // The exit-code list in OPTIMISTIC-CI.md must name every merge.ts code of 2 or more.
      const named = docCodes(text);
      for (const code of header.keys()) {
        if (code >= 2 && !named.has(code))
          problems.push(`${name}: exit ${code} of merge.ts is not documented`);
      }
    }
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
const realReadme = (): string => read('tickets/README.md');

describe('process docs tool claims', () => {
  it('reads real rows and codes (the guard is not vacuous)', () => {
    const rows = scriptRows(read('docs/OPTIMISTIC-CI.md'));
    assert.ok(rows.length >= 5);
    assert.ok(headerCodes(realSrc('merge.ts')!).has(6));
    assert.ok(docCodes(read('docs/BRANCHING.md')).has(7));
    assert.ok(docCodes(read('docs/OPTIMISTIC-CI.md')).has(7));
  });

  it('every script, test file, flag, exit code and ticket status the docs name matches the tools', () => {
    assert.deepEqual(check(realDocs(), realSrc, realReadme()), []);
  });

  it('merge.ts exit 6 and 7 in its header match their documented meaning', () => {
    const h = headerCodes(realSrc('merge.ts')!);
    assert.match(h.get(6) ?? '', /revert/);
    assert.match(h.get(7) ?? '', /red/);
  });

  it('headerCodes ignores comments after the header block', () => {
    const h = headerCodes('// head\n//   2 usage\nconst x = 1;\n//   8 later comment\n');
    assert.deepEqual([...h.keys()], [2]);
  });

  it('flags match as whole tokens, not substrings', () => {
    assert.ok(hasFlag('x --max-ms y', '--max-ms'));
    assert.ok(!hasFlag('x --maximum y', '--max'));
    assert.ok(!hasFlag('x --max-ms y', '--max'));
    assert.ok(hasFlag("a('--max')", '--max'));
  });

  it('OPTIMISTIC-CI.md documents the ci:land node_modules link check', () => {
    const doc = read('docs/OPTIMISTIC-CI.md');
    const flow = doc.slice(doc.indexOf('## Flow'), doc.indexOf('## Risky paths'));
    const step = /^2\. (.*)$/m.exec(flow)?.[1] ?? '';
    assert.match(step, /node_modules/);
    assert.match(step, /\.claude\/worktrees/);
    assert.match(step, /nothing (is )?merged/i);
    assert.match(step, /last-green/);
    assert.match(step, /corepack pnpm install --frozen-lockfile/);
    const land = scriptRows(doc).find((r) => r.script === 'land.ts')?.row ?? '';
    assert.match(land, /node_modules/);
    const disp = scriptRows(doc).find((r) => r.script === 'dispatch.ts')?.row ?? '';
    assert.match(disp, /own `node_modules` copy/);
    assert.match(doc, /`land\.ts`: 0 green[^\n]*1 red[^\n]*`node_modules` link/);
  });

  it('self-test: mutated docs are caught', () => {
    const docs = realDocs();
    // Each mutation must really change the doc; a reworded doc names the missing phrase.
    const mutate = (name: string, from: string, to: string): Record<string, string> => {
      const text = docs[name]!;
      assert.ok(text.includes(from), `${name} no longer contains "${from}": update this mutation`);
      return { ...docs, [name]: text.replace(from, to) };
    };
    const o = 'docs/OPTIMISTIC-CI.md';
    const b = 'docs/BRANCHING.md';
    const t = 'docs/TICKETS.md';
    const bad = (d: Record<string, string>) => check(d, realSrc, realReadme()).length > 0;
    assert.ok(bad(mutate(o, '`no-network.ts`', '`no-such-script.ts`')));
    assert.ok(bad(mutate(o, '`gate-remote.test.ts`', '`gate-nope.test.ts`')));
    assert.ok(bad(mutate(o, '--dry-run', '--no-such-flag')));
    assert.ok(bad(mutate(o, '7 new red', '5 new red')));
    assert.ok(bad(mutate(o, ', 6 ticket merge reverted', '')));
    assert.ok(bad(mutate(o, ', 10 error not a red', '')));
    assert.ok(bad(mutate(b, 'exit 7', 'exit 8')));
    assert.ok(bad(mutate(b, 'exit 7', 'exit 4')));
    assert.ok(bad(mutate(t, '[--max 20]', '[--maximum]')));
    assert.ok(bad(mutate(t, 'in-progress, review, done', 'in-progress, done')));
  });
});
