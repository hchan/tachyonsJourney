import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';

const doc = readFileSync(resolve(process.cwd(), 'docs/story/CHAPTERS.md'), 'utf8');

function section(heading: string): string {
  const start = doc.indexOf(`## ${heading}`);
  expect(start).toBeGreaterThanOrEqual(0);
  const next = doc.indexOf('\n## ', start + 1);
  return doc.slice(start, next < 0 ? undefined : next);
}

describe('docs/story/CHAPTERS.md matches the chapter data', () => {
  const games = CHAPTERS.flatMap((c) => [c.miniGame, ...(c.extraMiniGames ?? [])]);

  it('lists every family used in the data in the families table', () => {
    const table = section('Mini-game families in use');
    const families = new Set(games.map((g) => g.family));
    for (const family of families) {
      expect(table, family).toContain(`| ${family} |`);
    }
  });

  it('names every family in the intro line', () => {
    const line = doc.split('\n').find((l) => l.startsWith('Mini-game families:')) ?? '';
    for (const g of games) expect(line, g.family).toContain(g.family);
  });

  it('quotes every howToPlay string word for word', () => {
    const table = section('How-to-play text');
    for (const g of games) expect(table, g.id).toContain(`| ${g.howToPlay} |`);
  });
});
