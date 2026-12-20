import { describe, expect, it } from 'vitest';
import licensesText from '../../../public/assets/LICENSES.md?raw';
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
  it('keeps external URLs out of the bundled LICENSES.md text', () => {
    // Copy of urlRule in tools/ci/no-network.ts (not imported: depcruise).
    const urlRule = /(?:(?:https?|wss?):\/\/|(?<=['"`(=])\/\/(?=[a-z0-9-]+\.[a-z]))[^\s'"`)<>\\]+/gi;
    expect(licensesText.match(urlRule) ?? []).toEqual([]);
    expect(licensesText).not.toContain('://');
  });
});
