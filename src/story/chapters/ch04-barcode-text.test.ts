import { describe, expect, it } from 'vitest';
import { ch04 } from './ch04-escape-into-the-vacuum';

describe('ch04 barcode howToPlay', () => {
  it('explains "elements" before the player needs it', () => {
    const game = ch04.extraMiniGames?.find((g) => g.id === 'ch04.barcode');
    expect(game?.howToPlay).toContain('(kinds of atom)');
  });
});
