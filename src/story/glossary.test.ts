import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GLOSSARY, filterGlossary, sortedGlossary } from './glossary';
import { CHAPTERS } from './chapters';
import { SHAMING_WORDS } from '../core/kindWords';

function docTerms(): string[] {
  const md = readFileSync('docs/GLOSSARY.md', 'utf8');
  const part = md.split('## Science terms')[1] ?? '';
  return part
    .split('\n')
    .filter((l) => l.startsWith('| ') && !l.startsWith('| Term') && !l.startsWith('|---'))
    .map((l) => (l.split('|')[1] ?? '').trim().replace('E=mc2', 'E=mc²'));
}

describe('glossary data', () => {
  it('has about 50 entries with unique terms', () => {
    expect(GLOSSARY.length).toBeGreaterThanOrEqual(33);
    expect(GLOSSARY.length).toBeLessThanOrEqual(70);
    expect(new Set(GLOSSARY.map((g) => g.term.toLowerCase())).size).toBe(GLOSSARY.length);
  });

  it('includes every science term of docs/GLOSSARY.md', () => {
    const terms = docTerms();
    expect(terms.length).toBeGreaterThan(30);
    const have = new Set(GLOSSARY.map((g) => g.term));
    for (const t of terms) expect(have.has(t), t).toBe(true);
  });

  it('tags Tachyon, cosmic string and wormhole as what-if', () => {
    for (const t of ['Tachyon', 'Cosmic string', 'Wormhole']) {
      expect(GLOSSARY.find((g) => g.term === t)?.tag).toBe('what-if');
    }
  });

  it('has a short meaning and a valid chapter on every entry', () => {
    for (const g of GLOSSARY) {
      expect(g.meaning.length).toBeGreaterThan(10);
      expect(g.meaning.length).toBeLessThan(140);
      if (g.chapters !== 'all') {
        expect(g.chapters.length).toBeGreaterThan(0);
        for (const c of g.chapters) expect(c >= 1 && c <= 12).toBe(true);
      }
    }
  });

  it('sorts A to Z without changing the source', () => {
    const s = sortedGlossary(GLOSSARY).map((g) => g.term);
    const expected = [...s].sort((a, b) => a.localeCompare(b, 'en'));
    expect(s).toEqual(expected);
  });

  it('filters by term or meaning, ignoring case and spaces at the ends', () => {
    expect(filterGlossary(GLOSSARY, '  TACHYON ').map((g) => g.term)).toContain('Tachyon');
    expect(filterGlossary(GLOSSARY, '')).toHaveLength(GLOSSARY.length);
    expect(filterGlossary(GLOSSARY, 'zzzzqq')).toHaveLength(0);
  });
});

