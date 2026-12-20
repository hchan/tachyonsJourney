import { describe, expect, it } from 'vitest';
import { ch02 } from './ch02-lost-and-alone';
import { ch03 } from './ch03-birth-of-gamma-ray';
import { ch10 } from './ch10-the-runaway-galaxies';
import { ch12 } from './ch12-you-found-me';

const earlier = [ch02, ch03, ch10];
const cast = ['Harry', 'Helen', 'Garry', 'Ingrid'];

describe('ch12 friends memory lines', () => {
  const lines = ch12.beats
    .find((b) => b.id === 'ch12.string')!
    .lines.filter((l) => /^ch12\.string\.[678]$/.test(l.id));

  it('adds three short narrator lines after string.5', () => {
    expect(lines).toHaveLength(3);
    for (const l of lines) {
      expect(l.speaker).toBe('narrator');
      expect(l.text.split(/\s+/).length).toBeLessThan(25);
    }
  });

  it('names only cast members who appear in an earlier chapter', () => {
    const earlierText = earlier
      .flatMap((c) => c.beats.flatMap((b) => b.lines.map((l) => l.text)))
      .join(' ');
    const named = new Set(
      lines.flatMap((l) => l.text.match(/\b[A-Z][a-z]+\b/g) ?? []).filter((w) => cast.includes(w)),
    );
    expect([...named].sort()).toEqual([...cast].sort());
    for (const n of named) expect(earlierText).toContain(n);
  });

  it('reunion.8 recalls that the Big Bang happened everywhere', () => {
    const line = ch12.beats.flatMap((b) => b.lines).find((l) => l.id === 'ch12.reunion.8')!;
    expect(line.text).toContain('happened everywhere');
  });

  it('cosmic-string tip glosses gravitational waves and stays a what-if', () => {
    const tip = ch12.miniGame!.tip!;
    expect(tip.id).toBe('ch12.tip.cosmic-string');
    expect(tip.tag).toBe('what-if');
    expect(tip.body).toContain('Gravitational waves are tiny ripples in space itself.');
  });
});
