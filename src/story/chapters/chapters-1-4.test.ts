import { describe, expect, it } from 'vitest';
import type { FactTag } from '../types';
import { CHAPTERS } from './index';
import { ch01 } from './ch01-she-said-yes';
import { ch02 } from './ch02-lost-and-alone';
import { ch03 } from './ch03-birth-of-gamma-ray';
import { ch04 } from './ch04-escape-into-the-vacuum';

const TAGS: readonly FactTag[] = ['established', 'best-idea', 'what-if'];

it('every chapter in the registry is approved by the owner', () => {
  for (const c of CHAPTERS) expect(c.status, c.id).toBe('approved');
});

describe.each([ch01, ch02, ch03, ch04])('$id story data', (chapter) => {
  it('is approved with beats, facts and tagged facts', () => {
    expect(chapter.status).toBe('approved');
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
      if (s.kind === 'minigame')
        expect([chapter.miniGame, ...(chapter.extraMiniGames ?? [])].map((g) => g.id)).toContain(
          s.miniGameId,
        );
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

describe('ch01 spin-pair (T-0424)', () => {
  it('plays wake, spin, spin game, spin facts, Big Bang, facts, dodge', () => {
    const order = ch01.steps.map((s) =>
      s.kind === 'story'
        ? s.beatId
        : s.kind === 'setpiece'
          ? s.setpieceId
          : s.kind === 'minigame'
            ? s.miniGameId
            : 'facts',
    );
    expect(order).toEqual([
      'ch01.wake',
      'ch01.spin',
      'ch01.spin',
      'facts',
      'bigbang',
      'ch01.bang',
      'facts',
      'ch01.game',
      'ch01.apart',
    ]);
  });

  it('has a spin-pair game with an established tip and tagged facts', () => {
    const g = ch01.extraMiniGames?.find((x) => x.id === 'ch01.spin');
    expect(g?.family).toBe('spin-pair');
    expect(g?.tip?.tag).toBe('established');
    const tag = (id: string) => ch01.facts.find((f) => f.id === id)?.tag;
    expect(tag('ch01.fact.entangled')).toBe('established');
    expect(tag('ch01.fact.no-signal')).toBe('established');
    expect(tag('ch01.fact.inside')).toBe('what-if');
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
    expect(JSON.stringify(ch02)).toContain('Two little hydrogen atoms, side by side!');
    expect(JSON.stringify(ch04)).toContain('he shared most of his energy with the star');
    expect(JSON.stringify(ch01)).toContain('We call it the Big Bang.');
    expect(JSON.stringify(ch03)).toContain('smaller bits of light, called photons');
  });

  it('ch03 opens with a bridge from the first stars and ch01 has no asteroids', () => {
    expect(ch03.beats[0]?.lines[0]?.text).toBe(
      'Long after the first stars, Tachyon joined another wedding in a younger star.',
    );
    expect(ch01.miniGame?.howToPlay).toContain('Dodge');
    expect(JSON.stringify(ch01).toLowerCase()).not.toContain('asteroid');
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

describe('story-lint fixes (T-0436)', () => {
  const text = [ch02, ch03, ch04].map((c) => JSON.stringify(c)).join('');
  const lineWords = (c: typeof ch04, id: string): number =>
    c.beats
      .flatMap((b) => b.lines)
      .find((l) => l.id === id)!
      .text.split(/\s+/).length;

  it('has no ?? , ;) or shouted caps', () => {
    expect(text).not.toContain('??');
    expect(text).not.toContain(';)');
    expect(text).not.toContain('A LOT');
  });

  it('gives each hint a retry cue', () => {
    for (const c of [ch02, ch03, ch04]) expect(c.miniGame.hint).toMatch(/try again/i);
  });

  it('keeps the ch04 escape lines at 25 words or fewer', () => {
    expect(lineWords(ch04, 'ch04.escape.1')).toBeLessThanOrEqual(25);
    expect(lineWords(ch04, 'ch04.escape.2')).toBeLessThanOrEqual(25);
  });

  it('ch04 howToPlay tells a keyboard player about the number keys', () => {
    expect(ch04.miniGame?.howToPlay).toContain('Click or tap him, or press his number key.');
  });
});
