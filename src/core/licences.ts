/** Pure parser for the table in public/assets/LICENSES.md. No DOM, no imports. */

export interface LicenceRow {
  file: string;
  source: string;
  author: string;
  licence: string;
  /** As written in the table, e.g. `unknown`, `UNKNOWN`, `owner-made-unconfirmed`. */
  status: string;
}

/** Split a table line on unescaped pipes into trimmed cells (outer pipes dropped); `\|` becomes `|`. */
export function splitCells(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  const t = line.trim();
  for (let i = 0; i < t.length; i++) {
    const ch = t.charAt(i);
    if (ch === '\\' && t.charAt(i + 1) === '|') {
      cur += '|';
      i++;
    } else if (ch === '|') {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  out.push(cur.trim());
  return out.slice(1, -1);
}

const stripTicks = (s: string): string => s.replace(/`/g, '');

/** Rows are the table lines whose first cell is a backticked file path. */
export function parseLicences(md: string): LicenceRow[] {
  const rows: LicenceRow[] = [];
  for (const line of md.split(/\r?\n/)) {
    if (!line.trimStart().startsWith('| `')) continue;
    const c = splitCells(line);
    if (c.length < 5) continue;
    const [file, source, author, licence, status] = c.map(stripTicks) as [
      string,
      string,
      string,
      string,
      string,
    ];
    rows.push({ file, source, author, licence, status });
  }
  return rows;
}

/** Statuses that may ship: `owner-made` is the owner's written statement (docs/ASSET-LICENSES.md). */
export const SHIPPABLE_STATUSES: readonly string[] = ['cleared', 'owner-made'];

/** Deny by default: only a row whose status is exactly `cleared` or `owner-made` (trimmed, any case) counts as cleared. */
export function isUncleared(row: LicenceRow): boolean {
  return !SHIPPABLE_STATUSES.includes(row.status.trim().toLowerCase());
}
