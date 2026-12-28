import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit } from '../../../story/types';
import { platformAt, PLAYER_WIDTH, type PlayerState } from '../../../core/platformer';
import { levelFor } from '../../../core/platformerLevels';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());
vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));

const { winSparkle } = await import('../winSparkle');

const { createSceneHarness } = await import('../testing/sceneHarness');
const { PlatformerGame } = await import('./PlatformerGame');
const { MISSION_CLEAR, MISSION_TOP } = await import('../MiniGameScene');
const { createSoundCaption } = await import('../../ui/SoundCaption');
const { readScreen } = await import('../../ui/WinMoment');

function initFor(id: string, reducedMotion = true): MiniGameInit {
  return {
    chapterId: 'ch08-dinosaurs-to-mammals',
    spec: {
      id,
      family: 'platformer',
      mission: 'Get home',
      howToPlay: 'Arrows and Space',
      hint: 'Jump from the edge.',
    },
    difficulty: 'normal',
    reducedMotion,
    seed: 1,
  } as MiniGameInit;
}

/** The radius the hero is drawn at, over a body still PLAYER_WIDTH wide. */
const DRAWN_R = 18;

type H = ReturnType<typeof createSceneHarness<InstanceType<typeof PlatformerGame>>>;
let h: H;
afterEach(() => {
  // Shut down first: a scene left running would go on asking for the caption's place.
  h?.shutdown();
  h?.restore();
  vi.mocked(winSparkle).mockClear();
});

function start(id = 'ch08.game'): H {
  h?.shutdown();
  h = createSceneHarness(PlatformerGame, { init: initFor(id) });
  h.create();
  return h;
}
const player = (): PlayerState => (h.scene as unknown as { player: PlayerState }).player;
const kb = (): { emit(e: string): void; listenerCount(): number } =>
  h.scene.input.keyboard as unknown as { emit(e: string): void; listenerCount(): number };

/** Drops the player far below everything: the next step is a fall. */
function fall(): void {
  player().y = -5000;
  player().grounded = false;
  player().platform = -1;
  h.update(16);
}

/** A graphics fake whose destroy() throws if it runs twice, like a display list already torn down. */
function strictGraphics(): { gfx: unknown; destroy(): void; destroyed(): number } {
  let alive = true;
  let calls = 0;
  const target = (): unknown => proxy;
  const destroy = (): void => {
    calls++;
    if (!alive) throw new Error('gfx destroyed twice');
    alive = false;
  };
  const proxy: unknown = new Proxy(target, {
    get: (_t, key) =>
      key === 'then'
        ? undefined
        : key === 'scene'
          ? alive
            ? {}
            : undefined
          : key === 'destroy'
            ? destroy
            : target,
  });
  return { gfx: proxy, destroy, destroyed: () => calls };
}

/** Swaps in a graphics fake that remembers where the hero's body was last drawn. */
function watchHero(): () => { x: number; y: number } {
  let at = { x: NaN, y: NaN };
  const gfx: unknown = new Proxy(() => gfx, {
    get: (_t, key) =>
      key === 'then'
        ? undefined
        : (x: number, y: number, r: number) => {
            if (key === 'fillCircle' && r === DRAWN_R) at = { x, y };
            return gfx;
          },
  });
  (h.scene as unknown as { gfx: unknown }).gfx = gfx;
  return () => at;
}

/** A real win: the hero drops on to the goal ledge, wherever it is just now. */
function landOnGoal(): void {
  const { level } = h.scene as unknown as { level: ReturnType<typeof levelFor> };
  const goal = level.platforms[level.goal]!;
  const at = platformAt(goal, player().time);
  Object.assign(player(), { x: at.x + goal.width / 2, y: at.y + 0.1, vy: -10, grounded: false });
  h.update(16);
  expect(h.results[0]).toMatchObject({ outcome: 'won' });
}

describe('PlatformerGame', () => {
  it('moves with the arrow keys, over time', () => {
    start();
    h.update(16); // settle onto the first ledge
    const x0 = player().x;
    kb().emit('keydown-RIGHT');
    h.update(16);
    h.update(16);
    kb().emit('keyup-RIGHT');
    expect(player().x).toBeGreaterThan(x0);
  });

  it('wins when the goal platform is reached, once', () => {
    start();
    const goalIdx = 5;
    const lvl = (
      h.scene as unknown as { level: { platforms: { x: number; y: number; width: number }[] } }
    ).level;
    const goal = lvl.platforms[goalIdx]!;
    player().x = goal.x + goal.width / 2;
    player().y = goal.y + 0.1;
    player().vy = -10;
    player().grounded = false;
    h.update(16);
    expect(h.results).toHaveLength(1);
    expect(h.results[0]).toMatchObject({ outcome: 'won', failedAttempts: 0 });
    expect(winSparkle).toHaveBeenCalledTimes(1);
    h.update(16);
    expect(h.results).toHaveLength(1);
  });

  it('respawns on a fall, counts a miss every second fall, and shows Skip from the fourth', () => {
    start();
    h.update(16);
    const ledge = { ...player().respawn };
    fall();
    expect(player().x).toBe(ledge.x);
    expect(player().y).toBe(ledge.y);
    expect(h.panelButton('Try again')).toBeUndefined();
    fall();
    expect(h.panelButton('Try again')?.hidden).toBe(false);
    expect(h.panelButton('Skip for now')?.hidden).toBe(true);
    h.click(h.panelButton('Try again'));
    fall();
    fall();
    expect(h.panelButton('Skip for now')?.hidden).toBe(false);
    expect(h.results).toHaveLength(0); // no lost state, nothing reported
    h.click(h.panelButton('Skip for now'));
    expect(h.results[0]).toMatchObject({ outcome: 'skipped', failedAttempts: 2 });
  });

  it('freezes while the panel is up and resumes on Retry', () => {
    start();
    h.update(16);
    fall();
    fall();
    const t = player().time;
    h.update(16);
    expect(player().time).toBe(t);
    h.click(h.panelButton('Try again'));
    h.update(16);
    expect(player().time).toBeGreaterThan(t);
  });

  it('builds the ch03 level too, and has 44px touch buttons', () => {
    start('ch03.game');
    h.update(16);
    expect(player().y).toBe(0);
    const buttons = ['Move left', 'Move right', 'Jump'];
    // Touch buttons exist as DOM and drive the game.
    const all = (
      document.body as unknown as {
        all(): {
          tag: string;
          attrs: Record<string, string>;
          style: Record<string, string>;
          listeners: Record<string, (() => void)[]>;
        }[];
      }
    ).all();
    for (const name of buttons) {
      const b = all.find((n) => n.attrs['aria-label'] === name);
      expect(b?.tag).toBe('button');
    }
    const right = all.find((n) => n.attrs['aria-label'] === 'Move right')!;
    expect(right.listeners.pointerdown).toHaveLength(1);
  });

  // The buttons are 72px whatever the text size, so the arrow font has to stop growing.
  it.each([
    ['1280x720, normal text', 16, 1, 28],
    ['1920x1080, normal text', 16, 1.5, 42],
    ['1280x720, largest text', 32, 1, 56],
    ['1920x1080, largest text', 32, 1.5, 56],
    ['3840x2160, largest text', 32, 3, 56],
  ])('keeps the arrows inside their buttons at %s', (_what, rem, scale, px) => {
    start('ch03.game');
    const all = (
      document.body as unknown as {
        all(): { attrs: Record<string, string>; style: Record<string, string> }[];
      }
    ).all();
    for (const name of ['Move left', 'Move right', 'Jump']) {
      const css = all.find((n) => n.attrs['aria-label'] === name)!.style.cssText!;
      const size = /font:(.+?) sans-serif;/.exec(css)![1]!;
      const grown = parseFloat(/calc\(([\d.]+)rem/.exec(size)![1]!) * rem * scale;
      const cap = /^min\(.*, ([\d.]+)px\)$/.exec(size)?.[1];
      expect(Math.min(grown, Number(cap ?? Infinity))).toBe(px);
    }
  });

  it('names each button key in aria-keyshortcuts, and keeps them after a restart', () => {
    const want: Record<string, string> = {
      'Move left': 'ArrowLeft A',
      'Move right': 'ArrowRight D',
      Jump: 'Space ArrowUp W',
    };
    for (let run = 0; run < 2; run++) {
      start();
      h.update(16);
      const all = (
        document.body as unknown as { all(): { attrs: Record<string, string> }[] }
      ).all();
      for (const [name, keys] of Object.entries(want)) {
        const b = all.find((n) => n.attrs['aria-label'] === name);
        expect(b?.attrs['aria-keyshortcuts']).toBe(keys);
      }
      h.shutdown();
      h.restore();
    }
  });

  it('marks the goal with a flag shape and names it in the DOM', () => {
    const calls: string[] = [];
    const rec: unknown = new Proxy(() => rec, {
      get: (_t, k) =>
        k === 'then' ? undefined : (...a: unknown[]) => (calls.push(String(k)), rec, a, rec),
    });
    h = createSceneHarness(PlatformerGame, { init: initFor('ch08.game') });
    (h.scene as unknown as { add: { graphics: () => unknown } }).add.graphics = () => rec;
    h.create();
    h.update(16);
    expect(calls).toContain('fillTriangle');
    const all = (
      document.body as unknown as {
        all(): { attrs: Record<string, string>; textContent: string }[];
      }
    ).all();
    const note = all.find((n) => 'data-platformer-goal' in n.attrs);
    expect(note?.textContent).toMatch(/flag/);
  });

  it('stops and restarts the moving windows live when reduced motion changes', () => {
    h = createSceneHarness(PlatformerGame, { init: initFor('ch03.game', false) });
    h.create();
    type L = { level: { platforms: { move?: unknown }[] } };
    const moving = (): number =>
      (h.scene as unknown as L).level.platforms.filter((p) => p.move).length;
    const hook = h.scene as unknown as { onReducedMotionChange(on: boolean): void };
    expect(moving()).toBeGreaterThan(0);
    hook.onReducedMotionChange(true);
    expect(moving()).toBe(0);
    hook.onReducedMotionChange(false);
    expect(moving()).toBeGreaterThan(0);
  });

  it('starts its top message below the mission line', () => {
    start();
    const all = (
      document.body as unknown as {
        all(): { attrs: Record<string, string>; style: Record<string, string> }[];
      }
    ).all();
    const ui = all.find((n) => 'data-platformer-ui' in n.attrs)!;
    expect(ui.style.cssText).toContain(`padding-top:${MISSION_CLEAR}`);
    expect(MISSION_CLEAR).toBe('calc(8rem * var(--ui-scale,1))');
  });

  it('shuts down clean and restarts twice', () => {
    for (let run = 0; run < 3; run++) {
      start();
      h.update(16);
      fall();
      fall();
      h.shutdown();
      expect(h.liveDomNodes()).toBe(0);
      expect(h.windowListeners()).toBe(0);
      expect(kb().listenerCount()).toBe(0);
      expect(h.sceneListeners()).toBe(0);
      h.restore();
    }
  });
  it('does not destroy graphics twice when shutdown follows an external destroy, then DESTROY', () => {
    h = createSceneHarness(PlatformerGame, { init: initFor('ch08.game') });
    // The pictures are painted on Graphics of their own; the ledges' one is made last.
    let fake = strictGraphics();
    (h.scene as unknown as { add: { graphics: () => unknown } }).add.graphics = () =>
      (fake = strictGraphics()).gfx;
    h.create();
    expect((h.scene as unknown as { gfx: unknown }).gfx).toBe(fake.gfx);
    fake.destroy();
    expect(() => h!.shutdown()).not.toThrow();
    expect(() =>
      (h!.scene as unknown as { events: { emit(e: string): void } }).events.emit('destroy'),
    ).not.toThrow();
    expect(fake.destroyed()).toBe(1);
  });
});

describe('PlatformerGame Try it easier', () => {
  it('swaps in the gentle level and restarts on its first ledge', () => {
    start();
    const lvl = (): { platforms: { x: number }[]; start: { x: number } } =>
      (h.scene as unknown as { level: { platforms: { x: number }[]; start: { x: number } } }).level;
    const before = JSON.stringify(lvl().platforms);
    fall();
    fall();
    h.click(h.panelButton('Try it easier'));
    expect(JSON.stringify(lvl().platforms)).not.toBe(before);
    expect(player().x).toBe(lvl().start.x);
    expect((h.scene as unknown as { falls: number }).falls).toBe(0);
  });
});

describe('PlatformerGame colour-only cues (docs/ACCESSIBILITY.md Gap 4)', () => {
  function recorder(): { gfx: unknown; calls: { m: string; a: unknown[] }[] } {
    const calls: { m: string; a: unknown[] }[] = [];
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              calls.push({ m: String(m), a });
              return proxy;
            },
    });
    return { gfx: proxy, calls };
  }

  it('marks the teal goal ledge with a flag and says so in text', () => {
    start();
    const rec = recorder();
    (h.scene as unknown as { gfx: unknown }).gfx = rec.gfx;
    h.update(16);
    expect(rec.calls.filter((c) => c.m === 'fillTriangle')).toHaveLength(1);
    const doc = (
      globalThis as unknown as {
        document: { body: { all(): { attrs: Record<string, string>; textContent: string }[] } };
      }
    ).document;
    const note = doc.body.all().find((n) => n.attrs['data-platformer-goal'] !== undefined);
    expect(note?.textContent).toBe("Molly's home is marked with a flag.");
    h.shutdown();
  });

  it('keeps the up-level goal note on ch03', () => {
    start('ch03.game');
    const doc = (
      globalThis as unknown as {
        document: { body: { all(): { attrs: Record<string, string>; textContent: string }[] } };
      }
    ).document;
    const note = doc.body.all().find((n) => n.attrs['data-platformer-goal'] !== undefined);
    expect(note?.textContent).toBe('The goal is the last platform, marked with a flag.');
    h.shutdown();
  });

  it.each([
    ['ch03.game', 'You reached the top ledge!'],
    ['ch08.game', 'Home at last. Well done!'],
  ])('says the right win line on %s', (id, line) => {
    start(id);
    const lvl = (
      h.scene as unknown as {
        level: { goal: number; platforms: { x: number; y: number; width: number }[] };
      }
    ).level;
    const goal = lvl.platforms[lvl.goal]!;
    player().x = goal.x + goal.width / 2;
    player().y = goal.y + 0.1;
    player().vy = -10;
    player().grounded = false;
    h.update(16);
    const msg = (h.scene as unknown as { msg: { textContent: string } }).msg;
    expect(msg.textContent).toBe(line);
    h.shutdown();
  });

  it('says a fall in the polite live region, not by colour', () => {
    start();
    const msg = (
      h.scene as unknown as { msg: { textContent: string; attrs: Record<string, string> } }
    ).msg;
    expect(msg.attrs['aria-live']).toBe('polite');
    fall();
    expect(msg.textContent).toBe('Oops! Back to the last ledge. Have another go.');
    h.shutdown();
  });
});

