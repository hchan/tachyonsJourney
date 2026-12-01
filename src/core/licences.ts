/** Pure parser for the table in public/assets/LICENSES.md. No DOM, no imports. */

export interface LicenceRow {
  file: string;
  source: string;
  author: string;
  licence: string;
  /** As written in the table, e.g. `unknown`, `UNKNOWN`, `owner-made-unconfirmed`. */
  status: string;
}

/** Split one table line into trimmed cells (outer pipes dropped). */
function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

const stripTicks = (s: string): string => s.replace(/`/g, '');

/** Rows are the table lines whose first cell is a backticked file path. */
export function parseLicences(md: string): LicenceRow[] {
  const rows: LicenceRow[] = [];
  for (const line of md.split(/\r?\n/)) {
    if (!line.trimStart().startsWith('| `')) continue;
    const c = cells(line);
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

/** True for any row that is not cleared: nothing in the file says otherwise yet. */
export function isUncleared(row: LicenceRow): boolean {
  return /^(unknown|owner-made-unconfirmed|blocked|unconfirmed)/i.test(row.status);
}
