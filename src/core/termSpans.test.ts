import { describe, expect, it } from 'vitest';
import { termSpans } from './termSpans';

describe('termSpans', () => {
  it('finds a whole word, case-insensitively', () => {
    expect(termSpans('The Star shone.', ['star'])).toEqual([{ start: 4, end: 8, term: 'star' }]);
  });
  it('returns nothing for an empty list or empty text', () => {
    expect(termSpans('a star', [])).toEqual([]);
    expect(termSpans('', ['star'])).toEqual([]);
    expect(termSpans('a star', [''])).toEqual([]);
  });
  it('does not match inside longer words or plurals', () => {
    expect(termSpans('starship stars restart', ['star'])).toEqual([]);
  });
  it('matches multi-word terms', () => {
    expect(termSpans('A black hole formed.', ['black hole'])).toEqual([
      { start: 2, end: 12, term: 'black hole' },
    ]);
  });
  it('longest match wins on overlap', () => {
    expect(termSpans('a dark matter halo', ['dark', 'dark matter'])).toEqual([
      { start: 2, end: 13, term: 'dark matter' },
    ]);
  });
  it('marks each term only once, at its first free place', () => {
    expect(termSpans('star, star', ['star'])).toEqual([{ start: 0, end: 4, term: 'star' }]);
    expect(termSpans('star cluster; a star', ['star', 'star cluster'])).toEqual([
      { start: 0, end: 12, term: 'star cluster' },
      { start: 16, end: 20, term: 'star' },
    ]);
  });
  it('escapes regex characters and sorts by start', () => {
    expect(termSpans('x (a+b) then gas', ['gas', 'a+b'])).toEqual([
      { start: 3, end: 6, term: 'a+b' },
      { start: 13, end: 16, term: 'gas' },
    ]);
  });
});
