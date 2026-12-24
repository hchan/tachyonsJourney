import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { MINIGAME_SCENES } from '../scenes/minigameMap';

const doc = readFileSync(new URL('../../../docs/MINIGAMES.md', import.meta.url), 'utf8');

describe('docs/MINIGAMES.md bonus section', () => {
  const start = doc.indexOf('## Bonus games');
  const end = doc.indexOf('\n## ', start + 1);
  const section = doc.slice(start, end);

  it('names openBonusGamesPanel and playBonus', () => {
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    expect(section).toContain('openBonusGamesPanel');
    expect(section).toContain('playBonus');
  });

  it('does not mark playBonus as planned', () => {
    const bad = doc.split('\n').filter((l) => l.includes('playBonus') && l.includes('(planned)'));
    expect(bad).toEqual([]);
  });
});

describe('docs/ACCESSIBILITY.md win sparkle sentence', () => {
  const a11y = readFileSync(new URL('../../../docs/ACCESSIBILITY.md', import.meta.url), 'utf8');
  const line = a11y.split('\n').find((l) => l.includes('src/game/minigames/winSparkle.ts')) ?? '';
  const here = fileURLToPath(new URL('.', import.meta.url));

  const scenes = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = join(dir, e.name);
      if (e.isDirectory()) return e.name === 'testing' ? [] : scenes(p);
      if (!e.name.endsWith('.ts') || e.name.endsWith('.test.ts') || e.name === 'winSparkle.ts')
        return [];
      return /from '(\.\.\/)*(\.\/)?winSparkle'/.test(readFileSync(p, 'utf8'))
        ? [e.name.replace(/\.ts$/, '')]
        : [];
    });

  it('names every scene that imports winSparkle', () => {
    const found = scenes(here);
    expect(found.length).toBeGreaterThan(10);
    expect(line).not.toBe('');
    expect(found.filter((n) => !line.includes(n))).toEqual([]);
  });

  it('says Fusion keeps its own burst', () => {
    expect(line).toContain('Fusion keeps its own burst');
  });
});

describe('docs/MINIGAMES.md free first miss section', () => {
  const start = doc.indexOf('## Free first miss');
  const end = doc.indexOf('\n## ', start + 1);
  const section = doc.slice(start, end);
  const lines = section.split('\n').filter((l) => l.startsWith('- '));

  it('has the section', () => {
    expect(start).toBeGreaterThan(-1);
    expect(section).toContain('freeFirstMiss.contract.test.ts');
  });

  it('has a line for every scene in MINIGAME_SCENES', () => {
    const keys = [...new Set(Object.values(MINIGAME_SCENES))];
    expect(keys.length).toBeGreaterThan(10);
    const missing = keys.filter((k) => !lines.some((l) => l.startsWith(`- \`${k}\``)));
    expect(missing).toEqual([]);
  });
});
