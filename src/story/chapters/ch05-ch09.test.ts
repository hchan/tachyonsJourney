import { describe, expect, it } from 'vitest';
import { chapterById } from './index';
import type { ChapterId, FactTag } from '../types';

const IDS: readonly ChapterId[] = [
  'ch05-goldilocks-zone',
  'ch06-circle-of-life',
  'ch07-a-planet-called-earth',
  'ch08-dinosaurs-to-mammals',
  'ch09-smartest-man',
];
const TAGS: readonly FactTag[] = ['established', 'best-idea', 'what-if'];

describe.each(IDS)('%s story data', (id) => {
  const chapter = chapterById(id);

  it('is a filled approved chapter with story, facts and a mini-game', () => {
    expect(chapter?.status).toBe('approved');
    expect(chapter?.beats.length).toBeGreaterThan(0);
    expect(chapter?.facts.length).toBeGreaterThan(0);
    expect(chapter?.steps.some((s) => s.kind === 'minigame')).toBe(true);
  });

  it('tags every fact and uses every fact in a facts step', () => {
    const used = new Set(
      chapter?.steps.flatMap((s) => (s.kind === 'facts' ? s.factIds : [])) ?? [],
    );
    for (const f of chapter?.facts ?? []) {
      expect(TAGS).toContain(f.tag);
      expect(f.body.length).toBeGreaterThan(0);
    }
    expect(used.size).toBeGreaterThan(0);
  });

  it('prefixes line and fact ids with the chapter number', () => {
    const n = id.slice(0, 4);
    for (const l of chapter?.beats.flatMap((b) => b.lines) ?? [])
      expect(l.id.startsWith(n)).toBe(true);
    for (const f of chapter?.facts ?? []) expect(f.id.startsWith(n)).toBe(true);
  });
});

