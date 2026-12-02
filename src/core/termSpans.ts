export interface TermSpan {
  readonly start: number;
  readonly end: number;
  readonly term: string;
}

const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Finds Word book terms in a line of text. Whole-word, case-insensitive, a
 * simple plural (s, es) links to the singular; the longest match wins; each
 * term is marked once; spans never overlap.
 * Result is sorted by start.
 */
export function termSpans(text: string, terms: readonly string[]): TermSpan[] {
  const seen = new Set<string>();
  const candidates: TermSpan[] = [];
  for (const term of terms) {
    const key = term.toLowerCase();
    if (term === '' || seen.has(key)) continue;
    seen.add(key);
    const stem = escapeRegExp(term.slice(0, -1));
    const plural = /[^aeiou\W\d_]y$/i.test(term)
      ? `${stem}(?:y|ies|ys)`
      : /a$/i.test(term)
        ? `${stem}(?:a|ae|as)`
        : `${escapeRegExp(term)}(?:s|(?<=(?:s|x|z|ch|sh))es)?`;
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${plural}(?![\\p{L}\\p{N}])`, 'giu');
    for (const m of text.matchAll(re)) {
      candidates.push({ start: m.index, end: m.index + m[0].length, term });
    }
  }
  candidates.sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start);
  const used = new Set<string>();
  const out: TermSpan[] = [];
  for (const c of candidates) {
    if (used.has(c.term)) continue;
    if (out.some((o) => c.start < o.end && o.start < c.end)) continue;
    used.add(c.term);
    out.push(c);
  }
  return out.sort((a, b) => a.start - b.start);
}
