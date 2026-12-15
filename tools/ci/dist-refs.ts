// Static dist reference check (T-1243, T-1247). Usage: node tools/ci/dist-refs.ts [distDir] [base]
// Walks every *.html under dist (nested folders too). Each src/href/srcset link is resolved
// against the page's own URL (base + the page's folder, or its <base href>) with new URL; it
// must lie inside base and name a file that exists in dist. A path ending in / means
// <path>/index.html. data:, mailto:, tel: and #fragment links are fine; external URLs are not.
// Exit 0 ok, 1 problems (printed as `file: ref reason`), 2 no dist or bad base.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const dist = resolve(process.argv[2] ?? join(import.meta.dirname, '..', '..', 'dist'));
const base = process.argv[3] ?? '/';

if (!existsSync(dist) || !statSync(dist).isDirectory()) {
  console.error(`dist-refs: no dist directory at ${dist}`);
  process.exit(2);
}
if (!base.startsWith('/') || !base.endsWith('/') || base.startsWith('//')) {
  console.error(`dist-refs: base must start and end with "/" (got ${base})`);
  process.exit(2);
}

const ORIGIN = 'http://dist.invalid';
const problems: string[] = [];

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.isFile() ? [join(dir, e.name)] : [],
  );
}

const tagRe = /<([a-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi;
const attrRe = /([^\s=/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+)))?/g;

function refsOf(html: string): { tag: string; name: string; value: string }[] {
  const clean = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style)\b([^>]*)>[\s\S]*?<\/\1\s*>/gi, '<$1$2>');
  const out: { tag: string; name: string; value: string }[] = [];
  for (const t of clean.matchAll(tagRe)) {
    for (const a of (t[2] ?? '').matchAll(attrRe)) {
      const name = (a[1] ?? '').toLowerCase();
      if (name === 'src' || name === 'href' || name === 'srcset') {
        out.push({ tag: (t[1] ?? '').toLowerCase(), name, value: a[2] ?? a[3] ?? a[4] ?? '' });
      }
    }
  }
  return out;
}

function check(page: string, baseUrl: string, ref: string): void {
  const r = ref.trim();
  if (r === '' || r.startsWith('#')) return;
  if (/^(?:data|mailto|tel):/i.test(r)) return;
  if (/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(r) || /^[a-z][a-z0-9+.-]*:/i.test(r)) {
    problems.push(`${page}: ${r} is an external URL (or unsupported scheme)`);
    return;
  }
  let u: URL;
  try {
    u = new URL(r, baseUrl);
  } catch {
    problems.push(`${page}: ${r} is not a valid URL`);
    return;
  }
  if (u.origin !== ORIGIN || !u.pathname.startsWith(base)) {
    problems.push(`${page}: ${r} resolves to ${u.pathname}, outside base ${base}`);
    return;
  }
  let rel: string;
  try {
    rel = decodeURIComponent(u.pathname.slice(base.length));
  } catch {
    problems.push(`${page}: ${r} has a bad percent-encoding`);
    return;
  }
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  const target = resolve(dist, rel);
  const inside = relative(dist, target);
  if (inside.startsWith('..') || inside.split(sep).includes('..')) {
    problems.push(`${page}: ${r} resolves outside dist`);
    return;
  }
  if (!existsSync(target) || !statSync(target).isFile()) {
    problems.push(`${page}: ${r} not found in ${dist} (as ${rel})`);
  }
}

for (const file of walk(dist).filter((f) => f.endsWith('.html')).sort()) {
  const page = relative(dist, file).split(sep).join('/');
  const pageUrl = new URL(base + page, ORIGIN).href;
  const refs = refsOf(readFileSync(file, 'utf8'));
  let baseUrl = pageUrl;
  const baseTag = refs.find((x) => x.tag === 'base' && x.name === 'href');
  if (baseTag) baseUrl = new URL(baseTag.value, pageUrl).href;
  for (const { tag, name, value } of refs) {
    if (tag === 'base') continue;
    if (name === 'srcset') {
      for (const part of value.split(',')) {
        const url = part.trim().split(/\s+/)[0] ?? '';
        if (url !== '') check(page, baseUrl, url);
      }
    } else {
      check(page, baseUrl, value);
    }
  }
}

if (problems.length > 0) {
  for (const p of problems) console.error(p);
  process.exit(1);
}
