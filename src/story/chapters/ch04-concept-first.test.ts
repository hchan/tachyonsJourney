import { describe, expect, it } from 'vitest';
import { ch04 } from './ch04-escape-into-the-vacuum';

/** Text the player has seen before the barcode game starts (story lines, facts, intro). */
function textBeforeBarcode(): string {
  const gameAt = ch04.steps.findIndex(
    (s) => s.kind === 'minigame' && s.miniGameId === 'ch04.barcode',
  );
  expect(gameAt).toBeGreaterThan(-1);
  const seen: string[] = [];
  for (const step of ch04.steps.slice(0, gameAt)) {
    if (step.kind === 'story') {
      const beat = ch04.beats.find((b) => b.id === step.beatId);
      for (const l of beat?.lines ?? []) seen.push(l.text);
    } else if (step.kind === 'facts') {
      for (const id of step.factIds) {
        const f = ch04.facts.find((x) => x.id === id);
        if (f) seen.push(f.body);
      }
    }
  }
  const game = ch04.extraMiniGames?.find((g) => g.id === 'ch04.barcode') as
    | { intro?: string }
    | undefined;
  if (game?.intro) seen.push(game.intro);
  return seen.join(' ').toLowerCase();
}

describe('ch04 explains dark lines before the barcode game', () => {
  it('says what dark lines are and that each atom has its own pattern', () => {
    const text = textBeforeBarcode();
    expect(text).toContain('dark lines');
    expect(text).toMatch(/each kind of atom[^.]*pattern of lines/);
  });
});
