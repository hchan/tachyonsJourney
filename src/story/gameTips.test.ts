import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';

const TAGS = ['established', 'best-idea', 'what-if'];
const BANNED = /\b(fail|failed|failing|lose|lost|wrong|bad|game over)\b/i;

/** Chapters deliberately left out, by id: ch01 predates tips; placeholders are skipped by status. */
const SKIPPED_BY_NAME = ['ch01'];

function isSkipped(id: string, status: string): boolean {
  return status === 'placeholder' || SKIPPED_BY_NAME.some((s) => id.startsWith(s));
}

describe('every written chapter game has a tip (ch02 on)', () => {
  const covered = CHAPTERS.filter((c) => !isSkipped(c.id, c.status));

  it('skips only the named chapters', () => {
    const skipped = CHAPTERS.filter((c) => isSkipped(c.id, c.status)).map((c) => c.id);
    const placeholders = CHAPTERS.filter((c) => c.status === 'placeholder').length;
    expect(skipped.length).toBe(SKIPPED_BY_NAME.length + placeholders);
    expect(covered.length).toBe(CHAPTERS.length - skipped.length);
  });

  for (const ch of CHAPTERS.filter((c) => !isSkipped(c.id, c.status))) {
    it(`${ch.id}: tip has a valid tag, at most 40 words, no shaming words`, () => {
      const tip = ch.miniGame.tip;
      expect(tip, `${ch.id} game has no tip`).toBeDefined();
      expect(TAGS).toContain(tip!.tag);
      const words = tip!.body.trim().split(/\s+/).filter(Boolean);
      expect(words.length).toBeGreaterThan(0);
      expect(words.length).toBeLessThanOrEqual(40);
      expect(`${tip!.title} ${tip!.body}`).not.toMatch(BANNED);
    });
  }
});
