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

  it('is a filled draft with story, facts and a mini-game', () => {
    expect(chapter?.status).toBe('draft');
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

  it('ch05 splits water into an established and a best-idea fact', () => {
    const facts = chapterById('ch05-goldilocks-zone')?.facts ?? [];
    expect(facts.find((f) => f.id === 'ch05.fact.water')?.tag).toBe('established');
    expect(facts.find((f) => f.id === 'ch05.fact.life-guess')?.tag).toBe('best-idea');
  });

  it('ch06 marks Donum as a what-if and says event horizon and outer layers', () => {
    const c = chapterById('ch06-circle-of-life');
    expect(c?.facts.find((f) => f.id === 'ch06.fact.donum')?.tag).toBe('what-if');
    expect(text('ch06-circle-of-life')).toContain('event horizon');
    expect(text('ch06-circle-of-life')).toContain('puffs off its outer layers');
    expect(text('ch06-circle-of-life')).not.toContain('shrinks');
  });

  it('ch09 tags dark matter as established', () => {
    const f = chapterById('ch09-smartest-man')?.facts.find((x) => x.id === 'ch09.fact.dark');
    expect(f?.tag).toBe('established');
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
    expect(t).toContain('static');
  });
});
