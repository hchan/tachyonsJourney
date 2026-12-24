import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameResult, MiniGameSpec } from '../../../story/types';

vi.mock('phaser', async () => (await import('./sceneHarness')).phaserMock());

const { MiniGameScene } = await import('../MiniGameScene');
const { createSceneHarness, FakeEmitter, FakeNode } = await import('./sceneHarness');
import type { FakeDocument } from './sceneHarness';

const spec: MiniGameSpec = {
  id: 'tiny',
  family: 'tap-sync',
  mission: 'Tap',
  howToPlay: 'Tap it',
  hint: 'Gently',
};
const init = {
  chapterId: 'ch02-lost-and-alone',
  spec,
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
} as MiniGameInit;

class Tiny extends MiniGameScene {
  elapsed = 0;
  resets = 0;
  protected build(): void {
    this.onTeardown(() => {});
    this.time.addEvent({ delay: 1000 });
    this.tweens.add({ targets: {}, duration: 500 });
  }
  protected resetAttempt(): void {
    this.resets += 1;
  }
  update(_time: number, delta: number): void {
    this.elapsed += delta;
  }
  get reduced(): boolean {
    return this.miniInit.reducedMotion;
  }
  miss(): void {
    this.missed();
  }
  succeed(): void {
    this.win();
  }
}

/** A stub that holds its win until keepGoing(); it counts every call. */
class Holding {
  keepGoingCalls = 0;
  private held: MiniGameResult | undefined;
  private onFinish!: (r: MiniGameResult) => void;
  private readonly events!: InstanceType<typeof FakeEmitter>;
  init(data: { onFinish: (r: MiniGameResult) => void }): void {
    this.onFinish = data.onFinish;
  }
  create(): void {}
  succeed(): void {
    this.held = {
      chapterId: init.chapterId,
      miniGameId: spec.id,
      outcome: 'won',
      failedAttempts: 0,
    };
  }
  keepGoing(): void {
    this.keepGoingCalls += 1;
    const result = this.held;
    if (!result) return;
    this.held = undefined;
    this.onFinish(result);
    this.events.emit('minigame-finish', result);
  }
}

let h: ReturnType<typeof createSceneHarness<Tiny>>;
afterEach(() => h?.restore());

describe('scene harness and a held win', () => {
  let held: ReturnType<typeof createSceneHarness<Holding>>;
  afterEach(() => held.restore());

  it.each(['results', 'finishEvents'] as const)('reading %s releases it once', (first) => {
    held = createSceneHarness(Holding, { init });
    held.create();
    held.scene.succeed();
    expect(held.scene.keepGoingCalls).toBe(0);
    expect(held[first].map((r) => r.outcome)).toEqual(['won']);
    expect(held.results).toHaveLength(1);
    expect(held.finishEvents).toHaveLength(1);
  });

  it('holdWin leaves it held until the test releases it', () => {
    held = createSceneHarness(Holding, { init, holdWin: true });
    held.create();
    held.scene.succeed();
    expect(held.results).toEqual([]);
    expect(held.finishEvents).toEqual([]);
    expect(held.scene.keepGoingCalls).toBe(0);
    held.scene.keepGoing();
    expect(held.results).toHaveLength(1);
    expect(held.finishEvents).toHaveLength(1);
  });
});