describe('glossary chapter coverage', () => {
  it('gives every written chapter (1 to 12) at least two words of its own', () => {
    for (const c of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
      const n = GLOSSARY.filter((g) => g.chapters !== 'all' && g.chapters.includes(c)).length;
      expect(n, `chapter ${c}`).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('glossary force words', () => {
  it('lists current, magnetic field and force as established words for chapter 9', () => {
    for (const t of ['Electric current', 'Magnetic field', 'Force']) {
      const g = GLOSSARY.find((x) => x.term === t);
      expect(g?.tag, t).toBe('established');
      expect(g?.chapters, t).toEqual([9]);
    }
  });
});

describe('glossary expanding universe and nanometre', () => {
  it('lists both as established words with their chapters', () => {
    const want: Record<string, number[]> = {
      'Expanding universe': [9, 10, 11],
      Nanometre: [4, 10],
    };
    for (const [t, chapters] of Object.entries(want)) {
      const g = GLOSSARY.find((x) => x.term === t);
      expect(g?.tag, t).toBe('established');
      expect(g?.chapters, t).toEqual(chapters);
    }
  });
});

describe('glossary review fixes', () => {
  it('tags what is known to exist as established', () => {
    const tag = (t: string) => GLOSSARY.find((g) => g.term === t)?.tag;
    for (const t of ['Planck time', 'Dark matter', 'Dark energy'])
      expect(tag(t)).toBe('established');
    expect(GLOSSARY.some((g) => g.term === 'E=mc²')).toBe(true);
  });
});

describe('glossary chapters 1 to 4', () => {
  it('gives each of chapters 1 to 4 at least three words, with no term twice', () => {
    for (const c of [1, 2, 3, 4]) {
      const n = GLOSSARY.filter((g) => g.chapters !== 'all' && g.chapters.includes(c)).length;
      expect(n, `chapter ${c}`).toBeGreaterThanOrEqual(3);
    }
    const terms = GLOSSARY.map((g) => g.term.toLowerCase());
    expect(new Set(terms).size).toBe(terms.length);
  });
});

describe('glossary chapters 5 to 8', () => {
  it('gives each of chapters 5 to 8 at least four words, all tagged, with the exact Helium meaning', () => {
    for (const c of [5, 6, 7, 8]) {
      const n = GLOSSARY.filter((g) => g.chapters !== 'all' && g.chapters.includes(c)).length;
      expect(n, `chapter ${c}`).toBeGreaterThanOrEqual(4);
    }
    for (const t of [
      'Habitable zone',
      'Planet',
      'Solar system',
      'Dinosaur',
      'Asteroid',
      'Species',
      'Homo sapiens',
    ]) {
      expect(GLOSSARY.find((g) => g.term === t)?.tag, t).toBe('established');
    }
    expect(GLOSSARY.find((g) => g.term === 'Helium')?.meaning).toBe(
      'The second lightest atom. Most of it was made just after the Big Bang. Stars make more by fusing hydrogen.',
    );
  });

  it('uses none of the banned words in any meaning', () => {
    const banned = SHAMING_WORDS;
    for (const g of GLOSSARY) expect(g.meaning, g.term).not.toMatch(banned);
  });
});

describe('glossary chapter 4 light words', () => {
  it('lists Vacuum, Speed of light and Light-year for chapter 4, tagged established', () => {
    for (const t of ['Vacuum', 'Speed of light', 'Light-year']) {
      const g = GLOSSARY.find((x) => x.term === t);
      expect(g, t).toBeDefined();
      expect(g?.chapters).toEqual(t === 'Light-year' ? [4, 10] : [4]);
      expect(g?.tag).toBe('established');
    }
    expect(GLOSSARY.find((x) => x.term === 'Speed of light')?.meaning).toContain('300,000 km');
    expect(GLOSSARY.find((x) => x.term === 'Speed of light')?.meaning).toBe(
      'How fast light travels in empty space: about 300,000 km every second. As far as we know, nothing can go faster.',
    );
    expect(GLOSSARY.find((x) => x.term === 'Light-year')?.meaning).toBe(
      'A distance, not a time: how far light travels in one year. That is about 9.5 trillion km.',
    );
  });
});

describe('glossary chapter 10 words', () => {
  it('adds Infrared and Cosmic microwave background, and puts Redshift in chapter 10', () => {
    const find = (t: string) => GLOSSARY.find((g) => g.term === t);
    expect(find('Redshift')?.chapters).toEqual([10]);
    expect(find('Infrared')?.meaning).toBe('Light just past red that our eyes cannot see.');
    expect(find('Cosmic microwave background')?.meaning).toBe(
      'The oldest light we can see, now stretched to microwaves.',
    );
    for (const t of ['Infrared', 'Cosmic microwave background']) {
      expect(find(t)?.chapters, t).toEqual([10]);
      expect(find(t)?.tag, t).toBe('established');
    }
  });
});

describe('glossary T-0939 words', () => {
  const added: Record<string, { chapters: number[]; tag: string }> = {
    Gravity: { chapters: [9, 10, 11], tag: 'established' },
    Fossil: { chapters: [8], tag: 'established' },
    'General relativity': { chapters: [9], tag: 'established' },
  };

  it('has each added word in chapter text and an entry with a tag, chapters and at most 25 words', () => {
    const text = JSON.stringify(CHAPTERS).toLowerCase();
    for (const [term, want] of Object.entries(added)) {
      expect(text, term).toContain(term.toLowerCase());
      const g = GLOSSARY.find((x) => x.term === term);
      expect(g, term).toBeDefined();
      expect(g?.tag, term).toBe(want.tag);
      expect(g?.chapters, term).toEqual(want.chapters);
      expect(g?.meaning.split(/\s+/).length, term).toBeLessThanOrEqual(25);
    }
  });

  it('already covers gamma ray, photon, black hole, mammal, visible spectrum and special relativity', () => {
    const have = new Set(GLOSSARY.map((g) => g.term.toLowerCase()));
    for (const t of [
      'gamma ray',
      'photon',
      'black hole',
      'mammal',
      'visible spectrum',
      'special relativity',
    ])
      expect(have.has(t), t).toBe(true);
  });
});

describe('glossary T-1632 words and chapter numbers', () => {
  it('adds Entanglement, Cosmic web and Gravitational wave with their chapters and tags', () => {
    const want: Record<string, { chapters: number[]; tag: string }> = {
      Entanglement: { chapters: [1], tag: 'established' },
      'Cosmic web': { chapters: [9], tag: 'best-idea' },
      'Gravitational wave': { chapters: [12], tag: 'established' },
    };
    for (const [t, w] of Object.entries(want)) {
      const g = GLOSSARY.find((x) => x.term === t);
      expect(g?.chapters, t).toEqual(w.chapters);
      expect(g?.tag, t).toBe(w.tag);
    }
  });

  it('keeps Light-year in chapters 4 and 10, Redshift in chapter 10 only, and drops two unused words', () => {
    const find = (t: string) => GLOSSARY.find((g) => g.term === t);
    expect(find('Light-year')?.chapters).toEqual([4, 10]);
    expect(find('Redshift')?.chapters).toEqual([10]);
    expect(find('Absolute zero')).toBeUndefined();
    expect(find('Observable universe')).toBeUndefined();
  });

  // Words that only a mini-game or a non-text asset uses, or a chapter-4 pair kept on purpose (T-0572).
  // Big Crunch and Big Rip live in the ending data (src/story/endings.ts). Supernova (ch06) and
  // Magnetic field (ch09) are taught in other words: "exploding stars", "a magnet has a field".
  const allow = new Set([
    'Nanometre|4',
    'Nanometre|10',
    'Light-year|4',
    'Big Crunch|11',
    'Big Rip|11',
    'Supernova|6',
    'Magnetic field|9',
  ]);

  it("finds each listed chapter's term in that chapter's story data", () => {
    const missing: string[] = [];
    for (const g of GLOSSARY) {
      if (g.chapters === 'all') continue;
      for (const c of g.chapters) {
        if (allow.has(`${g.term}|${c}`)) continue;
        const text = JSON.stringify(CHAPTERS[c - 1]).toLowerCase();
        // The story writes E = mc² with spaces.
        const term = g.term === 'E=mc²' ? 'e = mc²' : g.term.toLowerCase();
        if (!text.includes(term)) missing.push(`${g.term}|${c}`);
      }
    }
    expect(missing).toEqual([]);
  });
});

describe('chapter facts', () => {
  it('gives chapter 3 at least 4 facts', () => {
    const ch3 = CHAPTERS.find((c) => c.id === 'ch03-birth-of-gamma-ray');
    expect(ch3?.facts.length).toBeGreaterThanOrEqual(4);
  });

  it('keeps chapter 3 sunlight facts accurate (T-1742)', () => {
    const ch3 = CHAPTERS.find((c) => c.id === 'ch03-birth-of-gamma-ray');
    expect(ch3?.facts.some((f) => f.id === 'ch03.fact.sunlight')).toBe(true);
    for (const f of ch3?.facts ?? []) {
      expect(f.body).not.toContain('mostly light we can see');
      if (f.body.includes('thousands of years or more')) {
        expect(f.body).toContain('tens of thousands of years or more');
      }
    }
  });

  it('words chapter 3 photon and light-trip facts carefully (T-1744)', () => {
    const ch3 = CHAPTERS.find((c) => c.id === 'ch03-birth-of-gamma-ray');
    const body = (id: string) => ch3?.facts.find((f) => f.id === id)?.body ?? '';
    expect(body('ch03.fact.star-core')).toContain('Each packet is called a photon');
    expect(body('ch03.fact.long-trip')).toContain('a few hundred thousand years');
  });

  it('keeps fact titles unique across all chapters', () => {
    const seen = new Map<string, string>();
    for (const c of CHAPTERS) {
      for (const f of c.facts) {
        const key = f.title.toLowerCase();
        expect(seen.has(key), `${f.title} (${f.id}) repeats ${seen.get(key)}`).toBe(false);
        seen.set(key, f.id);
      }
    }
  });
});
