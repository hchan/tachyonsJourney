import { describe, expect, it, vi } from 'vitest';
import { orbitPoint } from '../../core/orbit';

vi.mock('phaser', async () => (await import('../minigames/testing/sceneHarness')).phaserMock());

const { FakeEmitter } = await import('../minigames/testing/sceneHarness');
const { Hydrogen } = await import('./Hydrogen');

class FakeImage {
  depth = 0;
  visible = true;
  destroyed = false;
  constructor(
    public x: number,
    public y: number,
    readonly key: string,
  ) {}
  setDisplaySize(): this {
    return this;
  }
  setPosition(x: number, y: number): this {
    this.x = x;
    this.y = y;
    return this;
  }
  setDepth(d: number): this {
    this.depth = d;
    return this;
  }
  setVisible(v: boolean): this {
    this.visible = v;
    return this;
  }
  destroy(): void {
    this.destroyed = true;
  }
}

class FakeZone extends FakeEmitter {
  interactive = false;
  destroyed = false;
  x = 0;
  y = 0;
  setInteractive(): this {
    this.interactive = true;
    return this;
  }
  disableInteractive(): this {
    this.interactive = false;
    return this;
  }
  setPosition(x: number, y: number): this {
    this.x = x;
    this.y = y;
    return this;
  }
  destroy(): void {
    this.destroyed = true;
  }
}

interface TweenConfig {
  onUpdate: () => void;
  onComplete: () => void;
  targets: { p: number };
  duration: number;
}
interface FakeTween {
  config: TweenConfig;
  removed: boolean;
  remove(): void;
}

function setup(reducedMotion = false) {
  const tweens: FakeTween[] = [];
  const zone = new FakeZone();
  const images: FakeImage[] = [];
  const handlers = new Map<string, (parent: unknown, value: unknown) => void>();
  const scene = {
    registry: {
      events: {
        on: (e: string, f: (parent: unknown, value: unknown) => void) => handlers.set(e, f),
        off: (e: string) => handlers.delete(e),
      },
    },
    add: {
      image: (x: number, y: number, key: string) => {
        const i = new FakeImage(x, y, key);
        images.push(i);
        return i;
      },
      zone: () => zone,
    },
    tweens: {
      add: (config: TweenConfig) => {
        const t: FakeTween = {
          config,
          removed: false,
          remove() {
            t.removed = true;
          },
        };
        tweens.push(t);
        return t;
      },
    },
  };
  const onTap = vi.fn();
  const start = { x: 0, y: 0 };
  const centre = { x: 100, y: 200 };
  const h = new Hydrogen(scene as never, start, centre, 0.3, 1000, reducedMotion, onTap);
  /** Plays a live tween to progress p, as the TweenManager would. */
  const run = (t: FakeTween, p: number): void => {
    if (t.removed) return;
    t.config.targets.p = p;
    t.config.onUpdate();
    if (p >= 1) t.config.onComplete();
  };
  const setMotion = (v: boolean): void =>
    handlers.get('changedata-reducedMotion')?.(undefined, v);
  return { h, tweens, zone, images, handlers, onTap, run, centre, setMotion };
}

