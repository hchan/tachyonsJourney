import { describe, expect, it } from 'vitest';
import { ch09 } from './ch09-smartest-man';

const words = (s: string): number => s.trim().split(/\s+/).length;
const after = ch09.beats.find((b) => b.id === 'ch09.after')!;

describe('ch09 dark matter before the ratio game', () => {
  it('names dark matter, lensing and the cosmic web in the after beat, 25 words or fewer a line', () => {
    const text = after.lines.map((l) => l.text.toLowerCase()).join(' ');
    expect(text).toContain('dark matter');
    expect(text).toContain('lens');
    expect(text).toContain('cosmic web');
    for (const l of after.lines) expect(words(l.text)).toBeLessThanOrEqual(25);
    expect(after.lines.map((l) => l.id)).toEqual([
      'ch09.after.1',
      'ch09.after.2',
      'ch09.after.3',
      'ch09.after.4',
      'ch09.after.5',
    ]);
  });
  it('has the lensing fact (established) and the web fact (best-idea), shown in a facts step', () => {
    const lensing = ch09.facts.find((f) => f.id === 'ch09.fact.lensing');
    const web = ch09.facts.find((f) => f.id === 'ch09.fact.web');
    expect(lensing?.tag).toBe('established');
    expect(web?.tag).toBe('best-idea');
    const shown = ch09.steps.flatMap((s) => (s.kind === 'facts' ? s.factIds : []));
    expect(shown).toContain('ch09.fact.lensing');
    expect(shown).toContain('ch09.fact.web');
  });
});