describe('PlatformerGame energy stages (ch03)', () => {
  const stageText = (): string | undefined =>
    (
      document.body as unknown as {
        all(): { attrs: Record<string, string>; textContent: string }[];
      }
    )
      .all()
      .find((n) => 'data-platformer-stage' in n.attrs)?.textContent;
  const land = (idx: number): void => {
    const lvl = (
      h.scene as unknown as { level: { platforms: { x: number; y: number; width: number }[] } }
    ).level;
    const p = lvl.platforms[idx]!;
    player().x = p.x + p.width / 2;
    player().y = p.y + 0.1;
    player().vy = -10;
    player().grounded = false;
    h.update(16);
  };

  it('starts as a gamma ray, advances with the climb, one live line per change', () => {
    start('ch03.game');
    const msg = (h.scene as unknown as { msg: { textContent: string } }).msg;
    expect(stageText()).toBe('Garry is now: Gamma ray');
    land(1);
    expect(stageText()).toBe('Garry is now: Gamma ray');
    land(2);
    expect(stageText()).toBe('Garry is now: X-ray');
    expect(msg.textContent).toBe('Garry has lost some energy. He is now an X-ray.');
    msg.textContent = 'quiet';
    land(2);
    expect(msg.textContent).toBe('quiet');
    land(4);
    expect(stageText()).toBe('Garry is now: Ultraviolet');
    expect(msg.textContent).toBe('Garry has lost some energy. He is now ultraviolet light.');
    land(6);
    expect(stageText()).toBe('Garry is now: Green light'); // the win line replaces the live line
    h.shutdown();
  });

  it('shows no stage on ch08', () => {
    start('ch08.game');
    expect(stageText()).toBe('');
    h.shutdown();
  });
});

describe('PlatformerGame ledge progress', () => {
  const ledgeText = (): string | undefined =>
    (
      document.body as unknown as {
        all(): { attrs: Record<string, string>; textContent: string }[];
      }
    )
      .all()
      .find((n) => 'data-platformer-ledge' in n.attrs)?.textContent;
  const land = (idx: number): void => {
    const lvl = (
      h.scene as unknown as { level: { platforms: { x: number; y: number; width: number }[] } }
    ).level;
    const p = lvl.platforms[idx]!;
    player().x = p.x + p.width / 2;
    player().y = p.y + 0.1;
    player().vy = -10;
    player().grounded = false;
    h.update(16);
  };

  for (const [id, word] of [
    ['ch03.game', 'Ledge'],
    ['ch08.game', 'Stop'],
  ] as const) {
    it(`reads ${word} N of total on ${id}, only on a higher landing`, () => {
      start(id);
      const n = (h.scene as unknown as { level: { platforms: unknown[] } }).level.platforms.length;
      expect(ledgeText()).toBe(`${word} 1 of ${n}`);
      land(2);
      expect(ledgeText()).toBe(`${word} 3 of ${n}`);
      land(1);
      expect(ledgeText()).toBe(`${word} 3 of ${n}`);
      fall();
      expect(ledgeText()).toBe(`${word} 3 of ${n}`);
      h.shutdown();
    });
  }

  it('adds no second aria-live region', () => {
    start('ch03.game');
    const live = (document.body as unknown as { all(): { attrs: Record<string, string> }[] })
      .all()
      .filter((n) => 'aria-live' in n.attrs);
    expect(live).toHaveLength(1);
    h.shutdown();
  });
});

describe('PlatformerGame high contrast', () => {
  type Call = { m: string; a: unknown[] };
  function frame(hc: boolean): Call[] {
    const calls: Call[] = [];
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              calls.push({ m: String(m), a });
              return proxy;
            },
    });
    h = createSceneHarness(PlatformerGame, { init: initFor('ch08.game') });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    h.create();
    (h.scene as unknown as { gfx: unknown }).gfx = proxy;
    h.update(1);
    h.shutdown();
    return calls;
  }
  /** Fill colours in force for the platform slabs: every fill exactly 14 high. */
  function platformFills(calls: Call[]): number[] {
    const out: number[] = [];
    let fill = -1;
    for (const c of calls) {
      if (c.m === 'fillStyle') fill = c.a[0] as number;
      if ((c.m === 'fillRect' || c.m === 'fillRoundedRect') && c.a[3] === 14) out.push(fill);
    }
    return out;
  }

  it('draws platforms white on black with a 3 px outline', () => {
    const calls = frame(true);
    const fills = platformFills(calls);
    expect(fills).toContain(0xffffff);
    expect(fills).not.toContain(0x8a8aff);
    const lines = calls.filter((c) => c.m === 'lineStyle').map((c) => c.a as number[]);
    expect(lines.length).toBeGreaterThan(0);
    for (const [w, , alpha] of lines) {
      expect(w).toBeGreaterThanOrEqual(3);
      expect(alpha).toBe(1);
    }
    expect(calls.some((c) => c.m === 'strokeRect')).toBe(true);
  });

  it('keeps the normal look without the attribute', () => {
    const calls = frame(false);
    expect(platformFills(calls)).toContain(0xecca8e);
    expect(platformFills(calls)).not.toContain(0xffffff);
    expect(calls.some((c) => c.m === 'strokeRect')).toBe(false);
  });
});

describe('PlatformerGame cast glyph hero', () => {
  type Call = { m: string; a: unknown[] };
  function frame(id: string): Call[] {
    const calls: Call[] = [];
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              calls.push({ m: String(m), a });
              return proxy;
            },
    });
    start(id);
    (h.scene as unknown as { gfx: unknown }).gfx = proxy;
    h.update(1);
    h.shutdown();
    return calls;
  }
  /** Fill colours in force for each fillCircle. */
  function circleFills(calls: Call[]): number[] {
    const out: number[] = [];
    let fill = -1;
    for (const c of calls) {
      if (c.m === 'fillStyle') fill = c.a[0] as number;
      if (c.m === 'fillCircle') out.push(fill);
    }
    return out;
  }

  it.each([
    ['ch03.game', 0x8a4dff],
    ['ch08.game', 0x9c6b3c],
  ])('draws the %s player as an orb in the cast colour, not a box', (id, body) => {
    const calls = frame(id);
    expect(circleFills(calls)).toContain(body);
    // The old player box was 36 px tall; platforms are 14, flag 46 to 88, background 720.
    expect(calls.some((c) => c.m === 'fillRect' && c.a[3] === 36)).toBe(false);
  });

  it('gives Molly an acorn and Garry none', () => {
    const acorn = 0xc08a3e;
    expect(circleFills(frame('ch08.game'))).toContain(acorn);
    expect(circleFills(frame('ch03.game'))).not.toContain(acorn);
  });

  it('draws Garry half as big again as the 24 px body, and gives him no blush', () => {
    const calls = frame('ch03.game');
    const radii = calls.filter((c) => c.m === 'fillCircle').map((c) => c.a[2] as number);
    expect(PLAYER_WIDTH).toBe(24);
    expect(radii).toContain(DRAWN_R);
    // Nothing larger than the rim, which reaches 3.5 px past the orb.
    expect(Math.max(...radii)).toBe(DRAWN_R + 3.5);
    expect(calls.some((c) => c.m === 'fillStyle' && c.a[0] === 0xff8fa3)).toBe(false);
  });

  it('outlines the hero with a circle, not a box, in high contrast', () => {
    const calls: Call[] = [];
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              calls.push({ m: String(m), a });
              return proxy;
            },
    });
    h = createSceneHarness(PlatformerGame, { init: initFor('ch03.game') });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' ? 'true' : null),
    };
    h.create();
    (h.scene as unknown as { gfx: unknown }).gfx = proxy;
    h.update(1);
    h.shutdown();
    const ring = calls.find((c) => c.m === 'strokeCircle');
    expect(ring).toBeDefined();
    expect(ring!.a[2]).toBe(DRAWN_R + 3);
    expect(calls.some((c) => c.m === 'strokeRect' && c.a[2] === 24 && c.a[3] === 36)).toBe(false);
  });
});

describe('PlatformerGame buttons from the keyboard and screen readers', () => {
  interface Btn {
    attrs: Record<string, string>;
    listeners: Record<string, ((e?: unknown) => void)[]>;
    focus(): void;
  }
  type Inner = {
    jumpQueued: boolean;
    held: { left: boolean; right: boolean };
    events: { emit(e: string): void };
  };
  const inner = (): Inner => h.scene as unknown as Inner;
  const btn = (name: string): Btn =>
    (document.body as unknown as { all(): Btn[] })
      .all()
      .find((n) => n.attrs['aria-label'] === name)!;
  const focused = (): unknown => (document as unknown as { activeElement: unknown }).activeElement;
  /** Runs a button's listeners for one event; says whether it was preventDefault()ed. */
  function send(name: string, type: string, props: Record<string, unknown> = {}): boolean {
    let prevented = false;
    const e = { repeat: false, ...props, preventDefault: () => (prevented = true) };
    for (const fn of btn(name).listeners[type] ?? []) fn(e);
    return prevented;
  }
  /** A scene settled on its first ledge. */
  function settled(): void {
    start();
    h.update(16);
    expect(player().grounded).toBe(true);
  }
  /** Where the player is after a few frames. */
  function walk(frames = 3): number {
    for (let i = 0; i < frames; i++) h.update(16);
    return player().x;
  }

  it.each([
    ['Move left', 'Enter', -1],
    ['Move left', ' ', -1],
    ['Move right', 'Enter', 1],
    ['Move right', ' ', 1],
  ])('%s moves while %j is held, and keyup stops it', (name, key, sign) => {
    settled();
    const x0 = player().x;
    btn(name).focus();
    expect(send(name, 'keydown', { key })).toBe(true);
    send(name, 'keydown', { key, repeat: true });
    const x1 = walk();
    expect((x1 - x0) * sign).toBeGreaterThan(0);
    expect(send(name, 'keyup', { key })).toBe(true); // no native click after it
    expect(walk()).toBe(x1);
    expect(player().grounded).toBe(true); // Space did not also jump
  });

  it('leaves other keys on a button alone', () => {
    settled();
    const x0 = player().x;
    expect(send('Move right', 'keydown', { key: 'Tab' })).toBe(false);
    expect(send('Jump', 'keydown', { key: 'Tab' })).toBe(false);
    expect(walk()).toBe(x0);
    expect(player().grounded).toBe(true);
  });

  it('jumps once on a bare click on Jump', () => {
    settled();
    send('Jump', 'click', { detail: 0 });
    h.update(16);
    expect(player().vy).toBeGreaterThan(0);
    expect(inner().jumpQueued).toBe(false);
  });

  it('queues one jump for a pointer press, not a second on its click', () => {
    settled();
    send('Jump', 'pointerdown');
    expect(inner().jumpQueued).toBe(true);
    h.update(16);
    send('Jump', 'pointerup');
    send('Jump', 'click', { detail: 1 });
    expect(inner().jumpQueued).toBe(false);
  });

  it('starts with Jump focused, so Space still jumps, and queues it once', () => {
    settled();
    expect(focused()).toBe(btn('Jump'));
    expect(send('Jump', 'keydown', { key: ' ' })).toBe(true);
    h.update(16);
    expect(player().vy).toBeGreaterThan(0);
    expect(send('Jump', 'keyup', { key: ' ' })).toBe(true); // no native click: no second jump
    expect(inner().jumpQueued).toBe(false);
  });

  it('jumps on Enter on Jump, once however long it is held', () => {
    settled();
    expect(send('Jump', 'keydown', { key: 'Enter' })).toBe(true);
    h.update(16);
    expect(player().vy).toBeGreaterThan(0);
    send('Jump', 'keydown', { key: 'Enter', repeat: true });
    expect(inner().jumpQueued).toBe(false);
  });

  it('focuses Jump again after Try again', () => {
    settled();
    fall();
    fall();
    h.click(h.panelButton('Try again'));
    expect(focused()).toBe(btn('Jump'));
  });

  it.each(['Hint', 'Move left', 'Move right'])('does not jump on Space with %s focused', (name) => {
    settled();
    const b = name === 'Hint' ? h.panelButton(name)! : btn(name);
    (b as unknown as { focus(): void }).focus();
    h.press(' ');
    h.update(16);
    expect(player().grounded).toBe(true);
  });

  it.each([' ', 'ArrowUp', 'w'])('jumps on %j with nothing focused', (key) => {
    settled();
    h.blur();
    h.press(key);
    h.update(16);
    expect(player().vy).toBeGreaterThan(0);
  });

  it.each(['ArrowUp', 'w'])('still jumps on %j with Hint focused', (key) => {
    settled();
    (h.panelButton('Hint') as unknown as { focus(): void }).focus();
    h.press(key);
    h.update(16);
    expect(player().vy).toBeGreaterThan(0);
  });

  it.each(['Move left', 'Move right', 'Jump'])('takes no focus on a mouse press on %s', (name) => {
    settled();
    expect(send(name, 'mousedown')).toBe(true);
  });

  it.each([
    ['Move left', -1],
    ['Move right', 1],
  ])('walks while the pointer holds %s, and letting go stops', (name, sign) => {
    settled();
    const x0 = player().x;
    send(name, 'pointerdown');
    send(name, 'mousedown');
    const x1 = walk();
    expect((x1 - x0) * sign).toBeGreaterThan(0);
    send(name, 'pointerup');
    expect(walk()).toBe(x1);
  });

  it.each([
    ['Move left', -1],
    ['Move right', 1],
  ])('takes a short timed step on a bare click on %s', (name, sign) => {
    settled();
    const x0 = player().x;
    send(name, 'click', { detail: 0 });
    expect(h.timers.filter((t) => !t.removed)).toHaveLength(1);
    const x1 = walk();
    expect((x1 - x0) * sign).toBeGreaterThan(0);
    h.fireAllTimers(); // the step ends
    expect(walk()).toBe(x1);
  });

  it('gives no step for the click of a pointer press', () => {
    settled();
    send('Move right', 'pointerdown');
    send('Move right', 'pointerup');
    send('Move right', 'click', { detail: 1 });
    const x0 = player().x;
    expect(walk()).toBe(x0);
    expect(h.timers).toHaveLength(0);
  });

  it('keeps one step timer when clicked twice', () => {
    settled();
    send('Move right', 'click', { detail: 0 });
    send('Move left', 'click', { detail: 0 });
    expect(h.timers.filter((t) => !t.removed)).toHaveLength(1);
    const x0 = player().x;
    expect(walk()).toBeLessThan(x0);
  });

  it.each([
    ['button blur', (): void => void send('Move right', 'blur')],
    ['scene pause', (): void => inner().events.emit('pause')],
    ['shutdown', (): void => h.shutdown()],
  ])('releases a held direction and a step on %s', (_what, release) => {
    settled();
    send('Move right', 'keydown', { key: 'Enter' });
    send('Move right', 'click', { detail: 0 });
    release();
    expect(inner().held).toEqual({ left: false, right: false });
    expect(h.timers.filter((t) => !t.removed)).toHaveLength(0);
    if (_what !== 'shutdown') {
      const x0 = player().x;
      expect(walk()).toBe(x0);
    }
  });

  it('drops a pending step on Try again', () => {
    settled();
    fall();
    fall();
    send('Move right', 'click', { detail: 0 });
    h.click(h.panelButton('Try again'));
    expect(h.timers.filter((t) => !t.removed)).toHaveLength(0);
    h.update(16);
    const x0 = player().x;
    expect(walk()).toBe(x0);
  });
});

