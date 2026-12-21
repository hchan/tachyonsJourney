import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';
import { DISCOVERIES } from './discoveries';
import { SHAMING_WORDS } from '../core/kindWords';

const allFacts = new Map(CHAPTERS.flatMap((c) => c.facts.map((f) => [f.id, c.id] as const)));
const words = (s: string): number => s.trim().split(/\s+/).length;

describe('DISCOVERIES', () => {
  it('has 11 to 18 entries with unique ids', () => {
    expect(DISCOVERIES.length).toBeGreaterThanOrEqual(11);
    expect(DISCOVERIES.length).toBeLessThanOrEqual(18);
    expect(new Set(DISCOVERIES.map((d) => d.id)).size).toBe(DISCOVERIES.length);
  });

  it('gives every entry a valid tag and text', () => {
    for (const d of DISCOVERIES) {
      expect(['established', 'best-idea', 'what-if']).toContain(d.tag);
      expect(d.who.length).toBeGreaterThan(0);
      expect(d.clue.length).toBeGreaterThan(0);
      expect(words(d.learned)).toBeLessThanOrEqual(35);
      expect(words(d.clue)).toBeLessThanOrEqual(35);
      expect(Number.isInteger(d.year)).toBe(true);
    }
  });

  it('resolves every factId in CHAPTERS and keeps chapterIds in step', () => {
    for (const d of DISCOVERIES) {
      expect(d.factIds.length).toBeGreaterThan(0);
      const chapters = new Set<string>();
      for (const id of d.factIds) {
        expect(allFacts.has(id), id).toBe(true);
        chapters.add(allFacts.get(id) as string);
      }
      expect([...d.chapterIds].sort()).toEqual([...chapters].sort());
    }
  });

  it('has a discovery for every chapter from ch05 to ch08', () => {
    for (const c of [
      'ch05-goldilocks-zone',
      'ch06-circle-of-life',
      'ch07-a-planet-called-earth',
      'ch08-dinosaurs-to-mammals',
    ]) {
      expect(
        DISCOVERIES.some((d) => (d.chapterIds as readonly string[]).includes(c)),
        c,
      ).toBe(true);
    }
  });

  it('has a discovery of its own for ch03 (Villard, gamma rays)', () => {
    const v = DISCOVERIES.find((d) => d.id === 'villard-gamma-rays');
    expect(v?.year).toBe(1900);
    expect(v?.tag).toBe('established');
    expect(v?.factIds).toEqual(['ch03.fact.gamma']);
    expect(v?.chapterIds).toEqual(['ch03-birth-of-gamma-ray']);
    expect(v?.learned).toContain('Rutherford');
    expect(v?.learned).toContain('1903');
  });

  it('links Romer to light speed and Eddington to star fusion', () => {
    const r = DISCOVERIES.find((d) => d.id === 'romer-light-takes-time');
    expect(r?.year).toBe(1676);
    expect(r?.factIds).toEqual(['ch04.fact.light-speed']);
    const e = DISCOVERIES.find((d) => d.id === 'eddington-star-fusion');
    expect(e?.year).toBe(1920);
    expect(e?.factIds).toEqual(['ch02.fact.fusion']);
    expect(e?.chapterIds).toEqual(['ch02-lost-and-alone']);
    expect(e?.clue).toBe(
      "He used Francis Aston's new measurements: four hydrogen atoms weigh a little more than one helium atom.",
    );
    expect(e?.learned).toBe(
      'He proposed that stars shine by fusing hydrogen into helium, letting out the missing mass as energy. Later scientists, such as Hans Bethe in 1939, worked out the steps.',
    );
  });

  it('avoids discouraging words in learned text', () => {
    for (const d of DISCOVERIES) {
      expect(d.learned.toLowerCase()).not.toMatch(SHAMING_WORDS);
    }
  });

  it('keeps entries in year order', () => {
    const years = DISCOVERIES.map((d) => d.year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
  });

  it('credits Lemaitre and Hubble together and covers the named people', () => {
    const text = DISCOVERIES.map((d) => d.who).join(' | ');
    for (const n of [
      'Payne',
      'Rømer',
      'Eddington',
      'Bethe',
      'Herschel',
      'Leavitt',
      'Lemaître',
      'Hubble',
      'Einstein',
      'Zwicky',
      'Rubin',
      'Penzias',
      'Perlmutter',
      'Schmidt',
      'Riess',
      'LIGO',
      'Ingenhousz',
      'Villard',
      'Patterson',
      'Alvarez',
      'Mayor',
      'Queloz',
    ]) {
      expect(text, n).toContain(n);
    }
    const lh = DISCOVERIES.find((d) => d.who.includes('Lemaître'));
    expect(lh?.who).toContain('Hubble');
    expect(lh?.clue).toContain('1927');
  });

  it('keeps the science-reviewed Alvarez and Patterson entries', () => {
    const alvarez = DISCOVERIES.find((d) => d.id === 'alvarez-iridium');
    expect(alvarez?.learned).toBe(
      'A huge space rock hit Earth about 66 million years ago. It helped end the dinosaurs, except for the birds.',
    );
    const patterson = DISCOVERIES.find((d) => d.id === 'patterson-earth-age');
    expect(patterson?.factIds).toEqual(['ch07.fact.sun']);
    expect(patterson?.learned).toBe(
      'Earth is about 4.5 billion years old. The Sun and planets formed together, close to the same time. These numbers are rounded.',
    );
  });

  it('links chapter 10 and every ch10 fact it names exists', () => {
    const linked = DISCOVERIES.filter((d) => d.chapterIds.includes('ch10-the-runaway-galaxies'));
    expect(linked.length).toBeGreaterThanOrEqual(1);
    for (const d of linked) {
      const ch10Facts = d.factIds.filter((id) => id.startsWith('ch10.'));
      expect(ch10Facts.length).toBeGreaterThan(0);
      for (const id of ch10Facts) expect(allFacts.get(id), id).toBe('ch10-the-runaway-galaxies');
    }
  });
});
