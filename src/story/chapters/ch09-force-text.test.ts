import { describe, expect, it } from 'vitest';
import { ch09 } from './ch09-smartest-man';

const force = ch09.extraMiniGames!.find((g) => g.id === 'ch09.force')!;
const words = (s: string): number => s.trim().split(/\s+/).length;

describe('ch09 force text', () => {
  it('has an intro of 35 words or fewer, with no "invisible" and no finger trick', () => {
    expect(force.intro).toBeDefined();
    expect(words(force.intro!)).toBeLessThanOrEqual(35);
    expect(force.intro!.toLowerCase()).not.toContain('invisible');
    expect(force.intro).not.toContain('Make a corner');
  });
  it('gives the finger trick in the hint', () => {
    expect(force.hint).toContain('Thumb: which way the wire moves');
  });
  it('has a hint of 30 words or fewer, with no "Hold up"', () => {
    expect(words(force.hint)).toBeLessThanOrEqual(30);
    expect(force.hint).not.toContain('Hold up');
  });
  it('says a field is a pull or push, and the wire is pushed only when current flows', () => {
    expect(force.intro).toContain('a pull or push');
    expect(force.intro).toContain('When current flows in a wire');
  });
});
