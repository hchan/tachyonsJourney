import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, relative } from 'node:path';

export interface StalePlanned {
  file: string;
  line: number;
  id: string;
}

/** Map ticket id to status from the front matter of every ticket file in a directory and its done/ subfolder. */
export function ticketStatuses(ticketsDir: string): Map<string, string> {
  const out = new Map<string, string>();
  if (!existsSync(ticketsDir)) return out;
  const dirs = [ticketsDir, join(ticketsDir, 'done')].filter((d) => existsSync(d));
  const files = dirs.flatMap((d) =>
    readdirSync(d)
      .filter((n) => n.endsWith('.md'))
      .map((n) => join(d, n)),
  );
  for (const file of files) {
    const head = readFileSync(file, 'utf8').split('\n').slice(0, 30);
    const id = head
      .find((l) => l.startsWith('id:'))
      ?.slice(3)
      .trim();
    const status = head
      .find((l) => l.startsWith('status:'))
      ?.slice(7)
      .trim();
    if (id !== undefined && status !== undefined) out.set(id, status);
  }
  return out;
}

/** True for (planned), (planned, T-NNNN) and (planned followed by text up to the closing bracket. */
export function hasPlannedMarker(text: string): boolean {
  return /\(planned(?![A-Za-z0-9_-])/.test(text);
}

function mdFiles(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...mdFiles(p));
    else if (e.name.endsWith('.md')) out.push(p);
  }
  return out.sort();
}

/** Lines with "(planned)" and a T-NNNN id whose ticket has the given status. */
function findPlannedWithStatus(
  docsDir: string,
  effective: Map<string, string>,
  status: string,
): StalePlanned[] {
  const found: StalePlanned[] = [];
  if (!existsSync(docsDir)) return found;
  for (const file of mdFiles(docsDir)) {
    readFileSync(file, 'utf8')
      .split('\n')
      .forEach((text, i) => {
        if (!hasPlannedMarker(text)) return;
        for (const m of text.matchAll(/\bT-\d{4}\b/g)) {
          if (effective.get(m[0]) === status) found.push({ file, line: i + 1, id: m[0] });
        }
      });
  }
  return found;
}

/** Lines with "(planned)" and a T-NNNN id whose ticket is done. */
export function findStalePlanned(
  docsDir: string,
  statuses: Map<string, string>,
  assumeDone?: string,
): StalePlanned[] {
  const effective = new Map(statuses);
  if (assumeDone !== undefined) effective.set(assumeDone, 'done');
  return findPlannedWithStatus(docsDir, effective, 'done');
}

/** Lines with "(planned)" and a T-NNNN id whose ticket is dropped (a warning, not a failure). */
export function findDroppedPlanned(docsDir: string, statuses: Map<string, string>): StalePlanned[] {
  return findPlannedWithStatus(docsDir, statuses, 'dropped');
}

/** Ids named in the subjects of every commit in a repo (empty when not a git checkout). */
export function idsInGitLog(root: string): Set<string> {
  try {
    const log = execFileSync('git', ['log', '--all', '--format=%s'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 64 * 1024 * 1024,
    });
    return new Set(log.match(/\bT-\d{4}\b/g) ?? []);
  } catch {
    return new Set();
  }
}

/** Lines with "(planned)" and a T-NNNN id that no ticket file and no known id has (a warning). */
export function findUnknownPlanned(
  docsDir: string,
  statuses: Map<string, string>,
  knownElsewhere: Set<string> = new Set(),
): StalePlanned[] {
  const all = new Set([...statuses.keys(), ...knownElsewhere]);
  const found: StalePlanned[] = [];
  if (!existsSync(docsDir)) return found;
  for (const file of mdFiles(docsDir)) {
    readFileSync(file, 'utf8')
      .split('\n')
      .forEach((text, i) => {
        if (!hasPlannedMarker(text)) return;
        for (const m of text.matchAll(/\bT-\d{4}\b/g)) {
          if (!all.has(m[0])) found.push({ file, line: i + 1, id: m[0] });
        }
      });
  }
  return found;
}

/** Stale lines of a repo root (files relative to it); a missing docs/ or tickets/ is nothing stale. */
export function staleInRoot(root: string, assumeDone?: string): StalePlanned[] {
  return findStalePlanned(
    join(root, 'docs'),
    ticketStatuses(join(root, 'tickets')),
    assumeDone,
  ).map((s) => ({
    ...s,
    file: relative(root, s.file),
  }));
}

if (import.meta.main) {
  if (process.env['CI_SKIP_DOCS_PLANNED'] === '1') {
    console.log('docs-planned: skipped (CI_SKIP_DOCS_PLANNED=1, ci:land scans after the check)');
    process.exit(0);
  }
  const at = process.argv.indexOf('--root');
  const value = process.argv[at + 1];
  if (at >= 0 && (value === undefined || value.startsWith('-'))) {
    console.error('usage: docs-planned.ts [--root <dir>]');
    process.exit(2);
  }
  const root = at >= 0 ? (value as string) : join(import.meta.dirname, '..', '..');
  let branch = '';
  try {
    branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
      cwd: root,
      encoding: 'utf8',
    }).trim();
  } catch {
    // not a git checkout: no assumption
  }
  const m = /^t-(\d{4})$/.exec(branch);
  const assumeDone = m ? `T-${m[1]}` : undefined;
  if (assumeDone !== undefined)
    console.log(
      `docs-planned: branch ${branch}, treating ${assumeDone} as done (landing will set it)`,
    );
  const stale = findStalePlanned(
    join(root, 'docs'),
    ticketStatuses(join(root, 'tickets')),
    assumeDone,
  );
  for (const s of stale) console.error(`${s.file}:${s.line}: (planned) but ${s.id} is done`);
  const dropped = findDroppedPlanned(join(root, 'docs'), ticketStatuses(join(root, 'tickets')));
  for (const s of dropped)
    console.error(`docs-planned: warn: ${s.file}:${s.line}: (planned) but ${s.id} is dropped`);
  const statuses = ticketStatuses(join(root, 'tickets'));
  const unknown = findUnknownPlanned(join(root, 'docs'), statuses, idsInGitLog(root));
  for (const s of unknown)
    console.error(
      `docs-planned: warn: ${relative(root, s.file)}:${s.line}: (planned) cites ${s.id}, which has no ticket`,
    );
  process.exit(stale.length > 0 ? 1 : 0);
}
