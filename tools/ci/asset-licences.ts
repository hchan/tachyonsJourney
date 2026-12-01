import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

export interface LicenceRow {
  file: string;
  source: string;
  author: string;
  licence: string;
  status: string;
}

const HEADER = '| File | Source | Author | Licence | Status |';
export const UNREVIEWED = 'ai-generated-unreviewed';
export const CLEARED = 'cleared';

/** Split a table line on unescaped pipes. */
function splitCells(line: string): string[] {
  const cells: string[] = [];
  let cur = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line.charAt(i);
    if (ch === '\\' && line.charAt(i + 1) === '|') {
      cur += '|';
      i++;
    } else if (ch === '|') {
      cells.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  cells.push(cur.trim());
  return cells.slice(1, -1);
}

const esc = (s: string): string => s.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

function isRowLine(line: string): boolean {
  return /^\|\s*`/.test(line);
}

export function parseLicences(md: string): LicenceRow[] {
  const rows: LicenceRow[] = [];
  for (const line of md.split('\n')) {
    if (!isRowLine(line)) continue;
    const [file, source, author, licence, status] = splitCells(line);
    if (file === undefined || source === undefined || author === undefined || licence === undefined || status === undefined) continue;
    rows.push({ file: file.replace(/^`|`$/g, ''), source, author, licence, status });
  }
  return rows;
}

export function formatRow(r: LicenceRow): string {
  return `| \`${esc(r.file)}\` | ${esc(r.source)} | ${esc(r.author)} | ${esc(r.licence)} | ${esc(r.status)} |`;
}

export function appendRow(md: string, row: LicenceRow): string {
  if (parseLicences(md).some((r) => r.file === row.file)) {
    throw new Error(`duplicate licence row for ${row.file}`);
  }
  const lines = md.split('\n');
  let last = -1;
  lines.forEach((l, i) => {
    if (l.startsWith('|')) last = i;
  });
  if (last < 0) {
    const tail = md.endsWith('\n') || md === '' ? md : `${md}\n`;
    return `${tail}${HEADER}\n|---|---|---|---|---|\n${formatRow(row)}\n`;
  }
  lines.splice(last + 1, 0, formatRow(row));
  return lines.join('\n');
}

export function aiRow(file: string, model: string, modelLicence: string, promptId: string, tool: string): LicenceRow {
  return {
    file,
    source: `AI-generated; model ${model}; prompt ${promptId}`,
    author: `made in repo by ${tool}`,
    licence: modelLicence,
    status: UNREVIEWED,
  };
}

/** Change a row's status. Reaching `cleared` needs ownerConfirmed, which only the TTY review CLI sets. */
export function setStatus(md: string, file: string, from: string, to: string, ownerConfirmed = false): string {
  if (to === CLEARED && !ownerConfirmed) throw new Error('only the owner can clear a row');
  const lines = md.split('\n');
  const idx = lines.findIndex((l) => isRowLine(l) && parseLicences(l)[0]?.file === file);
  if (idx < 0) throw new Error(`no licence row for ${file}`);
  const row = parseLicences(lines[idx] ?? '')[0];
  if (!row) throw new Error(`no licence row for ${file}`);
  if (row.status !== from) throw new Error(`${file} has status ${row.status}, expected ${from}`);
  lines[idx] = formatRow({ ...row, status: to });
  return lines.join('\n');
}

function flag(args: string[], name: string): string | undefined {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
}

function ask(q: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(q, (a) => {
    rl.close();
    resolve(a);
  }));
}

export async function main(argv: string[]): Promise<number> {
  const [cmd, ...rest] = argv;
  const path = flag(rest, 'licences') ?? join(import.meta.dirname, '..', '..', 'public', 'assets', 'LICENSES.md');
  try {
    if (cmd === 'add') {
      const [file, model, ml, prompt, tool] = ['file', 'model', 'model-licence', 'prompt-id', 'tool'].map((n) => flag(rest, n));
      if (!file || !model || !ml || !prompt || !tool) {
        console.error('usage: add --file F --model M --model-licence L --prompt-id P --tool T');
        return 1;
      }
      writeFileSync(path, appendRow(readFileSync(path, 'utf8'), aiRow(file, model, ml, prompt, tool)));
      return 0;
    }
    if (cmd === 'review') {
      const file = rest.find((a) => !a.startsWith('--') && rest[rest.indexOf(a) - 1] !== '--by' && rest[rest.indexOf(a) - 1] !== '--licences');
      if (!file || flag(rest, 'by') !== 'owner') {
        console.error('usage: review <file> --by owner');
        return 1;
      }
      if (process.env.CI || process.env.CLAUDECODE) {
        console.error('review refused: CI or an agent session is running');
        return 1;
      }
      if (!process.stdin.isTTY || !process.stdout.isTTY) {
        console.error('review refused: needs an interactive terminal');
        return 1;
      }
      if ((await ask(`Type the file name to clear it (${file}): `)).trim() !== file) {
        console.error('name did not match; nothing changed');
        return 1;
      }
      writeFileSync(path, setStatus(readFileSync(path, 'utf8'), file, UNREVIEWED, CLEARED, true));
      return 0;
    }
    console.error('usage: add ... | review <file> --by owner');
    return 1;
  } catch (e) {
    console.error(e instanceof Error ? e.message : String(e));
    return 1;
  }
}

if (import.meta.main) process.exit(await main(process.argv.slice(2)));
