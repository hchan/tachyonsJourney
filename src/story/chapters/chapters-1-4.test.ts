import { describe, expect, it } from 'vitest';
import type { FactTag } from '../types';
import { ch01 } from './ch01-she-said-yes';
import { ch02 } from './ch02-lost-and-alone';
import { ch03 } from './ch03-birth-of-gamma-ray';
import { ch04 } from './ch04-escape-into-the-vacuum';

const TAGS: readonly FactTag[] = ['established', 'best-idea', 'what-if'];

describe.each([ch01, ch02, ch03, ch04])('$id story data', (chapter) => {
  it('is a draft with beats, facts and tagged facts', () => {
    expect(chapter.status).toBe('draft');
    expect(chapter.beats.length).toBeGreaterThan(0);
    expect(chapter.facts.length).toBeGreaterThan(0);
    chapter.facts.forEach((f) => expect(TAGS).toContain(f.tag));
  });

  it('resolves every step id', () => {
    const beats = new Set(chapter.beats.map((b) => b.id));
    const facts = new Set(chapter.facts.map((f) => f.id));
    for (const s of chapter.steps) {
      if (s.kind === 'story') expect(beats.has(s.beatId)).toBe(true);
      if (s.kind === 'facts') s.factIds.forEach((id) => expect(facts.has(id)).toBe(true));
      if (s.kind === 'minigame') expect(s.miniGameId).toBe(chapter.miniGame.id);
    }
  });

  it('shows every beat and fact in the steps', () => {
    const shownBeats = new Set(
      chapter.steps.flatMap((s) => (s.kind === 'story' ? [s.beatId] : [])),
    );
    const shownFacts = new Set(chapter.steps.flatMap((s) => (s.kind === 'facts' ? s.factIds : [])));
    chapter.beats.forEach((b) => expect(shownBeats.has(b.id)).toBe(true));
    chapter.facts.forEach((f) => expect(shownFacts.has(f.id)).toBe(true));
  });
});

describe('tachyons', () => {
  it('are presented as what-if', () => {
    expect(ch01.facts.find((f) => f.id === 'ch01.fact.tachyon')?.tag).toBe('what-if');
  });
});

describe('science fixes (T-0143)', () => {
  it("ch03 and ch04 call Garry's star a younger star, not the first star", () => {
    for (const c of [ch03, ch04]) {
      expect(c.era.toLowerCase()).not.toContain('first star');
      expect(c.era).toContain('younger star');
    }
  });

  it('ch01 tags the singularity best-idea and the Planck unknown established', () => {
    expect(ch01.facts.find((f) => f.id === 'ch01.fact.singularity')?.tag).toBe('best-idea');
    expect(ch01.facts.find((f) => f.id === 'ch01.fact.planck-unknown')?.tag).toBe('established');
    expect(ch01.era).toBe('The very start of the universe');
  });

  it('ch01 hedges faster-than-light travel', () => {
    const f = ch01.facts.find((x) => x.id === 'ch01.fact.tachyon');
    expect(f?.body).toContain('As far as we know, nothing can travel faster than light');
  });

  it('ch02 says hydrogen and ch04 says the energy got shared out', () => {
    expect(JSON.stringify(ch02)).toContain('hydrogen atoms, and we');
    expect(JSON.stringify(ch04)).toContain('His energy got shared out along the way.');
  });
});

describe('speaker ids', () => {
  it('are lowercase kebab ids from the known set', () => {
    const ids = new Set([
      'narrator',
      'tachyon',
      'girl-tachyon',
      'garry',
      'harry',
      'helen',
      'harry-and-helen',
    ]);
    for (const c of [ch01, ch02, ch03, ch04]) {
      for (const b of c.beats) for (const l of b.lines) expect(ids).toContain(l.speaker);
    }
  });
});
