export interface Ticket {
  fields: Record<string, string>;
  files: string[];
  depends: string[];
  /** `high`, `normal` (default) or `low`; any other raw value is kept so lint can report it. */
  priority: string;
  body: string;
}

export const PRIORITIES = ['high', 'normal', 'low'] as const;

const FM = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

/** Parse an inline array like `[a, b]` (or `[]`, or a bare value). */
export function parseInlineArray(raw: string): string[] {
  const t = raw.trim();
  const inner = t.startsWith('[') && t.endsWith(']') ? t.slice(1, -1) : t;
  return inner
    .split(',')
    .map((s) => s.trim().replace(/^["']|["']$/g, ''))
    .filter((s) => s !== '' && s !== 'none');
}

export function parseTicket(text: string): Ticket {
  const m = FM.exec(text);
  if (!m) throw new Error('ticket has no front matter');
  const fields: Record<string, string> = {};
  const blocks: Record<string, string[]> = {};
  let current: string | undefined;
  for (const line of (m[1] ?? '').split(/\r?\n/)) {
    const kv = /^([A-Za-z_-]+):\s*(.*)$/.exec(line);
    if (kv?.[1] !== undefined) {
      fields[kv[1]] = (kv[2] ?? '').trim();
      current = fields[kv[1]] === '' ? kv[1] : undefined;
      continue;
    }
    const item = /^\s+-\s+(.*)$/.exec(line);
    if (current !== undefined && item?.[1] !== undefined) {
      const v = item[1].trim().replace(/^["']|["']$/g, '');
      if (v !== '' && v !== 'none') (blocks[current] ??= []).push(v);
    }
  }
  const list = (key: string): string[] => {
    const inline = parseInlineArray(fields[key] ?? '');
    return inline.length > 0 ? inline : (blocks[key] ?? []);
  };
  return {
    fields,
    files: list('files'),
    depends: list('depends'),
    priority: (fields['priority'] ?? '') === '' ? 'normal' : (fields['priority'] ?? 'normal'),
    body: m[2] ?? '',
  };
}

/** Replace one front-matter field in place; throws when the field is missing. */
function setField(text: string, key: string, value: string): string {
  const m = FM.exec(text);
  if (!m) throw new Error('ticket has no front matter');
  const lines = (m[1] ?? '').split('\n');
  const idx = lines.findIndex((l) => l.startsWith(`${key}:`));
  if (idx < 0) throw new Error(`ticket has no ${key}: field`);
  const cr = (lines[idx] ?? '').endsWith('\r') ? '\r' : '';
  lines[idx] = `${key}: ${value}${cr}`;
  const start = text.indexOf(m[1] ?? '');
  return text.slice(0, start) + lines.join('\n') + text.slice(start + (m[1] ?? '').length);
}

export function setStatus(text: string, status: string): string {
  return setField(text, 'status', status);
}

/** Next free id (T-NNNN) after the highest in `names` (file names or ids). */
export function nextId(names: string[]): string {
  let max = 0;
  for (const n of names) {
    const m = /^T-(\d{4})(?:\b|-)/.exec(n);
    if (m?.[1] !== undefined) max = Math.max(max, Number(m[1]));
  }
  return `T-${String(max + 1).padStart(4, '0')}`;
}

/** Rename `T-new-<slug>.md` to a real id and rewrite `id:`. */
export function renameNew(
  fileName: string,
  text: string,
  id: string,
): { fileName: string; text: string } {
  const m = /^T-new-(.+\.md)$/.exec(fileName);
  if (m?.[1] === undefined) throw new Error(`not a T-new file: ${fileName}`);
  return { fileName: `${id}-${m[1]}`, text: setField(text, 'id', id) };
}

export function changelogLine(date: string, id: string, what: string, mainPath: string): string {
  return `- ${date} ${id} ${what} (${mainPath})`;
}

const hasStar = (s: string): boolean => s.includes('*');

function segMatch(pattern: string, literal: string): boolean {
  const re = new RegExp(
    `^${pattern
      .split('*')
      .map((p) => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
      .join('.*')}$`,
  );
  return re.test(literal);
}

function segOverlap(a: string, b: string): boolean {
  if (a === b) return true;
  if (!hasStar(a)) return segMatch(b, a);
  if (!hasStar(b)) return segMatch(a, b);
  const pa = a.slice(0, a.indexOf('*'));
  const pb = b.slice(0, b.indexOf('*'));
  const sa = a.slice(a.lastIndexOf('*') + 1);
  const sb = b.slice(b.lastIndexOf('*') + 1);
  return (pa.startsWith(pb) || pb.startsWith(pa)) && (sa.endsWith(sb) || sb.endsWith(sa));
}

function segsOverlap(a: string[], b: string[]): boolean {
  if (a.length === 0 && b.length === 0) return true;
  const [x, ...xr] = a;
  const [y, ...yr] = b;
  if (x === '**') return segsOverlap(xr, b) || (b.length > 0 && segsOverlap(a, yr));
  if (y === '**') return segsOverlap(a, yr) || (a.length > 0 && segsOverlap(xr, b));
  if (x === undefined || y === undefined) return false;
  return segOverlap(x, y) && segsOverlap(xr, yr);
}

/** True when some path could match both globs (`*` within a segment, `**` across). */
export function globsOverlap(a: string, b: string): boolean {
  return segsOverlap(dirToGlob(a).split('/'), dirToGlob(b).split('/'));
}

/** A trailing `/` means the whole directory: `src/a/` is `src/a/**`. */
function dirToGlob(g: string): string {
  return g.endsWith('/') ? `${g}**` : g;
}

/** `{a,b}` brace globs are not supported by the overlap check. */
export function hasBrace(g: string): boolean {
  return /[{}]/.test(g);
}

/** True when any glob in `a` overlaps any glob in `b`. */
export function fileListsOverlap(a: string[], b: string[]): boolean {
  return a.some((x) => b.some((y) => globsOverlap(x, y)));
}
