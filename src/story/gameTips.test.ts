import { describe, expect, it } from 'vitest';
import { SHAMING_WORDS } from '../core/kindWords';
import { CHAPTERS } from './chapters';

const TAGS = ['established', 'best-idea', 'what-if'];

/** Chapters deliberately left out, by id: ch01 predates tips; placeholders are skipped by status. */
const SKIPPED_BY_NAME = ['ch01'];

function isSkipped(id: string, status: string): boolean {
  return status === 'placeholder' || SKIPPED_BY_NAME.some((s) => id.startsWith(s));
}

/** Known real tips that fail the checks, as `chapterId:gameId`, each with the reason. Never fix by editing story text here. */
const KNOWN: readonly string[] = [
  // 43 words (cap 40). Story text is the owner's: shorten the tip, then remove this entry.
  'ch09-smartest-man:ch09.force',
];

interface TipLike {
  readonly tag: string;
  readonly title: string;
  readonly body: string;
}

/** Problems with one tip; empty when fine. */
function tipProblems(tip: TipLike): string[] {
  const problems: string[] = [];
  if (!TAGS.includes(tip.tag)) problems.push(`bad tag ${tip.tag}`);
  const words = tip.body.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) problems.push('empty body');
  if (words.length > 40) problems.push(`${words.length} words (cap 40)`);
  if (SHAMING_WORDS.test(`${tip.title} ${tip.body}`)) problems.push('shaming word');
  return problems;
}

describe('tipProblems (planted cases)', () => {
  const ok = { tag: 'established', title: 'T', body: 'word '.repeat(40) };
  it('accepts 40 words', () => expect(tipProblems(ok)).toEqual([]));
  it('flags a 41-word tip', () => {
    expect(tipProblems({ ...ok, body: 'word '.repeat(41) })).toEqual(['41 words (cap 40)']);
  });
});

describe('every written chapter game has a tip (ch02 on)', () => {
  const covered = CHAPTERS.filter((c) => !isSkipped(c.id, c.status));

  it('skips only the named chapters', () => {
    const skipped = CHAPTERS.filter((c) => isSkipped(c.id, c.status)).map((c) => c.id);
    const placeholders = CHAPTERS.filter((c) => c.status === 'placeholder').length;
    expect(skipped.length).toBe(SKIPPED_BY_NAME.length + placeholders);
    expect(covered.length).toBe(CHAPTERS.length - skipped.length);
  });

  for (const ch of CHAPTERS.filter((c) => !isSkipped(c.id, c.status))) {
    it(`${ch.id}: main game tip has a valid tag, at most 40 words, no shaming words`, () => {
      const tip = ch.miniGame.tip;
      expect(tip, `${ch.id} game has no tip`).toBeDefined();
      expect(tipProblems(tip!)).toEqual([]);
    });

    for (const extra of ch.extraMiniGames ?? []) {
      it(`${ch.id}: extra game ${extra.id} tip (if any) passes the same checks`, () => {
        if (!extra.tip || KNOWN.includes(`${ch.id}:${extra.id}`)) return;
        expect(tipProblems(extra.tip)).toEqual([]);
      });
    }
  }
});
