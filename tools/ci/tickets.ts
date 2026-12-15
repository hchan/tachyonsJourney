// Ticket reporter. Read-only: never edits a ticket or a worktree.
// Usage: node tools/ci/tickets.ts ready [--max 20]
//        node tools/ci/tickets.ts lint
// `ready` lists ready tickets whose depends are all done, whose files do not overlap
// in-progress/review tickets or unmerged worktree diffs, packed greedily (high priority first, then lowest id)
// into a file-disjoint set with at most one writer per shared file.
// `lint` prints one line per problem ticket. Both exit 0 (they report, they do not gate).
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  PRIORITIES,
  fileListsOverlap,
  globsOverlap,
  hasBrace,
  parseTicket,
} from './ticketfiles.ts';

/** Single-writer files (CLAUDE.md "Working rules"). */
export const SHARED_FILES: string[] = [
  'package.json',
  'pnpm-lock.yaml',
  'src/story/types.ts',
  'src/story/chapters/index.ts',
  'src/game/Director.ts',
  'CLAUDE.md',
  'tickets/README.md',
  'public/assets/LICENSES.md',
  'tsconfig*.json',
  'vite.config.*',
  'eslint.config.*',
];

/** Valid `status:` values (tickets/README.md). */
export const STATUSES: string[] = ['draft', 'ready', 'in-progress', 'review', 'done', 'blocked', 'dropped'];

export interface Entry {
  /** File name inside tickets/. */
  file: string;
  /** Front-matter id (`T-new` for follow-ups). */
  id: string;
  title: string;
  status: string;
  files: string[];
  depends: string[];
  /** `high`, `normal` or `low` (default `normal`); other values are lint errors. */
  priority?: string;
  /** True when the front matter has a `files:` key. */
  hasFilesKey?: boolean;
  /** True when a `depends:` key has content (list lines or a bare value) that parsed to no ids. */
  dependsUnparsed?: boolean;
  /** Set when the front matter could not be parsed. */
  error?: string;
  /** True when the file lives in tickets/done/ rather than tickets/. */
  inDone?: boolean;
}

/** True when the `depends:` key carries text (a non-empty value or following lines) other than an explicit empty list. */
function dependsHasContent(text: string): boolean {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  const lines = fm.split(/\r?\n/);
  const i = lines.findIndex((l) => /^depends:/.test(l));
  if (i < 0) return false;
  const inline = (lines[i] ?? '').replace(/^depends:/, '').trim();
  if (inline !== '') return !/^(\[\s*\]|none)$/.test(inline);
  for (const l of lines.slice(i + 1)) {
    if (/^[A-Za-z_-]+:/.test(l)) break;
    if (l.trim() !== '' && l.trim() !== '-' && !/^\s*-\s+none\s*$/.test(l)) return true;
  }
  return false;
}

export function loadEntry(file: string, text: string): Entry {
  try {
    const t = parseTicket(text);
    return {
      file,
      id: t.fields['id'] ?? '',
      title: t.fields['title'] ?? '',
      status: t.fields['status'] ?? '',
      files: t.files,
      depends: t.depends,
      priority: t.priority,
      hasFilesKey: 'files' in t.fields,
      dependsUnparsed: t.depends.length === 0 && dependsHasContent(text),
    };
  } catch (e) {
    return {
      file,
      id: file.replace(/\.md$/, ''),
      title: '',
      status: '',
      files: [],
      depends: [],
      error: (e as Error).message,
    };
  }
}

/** Entries of `dir` (open tickets and T-new follow-ups) followed by those of `dir/done` when it exists. */
export function loadEntries(dir: string): Entry[] {
  const read = (d: string, inDone: boolean): Entry[] =>
    readdirSync(d)
      .filter((f) => /^T-.+\.md$/.test(f))
      .sort()
      .map((f) => ({ ...loadEntry(f, readFileSync(join(d, f), 'utf8')), inDone }));
  const done = join(dir, 'done');
  return [...read(dir, false), ...(existsSync(done) ? read(done, true) : [])];
}

/** Sort rank: high 0, normal 1, low 2; an unknown value sorts as normal. */
function priorityRank(e: Entry): number {
  const i = PRIORITIES.indexOf((e.priority ?? 'normal') as (typeof PRIORITIES)[number]);
  return i < 0 ? 1 : i;
}

