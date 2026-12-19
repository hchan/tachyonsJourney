import { describe, expect, it } from 'vitest';
import { ch12 } from './ch12-you-found-me';

describe('ch12 intro.2 fits every ending', () => {
  const line = ch12.beats
    .find((b) => b.id === 'ch12.intro')!
    .lines.find((l) => l.id === 'ch12.intro.2')!;

  it('does not name dark energy or the tug-of-war', () => {
    expect(line.text).not.toMatch(/dark energy/i);
    expect(line.text).not.toMatch(/tug-of-war/i);
  });

  it('says whichever way the universe went, in 25 words or fewer', () => {
    expect(line.text).toMatch(/whichever way the universe went/i);
    expect(line.text.split(/\s+/).length).toBeLessThanOrEqual(25);
  });

  it('intro.1 fits every ending and does not say cold', () => {
    const first = ch12.beats
      .find((b) => b.id === 'ch12.intro')!
      .lines.find((l) => l.id === 'ch12.intro.1')!;
    expect(first.text).toMatch(/everything had changed/i);
    expect(first.text).not.toContain('cold');
  });
});
