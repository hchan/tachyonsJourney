import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit } from '../../../story/types';
import type { FakeDocument, FakeNode } from '../testing/sceneHarness';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());

const { createSceneHarness } = await import('../testing/sceneHarness');
const { ColourPickGame } = await import('./ColourPickGame');

const init = {
  chapterId: 'ch04-escape-into-the-vacuum',
  spec: {
    id: 'ch04.game',
    family: 'colour-pick',
    mission: 'Find Garry',
    howToPlay: 'Pick',
    hint: 'Look for the star.',
  },
  difficulty: 'normal',
  reducedMotion: false,
  seed: 3,
} as MiniGameInit;

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof ColourPickGame>>>;
afterEach(() => h?.restore());

function root(): InstanceType<typeof FakeNode> {
  const doc = (globalThis as unknown as { document: InstanceType<typeof FakeDocument> }).document;
  return doc.body.all().find((n) => n.attrs['data-colourpick'] !== undefined) as InstanceType<
    typeof FakeNode
  >;
}

function particles(): InstanceType<typeof FakeNode>[] {
  const grid = root()
    .all()
    .find((n) => n.attrs['aria-label'] === 'Particles');
  return grid ? [...grid.children] : [];
}

/** A wrong pick: click each particle until the shared panel appears (Garry may be any of them). */
function wrongPick(): void {
  const s = h.scene as unknown as { round: { candidates: { id: number; shape: string }[] } };
  const idx = s.round.candidates.findIndex((c) => c.shape !== 'star');
  h.click(particles()[idx]);
}

describe('ColourPickGame', () => {
  it('shows the shared panel on a miss and Skip on the second, with no own retry/skip', () => {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    expect(h.panelButton('Retry')).toBeUndefined();
    expect(h.panelButton('Skip this game')).toBeUndefined();
    expect(h.panelButton('Try again')).toBeUndefined();

    wrongPick();
    expect(h.panelButton('Try again')?.hidden).toBe(false);
    expect(h.panelButton('Skip for now')?.hidden).toBe(true);
    h.click(h.panelButton('Try again'));
    wrongPick();
    wrongPick();
    expect(h.panelButton('Skip for now')?.hidden).toBe(false);
    h.click(h.panelButton('Skip for now'));
    expect(h.results.at(-1)?.outcome).toBe('skipped');

    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
    expect(h.windowListeners()).toBe(0);
  });

  it('scrolls on a child that takes pointer events, not on the click-through root', () => {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    const r = root();
    expect(r.style.cssText).toContain('pointer-events:none');
    expect(r.style.cssText).not.toContain('overflow');
    const scroller = r.all().find((n) => n.attrs['data-colourpick-scroll'] !== undefined);
    expect(scroller?.style.cssText).toContain('overflow:auto');
    expect(scroller?.style.cssText).toContain('pointer-events:auto');
  });
});

describe('ColourPickGame live reduced motion', () => {
  it('has no motion to stop: a live switch adds no tweens and keeps the game playable', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(ColourPickGame, { init });
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.create();
    bus.emit('changedata-reducedMotion', undefined, true);
    bus.emit('changedata-reducedMotion', undefined, false);
    expect(h.tweens).toHaveLength(0);
    expect(h.timers).toHaveLength(0);
    expect(root().attrs['data-colourpick']).toBeDefined();
  });
});

describe('ColourPickGame reduced-motion listener across restart', () => {
  it('leaves exactly one registry listener after shutdown, init and create again', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(ColourPickGame, { init });
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.create();
    expect(bus.listenerCount()).toBe(1);
    h.shutdown();
    expect(bus.listenerCount()).toBe(0);
    h.create();
    expect(bus.listenerCount()).toBe(1);
  });
});

function missionLines(): number {
  const doc = (globalThis as unknown as { document: InstanceType<typeof FakeDocument> }).document;
  return doc.body.all().filter((n) => n.attrs['data-mission'] !== undefined).length;
}

describe('ColourPickGame full teardown', () => {
  it('leaves no DOM (mission line included), listeners, timers or tweens after shutdown', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(ColourPickGame, { init });
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.create();
    wrongPick();
    expect(missionLines()).toBe(1);
    expect(h.liveDomNodes()).toBeGreaterThan(0);
    h.shutdown();
    expect(missionLines()).toBe(0);
    expect(h.liveDomNodes()).toBe(0);
    expect(h.windowListeners()).toBe(0);
    expect(h.sceneListeners()).toBe(0);
    expect(bus.listenerCount()).toBe(0);
    expect(h.timers.every((t) => t.removed)).toBe(true);
    expect(h.tweens.every((t) => t.removed)).toBe(true);
  });

  it('does not pile up DOM or listeners across restarts', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(ColourPickGame, { init });
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.create();
    const nodes = h.liveDomNodes();
    h.shutdown();
    h.create();
    const sceneListeners = h.sceneListeners();
    expect(sceneListeners).toBeLessThanOrEqual(3);
    for (let i = 0; i < 3; i++) {
      h.shutdown();
      h.create();
    }
    expect(missionLines()).toBe(1);
    expect(h.liveDomNodes()).toBe(nodes);
    expect(h.sceneListeners()).toBe(sceneListeners);
    expect(h.windowListeners()).toBeLessThanOrEqual(1);
    expect(bus.listenerCount()).toBe(1);
    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
    expect(missionLines()).toBe(0);
  });
});
