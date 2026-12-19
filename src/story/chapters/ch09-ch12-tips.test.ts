import { describe, expect, it } from 'vitest';
import { ch09 } from './ch09-smartest-man';
import { ch11 } from './ch11-war-within-the-universe';
import { ch12 } from './ch12-you-found-me';
import { SHAMING_WORDS } from '../../core/kindWords';

const cases = [
  { chapter: ch09, tag: 'established' },
  { chapter: ch11, tag: 'established' },
  { chapter: ch12, tag: 'what-if' },
] as const;

describe.each(cases)('$chapter.id game tip', ({ chapter, tag }) => {
  const tip = chapter.miniGame?.tip;
  it('exists with the right tag and a kind tone', () => {
    expect(tip).toBeDefined();
    expect(tip?.tag).toBe(tag);
    expect(tip?.id).toMatch(/^ch\d\d\.tip\./);
    expect(tip?.body).not.toMatch(SHAMING_WORDS);
  });
});

describe('tip content', () => {
  it('ch09 does not repeat the real-mix fact', () => {
    const real = ch09.facts.find((f) => f.id === 'ch09.fact.ratio-real');
    expect(real).toBeDefined();
    expect(ch09.miniGame?.tip?.body).not.toBe(real?.body);
    expect(ch09.miniGame?.tip?.body).not.toMatch(/2 : 5/);
  });
  it('ch11 frames the game kindly and says real belts are mostly empty', () => {
    const b = ch11.miniGame?.tip?.body ?? '';
    expect(b).toContain('In our game the rocks are packed close');
    expect(b).toContain('mostly empty space');
  });
  it('ch12 says no one has seen a cosmic string and names gravitational waves', () => {
    const b = ch12.miniGame?.tip?.body ?? '';
    expect(b).toContain('No one has ever seen one');
    expect(b).toContain('gravitational waves');
  });
});

describe('ch09 dark matter tip', () => {
  it('says dark matter adds extra gravity', () => {
    expect(ch09.miniGame?.tip?.body).toBe(
      'Most scientists think dark matter adds extra gravity that pulls galaxies together. Dark energy pushes space apart. Scientists use careful measurements to work out how much of each there is.',
    );
  });
});
