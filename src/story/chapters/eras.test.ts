import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './index';

describe('chapter era lines', () => {
  it('has 12 eras, all unique', () => {
    const eras = CHAPTERS.map((c) => c.era);
    expect(eras).toHaveLength(12);
    expect(new Set(eras).size).toBe(eras.length);
  });

  it('keeps every era to 60 characters or fewer', () => {
    for (const c of CHAPTERS) {
      expect(c.era?.length ?? 0, c.id).toBeGreaterThan(0);
      expect(c.era!.length, c.id).toBeLessThanOrEqual(60);
    }
  });

  it('ch05 era neither goes back to the early stars nor mentions our Sun', () => {
    const ch5 = CHAPTERS.find((c) => c.id.startsWith('ch05'));
    expect(ch5?.era).toBeTruthy();
    expect(ch5?.era).not.toContain('Early stars');
    expect(ch5?.era).not.toContain('our Sun');
  });
});