describe('scene harness', () => {
  it('runs miss, Try again, Skip and shutdown without leaving DOM behind', () => {
    h = createSceneHarness(Tiny, { init });
    h.create();
    h.update(16);
    h.update(16);
    expect(h.scene.elapsed).toBe(32);

    h.scene.miss();
    expect(h.panelButton('Try again')?.hidden).toBe(false);
    expect(h.panelButton('Skip for now')?.hidden).toBe(true);
    h.click(h.panelButton('Try again'));
    expect(h.scene.resets).toBe(1);

    h.scene.miss();
    expect(h.panelButton('Skip for now')?.hidden).toBe(false);
    expect(h.liveDomNodes()).toBeGreaterThan(0);
    expect(h.windowListeners()).toBe(1);
    h.click(h.panelButton('Skip for now'));

    expect(h.results).toEqual([
      {
        chapterId: 'ch02-lost-and-alone',
        miniGameId: 'tiny',
        outcome: 'skipped',
        failedAttempts: 2,
      },
    ]);
    expect(h.finishEvents).toEqual(h.results);
    expect(h.cues).toEqual(['fail', 'fail', 'skip']);

    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
    expect(h.windowListeners()).toBe(0);
    expect(h.sceneListeners()).toBe(0);
    expect(h.timers.every((t) => t.removed)).toBe(true);
    expect(h.tweens.every((t) => t.removed)).toBe(true);
  });

  it('passes registry values to the scene', () => {
    h = createSceneHarness(Tiny, { init, registry: { reducedMotion: true } });
    h.create();
    expect(h.scene.reduced).toBe(true);
    h.shutdown();
  });

  it('reports a win once', () => {
    h = createSceneHarness(Tiny, { init });
    h.create();
    h.scene.succeed();
    h.scene.succeed();
    expect(h.results.map((r) => r.outcome)).toEqual(['won']);
    h.shutdown();
  });

  it('fakes add.circle/zone/image, time.now and tweens.killTweensOf', () => {
    h = createSceneHarness(Tiny, { init });
    h.create();
    const s = h.scene as unknown as {
      add: Record<string, () => { setAlpha(n: number): { setDepth(n: number): unknown } }>;
      time: { now: number };
      tweens: { killTweensOf(t: unknown): void };
    };
    for (const k of ['circle', 'zone', 'image'])
      expect(s.add[k]?.().setAlpha(1).setDepth(2)).toBeDefined();
    expect(s.time.now).toBe(0);
    h.update(40);
    expect(s.time.now).toBe(40);
    const target = {};
    s.tweens.killTweensOf(target);
    expect(h.killedTweenTargets).toEqual([target]);
    h.shutdown();
  });

  it('fakes replaceChildren, firstElementChild, createElementNS and querySelectorAll', () => {
    h = createSceneHarness(Tiny, { init });
    const doc = (globalThis as unknown as { document: InstanceType<typeof FakeDocument> }).document;
    const root = doc.createElement('div');
    const a = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const b = doc.createElement('button');
    b.className = 'x y';
    b.setAttribute('data-k', '1');
    root.replaceChildren(a, b);
    expect(a.tag).toBe('svg');
    expect(root.firstElementChild).toBe(a);
    root.replaceChildren(b);
    expect(root.firstElementChild).toBe(b);
    expect(a.parent).toBeUndefined();
    root.append(a);
    expect(root.querySelectorAll('button')).toEqual([b]);
    expect(root.querySelectorAll('.y')).toEqual([b]);
    expect(root.querySelectorAll('[data-k]')).toEqual([b]);
    expect(root.querySelectorAll('svg, button')).toHaveLength(2);
    new FakeNode('p', doc).replaceChildren();
  });

  it('records expose remove() and stop()', () => {
    h = createSceneHarness(Tiny, { init });
    h.create();
    const s = h.scene as unknown as {
      time: { addEvent(c: unknown): { remove(): void; stop(): void } };
      tweens: { add(c: unknown): { remove(): void; stop(): void } };
    };
    const t = s.time.addEvent({});
    const tw = s.tweens.add({});
    expect(h.timers.at(-1)?.removed).toBe(false);
    t.remove();
    tw.stop();
    expect(h.timers.at(-1)?.removed).toBe(true);
    expect(h.tweens.at(-1)?.removed).toBe(true);
    h.shutdown();
  });

  it('off(ev, fn) without a context removes every listener with that fn', () => {
    const e = new FakeEmitter();
    const fn = (): void => {};
    e.on('a', fn, {});
    e.on('a', fn, {});
    e.on('a', fn);
    const keep = {};
    e.on('b', fn, keep);
    e.off('a', fn);
    expect(e.listenerCount()).toBe(1);
    e.off('b', fn, {});
    expect(e.listenerCount()).toBe(1);
    e.off('b', fn, keep);
    expect(e.listenerCount()).toBe(0);
  });

  it('liveDomNodes counts nodes leaked into document.body against a pre-create baseline', () => {
    h = createSceneHarness(Tiny, { init });
    const doc = (globalThis as unknown as { document: InstanceType<typeof FakeDocument> }).document;
    h.create();
    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
    doc.body.append(doc.createElement('div'));
    expect(h.liveDomNodes()).toBe(1);
  });

  it('listenerCount(name) counts one event, no name counts all', () => {
    const e = new FakeEmitter();
    e.on('a', () => {});
    e.on('a', () => {});
    e.on('b', () => {});
    expect(e.listenerCount('a')).toBe(2);
    expect(e.listenerCount('b')).toBe(1);
    expect(e.listenerCount('none')).toBe(0);
    expect(e.listenerCount()).toBe(3);
  });

  it('fireAllTimers runs plain, loop and array delayedCall timers with args and scope', () => {
    h = createSceneHarness(Tiny, { init });
    h.create();
    const t = h.scene.time as unknown as {
      addEvent(c: unknown): unknown;
      delayedCall(...c: unknown[]): unknown;
    };
    const calls: string[] = [];
    const scope = { name: 'S' };
    t.addEvent({ delay: 5000, callback: () => calls.push('plain') });
    t.addEvent({ delay: 5000, loop: true, callback: () => calls.push('loop') });
    t.delayedCall(
      5000,
      function (this: { name: string }, a: string, b: string) {
        calls.push(`${this.name}${a}${b}`);
      },
      ['x', 'y'],
      scope,
    );
    t.addEvent({
      delay: 1,
      callback(this: { name: string }, a: string) {
        calls.push(`cfg${this.name}${a}`);
      },
      args: ['z'],
      callbackScope: scope,
    });
    h.fireAllTimers();
    expect(calls).toEqual(['plain', 'loop', 'Sxy', 'cfgSz']);
    h.fireAllTimers();
    expect(calls.filter((c) => c === 'loop')).toHaveLength(2);
    expect(calls.filter((c) => c === 'plain')).toHaveLength(1);
    expect(calls).toHaveLength(5);
  });
});
