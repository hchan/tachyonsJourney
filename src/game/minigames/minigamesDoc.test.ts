import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const doc = readFileSync(new URL('../../../docs/MINIGAMES.md', import.meta.url), 'utf8');

describe('docs/MINIGAMES.md bonus section', () => {
  const start = doc.indexOf('## Bonus games');
  const end = doc.indexOf('### StarKitchen');
  const section = doc.slice(start, end);

  it('names openBonusGamesPanel and playBonus', () => {
    expect(start).toBeGreaterThan(-1);
    expect(section).toContain('openBonusGamesPanel');
    expect(section).toContain('playBonus');
  });

  it('does not mark playBonus as planned', () => {
    const bad = doc.split('\n').filter((l) => l.includes('playBonus') && l.includes('(planned)'));
    expect(bad).toEqual([]);
  });
});
