import { describe, expect, it } from 'vitest';
import { HARSH_WORDS } from '../core/kindWords';
import { CHAPTERS } from './chapters';
import { ENDINGS } from './endings';
import { FATE_QUESTIONS } from './endingChoices';
import { GLOSSARY } from './glossary';
import { DISCOVERIES } from './discoveries';
import { COSMIC_EVENTS, COSMIC_FUTURE } from './cosmicCalendar';
import { FUSION_LINES, ZONE_LINES } from './miniGameLines';
import { STRING_MEMORIES } from './stringMemories';
import { WIN_LINES } from './winLines';
import type { Chapter, MiniGameSpec } from './types';
import { KNOWN as KNOWN_01 } from './lint-allow/ch01';
import { KNOWN as KNOWN_02_04 } from './lint-allow/ch02-04';
import { KNOWN as KNOWN_06_09 } from './lint-allow/ch06-09';
import { KNOWN as KNOWN_11_12 } from './lint-allow/ch11-12';

/**
 * Style lint for player-visible story text (T-0405, replaces T-0145).
 * Violations are keyed `rule:fieldId`. A key missing from KNOWN_VIOLATIONS fails the test,
 * and so does a stale key, so the list only shrinks. Fix the text, then delete the key.
 */

const MAX_LINE_WORDS = 25;
const MAX_FACT_WORDS = 35;
// LIGO is a real acronym (src/story/discoveries.ts:201).
const CAPS_WHITELIST = new Set(['DNA', 'ESA', 'DESI', 'LIGO']);

type Kind = 'line' | 'fact' | 'other' | 'hint';
interface Field {
  readonly id: string;
  readonly kind: Kind;
  readonly text: string;
}

function collectSpec(g: MiniGameSpec, out: Field[]): void {
  out.push({ id: `${g.id}.mission`, kind: 'other', text: g.mission });
  out.push({ id: `${g.id}.howToPlay`, kind: 'other', text: g.howToPlay });
  if (g.intro !== undefined) out.push({ id: `${g.id}.intro`, kind: 'other', text: g.intro });
  out.push({ id: g.id, kind: 'hint', text: g.hint });
  if (g.tip) {
    out.push({ id: `${g.tip.id}.title`, kind: 'other', text: g.tip.title });
    out.push({ id: g.tip.id, kind: 'fact', text: g.tip.body });
  }
}

/** Keys that hold identifiers or tags, not text a child reads. Name only id or tag keys here. */
const SKIP_KEYS = new Set([
  'id',
  'chapterId',
  'chapterIds',
  'factIds',
  'chapters',
  'tag',
  'outcome',
]);

/** Every readable string inside a data value; keys in `factKeys` hold fact text. */
function walk(
  value: unknown,
  path: string,
  kind: Kind,
  out: Field[],
  factKeys: ReadonlySet<string> = new Set(),
): void {
  if (typeof value === 'string') {
    out.push({ id: path, kind, text: value });
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => walk(v, `${path}[${i}]`, kind, out, factKeys));
  } else if (value !== null && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (SKIP_KEYS.has(k)) continue;
      walk(v, `${path}.${k}`, factKeys.has(k) ? 'fact' : kind, out, factKeys);
    }
  }
}

function collectFields(chapters: readonly Chapter[] = CHAPTERS): Field[] {
  const out: Field[] = [];
  for (const ch of chapters) {
    out.push({ id: `${ch.id}.title`, kind: 'other', text: ch.title });
    out.push({ id: `${ch.id}.era`, kind: 'other', text: ch.era });
    for (const beat of ch.beats) {
      for (const line of beat.lines) {
        out.push({ id: line.id, kind: 'line', text: line.text });
        if (line.spoken !== undefined) {
          out.push({ id: `${line.id}.spoken`, kind: 'other', text: line.spoken });
        }
      }
    }
    for (const fact of ch.facts) {
      out.push({ id: `${fact.id}.title`, kind: 'other', text: fact.title });
      out.push({ id: fact.id, kind: 'fact', text: fact.body });
    }
    if (ch.quote !== undefined) out.push({ id: `${ch.id}.quote`, kind: 'other', text: ch.quote });
    collectSpec(ch.miniGame, out);
    for (const extra of ch.extraMiniGames ?? []) collectSpec(extra, out);
  }
  for (const e of Object.values(ENDINGS)) {
    out.push({ id: `ending.${e.id}.title`, kind: 'other', text: e.title });
    e.lines.forEach((text, i) =>
      out.push({ id: `ending.${e.id}.line.${i + 1}`, kind: 'line', text }),
    );
    out.push({ id: `ending.${e.id}.note`, kind: 'other', text: e.note });
  }
  walkCollections(out);
  return out;
}

