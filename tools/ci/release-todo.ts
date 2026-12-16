// Deploy gate (T-0386): a build folder must not contain the text TODO(owner).
// Usage: node tools/ci/release-todo.ts [distDir]
// Exit 0 clean, 1 placeholder found (files listed), 2 folder missing or not a folder. Symlinks are skipped.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = process.argv[2] ?? join(import.meta.dirname, '..', '..', 'dist');

if (!existsSync(dist) || !statSync(dist).isDirectory()) {
  console.error(`release-todo: ${dist} is not a folder; run the build first`);
  process.exit(2);
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.isFile() ? [join(dir, e.name)] : [],
  );
}

const marker = 'TODO(owner)';
const found = walk(dist).filter((f) => readFileSync(f).includes(marker));
if (found.length > 0) {
  const list = found.map((f) => relative(dist, f).split('\\').join('/')).join('\n');
  console.error(`release-todo: ${marker} found in ${found.length} file(s):\n${list}`);
  process.exit(1);
}
console.log('release-todo: no TODO(owner) in the build');
