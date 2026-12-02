import { describe, expect, it } from 'vitest';
import type { Chapter } from '../types';
import { ch09 } from './ch09-smartest-man';
import { ch11 } from './ch11-war-within-the-universe';
import { ch12 } from './ch12-you-found-me';

function expectBeatAfterGame(ch: Chapter, beatId: string, viaSetpiece = false): void {
  const gameAt = ch.steps.findIndex((s) => s.kind === 'minigame');
  const beatAt = ch.steps.findIndex((s) => s.kind === 'story' && s.beatId === beatId);
  expect(gameAt).toBeGreaterThanOrEqual(0);
  expect(beatAt).toBeGreaterThan(gameAt);
  if (viaSetpiece) {
    const wormAt = ch.steps.findIndex((s) => s.kind === 'setpiece' && s.setpieceId === 'wormhole');
    expect(wormAt).toBeGreaterThan(gameAt);
    expect(beatAt).toBeGreaterThan(wormAt);
  }
  const beat = ch.beats.find((b) => b.id === beatId);
  expect(beat?.lines.length).toBeGreaterThan(0);
  for (const line of beat!.lines) expect(line.text.trim().length).toBeGreaterThan(0);
}

describe('ch09, ch11 and ch12 after-game story beats', () => {
  it('ch09.after follows the mini-game', () => expectBeatAfterGame(ch09, 'ch09.after'));
  it('ch11.beyond follows the mini-game', () => expectBeatAfterGame(ch11, 'ch11.beyond'));
  it('ch12.reunion follows the mini-game and the wormhole', () =>
    expectBeatAfterGame(ch12, 'ch12.reunion', true));
});
