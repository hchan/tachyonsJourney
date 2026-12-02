import { describe, expect, it } from 'vitest';
import { bonusGames } from '../../core/bonusGames';
import { CHAPTERS } from './index';
import { ch10 } from './ch10-the-runaway-galaxies';

describe('ch10 story data', () => {
  it('is a draft redshift-sort chapter with tagged facts', () => {
    expect(ch10.status).toBe('draft');
    expect(ch10.miniGame.family).toBe('redshift-sort');
    expect(ch10.facts.length).toBeGreaterThanOrEqual(6);
    for (const f of ch10.facts) expect(['established', 'best-idea', 'what-if']).toContain(f.tag);
    expect(ch10.facts.some((f) => f.tag === 'what-if')).toBe(true);
  });

  it('has Ingrid speak and every step resolves', () => {
    const speakers = ch10.beats.flatMap((b) => b.lines.map((l) => l.speaker));
    expect(speakers).toContain('ingrid');
    const beats = new Set(ch10.beats.map((b) => b.id));
    const facts = new Set(ch10.facts.map((f) => f.id));
    for (const s of ch10.steps) {
      if (s.kind === 'story') expect(beats.has(s.beatId)).toBe(true);
      if (s.kind === 'facts') s.factIds.forEach((id) => expect(facts.has(id)).toBe(true));
    }
  });

  it('follows the game step with a story step', () => {
    const i = ch10.steps.findIndex((s) => s.kind === 'minigame');
    expect(i).toBeGreaterThanOrEqual(0);
    expect(ch10.steps[i + 1]?.kind).toBe('story');
  });

  it('says "its redshift" in the redshift fact', () => {
    const f = ch10.facts.find((x) => x.id === 'ch10.fact.redshift');
    expect(f?.body).toContain('its redshift');
  });

  it('offers an unlocked ch10.redshift bonus once the chapter is done', () => {
    const list = bonusGames(CHAPTERS, ['ch10-the-runaway-galaxies']);
    expect(list.find((b) => b.miniGameId === 'ch10.redshift')?.unlocked).toBe(true);
  });
});