describe('corrected science', () => {
  const text = (id: ChapterId): string => JSON.stringify(chapterById(id)).toLowerCase();

  it('ch06 says a Sun-like star becomes a white dwarf and gives the photon escape time', () => {
    expect(text('ch06-circle-of-life')).toContain('white dwarf');
    expect(text('ch06-circle-of-life')).toContain('10,000 to 170,000 years');
  });

  it('shows every what-if fact in a facts step with a speaker id in kebab case', () => {
    for (const id of IDS) {
      const c = chapterById(id);
      const used = new Set(c?.steps.flatMap((s) => (s.kind === 'facts' ? s.factIds : [])));
      for (const f of c?.facts ?? []) expect(used.has(f.id)).toBe(true);
      for (const l of c?.beats.flatMap((b) => b.lines) ?? [])
        expect(l.speaker).toMatch(/^[a-z]+(-[a-z]+)*$/);
    }
  });

  it('ch08 mission says "acorn tree" in lower case', () => {
    const mission = chapterById('ch08-dinosaurs-to-mammals')?.miniGame.mission ?? '';
    expect(mission).not.toContain('Acorn');
    expect(mission).toContain('from the acorn tree');
  });

  it('ch05 splits water into an established and a best-idea fact', () => {
    const facts = chapterById('ch05-goldilocks-zone')?.facts ?? [];
    expect(facts.find((f) => f.id === 'ch05.fact.water')?.tag).toBe('established');
    expect(facts.find((f) => f.id === 'ch05.fact.life-guess')?.tag).toBe('best-idea');
  });

  it('ch06 marks Donum as a what-if and says event horizon and outer layers', () => {
    const c = chapterById('ch06-circle-of-life');
    expect(c?.facts.find((f) => f.id === 'ch06.fact.donum')?.tag).toBe('what-if');
    expect(text('ch06-circle-of-life')).toContain('event horizon');
    expect(text('ch06-circle-of-life')).toContain(
      'inside its edge, not even light escapes. that edge is the event horizon.',
    );
    expect(text('ch06-circle-of-life')).toContain('puffs off its outer layers');
    expect(text('ch06-circle-of-life')).not.toContain('shrinks');
  });

  it('ch09 tags the dark matter and dark energy percentages established with a measured sentence (T-0965, T-1753)', () => {
    const f = chapterById('ch09-smartest-man')?.facts.find((x) => x.id === 'ch09.fact.dark');
    expect(f?.tag).toBe('established');
    expect(f?.body).toContain('Planck space telescope');
    expect(f?.body).toContain('helped work out what the universe is made of');
    expect(f?.body).toContain('Nobody knows yet what the dark parts are.');
    expect(f?.body).not.toContain('suggests');
    expect(f?.body).not.toContain('may change');
    expect(f?.body.trim().split(/\s+/).length).toBeLessThanOrEqual(35);
    for (const sentence of f?.body.split(/(?<=\.)\s+/) ?? [])
      expect(sentence.trim().split(/\s+/).length).toBeLessThanOrEqual(25);
    expect(
      chapterById('ch09-smartest-man')?.facts.find((x) => x.id === 'ch09.fact.ratio-real')?.tag,
    ).toBe('established');
  });

  it('ch08 says five extinctions and Homo sapiens, never Homo erectus', () => {
    const t = text('ch08-dinosaurs-to-mammals');
    expect(t).toContain('five');
    expect(t).toContain('homo sapiens');
    expect(t).not.toContain('erectus');
  });

  it('ch09 mentions the cosmological constant keeping the universe static', () => {
    const t = text('ch09-smartest-man');
    expect(t).toContain('cosmological constant');
    expect(t).toContain('neither growing nor shrinking');
  });

  it('ch09 era fits Einstein, and ch11 tags dark matter established and Freeze best-idea', () => {
    const ch9 = chapterById('ch09-smartest-man');
    expect(ch9?.era).toBe('Late 1800s to 1930s, Earth');
    expect(ch9?.title).toBe("One of Earth's greatest scientists");
    const ch11 = chapterById('ch11-war-within-the-universe');
    expect(ch11?.facts.find((f) => f.id === 'ch11.fact.dark-matter')?.tag).toBe('established');
    expect(ch11?.facts.find((f) => f.id === 'ch11.fact.fate')?.tag).toBe('best-idea');
  });

  it('ch09 howToPlay names what each ratio key does', () => {
    const t = chapterById('ch09-smartest-man')?.miniGame?.howToPlay ?? '';
    expect(t).toContain('M adds dark matter and N takes one away');
    expect(t).toContain('E adds dark energy and R takes one away');
    expect(t).toContain('Enter mixes');
  });

  it('ch09 pins the 2 : 5 target in howToPlay and keeps the game rule out of the fact cards', () => {
    const ch = chapterById('ch09-smartest-man');
    expect(ch?.miniGame?.howToPlay).toBe(
      'Add 2 dark matter for every 5 dark energy, then tap Mix it. Keys: M adds dark matter and N takes one away, E adds dark energy and R takes one away, Enter mixes.',
    );
    expect(ch?.miniGame?.mission).toBe(
      'Mix pull and push to match the real universe: 2 parts dark matter for every 5 parts dark energy.',
    );
    expect(ch?.facts.some((f) => f.id === 'ch09.fact.ratio-game')).toBe(false);
    const real = ch?.facts.find((f) => f.id === 'ch09.fact.ratio-real');
    expect(real?.tag).toBe('established');
    expect(real?.body).toContain('2 : 5');
    expect(real?.body).toContain('dark matter and dark energy are close to 2 : 5');
  });

  it('keeps ch06, ch08 and ch09 lines and facts short and free of shouting caps (T-0437)', () => {
    for (const id of [
      'ch06-circle-of-life',
      'ch08-dinosaurs-to-mammals',
      'ch09-smartest-man',
    ] as const) {
      const c = chapterById(id);
      for (const l of c?.beats.flatMap((b) => b.lines) ?? [])
        expect(l.text.trim().split(/\s+/).length).toBeLessThanOrEqual(25);
      for (const f of c?.facts ?? [])
        expect(f.body.trim().split(/\s+/).length).toBeLessThanOrEqual(35);
    }
    expect(JSON.stringify(chapterById('ch09-smartest-man'))).not.toContain('a LOT');
  });

  it('spells out ESA in ch09 text (T-1633)', () => {
    expect(JSON.stringify(chapterById('ch09-smartest-man'))).not.toMatch(/\bESA\b/);
  });
});

describe('ch09 blunder wording (T-1755)', () => {
  it('says biggest blunder, never greatest blunder', () => {
    const json = JSON.stringify(chapterById('ch09-smartest-man'));
    expect(json).toContain('biggest blunder');
    expect(json).not.toContain('greatest blunder');
  });

  it('glosses blunder on the fact card (T-1757)', () => {
    const f = chapterById('ch09-smartest-man')?.facts.find((x) => x.id === 'ch09.fact.blunder');
    expect(f?.body).toContain('A blunder is a big, silly mistake');
  });
});

describe('ch09 Planck year (T-1636)', () => {
  it('does not put 2018 next to Planck, as the numbers are the 2013 ones', () => {
    const ch9 = chapterById('ch09-smartest-man');
    for (const f of ch9?.facts ?? []) {
      if (/Planck/.test(f.body)) expect(f.body).not.toMatch(/2018/);
    }
  });
});