const sharedHit = (files: string[]): string[] =>
  SHARED_FILES.filter((s) => files.some((f) => globsOverlap(f, s)));

export interface ReadyOptions {
  max?: number;
  /** Paths changed on unmerged worktree branches. */
  busyPaths?: string[];
  /** Branches checked out in other worktrees (a ticket t-NNNN is busy when t-NNNN is here). */
  worktreeBranches?: string[];
}

/** Ready tickets that can start now, as a file-disjoint set. */
export function readyPack(entries: Entry[], opts: ReadyOptions = {}): Entry[] {
  const max = opts.max ?? 20;
  const byId = new Map(entries.map((e) => [e.id, e]));
  const busy: string[] = [...(opts.busyPaths ?? [])];
  for (const e of entries)
    if (e.status === 'in-progress' || e.status === 'review') busy.push(...e.files);
  const picked: Entry[] = [];
  const taken: string[] = [];
  const sharedTaken = new Set<string>();
  const branches = new Set(opts.worktreeBranches ?? []);
  const candidates = entries
    .filter(
      (e) =>
        e.status === 'ready' &&
        !e.error &&
        !branches.has(e.id.toLowerCase()) &&
        e.files.length > 0 &&
        /^T-\d{4}$/.test(e.id),
    )
    .filter((e) => e.depends.every((d) => byId.get(d)?.status === 'done'))
    .sort((a, b) => priorityRank(a) - priorityRank(b) || a.id.localeCompare(b.id));
  for (const e of candidates) {
    if (picked.length >= max) break;
    if (fileListsOverlap(e.files, busy)) continue;
    if (fileListsOverlap(e.files, taken)) continue;
    const shared = sharedHit(e.files);
    if (shared.some((s) => sharedTaken.has(s))) continue;
    picked.push(e);
    taken.push(...e.files);
    for (const s of shared) sharedTaken.add(s);
  }
  return picked;
}