describe('PlatformerGame progress notes', () => {
  type Ledges = { goal: number; platforms: { x: number; y: number; width: number }[] };
  const level = (): Ledges => (h.scene as unknown as { level: Ledges }).level;
  const notes = (): string[] => h.cues.filter((c) => c.startsWith('progress-note-'));
  const above = (idx: number): void => {
    const p = level().platforms[idx]!;
    player().x = p.x + p.width / 2;
    player().y = p.y + 0.1;
    player().vy = -10;
    player().grounded = false;
  };
  const land = (idx: number): void => {
    above(idx);
    h.update(16);
  };
  const stand = (): void => {
    for (let i = 0; i < 5; i++) h.update(16);
  };

  it.each(['ch03.game', 'ch08.game'])(
    'plays one rising note per new best ledge on %s, none for old ledges or standing still',
    (id) => {
      start(id);
      stand();
      expect(notes()).toEqual([]);
      land(1);
      stand();
      expect(notes()).toEqual(['progress-note-0']);
      land(3);
      stand();
      expect(notes()).toEqual(['progress-note-0', 'progress-note-2']);
      land(1);
      land(3);
      stand();
      expect(notes()).toEqual(['progress-note-0', 'progress-note-2']);
    },
  );

  it('plays no note on the winning step or afterwards', () => {
    start();
    stand();
    land(1);
    land(level().goal);
    expect(h.results).toHaveLength(1);
    land(2);
    stand();
    expect(notes()).toEqual(['progress-note-0']);
    expect(h.cues).toContain('success');
  });

  it('plays no note on a miss or after a skip', () => {
    start();
    stand();
    land(1);
    for (let miss = 0; miss < 2; miss++) {
      fall();
      fall();
      if (miss === 0) h.click(h.panelButton('Try again'));
      stand();
    }
    h.click(h.panelButton('Skip for now'));
    land(3);
    expect(notes()).toEqual(['progress-note-0']);
  });

  /** Jump pressed just before touchdown: it fires on the landing frame. */
  const bounce = (idx: number): void => {
    above(idx);
    player().coyote = 0; // so the press waits for the touchdown, then bounces off
    kb().emit('keydown-UP');
    h.update(16);
    expect(player().respawn.platform).toBe(idx);
    expect(player().grounded).toBe(false);
    expect(player().vy).toBeGreaterThan(0);
  };
  const domText = (attr: string): string | undefined =>
    (
      document.body as unknown as {
        all(): { attrs: Record<string, string>; textContent: string }[];
      }
    )
      .all()
      .find((n) => attr in n.attrs)?.textContent;

  it.each([
    ['ch03.game', 'Ledge'],
    ['ch08.game', 'Stop'],
  ])('counts a ledge bounced straight off on %s, once', (id, word) => {
    start(id);
    stand();
    const n = level().platforms.length;
    bounce(1);
    expect(domText('data-platformer-ledge')).toBe(`${word} 2 of ${n}`);
    expect(notes()).toEqual(['progress-note-0']);
    land(1);
    stand();
    bounce(1);
    expect(notes()).toEqual(['progress-note-0']);
  });

  it('moves the energy stage on a bounce', () => {
    start('ch03.game');
    stand();
    bounce(2);
    expect(domText('data-platformer-stage')).toBe('Garry is now: X-ray');
  });

  it.each([
    ['ch03.game', 'You reached the top ledge!'],
    ['ch08.game', 'Home at last. Well done!'],
  ])('wins on a bounce off the goal on %s, with no progress note', (id, line) => {
    start(id);
    stand();
    bounce(level().goal);
    expect(h.results).toHaveLength(1);
    expect(h.results[0]).toMatchObject({ outcome: 'won' });
    expect(winSparkle).toHaveBeenCalledTimes(1);
    expect((h.scene as unknown as { msg: { textContent: string } }).msg.textContent).toBe(line);
    expect(notes()).toEqual([]);
  });

  it('plays no second note when a fall returns to a ledge that was bounced off', () => {
    start();
    stand();
    bounce(1);
    fall();
    stand();
    expect((h.scene as unknown as { bestLedge: number }).bestLedge).toBe(1);
    expect(notes()).toEqual(['progress-note-0']);
    land(2);
    expect(notes()).toEqual(['progress-note-0', 'progress-note-1']);
  });
});

describe('PlatformerGame win sparkle', () => {
  it.each([
    ['ch03.game', false],
    ['ch03.game', true],
    ['ch08.game', false],
    ['ch08.game', true],
  ])('bursts where the hero is drawn on %s (reduced motion %s)', (id, reducedMotion) => {
    h = createSceneHarness(PlatformerGame, { init: initFor(id, reducedMotion) });
    h.create();
    const drawn = watchHero();
    landOnGoal();
    // The view has scrolled, so the place in the level is not the place on screen.
    if (id === 'ch03.game') expect(player().y).toBeGreaterThan(260);
    else expect(player().x).toBeGreaterThan(1280);
    const hero = drawn();
    expect(winSparkle).toHaveBeenCalledWith(h.scene, hero.x, hero.y, reducedMotion);
    expect(hero.x).toBeGreaterThan(0);
    expect(hero.x).toBeLessThan(1280);
    expect(hero.y).toBeGreaterThan(0);
    expect(hero.y).toBeLessThan(720);
  });
});

describe('PlatformerGame names its flag and hero for the win line', () => {
  interface Art {
    left: number;
    top: number;
    right: number;
    bottom: number;
  }
  /** What the win line would be told to keep off, on a page whose corner is the window's. */
  function named(): Art[] {
    const node = {
      ownerDocument: {
        body: {},
        defaultView: {},
        createTreeWalker: () => ({ nextNode: () => null }),
        createRange: () => ({}),
        querySelectorAll: () => [],
      },
      parentElement: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) },
    };
    return readScreen(node)!.art ?? [];
  }
  /** Puts the picture half size at (10, 20) in the window. */
  function halfSize(): void {
    const all = (
      document.body as unknown as {
        all(): { attrs: Record<string, string>; getBoundingClientRect(): object }[];
      }
    ).all();
    all.find((n) => 'data-platformer-ui' in n.attrs)!.getBoundingClientRect = () => ({
      left: 10,
      top: 20,
      width: 640,
      height: 360,
    });
  }
  /** Records the last flag and hero body drawn, in picture px. */
  function watchArt(): () => { pole: number[]; cloth: number[]; body: number[] } {
    const drawn = { pole: [NaN], cloth: [NaN], body: [NaN] };
    const gfx: unknown = new Proxy(() => gfx, {
      get: (_t, key) =>
        key === 'then'
          ? undefined
          : (...a: number[]) => {
              if (key === 'fillRect' && a[2] === 4) drawn.pole = a;
              if (key === 'fillTriangle') drawn.cloth = a;
              if (key === 'fillCircle' && a[2] === DRAWN_R) drawn.body = a;
              return gfx;
            },
    });
    (h.scene as unknown as { gfx: unknown }).gfx = gfx;
    return () => drawn;
  }
  const onScreen = (x: number, y: number): [number, number] => [10 + x / 2, 20 + y / 2];
  const holds = (box: Art, [x, y]: [number, number]): boolean =>
    x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;

  it.each(['ch03.game', 'ch08.game'])('round what %s draws, where it is on the page', (id) => {
    start(id);
    halfSize();
    const art = watchArt();
    landOnGoal();
    const [flag, hero] = named();
    const { pole, cloth, body } = art();
    // The pole's top left and foot, and the tip of the cloth.
    expect(holds(flag!, onScreen(pole[0]!, pole[1]!))).toBe(true);
    expect(holds(flag!, onScreen(pole[0]! + pole[2]!, pole[1]! + pole[3]!))).toBe(true);
    expect(holds(flag!, onScreen(cloth[2]!, cloth[3]!))).toBe(true);
    const [x, y, r] = body as [number, number, number];
    for (const [dx, dy] of [
      [-r, 0],
      [r, 0],
      [0, -r],
      [0, r],
    ] as const)
      expect(holds(hero!, onScreen(x + dx, y + dy))).toBe(true);
    // Snug: not so large that the line has nowhere to go. The hero's box is as wide as the high
    // contrast ring and its line: 45 picture px for Garry, 55 for Molly, halved on this page.
    expect(flag!.right - flag!.left).toBeLessThanOrEqual(20);
    expect(hero!.right - hero!.left).toBeCloseTo(id === 'ch03.game' ? 22.5 : 27.5);
  });

  it('asks only while it is on screen, across two restarts', () => {
    start('ch03.game');
    halfSize();
    expect(named()).toHaveLength(2);
    for (let restart = 0; restart < 2; restart += 1) {
      h.shutdown();
      expect(named()).toEqual([]);
      h.create();
      halfSize();
      expect(named()).toHaveLength(2);
    }
    // Restarted in place (init again with no shutdown), nothing is left asking.
    h.reinit();
    expect(named()).toEqual([]);
  });
});

describe('PlatformerGame closing the hint', () => {
  it.each(['Close', 'Escape'])('after %s, Space jumps and the hint stays closed', (how) => {
    start();
    h.update(16);
    h.click(h.panelButton('Hint'));
    if (how === 'Close') h.click(h.panelButton('Close'));
    else h.press('Escape');
    h.press(' ');
    h.update(16);
    expect(player().vy).toBeGreaterThan(0);
    expect(h.panelButton('Hint')?.attrs['aria-expanded']).toBe('false');
  });
});

describe('PlatformerGame while the hint is open', () => {
  const inner = (): {
    falls: number;
    jumpQueued: boolean;
    held: { left: boolean; right: boolean };
  } =>
    h.scene as unknown as {
      falls: number;
      jumpQueued: boolean;
      held: { left: boolean; right: boolean };
    };

  it.each(['Close', 'Escape', 'Hint'])('holds the climb until %s ends the hint', (how) => {
    start();
    h.update(16);
    // In mid air far below every ledge: one step would be a fall.
    player().y = -5000;
    player().grounded = false;
    player().platform = -1;
    inner().held.right = true;
    h.click(h.panelButton('Hint'));
    expect(inner().held.right).toBe(false);
    const before = JSON.stringify(player());
    for (let i = 0; i < 200; i += 1) h.update(50);
    expect(JSON.stringify(player())).toBe(before);
    expect(inner().falls).toBe(0);
    expect(h.cues).toEqual([]);

    if (how === 'Escape') h.press('Escape');
    else h.click(h.panelButton(how));
    h.update(16);
    expect(inner().falls).toBe(1);
  });

  it.each([
    ['Move left', '\u25c0'],
    ['Move right', '\u25b6'],
  ])('ignores a screen-reader click on %s, then and after closing', (_name, label) => {
    start();
    h.update(16);
    const x0 = player().x;
    h.click(h.panelButton('Hint'));
    h.click(h.panelButton(label));
    expect(h.timers.filter((t) => !t.removed)).toHaveLength(0);
    for (let i = 0; i < 3; i += 1) h.update(16);
    h.click(h.panelButton('Close'));
    for (let i = 0; i < 3; i += 1) h.update(16);
    expect(player().x).toBe(x0);
  });

  it('takes no jump while open and queues none for later', () => {
    start();
    h.update(16);
    // A jump pressed just before opening goes too.
    kb().emit('keydown-UP');
    h.click(h.panelButton('Hint'));
    expect(inner().jumpQueued).toBe(false);
    kb().emit('keydown-UP');
    kb().emit('keydown-W');
    h.blur();
    h.press(' ');
    const jump = h.panelButton('\u25b2');
    for (const fn of jump?.listeners.pointerdown ?? []) fn();
    h.click(jump);
    expect(inner().jumpQueued).toBe(false);

    h.click(h.panelButton('Close'));
    h.update(16);
    expect(player().vy).toBeLessThanOrEqual(0);
    kb().emit('keydown-UP');
    h.update(16);
    expect(player().vy).toBeGreaterThan(0);
  });
});

