import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';
import { ENDINGS } from './endings';

/**
 * Style lint for player-visible story text (T-0405, replaces T-0145).
 * Violations are keyed `rule:fieldId`. A key missing from KNOWN_VIOLATIONS fails the test,
 * and so does a stale key, so the list only shrinks. Fix the text, then delete the key.
 */

const MAX_LINE_WORDS = 25;
const MAX_FACT_WORDS = 35;
const CAPS_WHITELIST = new Set(['DNA', 'ESA', 'DESI']);

type Kind = 'line' | 'fact' | 'other' | 'hint';
interface Field {
  readonly id: string;
  readonly kind: Kind;
  readonly text: string;
}

function collectFields(): Field[] {
  const out: Field[] = [];
  for (const ch of CHAPTERS) {
    out.push({ id: `${ch.id}.title`, kind: 'other', text: ch.title });
    out.push({ id: `${ch.id}.era`, kind: 'other', text: ch.era });
    for (const beat of ch.beats) {
      for (const line of beat.lines) out.push({ id: line.id, kind: 'line', text: line.text });
    }
    for (const fact of ch.facts) {
      out.push({ id: `${fact.id}.title`, kind: 'other', text: fact.title });
      out.push({ id: fact.id, kind: 'fact', text: fact.body });
    }
    const g = ch.miniGame;
    out.push({ id: `${g.id}.mission`, kind: 'other', text: g.mission });
    out.push({ id: `${g.id}.howToPlay`, kind: 'other', text: g.howToPlay });
    out.push({ id: g.id, kind: 'hint', text: g.hint });
  }
  for (const e of Object.values(ENDINGS)) {
    out.push({ id: `ending.${e.id}.title`, kind: 'other', text: e.title });
    e.lines.forEach((text, i) =>
      out.push({ id: `ending.${e.id}.line.${i + 1}`, kind: 'line', text }),
    );
    out.push({ id: `ending.${e.id}.note`, kind: 'other', text: e.note });
  }
  return out;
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
  }
  return [...keys].sort();
}

/** Known violations as of 2026-12-01. Remove a key when its text is fixed. */
const KNOWN_VIOLATIONS: readonly string[] = [
  'caps:ch01.spin.2',
  'caps:ch03.garry.2',
  'caps:ch09.einstein.3',
  'caps:ch12.reunion.14',
  'cozy:ch01.wake.4',
  'hint:ch01.game',
  'hint:ch02.game',
  'hint:ch03.game',
  'hint:ch04.game',
  'long-fact:ch09.fact.dark',
  'long-fact:ch09.fact.static',
  'long-fact:ch11.fact.fate',
  'long-fact:ch11.fact.shares',
  'long-line:ch04.escape.1',
  'long-line:ch04.escape.2',
  'long-line:ch06.star.3',
  'long-line:ch08.intro.1',
  'long-line:ch09.einstein.5',
  'long-line:ch11.intro.3',
  'long-line:ch11.intro.5',
  'long-line:ch12.string.1',
  'qq:ch02.wedding.3',
  'star:ch01.spin.2',
  'wink:ch04.cheer.5',
];

describe('story text lint', () => {
  const found = lint(collectFields());

  it('has no violation outside KNOWN_VIOLATIONS', () => {
    expect(found.filter((k) => !KNOWN_VIOLATIONS.includes(k))).toEqual([]);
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
  });
});
