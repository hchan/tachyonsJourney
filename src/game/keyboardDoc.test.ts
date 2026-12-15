import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MINIGAME_SCENES } from './scenes/minigameMap';

const DOC = join(__dirname, '..', '..', 'docs', 'KEYBOARD.md');
const UI_DIR = join(__dirname, 'ui');

/** The text of the "## Mini-games" section. */
function miniGamesSection(doc: string): string {
  const start = doc.indexOf('## Mini-games');
  if (start < 0) return '';
  const next = doc.indexOf('\n## ', start + 1);
  return doc.slice(start, next < 0 ? undefined : next);
}

/** Mini-game ids from `MINIGAME_SCENES` that the doc's Mini-games table does not name in backticks. */
export function missingIds(doc: string): string[] {
  const section = miniGamesSection(doc);
  return Object.keys(MINIGAME_SCENES).filter((id) => !section.includes('`' + id + '`'));
}

/** Panels named in the first Escape row (the one that closes panels) with no file under src/game/ui. */
export function missingPanels(doc: string): string[] {
  const row = doc.split('\n').find((l) => /^\|\s*Escape\s*\|\s*Chapter Select/.test(l));
  if (!row) return ['<escape row not found>'];
  const names = row.split('|')[2]!.split(',').map((s) => s.trim());
  return names
    .map((n) => (/dialog$/i.test(n) ? n.replace(/\s+/g, '').replace(/dialog$/i, 'Dialog') : n.replace(/\s+/g, '') + 'Panel'))
    .filter((file) => !existsSync(join(UI_DIR, file + '.ts')));
}

describe('docs/KEYBOARD.md', () => {
  const doc = readFileSync(DOC, 'utf8');

  it('names every mini-game id in the Mini-games table', () => {
    expect(missingIds(doc)).toEqual([]);
  });

  it('only lists Escape panels that exist under src/game/ui', () => {
    expect(missingPanels(doc)).toEqual([]);
  });

  it('the helpers catch a doc with an id or panel removed', () => {
    const id = Object.keys(MINIGAME_SCENES)[0]!;
    expect(missingIds(doc.split('`' + id + '`').join('`gone`'))).toEqual([id]);
    expect(missingPanels(doc.replace('Fact Book', 'Fact Tome'))).toEqual(['FactTomePanel']);
  });
});