describe('PlatformerGame at large text', () => {
  interface Node {
    attrs: Record<string, string>;
    style: Record<string, string>;
    textContent: string;
    children: Node[];
    all(): Node[];
    getBoundingClientRect(): object;
    scrollHeight?: number;
    clientHeight?: number;
    scrollTop?: number;
    offsetTop?: number;
    offsetHeight?: number;
    tabIndex?: number;
  }
  const rect = (left: number, top: number, right: number, bottom: number) => (): object => ({
    left,
    top,
    right,
    bottom,
    width: right - left,
    height: bottom - top,
  });
  let resized: () => void = () => {};
  let disconnected = 0;
  let watched: unknown[] = [];
  afterEach(() => vi.unstubAllGlobals());

  /** A 1280x720 game at a text size, with the Privacy link where the browser puts it. */
  function open(
    textSize: string,
    id = 'ch03.game',
    difficulty: 'normal' | 'gentle' = 'normal',
    still = true,
  ): { size(next: string): void } {
    h?.shutdown();
    h?.restore();
    disconnected = 0;
    watched = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(fn: () => void) {
          resized = fn;
        }
        observe(node: unknown): void {
          watched.push(node);
        }
        disconnect(): void {
          disconnected += 1;
        }
      },
    );
    const init = initFor(id, still);
    h = createSceneHarness(PlatformerGame, {
      init: { ...init, spec: { ...init.spec, intro: 'Why the trip takes so long.' }, difficulty },
    });
    let size = textSize;
    const doc = document as unknown as { documentElement: unknown; getElementById: unknown };
    doc.documentElement = {
      getAttribute: (k: string) => (k === 'data-text-size' ? size : null),
    };
    // The link grows with the text size.
    doc.getElementById = (id: string) =>
      id === 'privacy-link'
        ? { getBoundingClientRect: rect(size === 'normal' ? 1209 : 1168, 668, 1272, 712) }
        : null;
    h.create();
    return { size: (next) => (size = next) };
  }
  const nodes = (): Node[] => (document.body as unknown as Node).all();
  const find = (attr: string): Node => nodes().find((n) => attr in n.attrs)!;
  const jump = (): Node => nodes().find((n) => n.attrs['aria-label'] === 'Jump')!;
  const pad = (): Node => nodes().find((n) => n.children.some((c) => c === jump()))!;
  const place = (): void => {
    jump().getBoundingClientRect = rect(1196, 636, 1268, 708);
    pad().getBoundingClientRect = rect(12, 636, 1268, 708);
    resized();
  };

  it.each(['large', 'max'])('moves Jump clear of the Privacy link at %s text', (textSize) => {
    open(textSize);
    place();
    // Jump ends at the pad's right edge less this padding: left of the link's left edge.
    expect(1268 - parseInt(pad().style.paddingRight!, 10)).toBeLessThan(1168);
  });

  it.each(['ch03.game', 'ch08.game'])(
    'moves Jump clear of the Privacy link at normal text on %s',
    (id) => {
      open('normal', id);
      place();
      expect(1268 - parseInt(pad().style.paddingRight || '0', 10)).toBeLessThan(1209);
    },
  );

  it('leaves Jump where it was when the Privacy link is not under it', () => {
    open('normal');
    // A letterboxed game: the buttons end above the link.
    jump().getBoundingClientRect = rect(940, 560, 1012, 632);
    pad().getBoundingClientRect = rect(12, 560, 1012, 632);
    resized();
    expect(pad().style.paddingRight).toBe('');
  });

  it('keeps the ch08 words where they were at normal text when Jump moves in', () => {
    open('normal', 'ch08.game');
    const before = notesBox().style.right;
    place();
    expect(pad().style.paddingRight).not.toBe('');
    expect(notesBox().style.right).toBe(before);
    const jumpFromRight = 12 + parseInt(pad().style.paddingRight!, 10) + 72;
    expect(parseInt(before!, 10)).toBeGreaterThan(jumpFromRight);
  });

  it('gives the lines their normal widths again when the text goes back to normal', () => {
    const text = open('max');
    text.size('normal');
    resized();
    expect(find('data-platformer-goal').style.maxWidth).toBe('640px');
  });

  it('keeps the lines in a box above the buttons that scrolls only when they are too tall', () => {
    open('max');
    const notes = find('data-platformer-notes');
    expect(notes.style.cssText).toContain('min-height:0');
    expect(notes.style.cssText).toContain('overflow-y:auto');
    const inside = notes.all();
    for (const attr of ['aria-live', 'data-platformer-goal', 'data-platformer-ledge'])
      expect(inside).toContain(find(attr));
    expect(inside).not.toContain(jump());
    expect(notes.tabIndex).toBe(-1);
    Object.assign(notes, { scrollHeight: 500, clientHeight: 380 });
    resized();
    expect(notes.style.pointerEvents).toBe('auto');
    expect(notes.tabIndex).toBe(0);
    notes.scrollHeight = 300;
    resized();
    expect(notes.style.pointerEvents).toBe('none');
    expect(notes.tabIndex).toBe(-1);
  });

  it('scrolls to a new line that is out of sight, and leaves one in sight alone', () => {
    open('max');
    const notes = find('data-platformer-notes');
    const msg = find('aria-live');
    Object.assign(notes, { scrollHeight: 500, clientHeight: 100, scrollTop: 300 });
    Object.assign(msg, { offsetTop: 90, offsetHeight: 50 });
    fall();
    expect(notes.scrollTop).toBe(90);
    Object.assign(notes, { scrollTop: 60 });
    (h.scene as unknown as { say(t: string): void }).say('again');
    expect(notes.scrollTop).toBe(60);
  });

  it('stops watching sizes on shutdown', () => {
    open('max');
    h.shutdown();
    expect(disconnected).toBe(1);
    expect(h.liveDomNodes()).toBe(0);
  });

  /**
   * The furthest right and the lowest the ledges are drawn, sampled over their whole motion in
   * picture px (1280x720). Garry on the very end of a ledge sticks out by his own width.
   */
  function swept(id: string, gentle: boolean): { right: number; bottom: number } {
    let right = 0;
    let bottom = 0;
    for (const p of levelFor(id, { gentle }).platforms)
      for (let t = 0; t < 120; t += 0.05) {
        const at = platformAt(p, t);
        right = Math.max(right, at.x + p.width + PLAYER_WIDTH);
        bottom = Math.max(bottom, 600 - at.y + 14);
      }
    return { right, bottom };
  }
  const notesBox = (): Node => find('data-platformer-notes');

  it.each(['normal', 'gentle'] as const)(
    'keeps the ch03 words right of every place a ledge goes (%s)',
    (difficulty) => {
      // Reduced motion is on in this harness: the box must still clear the moving ledges.
      open('max', 'ch03.game', difficulty);
      const left = (parseFloat(notesBox().style.marginLeft!) / 100) * 1280;
      expect(left).toBeGreaterThan(swept('ch03.game', difficulty === 'gentle').right);
      // And leaves most of the free half for the words.
      expect(left).toBeLessThan(700);
      // Short of the canvas edge, so no word touches it.
      expect(notesBox().style.marginRight).toBe('12px');
    },
  );

  it.each([
    ['normal', 'normal'],
    ['normal', 'gentle'],
    ['large', 'normal'],
    ['max', 'normal'],
    ['max', 'gentle'],
  ] as const)(
    'keeps the ch03 words off the light rim of a climber on the end of a ledge (%s text, %s)',
    (textSize, difficulty) => {
      open(textSize, 'ch03.game', difficulty);
      // swept() reaches a body past the furthest ledge; their middle is half a body back.
      const { right } = swept('ch03.game', difficulty === 'gentle');
      const rim = right - PLAYER_WIDTH / 2 + DRAWN_R + 3.5;
      expect((parseFloat(notesBox().style.marginLeft!) / 100) * 1280).toBeGreaterThan(rim);
      expect((parseFloat(moved()!) / 100) * 1280).toBeGreaterThan(rim);
    },
  );

  it.each(['normal', 'gentle'] as const)(
    'keeps the ch08 words below every ledge and between the buttons (%s)',
    (difficulty) => {
      open('normal', 'ch08.game', difficulty);
      const notes = notesBox();
      const top = (parseFloat(notes.style.top!) / 100) * 720;
      expect(top).toBeGreaterThan(swept('ch08.game', difficulty === 'gentle').bottom);
      expect(top).toBeLessThan(460);
      expect(notes.style.cssText).toContain('position:absolute');
      expect(notes.style.cssText).toContain('bottom:12px');
      // Move buttons: 12 margin, two 72 px buttons and the 12 between them.
      expect(parseInt(notes.style.left!, 10)).toBeGreaterThan(12 + 72 + 12 + 72);
      expect(notes.style.right).toBe(notes.style.left);
    },
  );

  const mission = (): Node => find('data-mission');
  const css = (): string => mission().style.cssText!;
  /** The `left` and `padding-left` added after the shared line's own style, if any. */
  const moved = (): string | undefined => /left:([\d.]+%);padding-left:0;$/.exec(css())?.[1];
  /** The style the shared scene gave the line: what ch08, and every other game, has. */
  const asShared = (): void => {
    expect(css()).toMatch(/^position:absolute;left:0;right:0;top:.*pointer-events:none;$/);
  };

  it.each([
    ['normal', 'normal'],
    ['normal', 'gentle'],
    ['max', 'normal'],
    ['max', 'gentle'],
  ] as const)(
    'starts the ch03 mission line right of every place a ledge or flag goes (%s text, %s)',
    (textSize, difficulty) => {
      open(textSize, 'ch03.game', difficulty);
      const left = (parseFloat(moved()!) / 100) * 1280;
      expect(left).toBeGreaterThan(swept('ch03.game', difficulty === 'gentle').right);
      // Above the other words, and on the same side.
      expect(moved()).toBe(notesBox().style.marginLeft);
    },
  );

  it('leaves the ch08 mission line as the other games have it', () => {
    open('max', 'ch08.game');
    resized();
    asShared();
  });

  it('moves the ch03 mission line again with the gentle ledges of "Try it easier"', () => {
    open('normal');
    const before = moved();
    h.update(16);
    fall();
    fall();
    h.click(h.panelButton('Try it easier'));
    expect(moved()).toBe(notesBox().style.marginLeft);
    expect(moved()).not.toBe(before);
  });

  it('leaves the ch03 mission line right across where it would run into the words', () => {
    open('max');
    // A small window: in the narrow side it wraps to more lines than there is room for.
    notesBox().getBoundingClientRect = rect(326, 192, 628, 276);
    mission().getBoundingClientRect = rect(326, 72, 640, 250);
    resized();
    asShared();
    // Room again: it goes back to the side, once, however often it is fitted.
    mission().getBoundingClientRect = rect(326, 72, 640, 162);
    resized();
    resized();
    expect(moved()).toBe(notesBox().style.marginLeft);
    expect(css().match(/padding-left/g)).toHaveLength(1);
  });

  it('moves the new ch03 mission line on each of two restarts', () => {
    open('normal');
    for (let run = 0; run < 2; run++) {
      const old = mission();
      h.shutdown();
      h.create();
      expect(mission()).not.toBe(old);
      expect(nodes().filter((n) => 'data-mission' in n.attrs)).toHaveLength(1);
      expect(moved()).toBe(notesBox().style.marginLeft);
      expect(css().match(/padding-left/g)).toHaveLength(1);
    }
  });

  it('keeps the ch08 words clear of Jump where it moves in from the Privacy link', () => {
    open('max', 'ch08.game');
    place();
    const jumpFromRight = 12 + parseInt(pad().style.paddingRight!, 10) + 72;
    expect(parseInt(notesBox().style.right!, 10)).toBeGreaterThan(jumpFromRight);
    expect(notesBox().style.left).toBe(notesBox().style.right);
  });

  it('hides the ch08 words while the miss or hint panel lies over them', () => {
    open('normal', 'ch08.game');
    h.update(16);
    const notes = notesBox();
    h.click(h.panelButton('Hint'));
    h.update(16);
    expect(notes.style.opacity).toBe('0');
    h.click(h.panelButton('Close'));
    h.update(16);
    expect(notes.style.opacity).toBe('');

    fall();
    fall();
    h.update(16);
    expect(notes.style.opacity).toBe('0');
    // Out of sight only: a screen reader still has the lines.
    expect(notes.style.visibility ?? '').toBe('');
    h.click(h.panelButton('Try again'));
    h.update(16);
    expect(notes.style.opacity).toBe('');
  });

  /** Whether the pointer and the Tab key can get to the text box. */
  const reach = (): unknown[] => [notesBox().style.pointerEvents, notesBox().tabIndex];
  /** Makes the box too tall for its room, so that it scrolls. */
  const overflow = (): void => {
    Object.assign(notesBox(), { scrollHeight: 500, clientHeight: 300 });
    resized();
  };
  const scaleResize = (): void =>
    (h.scene.game.scale as unknown as { emit(e: string): void }).emit('resize');
  const panels: [string, () => void, string][] = [
    ['hint', (): void => h.click(h.panelButton('Hint')), 'Close'],
    [
      'miss',
      (): void => {
        fall();
        fall();
      },
      'Try again',
    ],
  ];

  it.each(panels)(
    'takes the hidden ch08 text box out of reach under the %s panel, across two restarts',
    (_panel, raise, close) => {
      open('max', 'ch08.game');
      for (let run = 0; run < 3; run++) {
        if (run > 0) {
          h.shutdown();
          h.create();
        }
        h.update(16);
        overflow();
        expect(reach()).toEqual(['auto', 0]);

        raise();
        h.update(16);
        expect(reach()).toEqual(['none', -1]);
        // Neither kind of resize may hand it back while it is hidden.
        resized();
        expect(reach()).toEqual(['none', -1]);
        scaleResize();
        expect(reach()).toEqual(['none', -1]);
        expect(notesBox().style.opacity).toBe('0');

        h.click(h.panelButton(close));
        h.update(16);
        expect(reach()).toEqual(['auto', 0]);
        expect(notesBox().style.opacity).toBe('');
      }
    },
  );

  it.each(panels)(
    'keeps a ch08 text box that fits out of reach after the %s panel closes',
    (_panel, raise, close) => {
      open('normal', 'ch08.game');
      h.update(16);
      raise();
      h.update(16);
      // The room grows too small while the panel is up, then big enough again.
      overflow();
      expect(reach()).toEqual(['none', -1]);
      notesBox().scrollHeight = 300;
      resized();
      h.click(h.panelButton(close));
      h.update(16);
      expect(reach()).toEqual(['none', -1]);
    },
  );

  it('leaves a tall ch03 text box in reach under the hint', () => {
    open('max');
    h.update(16);
    overflow();
    h.click(h.panelButton('Hint'));
    h.update(16);
    resized();
    expect(reach()).toEqual(['auto', 0]);
  });

  it('leaves the ch03 words, which start above the panel, in sight', () => {
    open('normal');
    h.update(16);
    h.click(h.panelButton('Hint'));
    h.update(16);
    expect(notesBox().style.opacity ?? '').toBe('');
  });

  it('puts the live line and the ledge line first in a box too tall for its room', () => {
    open('max');
    const notes = notesBox();
    const msg = find('aria-live');
    const ledge = find('data-platformer-ledge');
    Object.assign(notes, { scrollHeight: 500, clientHeight: 300 });
    resized();
    expect(Number(msg.style.order)).toBeLessThan(Number(ledge.style.order));
    expect(Number(ledge.style.order)).toBeLessThan(0);
    for (const attr of ['data-mini-intro', 'data-platformer-goal', 'data-platformer-stage'])
      expect(nodes().find((n) => attr in n.attrs)?.style.order ?? '').toBe('');
    // It reads in the same order when everything fits again.
    notes.scrollHeight = 300;
    resized();
    expect(msg.style.order).toBe('');
    expect(ledge.style.order).toBe('');
  });

  it('moves Jump clear of the Privacy link after a resize that only moves the canvas', () => {
    open('max');
    jump().getBoundingClientRect = rect(1196, 636, 1268, 708);
    pad().getBoundingClientRect = rect(12, 636, 1268, 708);
    // No size changed, so the ResizeObserver stays silent: only the scale manager speaks.
    (h.scene.game.scale as unknown as { emit(e: string): void }).emit('resize');
    expect(1268 - parseInt(pad().style.paddingRight || '0', 10)).toBeLessThan(1168);
  });

  it('leaves nothing watching or waiting across two restarts', () => {
    const observers: { fire(): void; disconnected: number }[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnected = 0;
        constructor(readonly fire: () => void) {
          observers.push(this);
        }
        observe(): void {}
        disconnect(): void {
          this.disconnected += 1;
        }
      },
    );
    let frames = 0;
    const pending = new Set<number>();
    vi.stubGlobal('requestAnimationFrame', () => {
      pending.add(++frames);
      return frames;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => pending.delete(id));
    h = createSceneHarness(PlatformerGame, { init: initFor('ch03.game') });
    const scale = h.scene.game.scale as unknown as { listenerCount(e: string): number };
    for (let run = 0; run < 3; run++) {
      if (run > 0) h.shutdown();
      expect(pending.size).toBe(0);
      h.create();
      observers[run]!.fire();
      expect(pending.size).toBe(1);
      // The stage frame's listener and the game's own, never more.
      expect(scale.listenerCount('resize')).toBe(2);
    }
    expect(observers.map((o) => o.disconnected)).toEqual([1, 1, 0]);
    h.shutdown();
    expect(observers.map((o) => o.disconnected)).toEqual([1, 1, 1]);
    expect(pending.size).toBe(0);
    expect(scale.listenerCount('resize')).toBe(0);
  });

  /** Gives the game's frame this height, as a small window does. */
  const frame = (height: number): void => {
    find('data-platformer-ui').getBoundingClientRect = rect(0, 0, (height * 16) / 9, height);
  };
  /** The most px the box's words may be, or nothing where they keep their size. */
  const cap = (): string | undefined =>
    /^min\(.*, ([\d.]+)px\)$/.exec(notesBox().style.fontSize ?? '')?.[1];

  it.each([
    ['ch03.game', 360, '16'],
    ['ch03.game', 405, '21'],
    ['ch03.game', 450, undefined],
    ['ch08.game', 300, '16'],
    ['ch08.game', 360, '18'],
    ['ch08.game', 450, undefined],
  ] as const)('caps large words in a short window (%s, %s px high)', (id, height, most) => {
    open('max', id);
    frame(height);
    resized();
    expect(cap()).toBe(most);
    const capped = most !== undefined;
    // The concept line stays a step smaller than the how-to.
    const intro = find('data-mini-intro').style.fontSize!;
    expect(intro.startsWith('min(')).toBe(capped);
    if (capped) expect(intro.endsWith(`, ${Number(most) * 0.8}px)`)).toBe(true);
    expect(find('aria-live').style.marginTop).toBe(capped ? '0' : '12px');
    expect(notesBox().style.padding).toBe(capped ? '0 4px' : '0 12px');
  });

  it.each(['ch03.game', 'ch08.game'])(
    'gives %s at huge text the wider lines and the cap of large text',
    (id) => {
      open('huge', id);
      frame(360);
      resized();
      expect(cap()).toBe(id === 'ch03.game' ? '16' : '18');
      for (const attr of ['aria-live', 'data-platformer-goal', 'data-mini-intro'])
        expect(find(attr).style.maxWidth, attr).toBe('100%');
    },
  );

  it('leaves normal text alone in a short window, and gives the words back their size', () => {
    const text = open('max');
    frame(360);
    resized();
    expect(cap()).toBe('16');
    text.size('normal');
    resized();
    expect(notesBox().style.fontSize).toBe('');
    expect(notesBox().style.padding).toBe('');
    expect(find('aria-live').style.marginTop).toBe('12px');
    expect(find('data-platformer-ui').style.paddingTop).toContain('8rem');
    expect(css()).not.toContain('font-size:min(');
  });

  it('shrinks the ch08 mission line where it is, in a short window only', () => {
    open('max', 'ch08.game');
    const shared = css();
    frame(360);
    resized();
    expect(css().startsWith(shared)).toBe(true);
    expect(css().slice(shared.length)).toMatch(/^font-size:min\(.*, 18px\);$/);
    frame(600);
    resized();
    expect(css()).toBe(shared);
  });

  it('caps the words after a resize that only the scale manager reports', () => {
    open('max');
    frame(360);
    scaleResize();
    expect(cap()).toBe('16');
  });

  it('starts the capped ch03 words under the mission line and the Hint button', () => {
    open('max');
    const root = (): Node => find('data-platformer-ui');
    const hint = (): Node => find('data-hint-button');
    expect(watched).toContain(mission());
    expect(watched).toContain(hint());
    const shortWindow = (hintBox: () => object): void => {
      frame(360);
      mission().getBoundingClientRect = rect(326, 72, 640, 126);
      hint().getBoundingClientRect = hintBox;
      pad().getBoundingClientRect = rect(12, 276, 628, 348);
      resized();
    };
    shortWindow(rect(523, 82, 624, 148));
    expect(root().style.paddingTop).toBe('152px');
    expect(css()).toMatch(/padding-left:0;font-size:min\(.*, 16px\);$/);
    // A miss panel hides the button: the words stay where they were.
    shortWindow(rect(0, 0, 0, 0));
    expect(root().style.paddingTop).toBe('152px');
    // A mission line longer than the button is tall pushes them further down.
    mission().getBoundingClientRect = rect(326, 72, 640, 168);
    resized();
    expect(root().style.paddingTop).toBe('172px');

    // A new run starts from nothing remembered.
    h.shutdown();
    h.create();
    shortWindow(rect(0, 0, 0, 0));
    expect(root().style.paddingTop).toBe('130px');
  });

  it('puts the capped ch03 mission line right across where at the side it pushes the buttons out (T-1924)', () => {
    open('max');
    const root = (): Node => find('data-platformer-ui');
    // 480x270: in the narrow side the line wraps down to 252px; right across it ends at 126px.
    const small = (): void => {
      frame(270);
      find('data-hint-button').getBoundingClientRect = rect(16, 16, 103, 82);
      mission().getBoundingClientRect = () =>
        css().includes('padding-left:0') ? rect(292, 72, 480, 252)() : rect(0, 72, 480, 126)();
      pad().getBoundingClientRect = rect(12, 186, 468, 258);
      resized();
    };
    small();
    expect(css()).not.toContain('padding-left:0');
    expect(css()).toMatch(/font-size:min\(.*, 16px\);$/);
    expect(root().style.paddingTop).toBe('130px');
    // Fitted again, the same answer.
    resized();
    expect(root().style.paddingTop).toBe('130px');
    // A taller window has room for both again: back to the side.
    frame(360);
    resized();
    expect(css()).toContain('padding-left:0');
    expect(root().style.paddingTop).toBe('256px');
  });

  it('puts the capped ch03 mission line right across where at the side no line of words fits (T-1926)', () => {
    open('huge');
    const root = (): Node => find('data-platformer-ui');
    // 480x270: right across the line ends at 108px. At the side the words have what is left of
    // 270px under the line, the 4px gap, the 72px buttons and their 12px margin. A line is 16px
    // text, so 20px.
    let sideBottom = 180;
    const small = (): void => {
      frame(270);
      find('data-hint-button').getBoundingClientRect = rect(12, 12, 88, 61.5);
      mission().getBoundingClientRect = () =>
        css().includes('padding-left:0')
          ? rect(277, 54, 480, sideBottom)()
          : rect(0, 54, 480, 108)();
      pad().getBoundingClientRect = rect(12, 186, 468, 258);
      resized();
    };
    // 2px for words, though the buttons still fit.
    small();
    expect(css()).not.toContain('padding-left:0');
    expect(root().style.paddingTop).toBe('112px');
    resized();
    expect(root().style.paddingTop).toBe('112px');
    // Exactly one line fits at the side: the line stays there.
    sideBottom = 162;
    small();
    expect(css()).toContain('padding-left:0');
    expect(root().style.paddingTop).toBe('166px');
    // 1px short of it.
    sideBottom = 163;
    small();
    expect(css()).not.toContain('padding-left:0');
    expect(root().style.paddingTop).toBe('112px');
  });

  it('lays ch03 out before it focuses Jump, so that the focus never scrolls the page (T-1924)', () => {
    open('max');
    h.shutdown();
    const node = Object.getPrototypeOf(document.body) as { focus(this: Node): void };
    const real = node.focus;
    const laid: string[] = [];
    const spy = vi.spyOn(node, 'focus').mockImplementation(function (this: Node) {
      // A button focused below the window scrolls the page, and the page never scrolls back.
      if (this.attrs['aria-label'] === 'Jump') laid.push(notesBox().style.marginLeft ?? '');
      real.call(this);
    });
    h.create();
    spy.mockRestore();
    expect(laid).toHaveLength(1);
    expect(laid[0]).toMatch(/%$/);
  });

  /** The Hint button where the page puts it in a small window: top left, its size at large text. */
  const HINT_LEFT = rect(16, 16, 103, 82);
  const hintButton = (): Node => find('data-hint-button');
  /** Lays a window out: the game's frame is as big as the picture, with the Hint button in it. */
  const layOut = (width: number, hint: () => object): void => {
    find('data-platformer-ui').getBoundingClientRect = rect(0, 0, width, (width * 9) / 16);
    hintButton().getBoundingClientRect = hint;
    // The buttons are 72px at every size, and the mission line two lines of text.
    pad().getBoundingClientRect = rect(12, 0, width - 12, 72);
    mission().getBoundingClientRect = rect(0, 72, width, 144);
    resized();
  };

  interface Box {
    left: number;
    top: number;
    right: number;
  }
  /** Every ledge drawn, in picture px, over its whole motion and every height the view goes to. */
  function drawnLedges(seconds = 12): Box[] {
    const boxes: Box[] = [];
    const scene = h.scene as unknown as { gfx: unknown; player: PlayerState; draw(): void };
    const real = scene.gfx;
    const gfx = new Proxy(
      {},
      {
        get: (_t, key) => (x: number, y: number, width: number, height: number) => {
          if ((key === 'fillRect' || key === 'fillRoundedRect') && height === 14)
            boxes.push({ left: x, top: y, right: x + width });
        },
      },
    );
    scene.gfx = gfx;
    const { x, y, time } = scene.player;
    for (const height of [0, 90, 180, 270, 360, 450, 540, 700])
      for (let t = 0; t < seconds; t += 0.05) {
        Object.assign(scene.player, { y: height, time: t });
        scene.draw();
      }
    Object.assign(scene.player, { x, y, time });
    scene.gfx = real;
    return boxes;
  }
  const leftmost = (): number => Math.min(...drawnLedges().map((b) => b.left));
  /** Ledges under the button or its 5 px focus ring, in a window this many CSS px wide. */
  const underHint = (width: number): Box[] => {
    const px = 1280 / width;
    return drawnLedges().filter((b) => b.left < (103 + 5) * px && b.top < (82 + 5) * px);
  };

  it.each(['normal', 'gentle'] as const)(
    'draws no ledge under the Hint button at 640x360, and keeps the words clear (%s)',
    (difficulty) => {
      open('max', 'ch03.game', difficulty, false);
      layOut(640, HINT_LEFT);
      expect(underHint(640)).toEqual([]);
      const right = Math.max(...drawnLedges().map((b) => b.right)) + PLAYER_WIDTH;
      const words = (parseFloat(notesBox().style.marginLeft!) / 100) * 1280;
      expect(words).toBeGreaterThan(right);
      expect(css()).toContain(`left:${notesBox().style.marginLeft};padding-left:0;`);
    },
  );

  it.each([
    ['900x506, where the button ends above every ledge', 900, HINT_LEFT],
    ['a large window, with the button top right', 1280, rect(1177, 82, 1264, 148)],
  ])('leaves the climb where it was in %s', (_what, width, hint) => {
    open('max', 'ch03.game', 'normal', false);
    const before = [leftmost(), notesBox().style.marginLeft];
    layOut(width, hint);
    expect([leftmost(), notesBox().style.marginLeft]).toEqual(before);
  });

  it('moves the climb back when the window grows, and keeps it while Hint is hidden', () => {
    open('max');
    const before = leftmost();
    const words = notesBox().style.marginLeft;
    layOut(640, HINT_LEFT);
    const shifted = leftmost();
    expect(shifted).toBeGreaterThan(before);
    // A miss panel hides the button: nothing jumps about under it.
    layOut(640, rect(0, 0, 0, 0));
    expect(leftmost()).toBe(shifted);
    layOut(1280, rect(1177, 82, 1264, 148));
    expect(leftmost()).toBe(before);
    expect(notesBox().style.marginLeft).toBe(words);
  });

  it('gives the gentle ledges of "Try it easier" their own place', () => {
    open('max', 'ch03.game', 'gentle');
    const gentle = leftmost();
    open('max');
    layOut(640, HINT_LEFT);
    h.update(16);
    fall();
    fall();
    h.click(h.panelButton('Try it easier'));
    resized();
    // None of them reaches the button, so none moves over.
    expect(leftmost()).toBe(gentle);
  });

  it('draws the climb moved at once after the win, when nothing else would redraw it', () => {
    open('max');
    let drawn = 0;
    const scene = h.scene as unknown as { draw(): void; win(): void };
    scene.win();
    const draw = scene.draw.bind(scene);
    scene.draw = () => {
      drawn += 1;
      draw();
    };
    layOut(640, HINT_LEFT);
    expect(drawn).toBe(1);
    resized();
    expect(drawn).toBe(1);
  });

  it('bursts on the hero where the climb is drawn moved clear of Hint', () => {
    open('max');
    layOut(640, HINT_LEFT);
    const drawn = watchHero();
    landOnGoal();
    const hero = drawn();
    expect(hero.x).toBeGreaterThan(player().x);
    expect(winSparkle).toHaveBeenCalledWith(h.scene, hero.x, hero.y, true);
  });

  it('has no ledge near the Keep going corner once the top is reached', () => {
    for (const difficulty of ['normal', 'gentle'] as const) {
      open('max', 'ch03.game', difficulty);
      const { platforms, goal } = levelFor('ch03.game', { gentle: difficulty === 'gentle' });
      Object.assign(player(), { y: platforms[goal]!.y, grounded: true, platform: goal });
      let top = Infinity;
      const scene = h.scene as unknown as { gfx: unknown; draw(): void };
      scene.gfx = new Proxy(
        {},
        {
          get: (_t, key) => (_x: number, y: number, _w: number, height: number) => {
            if (key === 'fillRect' && height === 14) top = Math.min(top, y);
          },
        },
      );
      scene.draw();
      // The view has followed Garry up: the highest ledge is half way down the picture.
      expect(top).toBeGreaterThan(300);
    }
  });

  it('starts each of two restarts with the climb in its own place', () => {
    open('max');
    const before = leftmost();
    for (let run = 0; run < 2; run++) {
      layOut(640, HINT_LEFT);
      expect(leftmost()).toBeGreaterThan(before);
      h.shutdown();
      h.create();
      expect(leftmost()).toBe(before);
    }
  });

  describe('the sound caption', () => {
    /** A real caption on the page; calling it cues one and says whether it went beside Menu. */
    function captions(): () => boolean {
      const el = {
        textContent: '',
        className: '',
        style: { cssText: '', opacity: '' },
        setAttribute: () => {},
        remove: () => {},
      };
      let hear: (recipe: { caption: string }) => void = () => {};
      let clock = 0;
      createSoundCaption({
        doc: { createElement: () => el },
        parent: { append: () => {} },
        synth: { onCue: (fn) => ((hear = fn), () => {}) },
        now: () => (clock += 1000),
        setTimer: () => 0,
        clearTimer: () => {},
      });
      return () => {
        hear({ caption: 'A soft click' });
        return !el.style.cssText.includes('left:50%');
      };
    }
    /** The picture, `height` CSS px tall. */
    const frame = (height: number): void => {
      find('data-platformer-ui').getBoundingClientRect = rect(0, 0, (height * 16) / 9, height);
    };
    // Picture heights of 640x360, 900x506, 1024x768 and 1280x720 windows.
    const HEIGHTS = [360, 506, 576, 720];

    it.each([
      ['normal', [true, false, false, false]],
      ['large', [true, true, false, false]],
      ['huge', [true, true, true, false]],
      ['max', [true, true, true, true]],
    ])('goes beside Menu on the climb at %s text only where it must', (textSize, expected) => {
      open(textSize);
      const aside = captions();
      const seen = HEIGHTS.map((height) => {
        frame(height);
        return aside();
      });
      expect(seen).toEqual(expected);
    });

    it.each(['normal', 'large', 'huge', 'max'])(
      'goes beside Menu on the run only at the largest text (%s)',
      (textSize) => {
        open(textSize, 'ch08.game');
        const aside = captions();
        for (const height of HEIGHTS) {
          frame(height);
          expect(aside()).toBe(textSize === 'max');
        }
      },
    );

    it.each(['ch03.game', 'ch08.game'])(
      'is centred again after %s shuts down, across two restarts',
      (id) => {
        open('max', id);
        const aside = captions();
        expect(aside()).toBe(true);
        h.shutdown();
        expect(aside()).toBe(false);
        for (let restart = 0; restart < 2; restart += 1) {
          h.create();
          expect(aside()).toBe(true);
          h.shutdown();
          expect(aside()).toBe(false);
        }
        // Restarted in place (init again with no shutdown), nothing is left asking.
        h.create();
        h.reinit();
        expect(aside()).toBe(false);
      },
    );
  });
});

