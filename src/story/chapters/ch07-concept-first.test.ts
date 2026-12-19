import { describe, expect, it } from 'vitest';
import { ch07 } from './ch07-a-planet-called-earth';

function introLine(id: string): string {
  const beat = ch07.beats.find((b) => b.id === 'ch07.intro');
  return beat?.lines.find((l) => l.id === id)?.text ?? '';
}

describe('ch07 intro does not claim Earth is already placed', () => {
  it('says Earth is still finding its place', () => {
    expect(introLine('ch07.intro.4')).toMatch(/still finding its place/i);
  });

  it('keeps every line at 25 words or fewer', () => {
    for (const beat of ch07.beats) {
      for (const line of beat.lines) {
        expect(line.text.split(/\s+/).length, line.id).toBeLessThanOrEqual(25);
      }
    }
  });
});
