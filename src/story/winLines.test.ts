import { describe, expect, it } from 'vitest';
import { WIN_LINES, winLineFor } from './winLines';

describe('WIN_LINES', () => {
  it('has a few short, kind lines', () => {
    expect(WIN_LINES.length).toBeGreaterThanOrEqual(3);
    expect(WIN_LINES.length).toBeLessThanOrEqual(5);
    for (const l of WIN_LINES) {
      expect(l.split(' ').length).toBeLessThanOrEqual(6);
      expect(l).not.toMatch(/lose|lost|fail|beat|defeat/i);
    }
    expect(WIN_LINES[0]).toBe('You did it!');
  });

  it('winLineFor cycles and never returns empty', () => {
    expect(winLineFor(0)).toBe(WIN_LINES[0]);
    expect(winLineFor(WIN_LINES.length)).toBe(WIN_LINES[0]);
    expect(winLineFor(1)).toBe(WIN_LINES[1]);
    expect(winLineFor(-3)).not.toBe('');
    expect(winLineFor(Number.NaN)).toBe(WIN_LINES[0]);
  });
});