describe('PlatformerGame scenery', () => {
  type Call = { m: string; a: unknown[] };
  interface Layer {
    calls: Call[];
    alive: boolean;
  }
  type Inner = {
    gfx: unknown;
    level: ReturnType<typeof levelFor>;
    toScreen(x: number, y: number): { x: number; y: number };
    onReducedMotionChange(on: boolean): void;
  };
  const inner = (): Inner => h.scene as unknown as Inner;
  interface Picture {
    key: string;
    at?: [number, number];
    hidden?: boolean;
    scale?: number;
    depth?: number;
    destroys: number;
  }
  let layers: Layer[] = [];
  let proxies: unknown[] = [];
  let pictures: Picture[] = [];
  let textures = new Set<string>();
  /** How many textures have been painted, repaints included. */
  let paints = 0;
  /** What each texture was last painted with. */
  let painted = new Map<string, Call[]>();

  /** An Image that remembers its texture, where it was last put and how often it was destroyed. */
  function picture(key: string): unknown {
    const state: Picture = { key, destroys: 0 };
    pictures.push(state);
    return {
      setDisplayOrigin: () => undefined,
      setScale: (scale: number) => (state.scale = scale),
      setDepth: (depth: number) => (state.depth = depth),
      setVisible: (on: boolean) => (state.hidden = !on),
      setTexture: (next: string) => (state.key = next),
      setPosition: (x: number, y: number) => (state.at = [x, y]),
      destroy: () => (state.destroys += 1),
    };
  }

  /** Starts a game whose every Graphics object records its calls, in creation (draw) order. */
  function record(id: string, opts: { reducedMotion?: boolean; hc?: boolean } = {}): H {
    h?.shutdown();
    h?.restore();
    layers = [];
    proxies = [];
    pictures = [];
    textures = new Set();
    paints = 0;
    painted = new Map();
    h = createSceneHarness(PlatformerGame, {
      init: initFor(id, opts.reducedMotion ?? true),
    });
    const scene = h.scene as unknown as {
      add: { graphics: () => unknown; image: (x: number, y: number, key: string) => unknown };
      textures: unknown;
    };
    scene.textures = {
      exists: (key: string) => textures.has(key),
      remove: (key: string) => textures.delete(key),
    };
    scene.add.image = (_x, _y, key) => picture(key);
    scene.add.graphics = () => {
      const layer: Layer = { calls: [], alive: true };
      const proxy: unknown = new Proxy(() => proxy, {
        get: (_t, key) => {
          if (key === 'then') return undefined;
          if (key === 'scene') return layer.alive ? {} : undefined;
          return (...a: unknown[]) => {
            if (key === 'destroy') layer.alive = false;
            if (key === 'generateTexture') {
              textures.add(a[0] as string);
              painted.set(a[0] as string, [...layer.calls]);
              paints += 1;
            }
            layer.calls.push({ m: String(key), a });
            return proxy;
          };
        },
      });
      layers.push(layer);
      proxies.push(proxy);
      return proxy;
    };
    if (opts.hc) {
      (document as unknown as { documentElement: unknown }).documentElement = {
        getAttribute: (k: string) => (k === 'data-high-contrast' ? 'true' : null),
      };
    }
    h.create();
    return h;
  }
  /** The layer the ledges and the hero are drawn on. */
  const main = (): Layer => layers[proxies.indexOf(inner().gfx)]!;
  /** The painting of the pictures that lie behind the ledges, one Graphics each. */
  const behind = (): Layer[] => layers.slice(0, proxies.indexOf(inner().gfx));
  const shown = (): Picture[] => pictures.filter((p) => p.destroys === 0);
  /** Where the backdrop's pictures stand, leaving out the windows' glows, which move by themselves. */
  const places = (): string =>
    JSON.stringify(
      shown()
        .filter((p) => !p.key.includes('glow'))
        .map((p) => p.at),
    );
  /** What is left in the scene: one entry for each texture and each picture. */
  const census = (): string =>
    JSON.stringify({
      textures: [...textures].sort(),
      pictures: shown()
        .map((p) => p.key)
        .sort(),
    });

  interface Fill {
    m: string;
    colour: number;
    alpha: number;
    a: number[];
  }
  function fills(layer: Layer): Fill[] {
    const out: Fill[] = [];
    let colour = -1;
    let alpha = 1;
    for (const c of layer.calls) {
      if (c.m === 'fillStyle') {
        colour = c.a[0] as number;
        alpha = (c.a[1] as number | undefined) ?? 1;
      } else if (/^fill/.test(c.m)) out.push({ m: c.m, colour, alpha, a: c.a as number[] });
    }
    return out;
  }
  /** A shape big enough to sit behind a word or a ledge edge; dots and small lamps are not. */
  const large = (f: Fill): boolean => {
    if (f.m === 'fillCircle') return f.a[2]! > 14;
    if (f.m === 'fillRect' || f.m === 'fillRoundedRect' || f.m === 'fillEllipse')
      return f.a[2]! > 20 && f.a[3]! > 20;
    return true;
  };
  const rgb = (c: number): number[] => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
  const luminance = (c: number): number => {
    const [r, g, b] = rgb(c).map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const ratio = (a: number, b: number): number => {
    const [lo, hi] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (hi! + 0.05) / (lo! + 0.05);
  };
  const saturatedRed = (c: number): boolean => {
    const [r, g, b] = rgb(c).map((v) => v / 255) as [number, number, number];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max === min || max !== r) return false;
    const hue = (((g - b) / (max - min)) * 60 + 360) % 360;
    const sat = (max - min) / (1 - Math.abs(max + min - 1));
    return (hue >= 345 || hue <= 20) && sat > 0.7;
  };
  const slabs = (): Fill[] => fills(main()).filter((f) => f.a[3] === 14);

  describe.each(['ch03.game', 'ch08.game'])('%s', (id) => {
    it('paints a layered backdrop behind the ledges', () => {
      record(id);
      const back = behind()[0];
      expect(back).toBeDefined();
      expect(new Set(fills(back!).map((f) => f.colour)).size).toBeGreaterThan(6);
    });

    it('keeps the scenery dim enough for white words and 3:1 against every ledge', () => {
      record(id);
      h.update(16);
      const ledges = [...new Set(slabs().map((f) => f.colour))];
      expect(ledges.length).toBeGreaterThan(1);
      const scenery = behind().flatMap(fills).filter(large);
      expect(scenery.length).toBeGreaterThan(20);
      for (const f of scenery) {
        expect(saturatedRed(f.colour), f.colour.toString(16)).toBe(false);
        // A soft haze may be a light colour; a solid shape may not.
        if (f.alpha > 0.16) {
          expect(ratio(0xffffff, f.colour), f.colour.toString(16)).toBeGreaterThanOrEqual(4.5);
          for (const ledge of ledges)
            expect(ratio(ledge, f.colour), f.colour.toString(16)).toBeGreaterThanOrEqual(3);
        }
      }
    });

    it('draws each ledge slab exactly where the physics has it', () => {
      record(id);
      main().calls.length = 0;
      h.update(16);
      const { level } = inner();
      for (const p of level.platforms) {
        const where = platformAt(p, player().time);
        const s = inner().toScreen(where.x, where.y);
        const drawn = slabs().filter((f) => f.a[0] === s.x && f.a[1] === s.y && f.a[2] === p.width);
        expect(drawn.length, `ledge at ${p.x},${p.y}`).toBeGreaterThan(0);
      }
    });

    it('removes every layer, picture and texture on shutdown, and makes them afresh', () => {
      let first = 0;
      for (let run = 0; run < 2; run++) {
        record(id, { reducedMotion: false });
        h.update(16);
        if (run === 0) first = layers.length;
        expect(layers.length).toBe(first);
        expect(first).toBeGreaterThan(2);
        expect(textures.size).toBeGreaterThan(2);
        h.shutdown();
        for (const layer of layers)
          expect(layer.calls.filter((c) => c.m === 'destroy')).toHaveLength(1);
        expect(textures.size).toBe(0);
        expect(pictures.map((p) => p.destroys)).toEqual(pictures.map(() => 1));
      }
    });

    it('keeps the same textures and pictures when one scene is started again', () => {
      record(id);
      h.update(16);
      const first = census();
      h.shutdown();
      h.create();
      h.update(16);
      expect(census()).toBe(first);
      // Started again in place, with no shutdown between: replaced, not stacked.
      h.create();
      h.update(16);
      expect(census()).toBe(first);
      h.shutdown();
      expect(textures.size).toBe(0);
      expect(shown()).toHaveLength(0);
    });

    it('repaints the level in place for Try again and Try it easier', () => {
      record(id);
      h.update(16);
      const count = (): number[] => [textures.size, shown().length];
      const first = count();
      const made = pictures.length;
      const painted = paints;
      fall();
      fall();
      h.click(h.panelButton('Try again'));
      h.update(16);
      expect(count()).toEqual(first);
      fall();
      fall();
      h.click(h.panelButton('Try it easier'));
      h.update(16);
      expect(count()).toEqual(first);
      expect(pictures).toHaveLength(made);
      expect(paints).toBeGreaterThan(painted);
      // The easier ch08 has a ledge fewer, so one bough's picture is put away.
      expect(pictures.filter((p) => p.hidden)).toHaveLength(id === 'ch08.game' ? 1 : 0);
    });

    it('leaves high contrast plain: one layer and no scenery', () => {
      record(id, { hc: true });
      h.update(16);
      expect(layers).toHaveLength(1);
      expect(pictures).toHaveLength(0);
    });

    it('holds still under reduced motion, also when it is switched on in play', () => {
      record(id);
      h.update(16);
      const before = places();
      for (let i = 0; i < 20; i++) h.update(100);
      expect(places()).toBe(before);
      record(id, { reducedMotion: false });
      h.update(16);
      const moving = places();
      h.update(2000);
      expect(places()).not.toBe(moving);
      // As MiniGameScene does it: the setting is stored first, then the game is told.
      const live = inner() as unknown as { miniInit: MiniGameInit };
      live.miniInit = { ...live.miniInit, reducedMotion: true };
      inner().onReducedMotionChange(true);
      const stopped = places();
      h.update(2000);
      expect(places()).toBe(stopped);
    });
  });

  /** Circles of at least `r` px radius, drawn in level places, inside the goal ledge's span. */
  function atGoal(r: number): Fill[] {
    const { level } = inner();
    const goal = level.platforms[level.goal]!;
    const top = 600 - goal.y;
    return behind()
      .flatMap(fills)
      .filter(
        (f) =>
          f.m === 'fillCircle' &&
          f.a[2]! >= r &&
          f.a[0]! > goal.x &&
          f.a[0]! < goal.x + goal.width &&
          f.a[1]! > top - 100 &&
          f.a[1]! < top,
      );
  }

  /** What the ledges' Graphics drew in its last frame. */
  const lastFrame = (): Call[] => {
    const { calls } = main();
    return calls.slice(calls.map((c) => c.m).lastIndexOf('clear'));
  };
  interface Dot {
    colour: number;
    x: number;
    y: number;
    r: number;
  }
  const dots = (): Dot[] =>
    fills({ calls: lastFrame(), alive: true })
      .filter((f) => f.m === 'fillCircle')
      .map((f) => ({ colour: f.colour, x: f.a[0]!, y: f.a[1]!, r: f.a[2]! }));
  /** The first circle in the cast colour at the drawn size: the hero's body. */
  const bodyOf = (id: string): Dot =>
    dots().find((d) => d.colour === (id === 'ch03.game' ? 0x8a4dff : 0x9c6b3c) && d.r === DRAWN_R)!;
  const covers = (outer: Dot, d: Dot, margin: number): boolean =>
    Math.hypot(d.x - outer.x, d.y - outer.y) + d.r + margin <= outer.r + 1e-9;
  const pictureOf = (name: string): Picture | undefined =>
    shown().find((p) => p.key.endsWith(`:${name}`));

  describe.each(['ch03.game', 'ch08.game'])('%s hero', (id) => {
    it('is drawn half as big again as its body, with its feet still on the ledge', () => {
      record(id);
      h.update(16);
      const body = bodyOf(id);
      expect(body).toBeDefined();
      expect(body.r * 2).toBeGreaterThanOrEqual(PLAYER_WIDTH * 1.5);
      const feet = inner().toScreen(player().x, inner().level.platforms[0]!.y);
      expect(body.x).toBeCloseTo(feet.x);
      expect(body.y + body.r).toBeCloseTo(feet.y);
    });

    it('has a light rim of 3 px or more round the orb, Molly\'s ears and acorn too', () => {
      record(id);
      h.update(16);
      const body = bodyOf(id);
      const all = dots();
      const under = all.slice(0, all.findIndex((d) => d.r === DRAWN_R && d.colour === body.colour));
      const rim = under.filter((d) => d.colour === 0xfff6dc);
      expect(rim.length).toBe(id === 'ch03.game' ? 1 : 4);
      // Light enough to stand out on the lightest shell of the star and on the dark of space.
      for (const back of [0x85621c, 0x0b0e2a])
        expect(ratio(0xfff6dc, back)).toBeGreaterThanOrEqual(3);
      const outline = all.filter(
        (d) =>
          (d.colour === body.colour && d.r >= DRAWN_R * 0.29) || d.colour === 0xc08a3e,
      );
      expect(outline.length).toBe(id === 'ch03.game' ? 1 : 4);
      for (const part of outline) expect(rim.some((r) => covers(r, part, 3))).toBe(true);
      // Under the ledges, so the feet line stays where the ledge starts.
      const calls = lastFrame();
      const firstLedge = calls.findIndex((c) => c.m === 'fillRoundedRect');
      const firstRim = calls.findIndex((c) => c.m === 'fillStyle' && c.a[0] === 0xfff6dc);
      expect(firstRim).toBeLessThan(firstLedge);
    });

    it('is ringed in high contrast clear of everything drawn of it', () => {
      record(id, { hc: true });
      h.update(16);
      const ring = lastFrame().find((c) => c.m === 'strokeCircle')!.a as number[];
      const inside: Dot = { colour: 0, x: ring[0]!, y: ring[1]!, r: ring[2]! - 1.5 };
      const hero = dots();
      expect(hero.length).toBeGreaterThan(5);
      for (const part of hero) expect(covers(inside, part, 1), JSON.stringify(part)).toBe(true);
    });
  });

  /** Where the way out's solid rim is drawn on screen: its top and its bottom. */
  const wayOut = (): [number, number] => {
    const { key, at } = pictureOf('way-out')!;
    const solid = fills({ calls: painted.get(key)!, alive: true })
      .filter((f) => f.m === 'fillCircle' && f.alpha === 1)
      .sort((a, b) => b.a[2]! - a.a[2]!)[0]!;
    const middle = at![1] + solid.a[1]!;
    return [middle - solid.a[2]!, middle + solid.a[2]!];
  };
  const stand = (idx: number): void => {
    const { level } = inner();
    const where = platformAt(level.platforms[idx]!, player().time);
    const x = where.x + level.platforms[idx]!.width / 2;
    Object.assign(player(), { x, y: where.y + 0.1, vy: -10, grounded: false });
    h.update(16);
  };

  it.each(['normal', 'easier'])('draws the whole way out all the way up the %s climb', (kind) => {
    record('ch03.game');
    if (kind === 'easier') {
      fall();
      fall();
      h.click(h.panelButton('Try it easier'));
    }
    h.update(16);
    for (let idx = 0; idx < inner().level.platforms.length - 1; idx += 1) {
      stand(idx);
      const [top, bottom] = wayOut();
      expect(top, `ledge ${idx}`).toBeGreaterThanOrEqual(0);
      expect(bottom).toBeLessThanOrEqual(720);
    }
  });

  it('lets the way out travel with the level again once the view has climbed to it', () => {
    record('ch03.game');
    stand(6);
    expect(pictureOf('way-out')!.at).toEqual([0, player().y - 260]);
  });

  it('points the way to Molly\'s home while it is off screen, with a shape as well as light', () => {
    record('ch08.game');
    h.update(16);
    const hint = (): Picture => pictureOf('way-hint')!;
    const goal = inner().level.platforms[inner().level.goal]!;
    // At the start the home ledge is past the right edge: the hint sits there, at its height.
    expect(goal.x).toBeGreaterThan(1280);
    expect(hint().at![0]).toBe(1280);
    expect(hint().at![1]).toBeGreaterThan(600 - goal.y - 100);
    expect(hint().at![1]).toBeLessThan(600 - goal.y);
    expect(painted.get(hint().key)!.some((c) => c.m === 'strokePath')).toBe(true);
    player().x = 1200;
    h.update(16);
    // Home is on screen: the hint is well out of the picture.
    expect(hint().at![0]).toBeGreaterThan(1280 + 100);
    expect(hint().hidden).toBeFalsy();
  });

  it('hangs Molly\'s moon above the Mission line and between the corner buttons', () => {
    record('ch08.game');
    const sky = fills({ calls: painted.get(pictureOf('sky')!.key)!, alive: true });
    // The moon, its haze and its two craters.
    const moon = sky.filter((f) => [0xf4ecd0, 0xdfe8ff, 0xd8ceae].includes(f.colour));
    expect(moon).toHaveLength(4);
    // The line starts this many 16px rems down the 1280x720 picture at normal text, and lower at
    // every larger text size and in every smaller window.
    const top = parseFloat(/calc\(([\d.]+)rem/.exec(MISSION_TOP)![1]!) * 16;
    for (const f of moon) {
      const [x, y, r] = f.a as [number, number, number];
      expect(y + r, `bottom of ${f.colour.toString(16)}`).toBeLessThanOrEqual(top);
      // In a 480x270 window at the largest text, Keep going reaches about 330 in from the left,
      // and Menu about 250 in from the right.
      expect(x - r).toBeGreaterThanOrEqual(330);
      expect(x + r).toBeLessThanOrEqual(1030);
    }
  });

  it('gives the climb no way hint: its goal is never off screen', () => {
    record('ch03.game');
    h.update(16);
    expect(pictureOf('way-hint')).toBeUndefined();
  });

  it('has the same ch03 windows at both difficulties, so Try it easier can keep their glows', () => {
    const windows = (gentle: boolean): number[] =>
      levelFor('ch03.game', { gentle }).platforms.map((p) => (p.move ? p.width : 0));
    expect(windows(true)).toEqual(windows(false));
  });

  it('puts a glow under each of the moving windows of ch03, and moves it with them', () => {
    record('ch03.game', { reducedMotion: false });
    h.update(16);
    const glows = (): Picture[] => shown().filter((p) => p.key.includes('glow'));
    const windows = inner().level.platforms.length - 2;
    expect(glows()).toHaveLength(windows);
    expect([...textures].filter((key) => key.includes('glow'))).toHaveLength(1);
    const before = JSON.stringify(glows().map((p) => p.at));
    h.update(700);
    expect(JSON.stringify(glows().map((p) => p.at))).not.toBe(before);
  });

  it('opens a way out of the star behind the ch03 goal', () => {
    record('ch03.game');
    expect(atGoal(100).length).toBeGreaterThan(0);
  });

  it('gives Molly a round door at the ch08 goal, and the scenery travels with the view', () => {
    record('ch08.game');
    expect(atGoal(24).length).toBeGreaterThan(0);
    player().x = 1200;
    h.update(16);
    expect(shown().map((p) => p.at)).toContainEqual([-560, 0]);
  });

  describe.each(['ch03.game', 'ch08.game'])('%s high contrast switched mid-game', (id) => {
    type Game = Inner & {
      onHighContrastChange(on: boolean): void;
      bestLedge: number;
      falls: number;
      driftMs: number;
      msg: { textContent: string };
      stageEl: { textContent: string };
      ledgeEl: { textContent: string };
    };
    const game = (): Game => h.scene as unknown as Game;
    const open = (hc: boolean): H => record(id, { hc, reducedMotion: false });
    const land = (idx: number): void => {
      const { level } = inner();
      const at = platformAt(level.platforms[idx]!, player().time);
      const x = at.x + level.platforms[idx]!.width / 2;
      Object.assign(player(), { x, y: at.y + 0.1, vy: -10, grounded: false });
      h.update(16);
    };
    /** What is on the canvas: the ledges' last frame, and the pictures in draw order. */
    const look = () => {
      const { calls } = main();
      return {
        frame: calls.slice(calls.map((c) => c.m).lastIndexOf('clear')),
        pictures: shown()
          .filter((p) => !p.hidden)
          .map(({ key, at, scale, depth }) => ({
            key,
            at,
            scale,
            depth,
            paint: painted.get(key),
          })),
      };
    };
    const progress = () =>
      JSON.stringify({
        player: player(),
        bestLedge: game().bestLedge,
        falls: game().falls,
        driftMs: game().driftMs,
        text: [game().msg, game().stageEl, game().ledgeEl].map((el) => el.textContent),
        focus: (document as unknown as { activeElement: { attrs: object } }).activeElement?.attrs,
        results: h.results,
        sparkles: vi.mocked(winSparkle).mock.calls.length,
      });

    const moments: [string, () => void][] = [
      ['before the first input', () => {}],
      [
        'in mid-climb',
        () => {
          h.update(16);
          land(2);
          h.update(700);
        },
      ],
      [
        'with the Try again panel up',
        () => {
          h.update(16);
          land(2);
          fall();
          fall();
        },
      ],
      [
        'with the hint open',
        () => {
          h.update(16);
          land(2);
          h.click(h.panelButton('Hint'));
        },
      ],
      [
        'after Try it easier',
        () => {
          h.update(16);
          fall();
          fall();
          h.click(h.panelButton('Try it easier'));
          h.update(16);
        },
      ],
      [
        'after a win',
        () => {
          h.update(16);
          landOnGoal();
        },
      ],
    ];

    it.each(moments)('looks as a game begun in that mode, %s', (_when, reach) => {
      const fresh = [false, true].map((hc) => {
        vi.mocked(winSparkle).mockClear();
        open(hc);
        reach();
        return look();
      });
      expect(fresh[1]!.pictures).toHaveLength(0);
      expect(fresh[0]!.pictures.length).toBeGreaterThan(5);
      for (const start of [false, true]) {
        vi.mocked(winSparkle).mockClear();
        open(start);
        reach();
        const before = progress();
        for (const on of [!start, start, !start, start]) {
          game().onHighContrastChange(on);
          const now = look();
          expect(now).toEqual(fresh[on ? 1 : 0]);
          // The ledges' Graphics is at depth 0: every picture lies behind it, late ones too.
          for (const p of now.pictures) expect(p.depth).toBeLessThan(0);
          if (on) expect(textures.size).toBe(0);
          expect(progress()).toBe(before);
        }
      }
    });

    it('leaves nothing extra after many switches on a won game, and removes it all', () => {
      open(false);
      h.update(16);
      landOnGoal();
      const first = census();
      const listeners = h.sceneListeners();
      const nodes = h.liveDomNodes();
      const layer = main();
      for (let i = 0; i < 4; i++) {
        game().onHighContrastChange(true);
        expect(shown()).toHaveLength(0);
        expect(textures.size).toBe(0);
        game().onHighContrastChange(false);
        expect(census()).toBe(first);
        expect(h.sceneListeners()).toBe(listeners);
        expect(h.liveDomNodes()).toBe(nodes);
        expect(main()).toBe(layer);
      }
      h.shutdown();
      expect(textures.size).toBe(0);
      expect(pictures.map((p) => p.destroys)).toEqual(pictures.map(() => 1));
      for (const one of layers) expect(one.calls.filter((c) => c.m === 'destroy')).toHaveLength(1);
      expect(h.sceneListeners()).toBe(0);
      expect(h.liveDomNodes()).toBe(0);
    });

    it('brings no scenery back when reduced motion changes in high contrast', () => {
      open(false);
      h.update(16);
      game().onHighContrastChange(true);
      game().onReducedMotionChange(true);
      h.update(16);
      expect(shown()).toHaveLength(0);
      expect(textures.size).toBe(0);
    });

    it('paints the easier level when Try it easier was pressed in high contrast', () => {
      const easier = (switching: boolean) => {
        open(false);
        h.update(16);
        fall();
        fall();
        if (switching) game().onHighContrastChange(true);
        h.click(h.panelButton('Try it easier'));
        h.update(16);
        if (switching) game().onHighContrastChange(false);
        return look();
      };
      const normal = (() => {
        open(false);
        h.update(16);
        return look();
      })();
      const expected = easier(false);
      expect(expected).not.toEqual(normal);
      expect(easier(true)).toEqual(expected);
    });

    it.each([
      ['left on', true],
      ['switched back off', false],
    ])('leaves nothing extra after two restarts, high contrast %s', (_how, stays) => {
      open(false);
      h.update(16);
      const normal = census();
      // The page attribute a restarted game reads, as the real page would have it.
      let on = false;
      (document as unknown as { documentElement: unknown }).documentElement = {
        getAttribute: (k: string) => (k === 'data-high-contrast' ? String(on) : null),
      };
      for (const next of stays ? [true] : [true, false]) {
        on = next;
        game().onHighContrastChange(on);
      }
      const bare = JSON.stringify({ textures: [], pictures: [] });
      for (let run = 0; run < 2; run++) {
        h.shutdown();
        expect(textures.size).toBe(0);
        expect(shown()).toHaveLength(0);
        h.create();
        h.update(16);
        expect(census()).toBe(stays ? bare : normal);
      }
      on = false;
      game().onHighContrastChange(on);
      expect(census()).toBe(normal);
      h.shutdown();
      expect(textures.size).toBe(0);
      expect(shown()).toHaveLength(0);
    });
  });
});

describe('PlatformerGame green Garry, the flag and the high contrast arrows', () => {
  type Call = { m: string; a: number[] };
  const VIOLET = 0x8a4dff;
  const GREEN = 0x3ddc5a;
  interface Inner {
    level: ReturnType<typeof levelFor>;
    onHighContrastChange(on: boolean): void;
  }
  const inner = (): Inner => h.scene as unknown as Inner;

  function begin(id: string, hc = false): H {
    h?.shutdown();
    h?.restore();
    h = createSceneHarness(PlatformerGame, { init: initFor(id) });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    h.create();
    return h;
  }
  /** What the ledges' Graphics has drawn in its last frame, from now on. */
  function watch(): () => Call[] {
    let calls: Call[] = [];
    const gfx: unknown = new Proxy(() => gfx, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: number[]) => {
              if (m === 'clear') calls = [];
              else calls.push({ m: String(m), a });
              return gfx;
            },
    });
    (h.scene as unknown as { gfx: unknown }).gfx = gfx;
    return () => calls;
  }
  function stand(idx: number): void {
    const ledge = inner().level.platforms[idx]!;
    const at = platformAt(ledge, player().time);
    Object.assign(player(), {
      x: at.x + ledge.width / 2,
      y: at.y + 0.1,
      vy: -10,
      grounded: false,
    });
    h.update(16);
  }
  /** The fill in force when the hero's body, the one circle of the drawn radius, was painted. */
  function bodyColour(calls: Call[]): number {
    let fill = -1;
    for (const c of calls) {
      if (c.m === 'fillStyle') fill = c.a[0]!;
      if (c.m === 'fillCircle' && c.a[2] === DRAWN_R) return fill;
    }
    return -1;
  }
  const words = (): string =>
    (
      document.body as unknown as {
        all(): { attrs: Record<string, string>; textContent: string }[];
      }
    )
      .all()
      .find((n) => 'data-platformer-stage' in n.attrs)!.textContent;
  /** Stands in a stage table whose green begins at ledge 3: the real one begins at the goal. */
  function greenFromLedge3(): void {
    const { level } = inner();
    inner().level = {
      ...level,
      stages: level.stages!.map((s) =>
        s.label === 'Green light' ? { ...s, fromPlatform: 3 } : s,
      ),
    };
  }

  it.each([false, true])(
    'turns Garry green on the ledge where the words call him green light (high contrast %s)',
    (hc) => {
      begin('ch03.game', hc);
      const drawn = watch();
      for (let idx = 1; idx < inner().level.goal; idx += 1) {
        stand(idx);
        expect(bodyColour(drawn()), `ledge ${idx}`).toBe(VIOLET);
      }
      stand(inner().level.goal);
      expect(words()).toBe('Garry is now: Green light');
      expect(bodyColour(drawn())).toBe(GREEN);
      // Won: nothing more is stepped, and a redraw keeps him green in either look.
      h.update(16);
      inner().onHighContrastChange(!hc);
      expect(bodyColour(drawn())).toBe(GREEN);
    },
  );

  it('keeps the colour the words give him after a fall to a checkpoint', () => {
    begin('ch03.game');
    let drawn = watch();
    stand(5);
    fall();
    expect(words()).toBe('Garry is now: Ultraviolet');
    expect(bodyColour(drawn())).toBe(VIOLET);

    begin('ch03.game');
    greenFromLedge3();
    drawn = watch();
    stand(3);
    fall();
    expect(words()).toBe('Garry is now: Green light');
    expect(bodyColour(drawn())).toBe(GREEN);
    // Back down on a lower ledge, his best one still counts, as in the words.
    stand(1);
    expect(bodyColour(drawn())).toBe(GREEN);
  });

  it('is violet again after a restart, and after Try it easier', () => {
    begin('ch03.game');
    stand(inner().level.goal);
    for (let run = 0; run < 2; run += 1) {
      h.shutdown();
      h.create();
      const drawn = watch();
      h.update(16);
      expect(words()).toBe('Garry is now: Gamma ray');
      expect(bodyColour(drawn())).toBe(VIOLET);
      stand(inner().level.goal);
      expect(bodyColour(drawn())).toBe(GREEN);
    }

    begin('ch03.game');
    greenFromLedge3();
    const drawn = watch();
    stand(3);
    expect(bodyColour(drawn())).toBe(GREEN);
    fall();
    fall();
    h.click(h.panelButton('Try it easier'));
    h.update(16);
    expect(words()).toBe('Garry is now: Gamma ray');
    expect(bodyColour(drawn())).toBe(VIOLET);
  });

  it('leaves Molly her own colour all the way home', () => {
    begin('ch08.game');
    const drawn = watch();
    stand(inner().level.goal);
    expect(bodyColour(drawn())).toBe(0x9c6b3c);
  });

  it.each([
    ['ch03.game', 3.5],
    // Her ears reach a little further than her orb.
    ['ch08.game', 0.095 * DRAWN_R + 3.5],
  ] as const)(
    'keeps the %s flag off the top edge, and its cloth above the winner',
    (id, past) => {
      begin(id);
      const drawn = watch();
      /** The top of the pole, and the foot of the cloth. */
      const flag = (): { top: number; cloth: number } => {
        const pole = drawn().find((c) => c.m === 'fillRect' && c.a[2] === 4)!;
        const cloth = drawn().find((c) => c.m === 'fillTriangle')!;
        return { top: pole.a[1]!, cloth: cloth.a[5]! };
      };
      for (let idx = 0; idx < inner().level.goal; idx += 1) {
        stand(idx);
        expect(flag().top, `ledge ${idx}`).toBeGreaterThanOrEqual(12);
      }
      stand(inner().level.goal);
      const hero = drawn().find((c) => c.m === 'fillCircle' && c.a[2] === DRAWN_R)!;
      expect(flag().top).toBeGreaterThanOrEqual(12);
      expect(flag().cloth).toBeLessThan(hero.a[1]! - DRAWN_R - past);
    },
  );

  /** The arrow heads drawn on the ledges' Graphics: each one's line style and points. */
  function arrows(calls: Call[]): { style: number[]; xs: number[] }[] {
    const out: { style: number[]; xs: number[] }[] = [];
    let style: number[] = [];
    let xs: number[] = [];
    for (const c of calls) {
      if (c.m === 'lineStyle') style = c.a;
      if (c.m === 'beginPath') xs = [];
      if (c.m === 'moveTo' || c.m === 'lineTo') xs.push(c.a[0]!);
      if (c.m === 'strokePath') out.push({ style, xs });
    }
    return out;
  }

  it('draws the way home arrows plain white in high contrast, until home is in sight', () => {
    begin('ch08.game', true);
    const drawn = watch();
    h.update(16);
    const found = arrows(drawn());
    expect(found).toHaveLength(2);
    for (const { style, xs } of found) {
      expect(style).toEqual([6, 0xffffff, 1]);
      expect(Math.min(...xs)).toBeGreaterThan(1200);
      expect(Math.max(...xs)).toBeLessThanOrEqual(1280);
      // They point to the right: the middle point reaches furthest.
      expect(xs[1]).toBeGreaterThan(xs[0]!);
      expect(xs[1]).toBeGreaterThan(xs[2]!);
    }
    stand(4);
    expect(arrows(drawn())).toHaveLength(0);
  });

  it('draws those arrows only in high contrast, and only on the run', () => {
    begin('ch08.game');
    let drawn = watch();
    h.update(16);
    // Otherwise they are part of the way hint's picture.
    expect(arrows(drawn())).toHaveLength(0);
    inner().onHighContrastChange(true);
    expect(arrows(drawn())).toHaveLength(2);
    inner().onHighContrastChange(false);
    expect(arrows(drawn())).toHaveLength(0);

    begin('ch03.game', true);
    drawn = watch();
    h.update(16);
    expect(arrows(drawn())).toHaveLength(0);
  });
});
