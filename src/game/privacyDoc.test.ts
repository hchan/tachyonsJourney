import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SAVE_KEY } from '../core/save';

const SRC = new URL('../', import.meta.url);
const DOC = new URL('../../docs/PRIVACY.md', import.meta.url);
const PRIVACY_HTML = new URL('../../public/privacy.html', import.meta.url);
const INDEX_HTML = new URL('../../index.html', import.meta.url);

const STORAGE = /localStorage|sessionStorage|indexedDB/;
// Built from parts so tools/ci/no-network.ts does not flag this file.
const NETWORK = new RegExp(
  [
    '\\bfetch\\s*\\(',
    'XMLHttp' + 'Request',
    'send' + 'Beacon',
    'Web' + 'Socket',
    'new\\s+Event' + 'Source\\b',
  ].join('|'),
);

/** Files that only hand `window.localStorage` to the save and feedback code. */
const HANDLE_ONLY = ['game/boot.ts', 'game/shell.ts', 'game/scenes/TitleScene.ts'];

function walk(dir: URL, base = ''): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) out.push(...walk(new URL(`${e.name}/`, dir), `${base}${e.name}/`));
    else if (/\.(tsx?|jsx?|mjs)$/.test(e.name) && !/\.test\.(tsx?|jsx?|mjs)$/.test(e.name))
      out.push(base + e.name);
  }
  return out;
}

function hits(files: string[], re: RegExp): string[] {
  const found: string[] = [];
  for (const f of files) {
    readFileSync(new URL(f, SRC), 'utf8')
      .split('\n')
      .forEach((line, i) => {
        const t = line.trim();
        if (t.startsWith('*') || t.startsWith('//') || t.startsWith('/*')) return;
        if (re.test(line)) found.push(`${f}:${i + 1}`);
      });
  }
  return found;
}

function checkPrivacyDoc(doc: string, indexHtml: string): string[] {
  const problems: string[] = [];
  if (!doc.includes(`\`${SAVE_KEY}\``)) problems.push(`doc lacks save key ${SAVE_KEY}`);
  if (!/<a [^>]*href="privacy\.html"/.test(indexHtml))
    problems.push('index.html lacks relative privacy.html link');
  return problems;
}

describe('docs/PRIVACY.md against the code', () => {
  const doc = readFileSync(DOC, 'utf8');
  const index = readFileSync(INDEX_HTML, 'utf8');
  const files = walk(SRC);

  it('names the save key and index.html links to privacy.html', () => {
    expect(checkPrivacyDoc(doc, index)).toEqual([]);
    expect(readFileSync(PRIVACY_HTML, 'utf8')).toContain('<html');
  });
  it('detects drift', () => {
    expect(checkPrivacyDoc(doc.replace(SAVE_KEY, 'other.key'), index)).not.toEqual([]);
    expect(
      checkPrivacyDoc(doc, index.replace('href="privacy.html"', 'href="/privacy.html"')),
    ).not.toEqual([]);
  });
  it('network pattern catches each call form', () => {
    for (const s of ['fet' + 'ch (x)', 'fet' + 'ch(x)','new Event' + 'Source(u)', 'new Web' + 'Socket(u)']) {
      expect(NETWORK.test(s)).toBe(true);
    }
  });
  it('makes no network calls in src', () => {
    expect(hits(files, NETWORK)).toEqual([]);
  });
  it('touches browser storage only through the save plumbing', () => {
    const bad = hits(files, STORAGE).filter((h) => !HANDLE_ONLY.includes(h.split(':')[0] ?? ''));
    expect(bad).toEqual([]);
  });
});