/** Calendar bodies are facts (35 words or fewer). */
const CALENDAR_FACT_KEYS: ReadonlySet<string> = new Set(['body']);

function walkCollections(out: Field[]): void {
  walk(GLOSSARY, 'GLOSSARY', 'other', out);
  walk(DISCOVERIES, 'DISCOVERIES', 'other', out);
  walk(COSMIC_EVENTS, 'COSMIC_EVENTS', 'other', out, CALENDAR_FACT_KEYS);
  walk(COSMIC_FUTURE, 'COSMIC_FUTURE', 'other', out, CALENDAR_FACT_KEYS);
  walk(WIN_LINES, 'WIN_LINES', 'other', out);
  walk(FUSION_LINES, 'FUSION_LINES', 'other', out);
  walk(ZONE_LINES, 'ZONE_LINES', 'other', out);
  walk(FATE_QUESTIONS, 'FATE_QUESTIONS', 'other', out);
  walk(STRING_MEMORIES, 'STRING_MEMORIES', 'other', out);
}

function words(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function lint(fields: readonly Field[]): string[] {
  const keys = new Set<string>();
  for (const f of fields) {
    const add = (rule: string): void => void keys.add(`${rule}:${f.id}`);
    if (f.kind === 'line' && words(f.text) > MAX_LINE_WORDS) add('long-line');
    if (f.kind === 'fact' && words(f.text) > MAX_FACT_WORDS) add('long-fact');
    if (f.text.includes('*')) add('star');
    if (f.text.includes(';)')) add('wink');
    if (f.text.includes('??')) add('qq');
    const caps = f.text.match(/\b[A-Z]{2,}\b/g) ?? [];
    if (caps.some((w) => !CAPS_WHITELIST.has(w))) add('caps');
    if (f.kind === 'hint' && !/try (it )?again/i.test(f.text)) add('hint');
    if (/\bDraft\./.test(f.text)) add('draft');
    if (/\bcozy\b/i.test(f.text)) add('cozy');
    if (HARSH_WORDS.test(f.text)) add('harsh');
  }
  return [...keys].sort();
}

/** Known violations as of 2026-12-01, one file per chapter group so chapter tickets don't collide. */
/** Tip cards and extra mini-games, linted since T-1658; their text is not fixed here. */
const KNOWN_TIPS: readonly string[] = [];

const KNOWN_VIOLATIONS: readonly string[] = [
  ...KNOWN_TIPS,
  ...KNOWN_01,
  ...KNOWN_02_04,
  ...KNOWN_06_09,
  ...KNOWN_11_12,
];

describe('story text lint', () => {
  const found = lint(collectFields());

  it('has no violation outside KNOWN_VIOLATIONS', () => {
    expect(found.filter((k) => !KNOWN_VIOLATIONS.includes(k))).toEqual([]);
  });

  it('merges the known keys of all files without duplicates', () => {
    const total =
      KNOWN_01.length +
      KNOWN_02_04.length +
      KNOWN_06_09.length +
      KNOWN_11_12.length +
      KNOWN_TIPS.length;
    expect(KNOWN_VIOLATIONS).toHaveLength(total);
    expect(new Set(KNOWN_VIOLATIONS).size).toBe(total);
  });

  it('has no stale KNOWN_VIOLATIONS key', () => {
    expect(KNOWN_VIOLATIONS.filter((k) => !found.includes(k))).toEqual([]);
  });

  it('flags each rule on sample text', () => {
    const sample = (kind: Kind, text: string): string[] => lint([{ id: 'x', kind, text }]);
    expect(sample('line', 'word '.repeat(26))).toEqual(['long-line:x']);
    expect(sample('fact', 'word '.repeat(36))).toEqual(['long-fact:x']);
    expect(sample('other', 'a *b*')).toEqual(['star:x']);
    expect(sample('other', 'hi ;)')).toEqual(['wink:x']);
    expect(sample('other', 'what??')).toEqual(['qq:x']);
    expect(sample('other', 'It is a LOT')).toEqual(['caps:x']);
    expect(sample('other', 'DNA and ESA and DESI')).toEqual([]);
    expect(sample('hint', 'Go slowly.')).toEqual(['hint:x']);
    expect(sample('hint', 'Try again soon.')).toEqual([]);
    expect(sample('other', 'Draft. text')).toEqual(['draft:x']);
    expect(sample('other', 'So Cozy')).toEqual(['cozy:x']);
    expect(sample('line', 'Garry made a sacrifice')).toEqual(['harsh:x']);
    expect(sample('line', 'Garry is brave')).toEqual([]);
  });

  it('reads extra mini-games, intros and tip cards', () => {
    const base = CHAPTERS[0]!;
    const extra: MiniGameSpec = {
      ...base.miniGame,
      id: 'planted.extra',
      intro: 'Planted *intro*',
      hint: 'Go slowly.',
      tip: { id: 'planted.tip', title: 'Tip ;)', body: 'what??', tag: 'established' },
    };
    const keys = lint(collectFields([{ ...base, extraMiniGames: [extra] }]));
    expect(keys).toEqual(
      expect.arrayContaining([
        'hint:planted.extra',
        'star:planted.extra.intro',
        'wink:planted.tip.title',
        'qq:planted.tip',
      ]),
    );
  });

  it('reads chapter quotes and the other text collections', () => {
    const base = CHAPTERS[0]!;
    const fields = collectFields([{ ...base, quote: 'a *b*' }]);
    expect(fields.some((f) => f.id === `${base.id}.quote`)).toBe(true);
    expect(lint(fields)).toContain(`star:${base.id}.quote`);
    const planted: Field[] = [];
    walk(
      [{ id: 'skip??', term: 'T', meaning: 'what??', chapters: 'all' }],
      'GLOSSARY',
      'other',
      planted,
    );
    expect(lint(planted)).toEqual(['qq:GLOSSARY[0].meaning']);
    const cal: Field[] = [];
    walk(
      [{ id: 'x', body: 'word '.repeat(36), title: 'word '.repeat(36) }],
      'COSMIC_EVENTS',
      'other',
      cal,
      new Set(['body']),
    );
    expect(lint(cal)).toEqual(['long-fact:COSMIC_EVENTS[0].body']);
  });

  it('collects every text collection from the real data', () => {
    const fields = collectFields();
    const names = [
      'GLOSSARY',
      'DISCOVERIES',
      'COSMIC_EVENTS',
      'COSMIC_FUTURE',
      'WIN_LINES',
      'FUSION_LINES',
      'ZONE_LINES',
      'FATE_QUESTIONS',
      'STRING_MEMORIES',
    ];
    for (const name of names) {
      expect(
        fields.some((f) => f.id.startsWith(name)),
        name,
      ).toBe(true);
    }
    const bodies = fields.filter((f) => /^COSMIC_(EVENTS|FUTURE)\[\d+\]\.body$/.test(f.id));
    expect(bodies.length).toBeGreaterThan(0);
    expect(bodies.every((f) => f.kind === 'fact')).toBe(true);
    if (CHAPTERS.some((c) => c.quote !== undefined)) {
      expect(fields.some((f) => f.id.endsWith('.quote'))).toBe(true);
    }
    if (CHAPTERS.some((c) => c.beats.some((b) => b.lines.some((l) => l.spoken !== undefined)))) {
      expect(fields.some((f) => f.id.endsWith('.spoken'))).toBe(true);
    }
  });
});
