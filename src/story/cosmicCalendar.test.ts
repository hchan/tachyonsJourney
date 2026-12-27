import { describe, expect, it } from 'vitest';
import { toCalendar } from '../core/cosmicCalendar';
import { CHAPTER_IDS } from './types';
import { COSMIC_EVENTS, COSMIC_FUTURE } from './cosmicCalendar';
import { chapterById } from './chapters';

const byId = (id: string) => {
  const e = COSMIC_EVENTS.find((x) => x.id === id);
  if (!e) throw new Error(`missing ${id}`);
  return toCalendar(e.yearsAgo);
};

describe('COSMIC_EVENTS', () => {
  it('has about 20 events with unique ids', () => {
    expect(COSMIC_EVENTS.length).toBeGreaterThanOrEqual(12);
    expect(COSMIC_EVENTS.length).toBeLessThanOrEqual(21);
    expect(new Set(COSMIC_EVENTS.map((e) => e.id)).size).toBe(COSMIC_EVENTS.length);
  });
  it('gives every event a tag, a title and a body of 35 words or fewer', () => {
    for (const e of COSMIC_EVENTS) {
      expect(['established', 'best-idea', 'what-if']).toContain(e.tag);
      expect(e.title.length).toBeGreaterThan(0);
      expect(e.body.split(/\s+/).length).toBeLessThanOrEqual(35);
    }
  });
  it('is ordered oldest first and uses real chapter ids', () => {
    for (let i = 1; i < COSMIC_EVENTS.length; i++) {
      expect(COSMIC_EVENTS[i]!.yearsAgo).toBeLessThan(COSMIC_EVENTS[i - 1]!.yearsAgo);
    }
    for (const e of COSMIC_EVENTS) {
      if (e.chapterId) expect(CHAPTER_IDS).toContain(e.chapterId);
    }
  });
  it('links the first stars to chapter 2', () => {
    expect(COSMIC_EVENTS.some((e) => e.chapterId === 'ch02-lost-and-alone')).toBe(true);
    expect(COSMIC_EVENTS.find((e) => e.id === 'first-stars')?.chapterId).toBe(
      'ch02-lost-and-alone',
    );
  });
  it('links the Milky Way event to ch07 and only where the text mentions it', () => {
    const e = COSMIC_EVENTS.find((x) => x.id === 'milky-way');
    expect(e?.chapterId).toBe('ch07-a-planet-called-earth');
    expect(JSON.stringify(chapterById('ch07-a-planet-called-earth'))).toMatch(/Milky Way/);
    const moon = COSMIC_EVENTS.find((x) => x.id === 'moon-forms');
    expect(moon?.chapterId).toBeUndefined();
    // ch07 text never mentions the Moon (T-0546), so moon-forms stays unlinked.
    expect(JSON.stringify(chapterById('ch07-a-planet-called-earth'))).not.toMatch(/moon/i);
  });
  it('has a ch11 event for space speeding up, in time order', () => {
    const i = COSMIC_EVENTS.findIndex((e) => e.id === 'space-speeds-up');
    expect(i).toBeGreaterThan(-1);
    const e = COSMIC_EVENTS[i]!;
    expect(e.chapterId).toBe('ch11-war-within-the-universe');
    expect(e.tag).toBe('best-idea');
    expect(e.yearsAgo).toBe(5e9);
    expect(COSMIC_EVENTS[i - 1]!.yearsAgo).toBeGreaterThan(e.yearsAgo);
    expect(COSMIC_EVENTS[i + 1]!.yearsAgo).toBeLessThan(e.yearsAgo);
  });
  it('dates ch11 by the 1998 discovery, between runaway galaxies and today (T-1974)', () => {
    const ids = COSMIC_EVENTS.map((e) => e.id);
    const i = ids.indexOf('speed-up-found');
    expect(ids[i - 1]).toBe('runaway-galaxies');
    expect(ids[i + 1]).toBe('today');
    expect(COSMIC_EVENTS[i]).toMatchObject({
      yearsAgo: 28,
      tag: 'established',
      chapterId: 'ch11-war-within-the-universe',
      datesChapter: true,
    });
  });
  it('has events for ch03, ch04 and ch10 (T-1731)', () => {
    for (const id of [
      'ch03-birth-of-gamma-ray',
      'ch04-escape-into-the-vacuum',
      'ch10-the-runaway-galaxies',
    ] as const) {
      expect(COSMIC_EVENTS.some((e) => e.chapterId === id), id).toBe(true);
    }
  });
  it('keeps carbon out of the exploding-stars body (T-1736)', () => {
    const ev = COSMIC_EVENTS.find((e) => e.id === 'exploding-stars');
    expect(ev?.body.toLowerCase()).not.toContain('carbon');
  });

  it('has no sentence over 20 words in any body (T-1736)', () => {
    for (const e of [...COSMIC_EVENTS, ...COSMIC_FUTURE]) {
      for (const sentence of e.body.split(/(?<=[.!?])\s+/)) {
        const words = sentence.trim().split(/\s+/).length;
        expect(words, `${e.id}: ${sentence}`).toBeLessThanOrEqual(20);
      }
    }
  });

  it('lands the anchors on the right dates', () => {
    expect(byId('sun-forms')).toMatchObject({ month: 9, day: 2 });
    expect(byId('dinosaurs')).toMatchObject({ month: 12, day: 25 });
    expect(byId('asteroid')).toMatchObject({ month: 12, day: 30 });
    const s = byId('homo-sapiens');
    expect([s.month, s.day, s.hh, s.mm]).toEqual([12, 31, 23, 48]);
    const w = byId('written-history');
    expect([w.month, w.day, w.hh, w.mm, w.ss]).toEqual([12, 31, 23, 59, 49]);
  });
  it('has complex-life and first-farms in age order, tagged established', () => {
    const ids = COSMIC_EVENTS.map((e) => e.id);
    const at = (id: string) => ids.indexOf(id);
    expect(at('complex-life')).toBe(at('oxygen') + 1);
    expect(at('animals')).toBe(at('complex-life') + 1);
    expect(at('first-farms')).toBe(at('homo-sapiens') + 1);
    expect(at('written-history')).toBe(at('first-farms') + 1);
    for (const id of ['complex-life', 'first-farms']) {
      expect(COSMIC_EVENTS[at(id)]!.tag).toBe('established');
    }
    expect(COSMIC_EVENTS[at('complex-life')]!.yearsAgo).toBe(575e6);
    expect(COSMIC_EVENTS[at('first-farms')]!.yearsAgo).toBe(12_000);
  });
  it('states the same calendar date in the body as toCalendar gives', () => {
    const farms = COSMIC_EVENTS.find((e) => e.id === 'first-farms')!;
    const f = toCalendar(farms.yearsAgo);
    const pad = (n: number) => String(n).padStart(2, '0');
    expect(f).toMatchObject({ month: 12, day: 31 });
    expect(farms.body).toContain(`${pad(f.hh)}:${pad(f.mm)}:${pad(f.ss)}`);
    const life = COSMIC_EVENTS.find((e) => e.id === 'complex-life')!;
    const l = toCalendar(life.yearsAgo);
    expect(l).toMatchObject({ month: 12, day: 16 });
    expect(life.body).toContain('16 December');
    expect(life.body).toContain('about');
    expect(life.body).not.toMatch(/15 billion|tens of thousands/);
  });
});

describe('COSMIC_FUTURE', () => {
  it('has one best-idea card, 35 words or fewer, with no doubling time, outside COSMIC_EVENTS', () => {
    expect(COSMIC_FUTURE).toHaveLength(1);
    const f = COSMIC_FUTURE[0]!;
    expect(f.tag).toBe('best-idea');
    expect(f.body.split(/\s+/).length).toBeLessThanOrEqual(35);
    expect(f.body).not.toMatch(/\d/);
    expect(f.chapterId).toBe('ch11-war-within-the-universe');
    expect(COSMIC_EVENTS.some((e) => e.id === f.id)).toBe(false);
    expect(f).not.toHaveProperty('yearsAgo');
  });
});
