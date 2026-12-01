import { describe, expect, it } from 'vitest';
import { creditsRows } from './creditsSource';

describe('creditsRows', () => {
  it('parses the real LICENSES.md at build time', () => {
    const rows = creditsRows();
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0]?.file).toBeTruthy();
  });
  it('parses supplied text', () => {
    expect(creditsRows('| `a.png` | src | me | CC0 | ok |\n')).toHaveLength(1);
  });
});
