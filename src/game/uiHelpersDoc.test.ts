import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..', '..');
const DOC = join(ROOT, 'docs', 'UI-HELPERS.md');
const UI_DIR = join(__dirname, 'ui');

interface Row {
  file: string;
  exports: string[];
}

/** Rows of the "At a glance" table: file name and the export names listed. */
export function tableRows(doc: string): Row[] {
  const rows: Row[] = [];
  for (const line of doc.split('\n')) {
    const cells = line.split('|').map((c) => c.trim());
    const file = /^`([\w.]+\.ts)`$/.exec(cells[1] ?? '')?.[1];
    if (!file) continue;
    const exports = [...(cells[3] ?? '').matchAll(/`(\w+)`/g)].map((m) => m[1]!);
    rows.push({ file, exports });
  }
  return rows;
}

/** Table problems: a missing file under src/game/ui, or an export the file does not declare. */
export function missingExports(doc: string): string[] {
  const out: string[] = [];
  const rows = tableRows(doc);
  if (rows.length === 0) return ['<no table rows found>'];
  for (const { file, exports } of rows) {
    const path = join(UI_DIR, file);
    if (!existsSync(path)) {
      out.push(`${file}: file missing`);
      continue;
    }
    const src = readFileSync(path, 'utf8');
    for (const name of exports) {
      const re = new RegExp(`export\\s+(?:declare\\s+)?(?:async\\s+)?(?:function|const|class|interface|type|enum)\\s+${name}\\b`);
      if (!re.test(src)) out.push(`${file}: ${name}`);
    }
  }
  return out;
}

/** Backticked `src/...` paths and `*.ts` file names in the doc that resolve to no file. */
export function missingPaths(doc: string): string[] {
  const out: string[] = [];
  const tokens = new Set([...doc.matchAll(/`([^`\s]+)`/g)].map((m) => m[1]!));
  for (const t of tokens) {
    let candidates: string[];
    if (t.startsWith('src/')) candidates = [t, t + '.ts', t + '/index.ts'];
    else if (/^[\w/.-]+\.ts$/.test(t)) candidates = [join('src/game/ui', t), join('src/game', t)];
    else continue;
    if (!candidates.some((c) => existsSync(join(ROOT, c)))) out.push(t);
  }
  return out;
}

/** Panel and class names in the "Users:" lines that have no file under src/game. */
export function missingUsers(doc: string): string[] {
  const out: string[] = [];
  const names = new Set<string>();
  for (const line of doc.split('\n')) {
    if (!/^(Users:|- Users:)/.test(line)) continue;
    for (const m of line.matchAll(/`([A-Z]\w+)`/g)) names.add(m[1]!);
  }
  for (const n of names) {
    const found = ['ui', 'scenes', 'minigames'].some((d) => existsSync(join(__dirname, d, n + '.ts')));
    if (!found) out.push(n);
  }
  return out;
}

describe('docs/UI-HELPERS.md', () => {
  const doc = readFileSync(DOC, 'utf8');

  it('lists only files and exports that exist in src/game/ui', () => {
    expect(missingExports(doc)).toEqual([]);
  });

  it('every src path and .ts file named in backticks exists', () => {
    expect(missingPaths(doc)).toEqual([]);
  });

  it('every user class named exists under src/game', () => {
    expect(missingUsers(doc)).toEqual([]);
  });

  it('the helpers catch a renamed export, a bad path and a bad user', () => {
    expect(missingExports(doc.replace('`nextFocusIndex`', '`nextFocusIdx`'))).toEqual(['focusCycle.ts: nextFocusIdx']);
    expect(missingPaths(doc + '\n`src/game/ui/nope.ts`')).toEqual(['src/game/ui/nope.ts']);
    expect(missingUsers(doc + '\nUsers: `GhostPanel`.')).toEqual(['GhostPanel']);
  });
});
