import { describe, expect, it } from 'vitest';
import { toCalendar } from '../core/cosmicCalendar';
import { CHAPTER_IDS } from './types';
import { COSMIC_EVENTS } from './cosmicCalendar';
import { chapterById } from './chapters';

const byId = (id: string) => {
  const e = COSMIC_EVENTS.find((x) => x.id === id);
  if (!e) throw new Error(`missing ${id}`);
  return toCalendar(e.yearsAgo);
};

describe('COSMIC_EVENTS', () => {
  it('has about 14 events with unique ids', () => {
    expect(COSMIC_EVENTS.length).toBeGreaterThanOrEqual(12);
    expect(COSMIC_EVENTS.length).toBeLessThanOrEqual(16);
    expect(new Set(COSMIC_EVENTS.map((e) => e.id)).size).toBe(COSMIC_EVENTS.length);
  });
  it('gives every event a tag, a title and a body of 30 words or fewer', () => {
    for (const e of COSMIC_EVENTS) {
      expect(['established', 'best-idea', 'what-if']).toContain(e.tag);
      expect(e.title.length).toBeGreaterThan(0);
      expect(e.body.split(/\s+/).length).toBeLessThanOrEqual(30);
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
  it('links Milky Way and Moon events only to chapters whose text mentions them', () => {
    const topics: Record<string, RegExp> = { 'milky-way': /galax/i, 'moon-forms': /moon/i };
    for (const [id, re] of Object.entries(topics)) {
      const chapterId = COSMIC_EVENTS.find((e) => e.id === id)?.chapterId;
      // ch04 text never mentions galaxies and ch07 text never mentions the Moon (T-0546),
      // so both stay unlinked. Linking later is fine once the chapter text covers the topic.
      if (!chapterId) continue;
      const text = JSON.stringify(chapterById(chapterId));
      expect(text).toMatch(re);
    }
    expect(JSON.stringify(chapterById('ch04-escape-into-the-vacuum')?.beats)).not.toMatch(/galax/i);
    expect(JSON.stringify(chapterById('ch07-a-planet-called-earth'))).not.toMatch(/moon/i);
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
});
