import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';
import { DEFAULT_OPTIONS } from './suites/playthrough.ts';

const qaDir = new URL('.', import.meta.url).pathname;
const runSrc = readFileSync(new URL('./run.ts', import.meta.url), 'utf8');
const doc = readFileSync(new URL('../../docs/PLAYTEST.md', import.meta.url), 'utf8');

/** Suite keys from the `const SUITES = { ... }` literal in run.ts, read as text. */
export function suiteKeys(src: string): string[] {
  const body = /const SUITES[^=]*=\s*\{([\s\S]*?)\n\};/.exec(src)?.[1] ?? '';
  return [...body.matchAll(/^\s*(?:'([\w-]+)'|([\w-]+))\s*[:,]/gm)].map((m) => m[1] ?? m[2] ?? '');
}

/** Flags in the `valueFlags` set literal in run.ts. */
export function valueFlags(src: string): string[] {
  const body = /const valueFlags = new Set\(\[([^\]]*)\]/.exec(src)?.[1] ?? '';
  return [...body.matchAll(/'(--[\w-]+)'/g)].map((m) => m[1] ?? '');
}

/** Every `--flag` named in the usage text of run.ts (header comment, usage strings). */
export function usageFlags(src: string): string[] {
  const lines = src
    .split('\n')
    .filter((l, i) => i === 0 || /usage: qa </.test(l) || /^\s*play: \[/.test(l));
  const flags = lines.flatMap((l) => [...l.matchAll(/--[a-z][\w-]*/g)].map((m) => m[0]));
  return [...new Set([...flags, '--local', '--remote'])].sort();
}

/** Suites that get a VITE_E2E=1 build, from the `suites.includes('x')` terms in run.ts. */
export function e2eSuites(src: string): string[] {
  const body = /const e2e =([^;]*);/.exec(src)?.[1] ?? '';
  return [...body.matchAll(/includes\('([\w-]+)'\)/g)].map((m) => m[1] ?? '').sort();
}

/** Every non-test .ts file under tools/qa, relative to it. */
export function qaModules(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...qaModules(p));
    else if (e.name.endsWith('.ts') && !e.name.endsWith('.test.ts')) out.push(relative(qaDir, p));
  }
  return out.sort();
}

/** Problems found when checking a doc against run.ts and the module list. */
export function problems(
  docText: string,
  src: string,
  modules: string[],
  defaults: { cycles: number; maxMs: number },
): string[] {
  const out: string[] = [];
  for (const k of suiteKeys(src)) {
    if (!new RegExp(`^\\| ${k}\\s`, 'm').test(docText)) out.push(`no suite table row for ${k}`);
    if (!docText.includes(`qa ${k} `)) out.push(`no command for suite ${k}`);
  }
  for (const f of new Set([...valueFlags(src), ...usageFlags(src)])) {
    if (!docText.includes(`\`${f}`)) out.push(`flag ${f} is not documented`);
  }
  const e2eLine = docText.split('\n').find((l) => l.includes('VITE_E2E=1')) ?? '';
  const e2e = e2eSuites(src);
  const named = suiteKeys(src).filter((k) => e2eLine.includes(`\`${k}\``));
  if (named.sort().join() !== e2e.join()) {
    out.push(`VITE_E2E suites in the doc (${named.join()}) differ from run.ts (${e2e.join()})`);
  }
  for (const m of modules) {
    if (!new RegExp(`^\\| \`${m.replace('.', '\\.')}\` `, 'm').test(docText))
      out.push(`no module row for ${m}`);
  }
  const cycles = /`--cycles <n>`[^|]*\|[^|]*default (\d+)/.exec(docText)?.[1];
  if (Number(cycles) !== defaults.cycles) out.push(`--cycles default is ${cycles}`);
  const maxMs = /`--max-ms <n>`[^|]*\|[^|]*default (\d+)/.exec(docText)?.[1];
  if (Number(maxMs) !== defaults.maxMs) out.push(`--max-ms default is ${maxMs}`);
  return out;
}

/** Problems with the Interrupting a run paragraph: exit codes must match run.ts. */
export function interruptProblems(docText: string, src: string): string[] {
  const out: string[] = [];
  const m = /sig === 'SIGINT' \? (\d+) : (\d+)/.exec(src);
  const section = /### Interrupting a run\n([\s\S]*?)(?=\n#|$)/.exec(docText)?.[1] ?? '';
  if (!section) return ['no Interrupting a run section'];
  if (!m) return ['run.ts signal exit codes not found'];
  if (!section.includes(`SIGINT exits ${m[1]}`)) out.push(`SIGINT code ${m[1]} not documented`);
  if (!section.includes(`SIGTERM exits ${m[2]}`)) out.push(`SIGTERM code ${m[2]} not documented`);
  if (!section.includes('report.json')) out.push('report.json on interrupt not documented');
  for (const n of ['installSignalCleanup', 'groupStop', 'waitForVite']) {
    if (!new RegExp(`^\\| \`helpers\\.ts\` .*${n}`, 'm').test(docText))
      out.push(`helpers row lacks ${n}`);
  }
  return out;
}

const modules = qaModules(qaDir);

describe('docs/PLAYTEST.md matches tools/qa/run.ts', () => {
  it('reads the suites, flags and modules it checks', () => {
    assert.ok(suiteKeys(runSrc).length >= 7);
    assert.ok(valueFlags(runSrc).length >= 5);
    for (const f of ['--debug', '--update', '--reduced', '--local', '--remote']) {
      assert.ok(usageFlags(runSrc).includes(f), `usage flag ${f}`);
    }
    assert.ok(e2eSuites(runSrc).length >= 4);
    assert.ok(modules.includes('run.ts') && modules.includes('suites/perf.ts'));
  });
  it('has no problems', () => {
    assert.deepEqual(problems(doc, runSrc, modules, DEFAULT_OPTIONS), []);
  });
  it('catches a missing suite row, flag, module row and wrong default', () => {
    const d = (from: string, to: string): string => {
      assert.ok(doc.includes(from), `fixture text missing: ${from}`);
      return doc.replace(from, to);
    };
    const p = (t: string): string[] => problems(t, runSrc, modules, DEFAULT_OPTIONS);
    assert.ok(p(d('| textmax      |', '| xtextmax     |')).some((x) => x.includes('textmax')));
    assert.ok(p(d('`--max-ms <n>`', '`--maxms <n>`')).some((x) => x.includes('--max-ms')));
    assert.ok(p(d('`suites/perf.ts`', '`suites/perf2.ts`')).some((x) => x.includes('perf.ts')));
    assert.ok(p(d('`--debug` (any', '`--dbg` (any')).some((x) => x.includes('--debug')));
    assert.ok(p(d('`perf` suites get', 'suites get')).some((x) => x.includes('VITE_E2E')));
    assert.ok(p(d('(default 20)', '(default 21)')).some((x) => x.includes('--cycles')));
  });
  it('documents interrupting a run with the exit codes of run.ts', () => {
    assert.deepEqual(interruptProblems(doc, runSrc), []);
    assert.ok(
      interruptProblems(doc.replace('SIGINT exits 130', 'SIGINT exits 131'), runSrc).length > 0,
    );
  });
});
