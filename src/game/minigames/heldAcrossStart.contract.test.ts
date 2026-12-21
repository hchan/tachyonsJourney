import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { DodgeGame } = await import('./dodge/DodgeGame');

/**
 * Phaser reuses the scene object across starts. An input held when a game shuts down sends no
 * key-up or pointer-up afterwards, so the next run must not steer by itself.
 */

function initFor(id: string): MiniGameInit {
  const spec: MiniGameSpec = {
    id,
    family: 'tap-sync',
    mission: 'm',
    howToPlay: 'h',
    hint: 'A hint',
  };
  return {
    chapterId: 'ch01-she-said-yes',
    spec,
    difficulty: 'normal',
    reducedMotion: false,
    seed: 1,
  } as MiniGameInit;
}

type Emitter = { emit(e: string, ...a: unknown[]): void };
type Inner = { input: Emitter & { keyboard: Emitter }; player: { x: number } };

let live: { restore(): void } | undefined;
afterEach(() => {
  live?.restore();
  live = undefined;
});

function restartedPlayerX(
  hold: (s: Inner) => void,
  after: (s: Inner) => void = () => {},
): { before: number; after: number } {
  const h = createSceneHarness(DodgeGame, { init: initFor('ch01.game') });
  live = h;
  h.create();
  const s = h.scene as unknown as Inner;
  const before = s.player.x;
  hold(s);
  h.shutdown();
  h.create();
  after(h.scene as unknown as Inner);
  for (let i = 0; i < 10; i += 1) h.update(50);
  return { before, after: (h.scene as unknown as Inner).player.x };
}

describe('Dodge drops held input across a restart', () => {
  it('a key held at shutdown does not steer the next run', () => {
    const r = restartedPlayerX((s) =>
      s.input.keyboard.emit('keydown-RIGHT', { key: 'ArrowRight', repeat: false }),
    );
    expect(r.after).toBe(r.before);
  });

  it('a pointer down at shutdown does not drag the next run', () => {
    // No pointerdown in the new run: a bare pointermove must not be taken as a drag.
    const r = restartedPlayerX(
      (s) => s.input.emit('pointerdown', { worldX: 600, worldY: 40 }),
      (s) => s.input.emit('pointermove', { worldX: 600, worldY: 40 }),
    );
    expect(r.after).toBe(r.before);
  });
});
