import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, it } from 'node:test';

const repo = join(import.meta.dirname, '..', '..');
const docsDir = join(repo, 'docs');
const pkg = JSON.parse(readFileSync(join(repo, 'package.json'), 'utf8')) as {
  scripts: Record<string, string>;
};

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.md') ? [p] : [];
  });

const docs = walk(docsDir).sort();
const rel = (p: string) => relative(repo, p);
const isPlanned = (line: string) => /planned/i.test(line);

const topDirs = new Set(
  readdirSync(repo).filter(
    (n) => !['.git', 'node_modules'].includes(n) && statSync(join(repo, n)).isDirectory(),
  ),
);

/** Real broken paths found when this test landed; fixed by T-0321. Shrink, never grow. */
const knownBroken: [string, string][] = [];
const isKnownBroken = (file: string, tok: string) =>
  knownBroken.some(([f, t]) => f === file && t === tok);

type Hit = { file: string; line: number; text: string };

/** Every line of every doc, with a fence flag so code blocks are skipped. */
function lines(file: string): { n: number; text: string }[] {
  let fenced = false;
  const out: { n: number; text: string }[] = [];
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((text, i) => {
      if (text.trimStart().startsWith('```')) {
        fenced = !fenced;
        return;
      }
      if (!fenced) out.push({ n: i + 1, text });
    });
  return out;
}

/** Concrete `tickets/T-new-<slug>` paths in text; `<slug>` and `*` forms are not matched. */
const findStalePlaceholders = (text: string): string[] =>
  [...text.matchAll(/tickets\/T-new-[a-z0-9][a-z0-9-]*/g)].map((m) => m[0]);

const linkRe = /\[[^\]]*\]\(([^)\s]+)\)/g;
const tickRe = /`([^`\n]+)`/g;

describe('docs honesty', () => {
  it('finds the docs', () => {
    assert.ok(docs.length > 10);
  });

  it('every doc linked from the index exists', () => {
    const index = join(docsDir, 'README.md');
    const bad: string[] = [];
    let count = 0;
    for (const { text } of lines(index)) {
      for (const m of text.matchAll(linkRe)) {
        const target = m[1]!;
        if (/^(https?:|mailto:|#)/.test(target)) continue;
        count++;
        if (isPlanned(text)) continue;
        if (!existsSync(resolve(dirname(index), target.split('#')[0]!))) bad.push(target);
      }
    }
    assert.ok(count > 10);
    assert.deepEqual(bad, []);
  });

  it('every doc under docs/ is linked from the index', () => {
    const index = readFileSync(join(docsDir, 'README.md'), 'utf8');
    const missing = docs
      .filter((f) => !f.endsWith(join('docs', 'README.md')))
      .filter((f) => !f.includes(`${join('docs', 'adr')}/`))
      .map((f) => relative(docsDir, f))
      .filter((f) => !index.includes(`(${f})`));
    assert.deepEqual(missing, []);
  });

  it('relative links resolve unless the line is marked planned', () => {
    const bad: Hit[] = [];
    for (const file of docs) {
      for (const { n, text } of lines(file)) {
        if (isPlanned(text)) continue;
        for (const m of text.matchAll(linkRe)) {
          const target = m[1]!;
          if (/^(https?:|mailto:|#)/.test(target)) continue;
          if (!existsSync(resolve(dirname(file), target.split('#')[0]!))) {
            bad.push({ file: rel(file), line: n, text: target });
          }
        }
      }
    }
    assert.deepEqual(bad, []);
  });

  it('backticked paths exist unless the line is marked planned', () => {
    const bad: Hit[] = [];
    for (const file of docs) {
      for (const { n, text } of lines(file)) {
        if (isPlanned(text)) continue;
        for (const m of text.matchAll(tickRe)) {
          const tok = m[1]!.replace(/[.,:;]+$/, '');
          if (/[\s<>*{}$~|=()!?:@]|NN|^\.\.\.|^https?/.test(tok)) continue;
          const top = tok.split('/')[0]!;
          if (!tok.includes('/') || !topDirs.has(top)) continue;
          if (tok.startsWith('tickets/T-new-') || isKnownBroken(rel(file), tok)) continue;
          const found = ['', '.ts', '/index.ts'].some((ext) =>
            existsSync(resolve(repo, tok + ext)),
          );
          if (!found) {
            bad.push({ file: rel(file), line: n, text: tok });
          }
        }
      }
    }
    assert.deepEqual(bad, []);
  });

  it('pnpm scripts named in docs exist unless the line is marked planned', () => {
    const builtin = new Set(['install', 'exec', 'add', 'remove', 'update', 'run', 'dlx', 'i']);
    const bad: Hit[] = [];
    for (const file of docs) {
      for (const { n, text } of lines(file)) {
        if (isPlanned(text)) continue;
        for (const m of text.matchAll(/pnpm\s+([a-z][\w:-]*)/g)) {
          const name = m[1]!;
          if (builtin.has(name) || name in pkg.scripts) continue;
          bad.push({ file: rel(file), line: n, text: name });
        }
      }
    }
    assert.deepEqual(bad, []);
  });

  it('has no IPv4 addresses or user@host strings', () => {
    const bad: Hit[] = [];
    for (const file of docs) {
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((text, i) => {
          const hit =
            /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/.exec(text) ??
            /\b[\w.-]+@[\w-]+(\.[a-z][\w-]*)+\b/.exec(text) ??
            /\b[a-z_][\w-]*@[a-z][\w-]*\b/.exec(text.replaceAll('user@address', ''));
          if (hit) bad.push({ file: rel(file), line: i + 1, text: hit[0] });
        });
    }
    assert.deepEqual(bad, []);
  });

  it('flags a concrete tickets/T-new-<slug> placeholder in a fixture', () => {
    const fixture = [
      'See `tickets/T-new-foo-bar.md` for the follow-up.',
      'Generic: `tickets/T-new-<slug>.md` and `tickets/T-new-*`.',
    ].join('\n');
    assert.deepEqual(findStalePlaceholders(fixture), ['tickets/T-new-foo-bar']);
    assert.deepEqual(findStalePlaceholders('no mention'), []);
  });

  it('docs, README and CLAUDE.md cite no concrete tickets/T-new-<slug> placeholder', () => {
    // Landing renumbers T-new-* files but never rewrites docs; the generic forms
    // (`T-new-<slug>`, `T-new-*`) describe the convention and are allowed.
    const bad: Hit[] = [];
    for (const file of [...docs, join(repo, 'README.md'), join(repo, 'CLAUDE.md')]) {
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((text, i) => {
          for (const hit of findStalePlaceholders(text)) {
            bad.push({ file: rel(file), line: i + 1, text: hit });
          }
        });
    }
    assert.deepEqual(bad, []);
  });

  it('REPO-MAP covers every top-level directory', () => {
    const ignored = new Set([
      '.git',
      'node_modules',
      'dist',
      'coverage',
      '.vite',
      '.scratch',
      'qa-artifacts',
    ]);
    const dirs = readdirSync(repo)
      .filter((name) => statSync(join(repo, name)).isDirectory() && !ignored.has(name))
      .sort();
    const map = readFileSync(join(docsDir, 'REPO-MAP.md'), 'utf8');
    const missing = dirs.filter((d) => !map.includes(`\`${d}/\``));
    assert.deepEqual(missing, []);
  });
});
