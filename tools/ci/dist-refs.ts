// Static dist reference check (T-1243). Usage: node tools/ci/dist-refs.ts [distDir] [base]
// Reads every dist/*.html (incl. privacy.html). Each src/href must be a data: URI, a
// fragment-only link, or start with base and point at a file that exists in dist.
// Exit 0 ok, 1 problems (printed as `file: ref reason`), 2 no dist.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] ?? join(import.meta.dirname, '..', '..', 'dist');
const base = process.argv[3] ?? '/';

if (!existsSync(dist) || !statSync(dist).isDirectory()) {
  console.error(`dist-refs: no dist directory at ${dist}`);
  process.exit(2);
}

const attr = /\b(?:src|href)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/gi;
const problems: string[] = [];

for (const name of readdirSync(dist).filter((f) => f.endsWith('.html')).sort()) {
  const html = readFileSync(join(dist, name), 'utf8');
  for (const m of html.matchAll(attr)) {
    const ref = m[1] ?? m[2] ?? m[3] ?? '';
    if (ref.startsWith('data:') || ref.startsWith('#')) continue;
    if (!ref.startsWith(base)) {
      problems.push(`${name}: ${ref} does not start with base ${base}`);
      continue;
    }
    const rel = ref.slice(base.length).split(/[?#]/)[0] ?? '';
    const target = join(dist, rel === '' ? 'index.html' : rel);
    if (!existsSync(target) || !statSync(target).isFile()) {
      problems.push(`${name}: ${ref} not found in ${dist}`);
    }
  }
}

if (problems.length > 0) {
  for (const p of problems) console.error(p);
  process.exit(1);
}