describe('Hydrogen', () => {
  it('a second launch does nothing', () => {
    const { h, tweens } = setup();
    const a = vi.fn();
    const b = vi.fn();
    h.launch(a);
    h.launch(b);
    expect(tweens).toHaveLength(1);
    tweens[0]?.config.onComplete();
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).not.toHaveBeenCalled();
  });

  it('moves in a straight line to the centre and arrives once', () => {
    const { h, tweens, zone, run, centre } = setup();
    const arrive = vi.fn();
    h.launch(arrive);
    run(tweens[0] as FakeTween, 0.5);
    expect(h.position).toEqual({ x: 50, y: 100 });
    expect([zone.x, zone.y]).toEqual([50, 100]);
    run(tweens[0] as FakeTween, 1);
    expect(h.position).toEqual(centre);
    expect(arrive).toHaveBeenCalledTimes(1);
  });

  it('tapping fires onTap until launched, then the zone is not interactive', () => {
    const { h, zone, onTap } = setup();
    zone.emit('pointerdown');
    expect(onTap).toHaveBeenCalledTimes(1);
    h.launch(() => {});
    expect(zone.interactive).toBe(false);
  });

  it('destroy mid-flight removes the tween so onArrive never fires, and drops the tap listener', () => {
    const { h, tweens, zone, images, run } = setup();
    const arrive = vi.fn();
    h.launch(arrive);
    run(tweens[0] as FakeTween, 0.4);
    h.destroy();
    expect(tweens[0]?.removed).toBe(true);
    run(tweens[0] as FakeTween, 1);
    expect(arrive).not.toHaveBeenCalled();
    expect(zone.listenerCount()).toBe(0);
    expect(zone.destroyed).toBe(true);
    expect(images.every((i) => i.destroyed)).toBe(true);
  });

  it('reset removes the tween and allows another launch', () => {
    const { h, tweens, zone } = setup();
    h.launch(() => {});
    h.reset();
    expect(tweens[0]?.removed).toBe(true);
    expect(zone.interactive).toBe(true);
    h.launch(() => {});
    expect(tweens).toHaveLength(2);
  });

  it('the orbit follows time, not the number of calls', () => {
    const a = setup();
    const b = setup();
    a.h.syncOrbit(250);
    for (let i = 0; i < 50; i++) b.h.syncOrbit(i * 5);
    b.h.syncOrbit(250);
    const electronA = a.images[0] as FakeImage;
    const electronB = b.images[0] as FakeImage;
    expect(electronB.x).toBeCloseTo(electronA.x, 9);
    expect(electronB.y).toBeCloseTo(electronA.y, 9);
    const expected = orbitPoint({ x: 0, y: 0 }, 250, 0.3);
    expect(electronA.x).toBeCloseTo(expected.x, 9);
    expect(electronA.y).toBeCloseTo(expected.y, 9);
    // A different time gives a different place.
    a.h.syncOrbit(125);
    expect(electronA.x).not.toBeCloseTo(expected.x, 3);
  });

  it('reduced motion holds the electron still', () => {
    const { h, images } = setup(true);
    h.syncOrbit(0);
    const { x, y } = images[0] as FakeImage;
    h.syncOrbit(333);
    expect(images[0]?.x).toBe(x);
    expect(images[0]?.y).toBe(y);
  });

  it('reduced motion on then off: launch tweens again', () => {
    const { h, tweens, setMotion } = setup();
    setMotion(true);
    setMotion(false);
    const arrive = vi.fn();
    h.launch(arrive);
    expect(tweens).toHaveLength(1);
    expect(arrive).not.toHaveBeenCalled();
  });

  it('adds only the electron picture: the scene draws the atom itself', () => {
    const { h, images, tweens, run } = setup();
    h.launch(() => {});
    run(tweens[0] as FakeTween, 1);
    h.reset();
    expect(images.map((i) => i.key)).toEqual(['blueBall']);
  });

  it('the electron passes behind the atom (depth 0) on the far half and in front on the near', () => {
    const { h, images } = setup();
    h.syncOrbit(250);
    expect(images[0]?.depth).toBe(-1);
    h.syncOrbit(750);
    expect(images[0]?.depth).toBe(1);
  });

  it('the orbit goes with the atom in flight, and reset brings both back', () => {
    const { h, images, tweens, run } = setup();
    h.launch(() => {});
    run(tweens[0] as FakeTween, 0.5);
    h.syncOrbit(250);
    const expected = orbitPoint({ x: 50, y: 100 }, 250, 0.3);
    expect(images[0]?.x).toBeCloseTo(expected.x, 9);
    expect(images[0]?.y).toBeCloseTo(expected.y, 9);
    h.reset();
    expect(h.position).toEqual({ x: 0, y: 0 });
  });

  it('destroy leaves no picture, zone or registry listener', () => {
    const { h, images, zone, handlers } = setup();
    h.destroy();
    expect(images.every((i) => i.destroyed)).toBe(true);
    expect(zone.destroyed).toBe(true);
    expect(handlers.size).toBe(0);
  });

  it('setHidden hides the electron and freezes the orbit', () => {
    const { h, images } = setup();
    h.setHidden(true);
    expect(images[0]?.visible).toBe(false);
    const x = images[0]?.x;
    h.syncOrbit(123);
    expect(images[0]?.x).toBe(x);
    h.setHidden(false);
    expect(images[0]?.visible).toBe(true);
  });
});
