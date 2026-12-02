import { describe, expect, it, vi } from 'vitest';
import { orbitPoint } from '../../core/orbit';

vi.mock('phaser', async () => (await import('../minigames/testing/sceneHarness')).phaserMock());

const { FakeEmitter } = await import('../minigames/testing/sceneHarness');
const { Hydrogen, NEUTRON_TINT } = await import('./Hydrogen');

class FakeImage {
  depth = 0;
  tint: number | null = null;
  tintMode = 0;
  visible = true;
  destroyed = false;
  constructor(
    public x: number,
    public y: number,
  ) {}
  setDisplaySize(): this {
    return this;
  }
  setPosition(x: number, y: number): this {
    this.x = x;
    this.y = y;
    return this;
  }
  setTint(t: number): this {
    this.tint = t;
    return this;
  }
  setTintMode(m: number): this {
    this.tintMode = m;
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
      image: (x: number, y: number) => {
        const i = new FakeImage(x, y);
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
  return { h, tweens, zone, images, onTap, run, centre, setMotion };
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
    const { h, tweens, run, centre } = setup();
    const arrive = vi.fn();
    h.launch(arrive);
    run(tweens[0] as FakeTween, 0.5);
    expect(h.position).toEqual({ x: 50, y: 100 });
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
    const electronA = a.images[1] as FakeImage;
    const electronB = b.images[1] as FakeImage;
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
    const { x, y } = images[1] as FakeImage;
    h.syncOrbit(333);
    expect(images[1]?.x).toBe(x);
    expect(images[1]?.y).toBe(y);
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

  it('heavy adds a second core dot that follows the first; round-1 look has it hidden', () => {
    const { h, images, tweens, run } = setup();
    const extra = images[2] as FakeImage;
    expect(extra.visible).toBe(false);
    h.setHeavy(true);
    expect(extra.visible).toBe(true);
    h.launch(() => {});
    run(tweens[0] as FakeTween, 0.5);
    expect(extra.x).toBeGreaterThan(h.position.x);
    expect(extra.y).toBe(h.position.y);
    h.setHidden(true);
    expect(extra.visible).toBe(false);
    h.setHidden(false);
    expect(extra.visible).toBe(true);
    h.setHeavy(false);
    expect(extra.visible).toBe(false);
  });

  it('the second core dot is tinted grey like a neutron, not left proton red', () => {
    const { images } = setup();
    expect((images[2] as FakeImage).tint).toBe(NEUTRON_TINT);
    // FILL paints solid grey; the default multiply mode would leave the red ball red.
    expect((images[2] as FakeImage).tintMode).toBe(1);
    expect((images[0] as FakeImage).tintMode).toBe(0);
    expect((images[0] as FakeImage).tint).toBeNull();
    expect(NEUTRON_TINT).not.toBe(0xff0000);
  });

  it('destroy destroys the second core dot', () => {
    const { h, images } = setup();
    h.destroy();
    expect((images[2] as FakeImage).destroyed).toBe(true);
  });

  it('setHidden hides both balls and freezes the orbit', () => {
    const { h, images } = setup();
    h.setHidden(true);
    expect(images.every((i) => !i.visible)).toBe(true);
    const { x } = images[1] as FakeImage;
    h.syncOrbit(123);
    expect(images[1]?.x).toBe(x);
  });
});
