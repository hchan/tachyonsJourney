import { describe, expect, it } from 'vitest';
import { SHAMING_WORDS } from '../core/kindWords';
import { COSMIC_EVENTS, COSMIC_FUTURE } from './cosmicCalendar';
import { ENDINGS } from './endings';
import { FATE_QUESTIONS } from './endingChoices';
import { FUSION_LINES, ZONE_LINES } from './miniGameLines';
import { STRING_MEMORIES } from './stringMemories';
import { WIN_LINES } from './winLines';

/** Keys that hold identifiers, not text a child reads. */
const ID_KEYS = new Set(['id', 'chapterId', 'outcome', 'ending']);

/** Every readable string inside a data value, as "path: text". */
function collect(value: unknown, path: string, out: string[] = []): string[] {
  if (typeof value === 'string') {
    out.push(`${path}: ${value}`);
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => collect(v, `${path}[${i}]`, out));
  } else if (value !== null && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (!ID_KEYS.has(k)) collect(v, `${path}.${k}`, out);
    }
  }
  return out;
}

/** Entries whose text contains a shaming word. */
function shamingHits(entries: readonly string[]): string[] {
  return entries.filter((e) => SHAMING_WORDS.test(e.slice(e.indexOf(': ') + 2)));
}

const SOURCES: Record<string, string[]> = {
  WIN_LINES: collect(WIN_LINES, 'WIN_LINES'),
  FUSION_LINES: collect(FUSION_LINES, 'FUSION_LINES'),
  ZONE_LINES: collect(ZONE_LINES, 'ZONE_LINES'),
  ENDINGS: collect(ENDINGS, 'ENDINGS'),
  STRING_MEMORIES: collect(STRING_MEMORIES, 'STRING_MEMORIES'),
  COSMIC_EVENTS: collect(COSMIC_EVENTS, 'COSMIC_EVENTS'),
  COSMIC_FUTURE: collect(COSMIC_FUTURE, 'COSMIC_FUTURE'),
  FATE_QUESTIONS: collect(FATE_QUESTIONS, 'FATE_QUESTIONS'),
};

const ENTRIES: string[] = Object.values(SOURCES).flat();

/**
 * Existing hits, left as written for owner review (never reworded by a test ticket).
 * Each entry is the exact "path: text" string. Remove a line when its text is reworded.
 */
const KNOWN: readonly string[] = [];

describe('kind copy scan over remaining story text', () => {
  it('collects a meaningful amount of text', () => {
    expect(ENTRIES.length).toBeGreaterThan(50);
  });

  it('has no shaming words beyond the KNOWN list', () => {
    const fresh = shamingHits(ENTRIES).filter((h) => !KNOWN.includes(h));
    expect(fresh).toEqual([]);
  });

  it('keeps every KNOWN entry real (remove it once the text is reworded)', () => {
    const hits = shamingHits(ENTRIES);
    expect(KNOWN.filter((k) => !hits.includes(k))).toEqual([]);
  });

  it('collects at least one entry from every source (STRING_MEMORIES is empty since T-0701)', () => {
    for (const [name, entries] of Object.entries(SOURCES)) {
      if (name === 'STRING_MEMORIES') continue;
      expect(entries.length, name).toBeGreaterThan(0);
    }
  });

  it('flags a line planted through the collector', () => {
    const planted = collect({ card: { body: 'You failed.' } }, 'P');
    expect(planted).toEqual(['P.card.body: You failed.']);
    expect(shamingHits(planted)).toEqual(planted);
  });
});