/** One message list per problem ticket, keyed by file name. */
export function lintEntries(entries: Entry[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const add = (e: Entry, msg: string): void => {
    out.set(e.file, [...(out.get(e.file) ?? []), msg]);
  };
  const real = entries.filter((e) => e.id !== 'T-new' && !e.file.startsWith('T-new-'));
  const byId = new Map<string, Entry[]>();
  for (const e of real) byId.set(e.id, [...(byId.get(e.id) ?? []), e]);
  const first = new Map<string, Entry>();
  for (const [id, list] of byId) if (list[0] !== undefined) first.set(id, list[0]);

  for (const e of entries) {
    if (e.error !== undefined) add(e, `unreadable front matter: ${e.error}`);
    if (e.error === undefined && e.inDone !== undefined && e.id !== 'T-new' && !e.file.startsWith('T-new-')) {
      const finished = e.status === 'done' || e.status === 'dropped';
      if (finished && !e.inDone) add(e, `${e.status} ticket belongs in tickets/done/`);
      if (!finished && e.inDone) add(e, `${e.status} ticket is in tickets/done/`);
    }
    if (e.file.startsWith('T-new-') || e.id === 'T-new')
      add(e, 'leftover T-new file: needs a real id');
  }
  for (const [id, list] of byId) {
    if (list.length > 1)
      for (const e of list) add(e, `duplicate id ${id} (${list.map((x) => x.file).join(', ')})`);
  }
  for (const e of real) {
    if (e.error !== undefined) continue;
    if (!STATUSES.includes(e.status))
      add(e, `${e.id} has unknown status: ${e.status === '' ? '(missing)' : e.status}`);
    if (e.status === 'ready' && e.files.length === 0) add(e, 'ready without files:');
    if (e.status === 'in-progress' && e.hasFilesKey === true && e.files.length === 0) {
      add(e, `${e.id} has a files: key that parses to nothing`);
    }
    if (e.priority !== undefined && !(PRIORITIES as readonly string[]).includes(e.priority))
      add(e, `${e.id} has unknown priority: ${e.priority}`);
    const braces = e.files.filter(hasBrace);
    if (braces.length > 0) add(e, `brace globs are not supported in files: ${braces.join(', ')}`);
    if (e.dependsUnparsed === true) add(e, `${e.id} has a depends: key that parses to nothing`);
    const unknown = e.depends.filter((d) => !first.has(d));
    if (unknown.length > 0) add(e, `unknown depends: ${unknown.join(', ')}`);
    if (e.status !== 'done' && e.status !== 'dropped') {
      for (const d of e.depends) {
        if (first.get(d)?.status === 'dropped') add(e, `depends on dropped ${d}`);
      }
    }
    if (
      e.status === 'draft' &&
      e.depends.length > 0 &&
      e.depends.every((d) => first.get(d)?.status === 'done')
    ) {
      add(e, 'draft whose depends are all done: could be ready');
    }
  }
  // Cycles: a ticket is in a cycle when it can reach itself through depends.
  for (const e of real) {
    const seen = new Set<string>();
    const stack = [...e.depends];
    let cyc = false;
    while (stack.length > 0) {
      const id = stack.pop() as string;
      if (id === e.id) {
        cyc = true;
        break;
      }
      if (seen.has(id)) continue;
      seen.add(id);
      stack.push(...(first.get(id)?.depends ?? []));
    }
    if (cyc) add(e, 'depends cycle');
  }
  return out;
}

export function formatReady(picked: Entry[]): string[] {
  return picked.map(
    (e) => `${e.id} (${e.priority ?? 'normal'}) ${e.title} [${e.files.join(', ')}]`,
  );
}

export function formatLint(entries: Entry[], problems: Map<string, string[]>): string[] {
  const lines: string[] = [];
  for (const e of entries) {
    const msgs = problems.get(e.file);
    if (msgs !== undefined) lines.push(`${e.file}: ${msgs.join('; ')}`);
  }
  return lines;
}

function git(cwd: string, ...args: string[]): string {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  return r.status === 0 ? (r.stdout ?? '').trim() : '';
}

/** Branches checked out in worktrees other than the main checkout. */
export function worktreeBranchNames(cwd: string): string[] {
  const out: string[] = [];
  for (const [i, block] of git(cwd, 'worktree', 'list', '--porcelain').split('\n\n').entries()) {
    const branch = /^branch refs\/heads\/(.+)$/m.exec(block)?.[1];
    if (i > 0 && branch !== undefined) out.push(branch);
  }
  return out;
}

/** Files changed on other worktrees' branches relative to master (ticket files excluded). */
export function worktreeDiffPaths(cwd: string, main = 'master'): string[] {
  const here = git(cwd, 'rev-parse', '--show-toplevel');
  const paths = new Set<string>();
  const blocks = git(cwd, 'worktree', 'list', '--porcelain').split('\n\n');
  for (const [i, block] of blocks.entries()) {
    const wt = /^worktree (.+)$/m.exec(block)?.[1];
    const branch = /^branch refs\/heads\/(.+)$/m.exec(block)?.[1];
    if (i === 0 || wt === undefined || branch === undefined || wt === here) continue;
    for (const p of git(cwd, 'diff', '--name-only', `${main}...${branch}`).split('\n')) {
      if (p !== '' && !p.startsWith('tickets/')) paths.add(p);
    }
  }
  return [...paths];
}

export function main(argv: string[], root: string): number {
  const cmd = argv[0];
  const entries = loadEntries(join(root, 'tickets'));
  if (cmd === 'ready') {
    const mi = argv.indexOf('--max');
    const max = mi >= 0 ? Number(argv[mi + 1]) : 20;
    if (!Number.isInteger(max) || max < 1) {
      console.error('--max needs a positive integer');
      return 2;
    }
    for (const l of formatReady(
      readyPack(entries, {
        max,
        busyPaths: worktreeDiffPaths(root),
        worktreeBranches: worktreeBranchNames(root),
      }),
    ))
      console.log(l);
    return 0;
  }
  if (cmd === 'lint') {
    for (const l of formatLint(entries, lintEntries(entries))) console.log(l);
    return 0;
  }
  console.error('usage: node tools/ci/tickets.ts ready [--max N] | lint');
  return 2;
}

if (import.meta.main)
  process.exit(main(process.argv.slice(2), join(import.meta.dirname, '..', '..')));
