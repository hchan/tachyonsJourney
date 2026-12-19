import { describe, expect, it } from 'vitest';
import { ch06 } from './ch06-circle-of-life';

describe('ch06 stardust', () => {
  it('has a narrator line about scattered elements right after ch06.star.3', () => {
    const lines = ch06.beats.find((b) => b.id === 'ch06.star')!.lines;
    const i = lines.findIndex((l) => l.id === 'ch06.star.3');
    expect(i).toBeGreaterThanOrEqual(0);
    expect(lines[i + 1]!.speaker).toBe('narrator');
    expect(lines[i + 1]!.text).toContain('stardust');
  });

  it('has an established stardust fact listed in a facts step', () => {
    const f = ch06.facts.find((x) => x.id === 'ch06.fact.stardust');
    expect(f?.title).toBe('We are made of star stuff');
    expect(f?.tag).toBe('established');
    const listed = ch06.steps.some((s) => s.kind === 'facts' && s.factIds.includes('ch06.fact.stardust'));
    expect(listed).toBe(true);
  });
});
