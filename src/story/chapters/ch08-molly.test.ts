import { describe, expect, it } from 'vitest';
import { ch08 } from './ch08-dinosaurs-to-mammals';

describe('ch08 Molly speaks', () => {
  const lines = ch08.beats.flatMap((b) => b.lines).filter((l) => l.speaker === 'molly');
  it('has at least 2 Molly lines', () => {
    expect(lines.length).toBeGreaterThanOrEqual(2);
  });
  it('keeps each Molly line to 12 words or fewer', () => {
    for (const l of lines) {
      expect(l.text.split(/\s+/).filter(Boolean).length, l.id).toBeLessThanOrEqual(12);
    }
  });
});
