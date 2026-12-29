import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FakeEmitter } from '../testing/sceneHarness';
import { uiFont } from '../../../core/uiScale';
import { CHAPTERS } from '../../../story/chapters';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());
vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));

const { winSparkle } = await import('../winSparkle');

const { createSceneHarness, FakeNode } = await import('../testing/sceneHarness');
type FakeNode = InstanceType<typeof FakeNode>;
const {
  ZoneBandGame,
  bandBend,
  paintBand,
  paintTachyon,
  paintPlanet,
  paintStar,
  paintStarCorona,
  paintStarHalo,
} = await import('./ZoneBandGame');
const { CAST_GLYPHS } = await import('../castGlyph');
const { inBand } = await import('../../../core/zone');
const { MISSION_CLEAR } = await import('../MiniGameScene');
const { ZONE_LINES } = await import('../../../story/miniGameLines');

const spec: MiniGameSpec = {
  id: 'ch04.game',
  family: 'tap-sync',
  mission: 'Mission text',
  howToPlay: 'How to play text',
  hint: 'Shared hint text',
};
const init = {
  chapterId: 'ch04-escape-into-the-vacuum',
  spec,
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
} as MiniGameInit;

const ch05 = CHAPTERS.find((c) => c.miniGame.id === 'ch05.game');
if (!ch05) throw new Error('ch05.game is not in CHAPTERS');
/** The real ch05 run: its chapter id and its own spec, taken from the registry. */
const init05 = {
  chapterId: ch05.id,
  spec: ch05.miniGame,
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
} as MiniGameInit;

type H = ReturnType<typeof createSceneHarness<InstanceType<typeof ZoneBandGame>>>;

/** The points of each curved edge line in a recorded drawing. */
const edgeArcs = (calls: { m: string; a: unknown[] }[]): { x: number; y: number }[][] =>
  calls.filter((c) => c.m === 'strokePoints').map((c) => c.a[0] as { x: number; y: number }[]);
function prepare(h: H): void {
  expect(h.scene).toBeDefined();
}
/** A fresh hold attempt waits for a steer (T-2114): one frame of it starts the drift. */
function startSteering(h: H): void {
  const s = h.scene as unknown as { steer: number };
  s.steer = -0.2;
  h.update(50);
  s.steer = 0;
}
/** Plays a real win. Read the zone, not h.results, so a held win stays held. */
function playToWin(h: H): void {
  const s = h.scene as unknown as { steer: number; zone: { position: number; status: string } };
  const run = (): void => {
    for (let i = 0; i < 100; i += 1) h.update(50);
  };
  if (h.panelButton('Shoot')) {
    // Two shots win: one at strength 5, one at 6 from where the planet stopped.
    h.click(h.panelButton('Shoot'));
    run();
    h.click(h.panelButton('Stronger'));
    h.click(h.panelButton('Shoot'));
    run();
  } else {
    startSteering(h);
    for (let i = 0; i < 800 && s.zone.status !== 'won'; i += 1) {
      s.steer = s.zone.position > 0.5 ? -0.2 : 0;
      h.update(50);
    }
  }
  expect(s.zone.status).toBe('won');
}
/** One steer, then holding nothing: the planet drifts out of the band until the attempt fails. */
function forceMiss(h: H): void {
  startSteering(h);
  for (let i = 0; i < 5000 && h.panelButton('Try again')?.hidden !== false; i += 1) h.update(50);
}

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof ZoneBandGame>>>;
afterEach(() => {
  h?.restore();
  vi.mocked(winSparkle).mockClear();
});

describe('ZoneBandGame attempt panel', () => {
  it('shows the shared panel on a miss, Skip from the 2nd miss, and tears down', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    prepare(h);
    h.create();
    expect(h.panelButton('Try again')?.hidden ?? true).toBe(true);

    forceMiss(h);
    expect(h.panelButton('Try again')?.hidden).toBe(false);
    expect(h.panelButton('Skip for now')?.hidden).toBe(true);
    expect(h.panelButton('Retry')).toBeUndefined();
    expect(h.panelButton('Skip')).toBeUndefined();

    h.click(h.panelButton('Try again'));
    expect(h.panelButton('Try again')?.hidden).toBe(true);

    forceMiss(h);
    expect(h.panelButton('Skip for now')?.hidden).toBe(false);
    expect(h.cues).toEqual(['fail', 'fail']);
    h.click(h.panelButton('Skip for now'));
    expect(h.results).toEqual([
      {
        chapterId: 'ch04-escape-into-the-vacuum',
        miniGameId: 'ch04.game',
        outcome: 'skipped',
        failedAttempts: 2,
      },
    ]);

    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
    expect(h.windowListeners()).toBe(0);
    expect(h.sceneListeners()).toBe(0);
    expect(h.timers.every((t) => t.removed)).toBe(true);
    expect(h.tweens.every((t) => t.removed)).toBe(true);
  });
});

const key = (k: string) => ({ key: k, preventDefault: () => undefined });
const fire = (
  node: { listeners: Record<string, ((e?: unknown) => void)[]> } | undefined,
  type: string,
  k: string,
): void => {
  for (const fn of node?.listeners[type] ?? []) fn(key(k));
};

describe('ZoneBandGame keyboard control', () => {
  it('steers while Enter is held on a focused steer button', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    const away = h.panelButton('Away from star');
    const zone = () => (h.scene as unknown as { zone: { position: number } }).zone;
    const start = zone().position;
    fire(away, 'keydown', 'Enter');
    for (let i = 0; i < 5; i += 1) h.update(100);
    expect(zone().position - start).toBeGreaterThan(0.1);
    fire(away, 'keyup', 'Enter');
    const held = zone().position;
    for (let i = 0; i < 5; i += 1) h.update(100);
    expect(zone().position - held).toBeLessThan(0.05);
    h.shutdown();
    expect(h.windowListeners()).toBe(0);
  });

  it('lets a keyboard-only ch07 run choose two strengths and win', () => {
    const push = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;
    h = createSceneHarness(ZoneBandGame, { init: push });
    h.create();
    const text = () =>
      h.panelButton('Stronger') &&
      (h.scene as unknown as { strengthEl: { textContent: string } }).strengthEl.textContent;
    expect(text()).toBe('Strength 5 of 15');
    h.click(h.panelButton('Shoot'));
    for (let i = 0; i < 100; i += 1) h.update(50);
    expect(h.results).toEqual([]);
    h.click(h.panelButton('Stronger'));
    expect(text()).toBe('Strength 6 of 15');
    h.click(h.panelButton('Shoot'));
    for (let i = 0; i < 100; i += 1) h.update(50);
    expect(h.results[0]?.outcome).toBe('won');
    h.shutdown();
    expect(h.windowListeners()).toBe(0);
  });

  it('still handles arrow keys when a button has focus, but not its Enter or Space', () => {
    const onKey = (e: object): void =>
      (h.scene as unknown as { onKeyDown(e: object): void }).onKeyDown(e);
    const onButton = (k: string) => ({ key: k, target: { tagName: 'BUTTON' } });
    const push = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;
    h = createSceneHarness(ZoneBandGame, { init: push });
    h.create();
    const el = () => (h.scene as unknown as { strengthEl: { textContent: string } }).strengthEl;
    onKey(onButton('ArrowRight'));
    expect(el().textContent).toBe('Strength 6 of 15');
    onKey(onButton('ArrowLeft'));
    expect(el().textContent).toBe('Strength 5 of 15');
    onKey(onButton('Enter'));
    expect((h.scene as unknown as { zone: { shotsLeft: number } }).zone.shotsLeft).toBe(3);
    h.shutdown();
    h.restore();

    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    onKey(onButton('ArrowRight'));
    expect((h.scene as unknown as { steer: number }).steer).toBe(1);
  });
});

describe('ZoneBandGame push mode focus', () => {
  const push = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;
  const active = (): unknown => (document as unknown as { activeElement: unknown }).activeElement;

  it('focuses Shoot at start and after a retry, so Space shoots', () => {
    h = createSceneHarness(ZoneBandGame, { init: push });
    h.create();
    expect(active()).toBe(h.panelButton('Shoot'));
    h.panelButton('Weaker')?.focus();
    (h.scene as unknown as { resetAttempt(): void }).resetAttempt();
    expect(active()).toBe(h.panelButton('Shoot'));
    h.shutdown();
  });
});

describe('ZoneBandGame aria-keyshortcuts', () => {
  const keys = (label: string): string | undefined =>
    h.panelButton(label)?.attrs['aria-keyshortcuts'];
  const push = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;

  it('names the bound keys on the steer buttons, and again after a restart', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    for (let round = 0; round < 2; round += 1) {
      expect(keys('Toward star')).toBe('ArrowLeft Enter Space');
      expect(keys('Away from star')).toBe('ArrowRight Enter Space');
      h.shutdown();
      h.create();
    }
  });

  it('names the bound keys on the strength and shoot buttons, and after a restart', () => {
    h = createSceneHarness(ZoneBandGame, { init: push });
    h.create();
    for (let round = 0; round < 2; round += 1) {
      expect(keys('Weaker')).toBe('ArrowLeft ArrowDown');
      expect(keys('Stronger')).toBe('ArrowRight ArrowUp');
      expect(keys('Shoot')).toBe('Enter Space');
      h.shutdown();
      h.create();
    }
  });
});

describe('ZoneBandGame Try it easier', () => {
  it('retries with the gentle zone config', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    const cfg = (): { graceMs: number; bandMin: number; bandMax: number } =>
      (
        h.scene as unknown as {
          zone: { config: { graceMs: number; bandMin: number; bandMax: number } };
        }
      ).zone.config;
    const before = { ...cfg() };
    forceMiss(h);
    h.click(h.panelButton('Try it easier'));
    expect(cfg()).not.toEqual(before);
    expect(cfg().bandMax - cfg().bandMin).toBeGreaterThan(before.bandMax - before.bandMin);
  });
});

describe('ZoneBandGame reduced motion and non-colour cue', () => {
  type Priv = {
    reduced: boolean;
    zoneEl: { textContent: string; attrs: Record<string, string> };
    dom: { all(): { attrs: Record<string, string> }[] };
    zone: { position: number; config: { bandMin: number; bandMax: number } };
    onReducedMotionChange(on: boolean): void;
  };
  it('follows a live reduced-motion toggle', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    const s = h.scene as unknown as Priv;
    expect(s.reduced).toBe(false);
    s.onReducedMotionChange(true);
    expect(s.reduced).toBe(true);
    s.onReducedMotionChange(false);
    expect(s.reduced).toBe(false);
    h.shutdown();
  });

  it('shows "In the zone" in a polite live region only while inside the band', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    const s = h.scene as unknown as Priv;
    const upd = (now: number): void =>
      (h.scene as unknown as { update(t: number, d: number): void }).update(now, 16);
    // One polite region (the wrapper holding both lines), not one per line.
    expect(s.dom.all().filter((n) => n.attrs['aria-live'] === 'polite')).toHaveLength(1);
    s.zone.position = 0;
    upd(5000);
    expect(s.zoneEl.textContent).toBe('');
    s.zone.position = (s.zone.config.bandMin + s.zone.config.bandMax) / 2;
    upd(6000);
    expect(s.zoneEl.textContent).toBe('In the zone');
    s.zone.position = 0;
    upd(7000);
    expect(s.zoneEl.textContent).toBe('');
    h.shutdown();
  });

  it('announces only on entry, at least 1.5 s apart, and clears on exit', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    const s = h.scene as unknown as Priv;
    const mid = (s.zone.config.bandMin + s.zone.config.bandMax) / 2;
    const upd = (now: number): void =>
      (h.scene as unknown as { update(t: number, d: number): void }).update(now, 16);
    const step = (pos: number, now: number): void => {
      s.zone.position = pos;
      (h.scene as unknown as { update(t: number, d: number): void }).update(now, 16);
    };
    step(mid, 100);
    expect(s.zoneEl.textContent).toBe('In the zone');
    step(0, 200);
    expect(s.zoneEl.textContent).toBe('');
    step(mid, 600); // re-entry 500 ms after the announcement: held back
    expect(s.zoneEl.textContent).toBe('');
    step(0, 700);
    step(mid, 1700); // 1600 ms after the first announcement: allowed
    expect(s.zoneEl.textContent).toBe('In the zone');
    s.zone.position = mid;
    upd(5000);
    expect(s.zoneEl.textContent).toBe('In the zone');
    forceMiss(h);
    expect(s.zoneEl.textContent).toBe('');
    h.shutdown();
  });
});

describe('ZoneBandGame teardown and steering reset', () => {
  /** Records window listeners by type so the test can fire them and count the survivors. */
  function trackWindow(): { live(type: string): ((e: unknown) => void)[] } {
    const w = (globalThis as unknown as { window: Record<string, unknown> }).window;
    const live = new Map<string, Set<(e: unknown) => void>>();
    const add = w.addEventListener as (t: string, f: (e: unknown) => void) => void;
    const rem = w.removeEventListener as (t: string, f: (e: unknown) => void) => void;
    w.addEventListener = (t: string, f: (e: unknown) => void) => {
      (live.get(t) ?? live.set(t, new Set()).get(t)!).add(f);
      add(t, f);
    };
    w.removeEventListener = (t: string, f: (e: unknown) => void) => {
      live.get(t)?.delete(f);
      rem(t, f);
    };
    return { live: (t) => [...(live.get(t) ?? [])] };
  }
  const steer = (): number => (h.scene as unknown as { steer: number }).steer;

  it.each(['pointerup', 'pointercancel'])(
    'stops a pointer press on a window %s, the button being gone, for that pointer only',
    (end) => {
      h = createSceneHarness(ZoneBandGame, { init });
      const win = trackWindow();
      h.create();
      const down = h.panelButton('Away from star') as unknown as {
        listeners: Record<string, ((e: unknown) => void)[]>;
      };
      for (const fn of down.listeners['pointerdown'] ?? []) fn({ pointerId: 7, button: 0 });
      // A second finger lifting elsewhere leaves the held one steering.
      for (const fn of win.live(end)) fn({ pointerId: 8 });
      expect(steer()).toBe(1);
      for (const fn of win.live(end)) fn({ pointerId: 7 });
      expect(steer()).toBe(0);
      h.shutdown();
      expect(win.live(end)).toHaveLength(0);
    },
  );

  it.each([
    ['right button', { button: 2 }],
    ['ctrl press', { button: 0, ctrlKey: true }],
  ])('does not steer on a %s, whose menu can swallow the release', (_name, event) => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    const away = h.panelButton('Away from star') as unknown as {
      listeners: Record<string, ((e: unknown) => void)[]>;
    };
    for (const fn of away.listeners['pointerdown'] ?? []) fn(event);
    expect(steer()).toBe(0);
  });

  it('removes its window keydown and keyup listeners on shutdown', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    const win = trackWindow();
    h.create();
    expect(win.live('keydown')).toHaveLength(1);
    expect(win.live('keyup')).toHaveLength(1);
    win.live('keydown')[0]?.(key('ArrowRight'));
    expect(steer()).toBe(1);
    win.live('keyup')[0]?.(key('ArrowRight'));
    expect(steer()).toBe(0);
    h.shutdown();
    expect(win.live('keydown')).toHaveLength(0);
    expect(win.live('keyup')).toHaveLength(0);
    expect(h.liveDomNodes()).toBe(0);
  });

  it('ignores an arrow whose target is inside a role=dialog element', () => {
    const push = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;
    h = createSceneHarness(ZoneBandGame, { init: push });
    const win = trackWindow();
    h.create();
    const strength = (): number => (h.scene as unknown as { strength: number }).strength;
    const before = strength();
    const inDialog = { closest: (sel: string) => (sel === '[role=dialog]' ? {} : null) };
    win.live('keydown')[0]?.({ ...key('ArrowRight'), target: inDialog });
    expect(strength()).toBe(before);
    // The same key with a target outside any dialog still counts.
    win.live('keydown')[0]?.({ ...key('ArrowRight'), target: { closest: () => null } });
    expect(strength()).toBe(before + 1);
    h.shutdown();
  });

  it('removes its own pointer handlers on shutdown, but keeps an outside listener', () => {
    const push = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;
    h = createSceneHarness(ZoneBandGame, { init: push });
    h.create();
    const input = (
      h.scene as unknown as {
        input: { on(e: string, f: () => void): void; emit(e: string, p?: object): boolean };
      }
    ).input;
    const sc = h.scene as unknown as { dragStart: number | null };
    const outside = vi.fn();
    input.on('pointerdown', outside);
    h.shutdown();
    expect(sc.dragStart).toBeNull();
    input.emit('pointerdown', { worldX: 500 });
    expect(sc.dragStart).toBeNull();
    input.emit('pointerup', { worldX: 900 });
    expect(sc.dragStart).toBeNull();
    expect(h.results).toEqual([]);
    expect(outside).toHaveBeenCalledTimes(1);
    // A leftover release handler would clear a drag it finds; plant one and emit each release.
    for (const ev of ['pointerup', 'pointerupoutside']) {
      sc.dragStart = 500;
      input.emit(ev, { worldX: 900 });
      expect(sc.dragStart, `${ev} handler left behind`).toBe(500);
    }
    expect(h.results).toEqual([]);
  });

  describe('push drag release', () => {
    type Sc = {
      dragStart: number | null;
      fire(p: number): void;
      input: { emit(e: string, p?: object): boolean };
      game: { events: { emit(e: string): boolean } };
    };
    const start = (): { sc: Sc; fire: ReturnType<typeof vi.fn> } => {
      const push = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;
      h = createSceneHarness(ZoneBandGame, { init: push });
      h.create();
      const sc = h.scene as unknown as Sc;
      const fire = vi.spyOn(sc, 'fire');
      return { sc, fire };
    };

    it('drops a drag on blur so the next pointerup shoots nothing', () => {
      const { sc, fire } = start();
      sc.input.emit('pointerdown', { worldX: 400 });
      expect(sc.dragStart).toBe(400);
      sc.game.events.emit('blur');
      sc.input.emit('pointerup', { worldX: 900 });
      expect(fire).not.toHaveBeenCalled();
      expect(sc.dragStart).toBeNull();
      h.shutdown();
    });

    it('shoots once when the drag is released outside the canvas', () => {
      const { sc, fire } = start();
      sc.input.emit('pointerdown', { worldX: 400 });
      sc.input.emit('pointerupoutside', { worldX: 900 });
      expect(fire).toHaveBeenCalledTimes(1);
      expect(sc.dragStart).toBeNull();
      h.shutdown();
    });
  });

  it('puts steering back to 0 on blur or pointerleave of a steer button', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    const toward = h.panelButton('Toward star');
    const away = h.panelButton('Away from star');
    fire(toward, 'pointerdown', '');
    expect(steer()).toBe(-1);
    fire(toward, 'pointerleave', '');
    expect(steer()).toBe(0);
    fire(away, 'keydown', 'Enter');
    expect(steer()).toBe(1);
    fire(away, 'blur', '');
    expect(steer()).toBe(0);
    h.shutdown();
  });

  it('releases a steer button on pointercancel and blocks browser touch gestures', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    const toward = h.panelButton('Toward star');
    fire(toward, 'pointerdown', '');
    expect(steer()).toBe(-1);
    fire(toward, 'pointercancel', '');
    expect(steer()).toBe(0);
    expect(toward?.style.touchAction).toBe('none');
    h.shutdown();
  });
});

/** Records every Graphics call so a test can see which shapes were drawn, not their colours. */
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

describe('ZoneBandGame colour-only cues (docs/ACCESSIBILITY.md Gap 4)', () => {
  type P = {
    gfx: unknown;
    msg: { textContent: string };
    zone: { position: number; config: { bandMin: number; bandMax: number } };
  };

  it('marks the teal band with two white edge lines, so it reads by shape', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    const s = h.scene as unknown as P;
    const rec = recorder();
    s.gfx = rec.gfx;
    h.update(16);
    const { bandMin, bandMax } = s.zone.config;
    const lines = edgeArcs(rec.calls);
    expect(lines).toHaveLength(2);
    [160 + 960 * bandMin, 160 + 960 * bandMax].forEach((edge, i) => {
      const line = lines[i]!;
      // Exactly on the judged edge where the planet travels, top to bottom of the picture.
      expect(line.find((p) => p.y === 380)!.x).toBe(edge);
      expect([line[0]!.y, line.at(-1)!.y]).toEqual([290, 470]);
      for (const p of line) expect(p.x).toBeCloseTo(edge - bandBend(p.y - 380));
      // Curved: the ends lie back towards the star.
      expect(line[0]!.x).toBeLessThan(edge - 15);
    });
    expect(rec.calls.some((c) => c.m === 'lineStyle' && c.a[0] === 4 && c.a[1] === 0xffffff)).toBe(
      true,
    );
    h.shutdown();
  });

  it('says the state in text: a hint while playing and "In the zone" inside the band', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    const s = h.scene as unknown as P & { zoneEl: { textContent: string } };
    s.zone.position = 0;
    h.update(2000);
    expect(s.msg.textContent).not.toBe('');
    expect(s.zoneEl.textContent).toBe('');
    s.zone.position = (s.zone.config.bandMin + s.zone.config.bandMax) / 2;
    h.update(2000);
    expect(s.zoneEl.textContent).toBe('In the zone');
    h.shutdown();
  });

  it('says a miss in text through the live region', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    forceMiss(h);
    expect((h.scene as unknown as P).msg.textContent).not.toBe('');
    h.shutdown();
  });
});

describe('ZoneBandGame water cue (ch05)', () => {
  it('shows steam and the boiling line when hot, ice and the freezing line when cold', () => {
    h = createSceneHarness(ZoneBandGame, { init: init05 });
    h.create();
    const sc = h.scene as unknown as {
      edgeCue: string | null;
      msg: { textContent: string };
      zone: { position: number };
    };
    sc.zone = { ...sc.zone, position: 0.05 } as typeof sc.zone;
    h.update(16);
    expect(sc.edgeCue).toBe('steam');
    expect(sc.msg.textContent).toMatch(/boils away/);
    sc.zone = { ...sc.zone, position: 0.95 } as typeof sc.zone;
    h.update(16);
    expect(sc.edgeCue).toBe('ice');
    expect(sc.msg.textContent).toMatch(/freezes/);
    sc.zone = { ...sc.zone, position: 0.5 } as typeof sc.zone;
    h.update(16);
    expect(sc.edgeCue).toBeNull();
  });
});

describe('ZoneBandGame steam cue motion', () => {
  type Puffs = { clock: number; steamPuff(i: number): { lift: number; alpha: number } };
  it('is static with reduced motion on', () => {
    h = createSceneHarness(ZoneBandGame, {
      init: { ...init, reducedMotion: true } as MiniGameInit,
    });
    h.create();
    const sc = h.scene as unknown as Puffs;
    for (const clock of [0, 400, 1234]) {
      sc.clock = clock;
      expect(sc.steamPuff(1)).toEqual({ lift: 0, alpha: 0.8 });
    }
  });

  it('moves slowly when motion is on, never jumping and never faint', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    const sc = h.scene as unknown as Puffs;
    for (const i of [0, 1, 2]) {
      sc.clock = 0;
      let last = sc.steamPuff(i);
      // Two whole cycles, one frame at a time: across each wrap too.
      for (let clock = 16; clock <= 3200; clock += 16) {
        sc.clock = clock;
        const now = sc.steamPuff(i);
        expect(Math.abs(now.lift - last.lift)).toBeLessThan(0.5);
        expect(Math.abs(now.alpha - last.alpha)).toBeLessThan(0.01);
        expect(now.alpha).toBeGreaterThanOrEqual(0.7);
        expect(now.alpha).toBeLessThanOrEqual(0.95);
        last = now;
      }
    }
    sc.clock = 800;
    expect(sc.steamPuff(0).lift).toBeCloseTo(12);
  });
});

describe('ZoneBandGame second hold (ch05)', () => {
  type Z = { zone: { round: number; status: string } };
  const zoneOf = (): Z['zone'] => (h.scene as unknown as Z).zone;
  /** Steer against the drift so the planet stays in the band. */
  function holdRound(round: number): void {
    const sc = h.scene as unknown as { steer: number; zone: { position: number; round: number } };
    // The second hold must start by itself: only the first needs a steer.
    if (round === 1) startSteering(h);
    for (let i = 0; i < 400 && sc.zone.round === round && h.results.length === 0; i += 1) {
      sc.steer = sc.zone.position > 0.5 ? -0.2 : 0;
      h.update(50);
    }
  }
  it('plays on after the first hold and wins after the second', () => {
    h = createSceneHarness(ZoneBandGame, { init: init05 });
    h.create();
    holdRound(1);
    expect(zoneOf().round).toBe(2);
    expect(zoneOf().status).toBe('playing');
    expect(h.results).toEqual([]);
    holdRound(2);
    expect(h.results[0]?.outcome).toBe('won');
  });
  it('keeps round 2 on Try again', () => {
    h = createSceneHarness(ZoneBandGame, { init: init05 });
    h.create();
    holdRound(1);
    forceMiss(h);
    h.click(h.panelButton('Try again'));
    expect(zoneOf().round).toBe(2);
  });
});

describe('ZoneBandGame waits for the first steer (T-2114)', () => {
  type Inner = {
    steer: number;
    zone: { position: number; status: string; inBandMs: number; outMs: number; round: number };
  };
  const inner = (): Inner => h.scene as unknown as Inner;
  const run = (ms: number): void => {
    for (let t = 0; t < ms; t += 50) h.update(50);
  };
  const open = (): void => {
    h = createSceneHarness(ZoneBandGame, { init: init05 });
    h.create();
  };
  /** Nothing moved, counted or ended. */
  const expectUntouched = (round = 1): void => {
    expect(inner().zone).toMatchObject({
      position: 0.5,
      inBandMs: 0,
      outMs: 0,
      status: 'playing',
      round,
    });
    expect(h.panelButton('Try again')?.hidden ?? true).toBe(true);
    expect(h.results).toEqual([]);
    expect(h.cues).toEqual([]);
  };
  const expectDrifting = (): void => {
    const at = inner().zone.position;
    run(500);
    expect(inner().zone.position).toBeGreaterThan(at);
  };

  it('holds the planet for 60 s with no steering', () => {
    open();
    run(60_000);
    expectUntouched();
  });

  const press = (label: string, type: string, event: object): void => {
    for (const fn of h.panelButton(label)?.listeners[type] ?? []) fn(event as never);
  };
  it.each<[string, () => void, () => void]>([
    [
      'the left arrow',
      // The window keydown alone holds the arrow down; press() ends with its keyup.
      () => (h.scene as unknown as { onKeyDown(e: object): void }).onKeyDown(key('ArrowLeft')),
      () => h.press('ArrowLeft'),
    ],
    [
      'a pointer or touch on a button',
      () => press('Toward star', 'pointerdown', { pointerId: 3, pointerType: 'touch', button: 0 }),
      () => press('Toward star', 'pointerup', { pointerId: 3 }),
    ],
    [
      'Enter on a button',
      () => press('Away from star', 'keydown', key('Enter')),
      () => press('Away from star', 'keyup', key('Enter')),
    ],
  ])('starts on %s, then drifts on after it is let go', (_name, down, up) => {
    open();
    run(5000);
    down();
    run(200);
    expect(inner().zone.position).not.toBe(0.5);
    up();
    expect(inner().steer).toBe(0);
    expectDrifting();
  });

  it.each(['Try again', 'Try it easier'])('waits again after %s', (label) => {
    open();
    forceMiss(h);
    h.click(h.panelButton(label));
    const fresh = { ...inner().zone };
    run(60_000);
    expect(inner().zone).toEqual(fresh);
    expect(inner().zone).toMatchObject({ inBandMs: 0, status: 'playing' });
    startSteering(h);
    expectDrifting();
  });

  it.each<[string, () => void]>([
    ['an arrow key', () => h.press('ArrowRight')],
    [
      'a pointer or touch',
      () => {
        press('Away from star', 'pointerdown', { pointerId: 3, pointerType: 'touch', button: 0 });
        press('Away from star', 'pointerup', { pointerId: 3 });
      },
    ],
    [
      'Enter on a button',
      () => {
        press('Away from star', 'keydown', key('Enter'));
        press('Away from star', 'keyup', key('Enter'));
      },
    ],
  ])('starts on %s let go before any frame sees it', (_name, tap) => {
    open();
    run(5000);
    tap();
    expect(inner().steer).toBe(0);
    expectUntouched();
    expectDrifting();
  });

  it.each(['Toward star', 'Away from star'])(
    'starts on a bare click on %s, so that Skip can still be reached',
    (label) => {
      open();
      for (let miss = 1; miss <= 2; miss += 1) {
        run(10_000);
        expect(inner().zone).toMatchObject({ position: 0.5, inBandMs: 0, status: 'playing' });
        h.click(h.panelButton(label));
        // The click alone moves nothing: from there only the drift does.
        expect(inner().zone.position).toBe(0.5);
        expect(inner().steer).toBe(0);
        run(10_000);
        expect(inner().zone.status).toBe('failed');
        if (miss === 1) h.click(h.panelButton('Try again'));
      }
      expect(h.panelButton('Skip for now')?.hidden).toBe(false);
    },
  );

  it('does not start on a let-go with no press, or when the game lets go of a held key', () => {
    open();
    // The Enter that pressed Try again is let go on a steer button, and a mouse passes over one.
    press('Toward star', 'keyup', key('Enter'));
    press('Toward star', 'pointerup', { pointerId: 3 });
    press('Away from star', 'pointerleave', { pointerId: 3 });
    // A key still down when the window loses focus was not let go by the child.
    (h.scene as unknown as { onKeyDown(e: object): void }).onKeyDown(key('ArrowLeft'));
    (h.scene as unknown as { releaseHeldInput(): void }).releaseHeldInput();
    run(60_000);
    expectUntouched();
  });

  it('does not start on a press or a click while the hint is open, nor on its Close', () => {
    open();
    h.click(h.panelButton('Hint'));
    h.press('ArrowRight');
    h.click(h.panelButton('Away from star'));
    h.click(h.panelButton('Close'));
    run(60_000);
    expectUntouched();
  });

  it('starts the second hold at once', () => {
    open();
    startSteering(h);
    for (let i = 0; i < 400 && inner().zone.round === 1; i += 1) {
      inner().steer = inner().zone.position > 0.5 ? -0.2 : 0;
      h.update(50);
    }
    expect(inner().zone.round).toBe(2);
    inner().steer = 0;
    expectDrifting();
  });

  it('waits again after a restart, with no more window listeners', () => {
    open();
    const listeners = h.windowListeners();
    for (let round = 0; round < 2; round += 1) {
      startSteering(h);
      expectDrifting();
      h.shutdown();
      h.create();
      expect(h.windowListeners()).toBe(listeners);
      run(10_000);
      expectUntouched();
    }
  });
});

describe('ZoneBandGame held keys and win sparkle', () => {
  it('fires once for a held Space (repeat events ignored)', () => {
    const push = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;
    h = createSceneHarness(ZoneBandGame, { init: push });
    h.create();
    const onKey = (e: object): void =>
      (h.scene as unknown as { onKeyDown(e: object): void }).onKeyDown(e);
    const fire = vi.spyOn(h.scene as unknown as { fire(p: number): void }, 'fire');
    onKey({ key: ' ', repeat: false });
    onKey({ key: ' ', repeat: true });
    onKey({ key: ' ', repeat: true });
    expect(fire).toHaveBeenCalledTimes(1);
    h.shutdown();
  });

  for (const reducedMotion of [false, true]) {
    it(`sparkles once on a win (reduced motion ${reducedMotion})`, () => {
      h = createSceneHarness(ZoneBandGame, {
        init: { ...init, reducedMotion } as MiniGameInit,
      });
      h.create();
      const sc = h.scene as unknown as { steer: number; zone: { position: number; round: number } };
      startSteering(h);
      for (let i = 0; i < 800 && h.results.length === 0; i += 1) {
        sc.steer = sc.zone.position > 0.5 ? -0.2 : 0;
        h.update(50);
      }
      expect(h.results[0]?.outcome).toBe('won');
      expect(winSparkle).toHaveBeenCalledTimes(1);
      expect(vi.mocked(winSparkle).mock.calls[0]?.[3]).toBe(reducedMotion);
      h.shutdown();
    });
  }
});

describe('ZoneBandGame high contrast', () => {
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
    h = createSceneHarness(ZoneBandGame, { init });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    (h.scene as unknown as { add: Record<string, unknown> }).add.graphics = () => proxy;
    h.create();
    calls.length = 0;
    h.update(1);
    h.shutdown();
    return calls;
  }

  it('draws the band opaque with a 3 px white outline, and the frame likewise, when on', () => {
    const calls = frame(true);
    const band = calls.find((c) => c.m === 'fillStyle' && c.a[0] === 0x2a9d8f)?.a as number[];
    expect(band[1]).toBe(1);
    const frameStyle = calls.filter((c) => c.m === 'lineStyle').at(-1)?.a as number[];
    expect(frameStyle[0]).toBeGreaterThanOrEqual(3);
    expect(frameStyle[1]).toBe(0xffffff);
    expect(frameStyle[2]).toBe(1);
    const bandOutline = calls.find((c) => c.m === 'lineStyle' && c.a[0] === 3)?.a as number[];
    expect(bandOutline[2]).toBe(1);
    expect(calls.filter((c) => c.m === 'strokeRect').length).toBe(2);
  });

  it('draws no canvas frame and no flat band on the dynamic layer when off', () => {
    const calls = frame(false);
    expect(calls.some((c) => c.m === 'strokeRect')).toBe(false);
    expect(calls.some((c) => c.m === 'fillStyle' && c.a[0] === 0x2a9d8f)).toBe(false);
  });
});

describe('ZoneBandGame strength readout (push mode)', () => {
  const push = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;

  it('has exactly one live element, and the buttons describe themselves by the readout', () => {
    h = createSceneHarness(ZoneBandGame, { init: push });
    h.create();
    const live = (n: { attrs: Record<string, string> }): boolean =>
      n.attrs['aria-live'] !== undefined || ['status', 'alert', 'log'].includes(n.attrs.role ?? '');
    const nodes = (
      h.scene as unknown as { dom: { all(): { attrs: Record<string, string> }[] } }
    ).dom.all();
    expect(nodes.filter(live)).toHaveLength(1);
    const readout = (h.scene as unknown as { strengthEl: { attrs: Record<string, string> } })
      .strengthEl;
    const id = readout.attrs.id;
    expect(id).toBeTruthy();
    expect(h.panelButton('Weaker')?.attrs['aria-describedby']).toBe(id);
    expect(h.panelButton('Stronger')?.attrs['aria-describedby']).toBe(id);
    h.shutdown();
  });

  type Node = { textContent: string; attrs: Record<string, string>; all(): Node[] };
  /** Strength lines inside the status region, wherever they sit in it. */
  const heard = (): string[] =>
    (h.scene as unknown as { dom: Node }).dom
      .all()
      .find((n) => n.attrs.role === 'status')!
      .all()
      .map((n) => n.textContent)
      .filter((t) => /Strength \d+ of \d+/.test(t));
  const onKey = (k: string): void =>
    (h.scene as unknown as { onKeyDown(e: object): void }).onKeyDown(key(k));

  it('puts a changed strength in the status region, and describes Shoot by the readout', () => {
    h = createSceneHarness(ZoneBandGame, { init: push });
    h.create();
    expect(h.panelButton('Shoot')?.attrs['aria-describedby']).toBe('zone-strength');
    expect(heard()).toEqual([]);
    h.click(h.panelButton('Stronger'));
    expect(heard()).toEqual(['Strength 6 of 15']);
    h.click(h.panelButton('Weaker'));
    expect(heard()).toEqual(['Strength 5 of 15']);
    onKey('ArrowUp');
    expect(heard()).toEqual(['Strength 6 of 15']);
    onKey('ArrowDown');
    expect(heard()).toEqual(['Strength 5 of 15']);
    h.shutdown();
  });

  it('clears the heard strength on a shot, on an attempt reset and on a restart', () => {
    h = createSceneHarness(ZoneBandGame, { init: push });
    h.create();
    h.click(h.panelButton('Stronger'));
    h.click(h.panelButton('Shoot'));
    expect(heard()).toEqual([]);
    h.click(h.panelButton('Stronger'));
    expect(heard()).toHaveLength(1);
    (h.scene as unknown as { resetAttempt(): void }).resetAttempt();
    expect(heard()).toEqual([]);
    h.click(h.panelButton('Stronger'));
    h.shutdown();
    h.create();
    expect(heard()).toEqual([]);
    h.shutdown();
  });

  it('writes nothing new on a press at either limit', () => {
    h = createSceneHarness(ZoneBandGame, { init: push });
    h.create();
    for (const [label, limit] of [
      ['Stronger', 'Strength 15 of 15'],
      ['Weaker', 'Strength 1 of 15'],
    ] as const) {
      for (let i = 0; i < 20; i += 1) h.click(h.panelButton(label));
      expect(heard()).toEqual([limit]);
      // A reset empties the line, so a write at the limit would show up.
      (h.scene as unknown as { resetAttempt(): void }).resetAttempt();
      h.click(h.panelButton(label));
      expect(heard()).toEqual([]);
    }
    h.shutdown();
  });
});

describe('ZoneBandGame closing the hint', () => {
  const push = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;

  it.each(['Close', 'Escape'])('after %s, Space shoots and the hint stays closed', (how) => {
    h = createSceneHarness(ZoneBandGame, { init: push });
    h.create();
    h.click(h.panelButton('Hint'));
    if (how === 'Close') h.click(h.panelButton('Close'));
    else h.press('Escape');
    h.press(' ');
    expect((h.scene as unknown as { zone: { shotsLeft: number } }).zone.shotsLeft).toBe(2);
    expect(h.panelButton('Hint')?.attrs['aria-expanded']).toBe('false');
  });

  it('focuses the first steer button after Close in hold mode', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    h.click(h.panelButton('Hint'));
    h.click(h.panelButton('Close'));
    expect((document as unknown as { activeElement: unknown }).activeElement).toBe(
      h.panelButton('Toward star'),
    );
  });
});

describe('ZoneBandGame status region', () => {
  it('is not atomic, so a strength change does not re-read the hint', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    const nodes = (
      h.scene as unknown as { dom: { all(): { attrs: Record<string, string> }[] } }
    ).dom.all();
    expect(nodes.find((n) => n.attrs.role === 'status')?.attrs['aria-atomic']).toBe('false');
  });
});

describe('ZoneBandGame while the hint is open', () => {
  interface Inner {
    zone: { position: number; status: string };
    steer: number;
    dragStart: number | null;
    clock: number;
    noteUntil: number;
  }
  const inner = (): Inner => h.scene as unknown as Inner;
  const pointer = (ev: string, worldX: number): void => {
    (h.scene as unknown as { input: { emit(e: string, p: { worldX: number }): void } }).input.emit(
      ev,
      { worldX },
    );
  };
  const start = (i: MiniGameInit): void => {
    h = createSceneHarness(ZoneBandGame, { init: i });
    h.create();
    h.update(16);
  };
  const run = (frames: number): void => {
    for (let i = 0; i < frames; i += 1) h.update(50);
  };
  const init07 = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;

  it.each(['Close', 'Escape', 'Hint'])('holds the planet until %s ends the hint', (how) => {
    start(init05);
    startSteering(h);
    h.click(h.panelButton('Hint'));
    const before = { ...inner().zone };
    run(200);
    expect(inner().zone).toEqual(before);
    expect(h.cues).toEqual([]);
    expect(h.panelButton('Try again')?.hidden ?? true).toBe(true);

    if (how === 'Escape') h.press('Escape');
    else h.click(h.panelButton(how));
    h.update(16);
    expect(inner().zone.position).not.toBe(before.position);
  });

  it('drops a held direction when the hint opens', () => {
    start(init05);
    inner().steer = 1;
    h.click(h.panelButton('Hint'));
    expect(inner().steer).toBe(0);
  });

  it('ignores a shot by button, key or drag, and takes one after closing', () => {
    start(init07);
    // A drag begun before the hint opened is dropped with it.
    pointer('pointerdown', 600);
    h.click(h.panelButton('Hint'));
    const before = { ...inner().zone };
    pointer('pointerup', 300);
    h.click(h.panelButton('Shoot'));
    h.blur();
    h.press(' ');
    h.press('Enter');
    pointer('pointerdown', 600);
    pointer('pointerup', 300);
    // Pressed with the hint up, let go after it closed: still not a shot.
    pointer('pointerdown', 600);
    h.click(h.panelButton('Close'));
    pointer('pointerup', 300);
    expect(inner().zone).toEqual(before);

    h.click(h.panelButton('Shoot'));
    expect(inner().zone).not.toEqual(before);
  });

  it('keeps the time left on a note, so closing does not jump past it', () => {
    start(init05);
    inner().noteUntil = inner().clock + 2000;
    h.click(h.panelButton('Hint'));
    run(100);
    expect(inner().noteUntil - h.scene.time.now).toBe(2000);
  });
});

describe('ZoneBandGame held Enter and Space on its buttons', () => {
  const push = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;
  /** Runs a button's own keydown listeners; true when one of them prevented the browser's click. */
  const prevented = (label: string, k: string, repeat: boolean): boolean => {
    let stopped = false;
    const e = { key: k, repeat, preventDefault: () => (stopped = true) };
    for (const fn of h.panelButton(label)?.listeners.keydown ?? []) fn(e);
    return stopped;
  };
  const zone = (): { shotsLeft: number } =>
    (h.scene as unknown as { zone: { shotsLeft: number } }).zone;

  it.each(['Enter', ' '])(
    'swallows a repeated %j on Shoot and the strength buttons; a fresh press shoots',
    (k) => {
      h = createSceneHarness(ZoneBandGame, { init: push });
      h.create();
      for (const label of ['Shoot', 'Weaker', 'Stronger']) {
        expect(prevented(label, k, true), `${label} repeat`).toBe(true);
        expect(prevented(label, k, false), `${label} fresh press`).toBe(false);
      }
      const before = zone().shotsLeft;
      h.press(k);
      expect(zone().shotsLeft).toBe(before - 1);
    },
  );

  it.each(['Enter', ' '])(
    'does not start steering on a %j repeat carried over from another button',
    (k) => {
      h = createSceneHarness(ZoneBandGame, { init });
      h.create();
      const steer = (): number => (h.scene as unknown as { steer: number }).steer;
      for (const label of ['Toward star', 'Away from star']) {
        expect(prevented(label, k, true)).toBe(true);
        expect(steer()).toBe(0);
      }
      // A fresh press steers, and the repeats of that same press keep it steering.
      prevented('Away from star', k, false);
      prevented('Away from star', k, true);
      expect(steer()).toBe(1);
    },
  );
});

describe('ZoneBandGame pointer leaving while a key steers', () => {
  const steer = (): number => (h.scene as unknown as { steer: number }).steer;
  const POINTER_ENDS = ['pointerleave', 'pointerup', 'pointercancel'];

  it.each(POINTER_ENDS)(
    'keeps a held Enter steering through %s, until the key is let go',
    (end) => {
      h = createSceneHarness(ZoneBandGame, { init });
      h.create();
      const away = h.panelButton('Away from star');
      fire(away, 'keydown', 'Enter');
      fire(away, end, '');
      expect(steer()).toBe(1);
      fire(away, 'keyup', 'Enter');
      expect(steer()).toBe(0);
    },
  );

  it.each(POINTER_ENDS)('keeps a held arrow key steering through %s', (end) => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    // The window keydown alone: the arrow is still down.
    (h.scene as unknown as { onKeyDown(e: object): void }).onKeyDown(key('ArrowRight'));
    fire(h.panelButton('Toward star'), end, '');
    expect(steer()).toBe(1);
    // A whole press ends with its keyup, which stops the steering.
    h.press('ArrowRight');
    expect(steer()).toBe(0);
  });

  it.each(POINTER_ENDS)('still stops a pointer press on %s, after a key has steered', (end) => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    const toward = h.panelButton('Toward star');
    fire(toward, 'keydown', ' ');
    fire(toward, 'keyup', ' ');
    fire(toward, 'pointerdown', '');
    expect(steer()).toBe(-1);
    fire(toward, end, '');
    expect(steer()).toBe(0);
  });
});

describe('ZoneBandGame focus moving while a button is held', () => {
  const steer = (): number => (h.scene as unknown as { steer: number }).steer;
  const position = (): number =>
    (h.scene as unknown as { zone: { position: number } }).zone.position;

  it('keeps the first mouse hold on "Away from star" when focus leaves "Toward star"', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    const start = position();
    // The browser's order: pointerdown, then the focus move blurs the focused button.
    fire(h.panelButton('Away from star'), 'pointerdown', '');
    fire(h.panelButton('Toward star'), 'blur', '');
    for (let i = 0; i < 5; i += 1) h.update(100);
    // Half a second of steering (0.15) plus drift; drift alone is 0.025.
    expect(position() - start).toBeGreaterThan(0.1);
    expect(steer()).toBe(1);
    fire(h.panelButton('Away from star'), 'pointerup', '');
    expect(steer()).toBe(0);
  });

  it('still stops key steering when its button loses focus', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    h.create();
    const toward = h.panelButton('Toward star');
    fire(toward, 'keydown', 'Enter');
    expect(steer()).toBe(-1);
    fire(toward, 'blur', '');
    expect(steer()).toBe(0);
  });
});

describe('ZoneBandGame layout at large text', () => {
  interface Node {
    readonly attrs: Record<string, string>;
    readonly style: Record<string, string>;
    readonly textContent: string;
    all(): Node[];
  }
  const push = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;
  const view = (): { dom: Node; msg: Node; zoneEl: Node } =>
    h.scene as unknown as { dom: Node; msg: Node; zoneEl: Node };

  it.each([
    ['with an intro', init05],
    ['without an intro', push],
  ])('starts all its text below the mission line %s', (_name, miniInit) => {
    h = createSceneHarness(ZoneBandGame, { init: miniInit });
    h.create();
    expect(view().dom.style['cssText']).toContain(`padding-top:${MISSION_CLEAR};`);
  });

  it('closes the gaps between lines, and widens the intro, as text grows', () => {
    h = createSceneHarness(ZoneBandGame, { init: init05 });
    h.create();
    const { dom, msg, zoneEl } = view();
    const how = dom.all().find((n) => n.textContent === init05.spec.howToPlay);
    // 1em at normal text size (the browser's own paragraph gap), 8px at the largest at 1280.
    const gap = 'clamp(4px, calc((32px - 0.75rem) * var(--ui-scale,1)), 1em) 0';
    expect([how?.style['margin'], msg.style['margin'], zoneEl.style['margin']]).toEqual([
      gap,
      gap,
      gap,
    ]);
    const intro = dom.all().find((n) => n.attrs['data-mini-intro'] !== undefined);
    expect(intro?.style['maxWidth']).toBe('max(720px, 30em)');
  });
});

describe('ZoneBandGame picture and text room at large text (T-1827)', () => {
  const push = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;

  /** A window as the browser would lay it out: the numbers are CSS px. */
  interface Screen {
    w: number;
    h: number;
    /** Bottom of the mission line. */
    mission: number;
    /** Full height of the intro and how-to (or worked out from the game's text size). */
    about: number | ((font: number) => number);
    /** Height of the status line (or worked out from the game's text size). */
    status: number | ((font: number) => number);
    /** Button bar height, normal and slim. */
    bar: [number, number];
    /** Where the normal layout's text starts (MISSION_CLEAR in px). */
    clear?: number;
    /** Hint in the top-left corner; else the top-right. */
    hintLeft?: boolean;
    /** The pause Menu button, when the page has one. */
    menu?: Box;
  }
  const BIG: Screen = {
    w: 1280,
    h: 720,
    mission: 136,
    about: 230,
    status: 62,
    bar: [70, 46],
  };
  const SHORT: Screen = {
    w: 640,
    h: 360,
    mission: 132,
    about: 400,
    status: 72,
    bar: [70, 46],
  };

  interface Box {
    left: number;
    top: number;
    width: number;
    height: number;
  }
  const box = (left: number, top: number, width: number, height: number): Box => ({
    left,
    top,
    width,
    height,
  });

  interface Parts {
    dom: FakeNode;
    about: FakeNode & { tabIndex?: number };
    live: FakeNode;
    bar: FakeNode;
    onKeyDown(e: object): void;
    strength: number;
  }

  let textSize = 'max';
  let observers: { cb: () => void; targets: unknown[]; disconnected: boolean }[] = [];
  let frames = new Map<number, () => void>();

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    const proto = FakeNode.prototype as unknown as Record<string, unknown>;
    delete proto['scrollHeight'];
    delete proto['clientHeight'];
    textSize = 'max';
    observers = [];
    frames = new Map();
  });

  /** The game's text size in px: its cap when one is set, else the largest text's own 30. */
  const fontPx = (parts: Parts): number =>
    Number(/, ([\d.]+)px\)$/.exec(parts.dom.style['fontSize'] ?? '')?.[1] ?? 30);

  function start(screen: Screen, miniInit: MiniGameInit = push) {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        targets: unknown[] = [];
        disconnected = false;
        constructor(readonly cb: () => void) {
          observers.push(this);
        }
        observe(el: unknown): void {
          this.targets.push(el);
        }
        disconnect(): void {
          this.disconnected = true;
        }
      },
    );
    let next = 0;
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      next += 1;
      frames.set(next, fn);
      return next;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => void frames.delete(id));
    h = createSceneHarness(ZoneBandGame, { init: miniInit, holdWin: true });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-text-size' ? textSize : null),
    };
    const calls: { m: string; a: number[] }[] = [];
    const gfx: unknown = new Proxy(() => gfx, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: number[]) => {
              calls.push({ m: String(m), a });
              return gfx;
            },
    });
    (h.scene as unknown as { add: Record<string, unknown> }).add.graphics = () => gfx;
    const parts = h.scene as unknown as Parts;
    const barTop = (): number =>
      screen.h -
      parseFloat(parts.bar.style['bottom'] ?? '24') -
      screen.bar[parts.bar.all().some((n) => n.style['padding'] === '4px 6px') ? 1 : 0];
    const tall = (v: number | ((font: number) => number)): number =>
      typeof v === 'number' ? v : v(fontPx(parts));
    const aboutBox = (): Box => {
      const max = /max-height:([\d.]+)px/.exec(parts.about.style['cssText'] ?? '')?.[1];
      const top = parseFloat(parts.dom.style['paddingTop'] ?? '') || (screen.clear ?? 256);
      const full = tall(screen.about);
      return box(0, top, screen.w, Math.min(full, max ? Number(max) : full));
    };
    const rect = (node: FakeNode): Box => {
      // As in a browser, a hidden button has no box.
      if (node.hidden) return box(0, 0, 0, 0);
      // Keep going wraps to two lines, so it reaches further in and down than Hint.
      if (node.attrs['data-keep-going'] !== undefined) return box(screen.w - 150, 80, 140, 100);
      if (node === parts.dom) return box(0, 0, screen.w, screen.h);
      if (node.attrs['data-mission'] !== undefined)
        return box(0, 72, screen.w, screen.mission - 72);
      if (node.attrs['data-hint-button'] !== undefined)
        return box(screen.hintLeft ? 10 : screen.w - 100, 80, 90, 80);
      if (node === parts.about) return aboutBox();
      if (node === parts.live) {
        // The status line's own margin: none in the tightest window.
        const gap = /^margin:0;/.test(parts.live.style['cssText'] ?? '') ? 0 : 4;
        return box(0, aboutBox().top + aboutBox().height + gap, screen.w, tall(screen.status));
      }
      if (node === parts.bar) return box(0, barTop(), screen.w, screen.h - barTop());
      if (node.tag === 'button') return box(screen.w - 140, barTop(), 130, 44);
      return box(0, 0, 0, 0);
    };
    vi.spyOn(FakeNode.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: FakeNode,
    ) {
      return rect(this);
    });
    Object.defineProperties(FakeNode.prototype, {
      scrollHeight: { configurable: true, get: () => tall(screen.about) },
      clientHeight: { configurable: true, get: () => aboutBox().height },
    });
    // Menu lives outside the mini-game's own nodes, so it is found on the document.
    (document as unknown as { querySelector: unknown }).querySelector = (sel: string) =>
      screen.menu && sel === '[aria-haspopup="dialog"]'
        ? { getBoundingClientRect: () => screen.menu }
        : null;
    h.create();
    const runFrames = (): void => {
      const due = [...frames.values()];
      frames.clear();
      for (const fn of due) fn();
    };
    /** Top and bottom of the band's edge lines in the last drawing, in CSS px. */
    const picture = (): { top: number; bottom: number } => {
      const line = edgeArcs(calls).at(-1)!;
      return { top: (line[0]!.y * screen.h) / 720, bottom: (line.at(-1)!.y * screen.h) / 720 };
    };
    const scale = (h.scene as unknown as { game: { scale: FakeEmitter } }).game.scale;
    return { parts, rect, picture, runFrames, barTop, scale };
  }

  it.each([
    ['ch05', init05],
    ['ch07', push],
  ])('draws the %s band between the status line and the buttons at the largest text', (_n, i) => {
    const t = start(BIG, i);
    const status = t.rect(t.parts.live);
    expect(t.picture().top).toBeGreaterThanOrEqual(status.top + status.height);
    expect(t.picture().bottom).toBeLessThanOrEqual(t.barTop());
    // Nothing needed to scroll, so the text never takes the pointer from the canvas.
    expect(t.parts.about.style['cssText']).not.toContain('pointer-events:auto');
  });

  it('scrolls the how-to in a short window and keeps the status line clear', () => {
    const t = start(SHORT);
    const about = t.rect(t.parts.about);
    const status = t.rect(t.parts.live);
    expect(about.height).toBeLessThan(400);
    expect(t.parts.about.style['cssText']).toContain('overflow:auto');
    expect(t.parts.about.style['cssText']).toContain('pointer-events:auto');
    expect(t.parts.about.tabIndex).toBe(0);
    expect(status.top).toBeGreaterThanOrEqual(about.top + about.height);
    expect(status.top + status.height).toBeLessThanOrEqual(t.picture().top);
    expect(t.picture().bottom).toBeLessThanOrEqual(t.barTop());
    expect(t.parts.bar.style['bottom']).toBe('4px');
    // Slim buttons never shrink below their words.
    for (const b of t.parts.bar.all().filter((n) => n.tag === 'button'))
      expect(b.style['flexShrink']).toBe('0');
  });

  /** 640x360 (200% zoom) as measured: the how-to wraps to many lines at any text size. */
  const ZOOMED: Screen = {
    w: 640,
    h: 360,
    mission: 132,
    about: (font) => 13 * font,
    status: (font) => 2.3 * font,
    bar: [70, 46],
  };

  it.each([
    ['ch05', init05],
    ['ch07', push],
  ])('keeps the %s text off the band at normal text in a short window (T-1842)', (_n, i) => {
    textSize = 'normal';
    const t = start({ ...ZOOMED, mission: 66, about: 86, status: 34, clear: 96 }, i);
    const status = t.rect(t.parts.live);
    expect(t.picture().top).toBeGreaterThanOrEqual(status.top + status.height);
    expect(t.picture().bottom).toBeLessThanOrEqual(t.barTop());
  });

  it.each([
    ['ch05', init05],
    ['ch07', push],
  ])('shows two lines of the %s how-to at the largest text at 640x360 (T-1842)', (_n, i) => {
    const t = start(ZOOMED, i);
    const line = 1.15 * fontPx(t.parts);
    expect(t.rect(t.parts.about).height).toBeGreaterThanOrEqual(2 * line);
    const status = t.rect(t.parts.live);
    expect(t.picture().top).toBeGreaterThanOrEqual(status.top + status.height);
    expect(t.picture().bottom).toBeLessThanOrEqual(t.barTop());
  });

  /** 480x270 with the largest text, as measured: two mission lines under Hint and Menu. */
  const TINY: Screen = {
    w: 480,
    h: 270,
    mission: 142,
    about: 96,
    status: 18,
    bar: [70, 44],
    hintLeft: true,
  };
  /** The intro and how-to's paragraphs. */
  const paragraphs = (parts: Parts): FakeNode[] => parts.about.all().filter((n) => n.tag === 'p');
  /** A 16px line, the game's cap in this frame, is about 18px tall. */
  const LINE = 18;

  it.each([
    ['ch05', init05, 18],
    ['ch07', push, 18],
    ['ch05 (two status lines)', init05, 36],
  ])('shows one whole line of the %s how-to at 480x270 largest text (T-2109)', (_n, i, tall) => {
    const t = start({ ...TINY, status: tall }, i);
    const about = t.rect(t.parts.about);
    expect(about.height).toBeGreaterThanOrEqual(LINE);
    expect(t.parts.about.style['cssText']).toContain('overflow:auto');
    expect(t.parts.about.style['cssText']).toContain('pointer-events:auto');
    expect(t.parts.about.tabIndex).toBe(0);
    // A full-width scrollbar one line tall is a white block beside the words.
    expect(t.parts.about.style['cssText']).toContain('scrollbar-width:thin');
    // With no gap below, the page's ring (5px out) would cross out the status line.
    expect(t.parts.about.style['cssText']).toContain('outline-offset:-1px !important');
    // Each line is as tall as the box, with no gaps, so each step shows one whole line.
    for (const p of paragraphs(t.parts))
      expect([p.style['margin'], p.style['lineHeight']]).toEqual(['0 auto', `${about.height}px`]);
    const status = t.rect(t.parts.live);
    expect(status.top).toBeGreaterThanOrEqual(about.top + about.height);
    const picture = t.picture();
    expect(picture.top).toBeGreaterThanOrEqual(status.top + status.height);
    expect(picture.bottom).toBeLessThanOrEqual(t.barTop());
    expect(picture.bottom - picture.top).toBeGreaterThanOrEqual(20);
  });

  /** The how-to as a scroller: where it is, and a wheel turn or key press on it. */
  const scroller = (parts: Parts) => {
    const about = parts.about as unknown as FakeNode & { scrollTop: number };
    about.scrollTop = 0;
    return {
      at: () => about.scrollTop,
      to: (top: number) => void (about.scrollTop = top),
      key: (k: string, shiftKey = false, held: Record<string, boolean> = {}): boolean => {
        const preventDefault = vi.fn();
        parts.onKeyDown({ key: k, shiftKey, target: about, preventDefault, ...held });
        return preventDefault.mock.calls.length > 0;
      },
      wheel: (deltaY: number, more: { deltaMode?: number; ctrlKey?: boolean } = {}): boolean => {
        const preventDefault = vi.fn();
        for (const fn of about.listeners['wheel'] ?? [])
          fn({ deltaY, deltaMode: 0, ctrlKey: false, preventDefault, ...more } as never);
        return preventDefault.mock.calls.length > 0;
      },
    };
  };

  it('scrolls that one line at a time, by key and by wheel (T-2109)', () => {
    const t = start(TINY, push);
    const s = scroller(t.parts);
    const line = t.rect(t.parts.about).height;
    for (const [k, shift, lines] of [
      ['ArrowDown', false, 1],
      ['PageDown', false, 2],
      [' ', false, 3],
      [' ', true, 2],
      ['PageUp', false, 1],
      ['ArrowUp', false, 0],
    ] as const) {
      expect(s.key(k, shift)).toBe(true);
      expect(s.at()).toBe(lines * line);
    }
    // A wheel notch is several lines tall: it moves one. A touchpad's small steps pass as they are.
    expect(s.wheel(100)).toBe(true);
    expect(s.at()).toBe(line);
    s.wheel(6);
    expect(s.at()).toBe(line + 6);
    s.wheel(-3, { deltaMode: 1 });
    expect(s.at()).toBe(6);
    // Ctrl and wheel zooms the page.
    expect(s.wheel(100, { ctrlKey: true })).toBe(false);
    expect(s.key('Home')).toBe(false);
    expect(s.at()).toBe(6);
    expect(t.parts.strength).toBe(5);
  });

  it.each(['ctrlKey', 'metaKey', 'altKey'])(
    'leaves a line key with %s held to the browser (T-2109)',
    (held) => {
      const t = start(TINY, push);
      const s = scroller(t.parts);
      const line = t.rect(t.parts.about).height;
      s.to(line);
      for (const k of ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' '])
        expect([k, s.key(k, false, { [held]: true }), s.at()]).toEqual([k, false, line]);
      expect(t.parts.strength).toBe(5);
    },
  );

  it('goes to the next line from part-way through one, skipping none (T-2109)', () => {
    const t = start(TINY, push);
    const s = scroller(t.parts);
    const line = t.rect(t.parts.about).height;
    // From, key, the line it lands on. A position a fraction of a px off a line counts as on it.
    for (const [from, k, to] of [
      [1.3, 'ArrowDown', 2],
      [1.7, 'ArrowDown', 2],
      [1.3, 'ArrowUp', 1],
      [1.7, 'ArrowUp', 1],
      [(line - 0.4) / line, 'ArrowDown', 2],
      [(line + 0.4) / line, 'ArrowUp', 0],
    ] as const) {
      s.to(from * line);
      s.key(k);
      expect([from, k, s.at()]).toEqual([from, k, to * line]);
    }
  });

  it('lands on a line when a refit puts the scroll position back (T-2109)', () => {
    const screen = { ...ZOOMED };
    const t = start(screen, init05);
    const s = scroller(t.parts);
    // 30px into the taller box at 640x360, then the window shrinks to 480x270.
    s.to(30);
    Object.assign(screen, TINY);
    t.scale.emit('resize');
    t.runFrames();
    const line = t.rect(t.parts.about).height;
    expect(s.at()).toBe(line);
    // A later refit leaves a line start where it is.
    s.to(3 * line);
    t.scale.emit('resize');
    t.runFrames();
    expect(s.at()).toBe(3 * line);
  });

  it('keeps one wheel listener and gives normal lines after two restarts (T-2109)', () => {
    const screen = { ...TINY };
    const t = start(screen, init05);
    const first = t.parts.about;
    h.shutdown();
    h.create();
    h.shutdown();
    textSize = 'normal';
    Object.assign(screen, { w: 1280, h: 720, mission: 69 });
    h.create();
    expect(t.parts.about).not.toBe(first);
    expect((t.parts.about as unknown as FakeNode).listeners['wheel']).toHaveLength(1);
    expect(paragraphs(t.parts).map((p) => p.style['lineHeight'] ?? '')).toEqual(['', '']);
    const s = scroller(t.parts);
    expect([s.key('ArrowDown'), s.wheel(100), s.at()]).toEqual([false, false, 0]);
  });

  it('leaves scrolling to the browser where the box has room for more (T-2109)', () => {
    const t = start(SHORT);
    const s = scroller(t.parts);
    expect([s.key('ArrowDown'), s.wheel(100), s.at()]).toEqual([false, false, 0]);
    for (const p of paragraphs(t.parts)) expect(p.style['lineHeight'] ?? '').toBe('');
  });

  it('gives the lines their gaps back in a window with room (T-2109)', () => {
    const screen = { ...TINY };
    const t = start(screen, init05);
    const s = scroller(t.parts);
    textSize = 'normal';
    Object.assign(screen, { w: 1280, h: 720, mission: 69 });
    t.scale.emit('resize');
    t.runFrames();
    expect(paragraphs(t.parts).map((p) => [p.style['margin'], p.style['lineHeight']])).toEqual([
      ['0 auto 6px', ''],
      ['clamp(4px, calc((32px - 0.75rem) * var(--ui-scale,1)), 1em) 0', ''],
    ]);
    expect(t.parts.live.style['cssText']).toBe('');
    expect([s.key('ArrowDown'), s.wheel(100)]).toEqual([false, false]);
  });

  it('caps the text only in a very short window, and lifts the cap when it grows (T-1842)', () => {
    const screen = { ...ZOOMED };
    const t = start(screen, init05);
    const intro = t.parts.about.all().find((n) => n.attrs['data-mini-intro'] !== undefined);
    const sizes = () => [t.parts.dom.style['fontSize'], intro?.style['fontSize']];
    const resize = (w: number, height: number): void => {
      Object.assign(screen, { w, h: height });
      t.scale.emit('resize');
      t.runFrames();
    };
    expect(sizes()).toEqual([`min(${uiFont(1.25)}, 20px)`, `min(${uiFont(1)}, 16px)`]);
    // 800x450, 1024x768 (a 576px frame) and 1280x720 keep the chosen text size.
    for (const [w, height] of [
      [800, 450],
      [1024, 576],
      [1280, 720],
    ] as const) {
      resize(w, height);
      expect(sizes()).toEqual([uiFont(1.25), uiFont(1)]);
    }
  });

  it.each([
    [1280, 720],
    [1024, 576],
    [960, 540],
  ])('keeps the normal layout at normal text at %i x %i (T-1842)', (w, height) => {
    textSize = 'normal';
    const t = start({ ...BIG, w, h: height });
    expect(t.picture()).toEqual({ top: (290 * height) / 720, bottom: (470 * height) / 720 });
    expect(t.parts.dom.style['paddingTop']).toBe(MISSION_CLEAR);
    expect(t.parts.about.style['cssText']).toBe('');
  });

  it('keeps the slim buttons clear of the Privacy link', () => {
    vi.stubGlobal('getComputedStyle', () => ({ fontSize: '30px', paddingLeft: '128px' }));
    const t = start(SHORT);
    const link = box(550, 310, 80, 30);
    (document as unknown as { getElementById: unknown }).getElementById = (id: string) =>
      id === 'privacy-link' ? { getBoundingClientRect: () => link } : null;
    t.scale.emit('resize');
    t.runFrames();
    expect(t.parts.bar.style['paddingRight']).toBe(`${640 - link.left}px`);
  });

  /** The room kept free on each side of the intro and how-to, in px. */
  const side = (parts: Parts): number =>
    Number(/margin:0 ([\d.]+)px/.exec(parts.about.style['cssText'] ?? '')?.[1]);

  it.each([
    ['right', false],
    ['left', true],
  ])('keeps a sensible width for the words with Hint on the %s (T-1857)', (_n, hintLeft) => {
    const t = start({ ...BIG, hintLeft });
    // Hint ends 100px in from its own edge; 4px gap, less the 16px padding.
    expect(side(t.parts)).toBe(88);
  });

  it.each([
    ['a Menu that reaches down beside them', box(1130, 8, 140, 160), 138],
    ['a Menu that ends above them', box(1130, 8, 140, 52), 88],
  ])('keeps the words clear of %s (T-1857)', (_n, menu, room) => {
    const t = start({ ...BIG, hintLeft: true, menu });
    expect(side(t.parts)).toBe(room);
  });

  it.each([
    ['ch05', init05],
    ['ch07', push],
  ])('keeps the %s words clear of Keep going as soon as it is up (T-1877)', (_n, i) => {
    const t = start(BIG, i);
    expect(side(t.parts)).toBe(88);
    playToWin(h);
    // Keep going ends 150px in from the edge; 4px gap, less the 16px padding.
    expect(side(t.parts)).toBe(138);
  });

  it.each([
    ['ch05', init05],
    ['ch07', push],
  ])('keeps the %s side space after a resize during a held win (T-1877)', (_n, i) => {
    const screen = { ...BIG };
    const t = start(screen, i);
    playToWin(h);
    Object.assign(screen, { w: 1024, h: 576 });
    t.scale.emit('resize');
    t.runFrames();
    expect(side(t.parts)).toBe(138);
  });

  it('leaves the arrow and Space keys to the scrolling text', () => {
    const t = start(SHORT);
    for (const k of ['ArrowDown', 'ArrowUp', ' '])
      t.parts.onKeyDown({ key: k, target: t.parts.about });
    expect(t.parts.strength).toBe(5);
    expect((h.scene as unknown as { zone: { shotsLeft: number } }).zone.shotsLeft).toBe(3);
  });

  it('leaves the layout alone at normal text, and goes back to it when the size is lowered', () => {
    const t = start(BIG);
    const moved = t.picture();
    textSize = 'normal';
    observers[0]?.cb();
    t.runFrames();
    expect(t.picture()).toEqual({ top: 290, bottom: 470 });
    expect(moved).not.toEqual(t.picture());
    expect(t.parts.dom.style['paddingTop']).toBe(MISSION_CLEAR);
    expect(t.parts.about.style['cssText']).toBe('');
    expect(t.parts.live.style['cssText']).toBe('');
    expect(t.parts.bar.style['bottom']).toBe('24px');
  });

  it('refits on a scale resize, and stops watching on every restart', () => {
    const t = start(BIG);
    for (let round = 0; round < 2; round += 1) {
      const watch = observers[round];
      expect(watch?.targets).toEqual([t.parts.dom, t.parts.about, t.parts.live, t.parts.bar]);
      expect(t.scale.listenerCount('resize')).toBeGreaterThan(0);
      t.scale.emit('resize');
      expect(frames.size).toBe(1);
      h.shutdown();
      expect(watch?.disconnected).toBe(true);
      expect(t.scale.listenerCount('resize')).toBe(0);
      expect(frames.size).toBe(0);
      if (round === 0) h.create();
    }
  });
});

describe('ZoneBandGame rests after a win (T-1857)', () => {
  const push = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;
  interface Inner {
    zone: { position: number; round: number; status: string };
    steer: number;
    strength: number;
    live: FakeNode;
    onKeyDown(e: object): void;
    input: { emit(e: string, p: { worldX: number }): void };
  }
  const inner = (): Inner => h.scene as unknown as Inner;
  const heard = (): string[] =>
    inner()
      .live.all()
      .map((n) => n.textContent)
      .filter((t) => t !== '');
  const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter'];

  it('push: keys, buttons and drags change nothing, and the win message stays alone', () => {
    h = createSceneHarness(ZoneBandGame, { init: push, holdWin: true });
    h.create();
    // Two shots win: one at strength 5, one at 6 from where the planet stopped.
    h.click(h.panelButton('Shoot'));
    for (let i = 0; i < 100; i += 1) h.update(50);
    h.click(h.panelButton('Stronger'));
    h.click(h.panelButton('Shoot'));
    h.update(50);
    // A change while the shot flies is announced, and must not outlive the win.
    h.click(h.panelButton('Stronger'));
    expect(heard()).toContain('Strength 7 of 15');
    for (let i = 0; i < 100; i += 1) h.update(50);
    expect(inner().zone.status).toBe('won');
    expect(heard()).toEqual([ZONE_LINES.won]);

    const zone = { ...inner().zone };
    for (const label of ['Weaker', 'Stronger', 'Shoot']) h.click(h.panelButton(label));
    for (const k of KEYS) inner().onKeyDown(key(k));
    inner().input.emit('pointerdown', { worldX: 400 });
    inner().input.emit('pointerup', { worldX: 900 });
    h.update(50);
    expect(inner().strength).toBe(7);
    expect(inner().zone).toEqual(zone);
    expect(heard()).toEqual([ZONE_LINES.won]);
    expect(h.results).toEqual([]);
    h.shutdown();
  });

  it('hold: keys and buttons no longer steer', () => {
    h = createSceneHarness(ZoneBandGame, { init, holdWin: true });
    h.create();
    startSteering(h);
    for (let i = 0; i < 800 && inner().zone.status !== 'won'; i += 1) {
      inner().steer = inner().zone.position > 0.5 ? -0.2 : 0;
      h.update(50);
    }
    expect(inner().zone.status).toBe('won');
    inner().steer = 0;
    const zone = { ...inner().zone };
    for (const k of KEYS) inner().onKeyDown(key(k));
    for (const label of ['Toward star', 'Away from star']) {
      fire(h.panelButton(label), 'pointerdown', '');
      expect(inner().steer).toBe(0);
      fire(h.panelButton(label), 'keydown', 'Enter');
      expect(inner().steer).toBe(0);
    }
    h.update(50);
    expect(inner().steer).toBe(0);
    expect(inner().zone).toEqual(zone);
    expect(heard()).toEqual([ZONE_LINES.won]);
    h.shutdown();
  });
});

describe('ZoneBandGame buttons rest visibly after a win (T-1877)', () => {
  const push = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;

  it.each([
    ['hold', init, ['Toward star', 'Away from star']],
    ['push', push, ['Weaker', 'Stronger', 'Shoot']],
  ])('%s: reads and looks resting, keeps focus, and a restart clears it', (_n, i, labels) => {
    h = createSceneHarness(ZoneBandGame, { init: i, holdWin: true });
    h.create();
    const buttons = (): FakeNode[] => labels.map((l) => h.panelButton(l)!);
    const look = (): unknown[] =>
      buttons().map((b) => [
        b.attrs['aria-disabled'],
        b.style['cursor'],
        b.style['background'],
        b.style['border'],
        b.style['webkitTextFillColor'],
      ]);
    // Faded colours, never the button's own opacity: that fades its focus ring too (T-1918).
    // The faded fill and edge come from the page's aria-disabled rule (index.html, T-1934);
    // no light grey of the button's own.
    const resting = [
      'true',
      undefined,
      undefined,
      undefined,
      // High contrast forces `color`; this greys whatever colour the word has.
      'color-mix(in srgb, currentColor 70%, black)',
    ];
    const opacities = (): unknown[] => buttons().map((b) => b.style['opacity']);
    const unfaded = labels.map(() => undefined);
    const active = (): unknown => (document as unknown as { activeElement: unknown }).activeElement;
    const awake = labels.map(() => [undefined, undefined, undefined, undefined, undefined]);

    for (let restart = 0; restart < 2; restart += 1) {
      expect(look()).toEqual(awake);
      playToWin(h);
      expect(look()).toEqual(labels.map(() => resting));
      expect(opacities()).toEqual(unfaded);
      for (const b of buttons()) {
        // Never the disabled attribute or a tab index change: both would move focus or the order.
        const node = b as unknown as { disabled?: boolean; tabIndex?: number };
        expect([node.disabled, node.tabIndex, b.attrs['disabled'], b.attrs['tabindex']]).toEqual([
          undefined,
          undefined,
          undefined,
          undefined,
        ]);
        b.focus();
        expect(active()).toBe(b);
      }
      h.shutdown();
      h.create();
    }
    expect(look()).toEqual(awake);
    expect(opacities()).toEqual(unfaded);
    // And they work again.
    const s = h.scene as unknown as { steer: number; strength: number };
    if (h.panelButton('Shoot')) {
      h.click(h.panelButton('Stronger'));
      expect(s.strength).toBe(6);
    } else {
      for (const fn of h.panelButton('Away from star')?.listeners['keydown'] ?? [])
        (fn as (e: unknown) => void)({ key: 'Enter', repeat: false, preventDefault() {} });
      expect(s.steer).toBe(1);
    }
    h.shutdown();
  });
});

/**
 * Every `add.graphics()` and `add.image()` call gets its own recording proxy, in the order the
 * scene asks for them: the first graphics is the one redrawn each frame, the rest bake pictures.
 */
function layered(miniInit: MiniGameInit, hc = false): { layers: Call[][]; images: Call[][] } {
  h = createSceneHarness(ZoneBandGame, { init: miniInit, holdWin: true });
  (document as unknown as { documentElement: unknown }).documentElement = {
    getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
  };
  const layers: Call[][] = [];
  const images: Call[][] = [];
  const into = (list: Call[][]) => () => {
    const rec = recorder();
    list.push(rec.calls);
    return rec.gfx;
  };
  const add = (h.scene as unknown as { add: Record<string, unknown> }).add;
  add.graphics = into(layers);
  add.image = into(images);
  h.create();
  return { layers, images };
}

type Call = { m: string; a: unknown[] };
type Art = 'track' | 'band' | 'glow' | 'star' | 'planet' | 'tachyon';
type Scene = {
  art: Record<Art, { image: unknown }> | null;
  gfx: unknown;
  clock: number;
  zone: {
    position: number;
    config: { bandMin: number; bandMax: number };
  };
  draw(): void;
  onReducedMotionChange(on: boolean): void;
  miniInit: MiniGameInit;
  resetAttempt(): void;
};

/** Redraws once with recorders in place of the dynamic layer and every picture. */
function redraw(position: number, clock = 0): Record<Art | 'gfx', Call[]> {
  const s = h.scene as unknown as Scene;
  const out = {} as Record<Art | 'gfx', Call[]>;
  for (const k of Object.keys(s.art!) as Art[]) {
    const rec = recorder();
    out[k] = rec.calls;
    (s.art![k] as { image: unknown }).image = rec.gfx;
  }
  const rec = recorder();
  out.gfx = rec.calls;
  s.gfx = rec.gfx;
  s.zone = { ...s.zone, position };
  s.clock = clock;
  s.draw();
  return out;
}
const lastOf = (calls: Call[], m: string): number[] =>
  calls.filter((c) => c.m === m).at(-1)?.a as number[];

/** Colour of the fill in force for each call of `m`. */
function filled(paint: (g: never) => void, m: string): { c: number; alpha: number; a: number[] }[] {
  const rec = recorder();
  paint(rec.gfx as never);
  let c = -1;
  let alpha = 1;
  const out: { c: number; alpha: number; a: number[] }[] = [];
  for (const call of rec.calls) {
    if (call.m === 'fillStyle') {
      c = call.a[0] as number;
      alpha = (call.a[1] as number | undefined) ?? 1;
    }
    if (call.m === m) out.push({ c, alpha, a: call.a as number[] });
  }
  return out;
}

describe('ZoneBandGame pictures (T-1944)', () => {
  const push = { ...init, spec: { ...spec, id: 'ch07.game' } } as MiniGameInit;

  it('draws the band from exactly the low edge to the high edge, soft at top and bottom', () => {
    const rects = filled((g) => paintBand(g, 192), 'fillRect');
    const teal = rects.filter((r) => r.c === 0x2a9d8f);
    // One full-width row for every two pixels, each shifted along the ring, with no gaps.
    expect(teal.map((r) => r.a[1])).toEqual(Array.from({ length: 80 }, (_, i) => -80 + 2 * i));
    for (const r of teal)
      expect([r.a[0], r.a[2]]).toEqual([Math.round(-96 - bandBend(r.a[1]! + 1)), 192]);
    // Nothing of the warm or icy sides reaches outside its row.
    for (const r of rects) {
      const row = teal.find((t) => t.a[1] === r.a[1])!;
      expect(r.a[0]!).toBeGreaterThanOrEqual(row.a[0]!);
      expect(r.a[0]! + r.a[2]!).toBeLessThanOrEqual(row.a[0]! + 192);
    }
    const at = (y: number): number =>
      teal.filter((r) => r.a[1]! <= y && y < r.a[1]! + r.a[3]!).reduce((n, r) => n + r.alpha, 0);
    expect(at(78)).toBeLessThan(at(68));
    expect(at(68)).toBeLessThan(at(0));
  });

  it('places the band on the rules edges, and paints it again when the band widens', () => {
    const { layers } = layered(init);
    const baked = layers.length;
    let out = redraw(0.5);
    const s = h.scene as unknown as Scene;
    const centre = (): number => 160 + 960 * ((s.zone.config.bandMin + s.zone.config.bandMax) / 2);
    expect(lastOf(out.band, 'setPosition')).toEqual([centre(), 380]);
    expect(lastOf(out.band, 'setScale')).toEqual([1, 1]);
    // Same band: nothing is painted again.
    expect(layers.length).toBe(baked);
    // Try it easier: a wider band.
    (s.miniInit as { difficulty: string }).difficulty = 'gentle';
    s.resetAttempt();
    s.draw();
    const width = 960 * (s.zone.config.bandMax - s.zone.config.bandMin);
    expect(width).toBeCloseTo(288);
    expect(layers.length).toBe(baked + 1);
    const rect = layers.at(-1)!.find((c) => c.m === 'fillRect')?.a as number[];
    expect(rect[2]).toBeCloseTo(width);
    out = redraw(0.5);
    expect(lastOf(out.band, 'setPosition')[0]).toBeCloseTo(centre());
  });

  it('marks each edge with inward pointers that stay inside the band picture', () => {
    layered(init);
    const s = h.scene as unknown as Scene;
    const { bandMin, bandMax } = s.zone.config;
    const tri = redraw(0.5)
      .gfx.filter((c) => c.m === 'fillTriangle')
      .map((c) => c.a as number[]);
    expect(tri.length).toBe(4);
    for (const [edge, inward] of [
      [160 + 960 * bandMin, 1],
      [160 + 960 * bandMax, -1],
    ] as const) {
      // Each tip sits on the end of its curved edge, and the foot on the edge too.
      const mine = tri.filter((t) => Math.abs(t[0]! - (edge - bandBend(90))) < 0.01);
      expect(mine.length).toBe(2);
      for (const t of mine) {
        expect((t[2]! - t[0]!) * inward).toBeCloseTo(14);
        expect(t[4]!).toBeCloseTo(edge - bandBend(76));
      }
    }
    for (const t of tri)
      for (const y of [t[1]!, t[3]!, t[5]!]) expect(Math.abs(y - 380)).toBeLessThanOrEqual(90);
  });

  it('rings the planet only while it is inside the band', () => {
    layered(init);
    expect(redraw(0.5).gfx.some((c) => c.m === 'strokeCircle')).toBe(true);
    expect(redraw(0.1).gfx.some((c) => c.m === 'strokeCircle')).toBe(false);
  });

  it('moves the painted planet to where the rules have it, without repainting it', () => {
    layered(push);
    for (const position of [0.1, 0.45, 0.8]) {
      const out = redraw(position);
      expect(lastOf(out.planet, 'setPosition')).toEqual([160 + 960 * position, 380]);
      expect(out.planet.some((c) => c.m === 'fillCircle')).toBe(false);
    }
  });

  it('paints a shaded planet, with land and one moon only for Earth', () => {
    const LAND = 0x736760;
    const MOON = 0xaaaaaa;
    const plain = filled((g) => paintPlanet(g, false), 'fillCircle');
    const earth = filled((g) => paintPlanet(g, true), 'fillCircle');
    for (const p of [plain, earth]) {
      expect(p.some((d) => d.c === 0x66ccff)).toBe(true);
      expect(new Set(p.map((d) => d.c)).size).toBeGreaterThanOrEqual(3);
    }
    expect(plain.some((d) => d.c === LAND || d.c === MOON)).toBe(false);
    expect(earth.filter((d) => d.c === LAND).length).toBeGreaterThanOrEqual(2);
    expect(earth.filter((d) => d.c === MOON).length).toBe(1);
  });

  const greenish = (c: number): boolean => {
    const [r, g, b] = [(c >> 16) & 0xff, (c >> 8) & 0xff, c & 0xff];
    return g > r && g > b;
  };

  it('gives the young Earth bare rock and no green dot (T-2127)', () => {
    const earth = filled((g) => paintPlanet(g, true), 'fillCircle');
    expect(earth.filter((d) => greenish(d.c))).toEqual([]);
    // Lighter patches of rock on top of the land.
    expect(earth.filter((d) => d.c === 0x93867c).length).toBe(2);
  });

  it('gives the high contrast Earth the same bare rock (T-2127)', () => {
    layered(push, true);
    const scene = h.scene as unknown as Scene;
    const drawn = filled((g) => {
      scene.gfx = g;
      scene.draw();
    }, 'fillCircle');
    expect(drawn.filter((d) => d.c === 0x736760).length).toBe(3);
    expect(drawn.filter((d) => greenish(d.c))).toEqual([]);
  });

  it('paints a star with a soft glow, inside the canvas and the picture height', () => {
    const halo = filled((g) => paintStarHalo(g), 'fillCircle');
    expect(halo.length).toBeGreaterThanOrEqual(3);
    for (const d of halo) expect(d.alpha).toBeLessThan(0.3);
    const body = filled((g) => paintStar(g), 'fillCircle');
    expect(new Set(body.map((d) => d.c)).size).toBeGreaterThanOrEqual(4);
    const all = [...halo, ...body, ...filled((g) => paintStarCorona(g), 'fillCircle')];
    // The star's middle is 80 from the canvas edge; the halo breathes up to 4% larger.
    for (const d of all)
      expect((Math.hypot(d.a[0]!, d.a[1]!) + d.a[2]!) * 1.04).toBeLessThanOrEqual(80);
  });

  it('turns the corona with time, and holds still with reduced motion', () => {
    layered(init);
    const turn = (clock: number): number => lastOf(redraw(0.5, clock).glow, 'setRotation')[0]!;
    expect(turn(4000)).not.toBe(turn(8000));
    (h.scene as unknown as Scene).onReducedMotionChange(true);
    expect(turn(4000)).toBe(0);
    expect(turn(8000)).toBe(0);
    expect(lastOf(redraw(0.5, 1400).glow, 'setScale')).toEqual([1]);
  });

  it('bakes the still art once, not every frame', () => {
    const { layers } = layered(push);
    const count = (): number[] =>
      layers.map((l) => l.filter((c) => c.m.startsWith('fill') || c.m.startsWith('stroke')).length);
    const before = count();
    for (let i = 0; i < 5; i += 1) h.update(16);
    const after = count();
    // No new pictures, and only the dynamic layer grows.
    expect(after.length).toBe(before.length);
    expect(after.filter((n, i) => n !== before[i]).length).toBe(1);
    for (const bake of layers.slice(1)) {
      expect(bake.filter((c) => c.m === 'generateTexture').length).toBe(1);
      expect(bake.filter((c) => c.m === 'destroy').length).toBe(1);
    }
  });

  it.each([
    ['ch05', init05, 5],
    ['ch07', push, 6],
  ])('bakes each %s picture into a small box that holds all its paint', (_n, miniInit, baked) => {
    const { layers } = layered(miniInit);
    // The dynamic layer, then one Graphics for each picture.
    expect(layers.length).toBe(baked + 1);
    for (const bake of layers.slice(1)) {
      const [left, top] = lastOf(bake, 'translateCanvas').map((v) => -v) as [number, number];
      const [, width, height] = lastOf(bake, 'generateTexture') as [number, number, number];
      // Nothing near the size of the screen.
      expect(width * height).toBeLessThan(40_000);
      const xs: number[] = [];
      const ys: number[] = [];
      const point = (x: number, y: number, r = 0): void => {
        xs.push(x - r, x + r);
        ys.push(y - r, y + r);
      };
      for (const { m, a } of bake) {
        const n = a as number[];
        if (m === 'fillCircle') point(n[0]!, n[1]!, n[2]);
        if (m === 'strokeCircle') point(n[0]!, n[1]!, n[2]! + 1);
        if (m === 'fillRect') {
          point(n[0]!, n[1]!);
          point(n[0]! + n[2]!, n[1]! + n[3]!);
        }
        if (m === 'fillTriangle') for (let i = 0; i < 6; i += 2) point(n[i]!, n[i + 1]!);
        if (m === 'fillPoints' || m === 'strokePoints')
          for (const p of a[0] as { x: number; y: number }[]) point(p.x, p.y);
      }
      expect(Math.min(...xs)).toBeGreaterThanOrEqual(left);
      expect(Math.max(...xs)).toBeLessThanOrEqual(left + width);
      expect(Math.min(...ys)).toBeGreaterThanOrEqual(top);
      expect(Math.max(...ys)).toBeLessThanOrEqual(top + height);
    }
  });

  it('removes every picture once on shutdown', () => {
    const { images } = layered(push);
    expect(images.length).toBe(6);
    h.shutdown();
    for (const image of images) expect(image.filter((c) => c.m === 'destroy').length).toBe(1);
  });

  it('stays plain in high contrast: one layer, no pictures', () => {
    const { layers, images } = layered(push, true);
    expect(layers.length).toBe(1);
    expect(images.length).toBe(0);
  });
});

describe('ZoneBandGame follows high contrast mid-game (T-1997)', () => {
  const push = { ...init05, spec: { ...init05.spec, id: 'ch07.game' } } as MiniGameInit;
  type Live = Record<string, unknown>;
  type Game = {
    zone: { position: number; status: string };
    steer: number;
    clock: number;
    strength: number;
    announcedAt: number | null;
    wasInside: boolean;
    noteUntil: number;
    failed: boolean;
    onHighContrastChange(on: boolean): void;
  };

  /**
   * Builds the game in a mode. What is on screen is kept: what each texture was painted with, every
   * live picture with its place, and every live Graphics with its paint since the last clear.
   */
  function open(hc: boolean, which: MiniGameInit) {
    h = createSceneHarness(ZoneBandGame, { init: which, holdWin: true });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    const textures = new Map<string, unknown[]>();
    const images = new Set<Live>();
    const layers = new Set<{ depth: number; calls: unknown[] }>();
    const scene = h.scene as unknown as { textures: unknown; add: Live };
    scene.textures = {
      exists: (key: string) => textures.has(key),
      remove: (key: string) => void textures.delete(key),
    };
    scene.add.graphics = () => {
      const layer = { depth: 0, calls: [] as unknown[] };
      layers.add(layer);
      const g: unknown = new Proxy(() => g, {
        get: (_t, m) =>
          m === 'then'
            ? undefined
            : (...a: unknown[]) => {
                if (m === 'generateTexture')
                  textures.set(String(a[0]), [...layer.calls, a.slice(1)]);
                else if (m === 'destroy') layers.delete(layer);
                else if (m === 'clear') layer.calls.length = 0;
                else if (m === 'setDepth') layer.depth = a[0] as number;
                else layer.calls.push([m, ...a]);
                return g;
              },
      });
      return g;
    };
    scene.add.image = (_x: number, _y: number, key: string) => {
      const one: Live = { key };
      images.add(one);
      const node: unknown = new Proxy(
        {},
        {
          get: (_t, m) =>
            m === 'then' || m === 'once'
              ? undefined
              : (...a: unknown[]) => {
                  if (m === 'destroy') images.delete(one);
                  // A repaint re-sets the texture the picture already shows.
                  else if (m === 'setTexture') one.key = a[0];
                  else one[String(m)] = a;
                  return node;
                },
        },
      );
      return node;
    };
    h.create();
    const game = h.scene as unknown as Game;
    // A repaint after "Try it easier" works the band's width out from the screen edges, a hair off
    // a fresh bake: numbers are rounded, and the band's canvas size is left out, as that hair can
    // round its width up by one clear pixel.
    const snapshot = (): { images: unknown[] } =>
      JSON.parse(
        JSON.stringify(
          {
            textures: Object.fromEntries(
              [...textures]
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([key, paint]) => [key, key.endsWith(':band') ? paint.slice(0, -1) : paint]),
            ),
            images: [...images],
            layers: [...layers],
            // Each baked picture listens for the scene's end, so this too depends on the mode.
            listeners: h.sceneListeners(),
          },
          (_k, v: unknown) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v),
        ),
      ) as { images: unknown[] };
    return { game, textures, images, layers, snapshot };
  }

  const run = (frames: number): void => {
    for (let i = 0; i < frames; i += 1) h.update(50);
  };
  /** Play that leaves the planet moved, without ending the attempt. */
  const some = (g: Game): void => {
    if (h.panelButton('Shoot')) {
      h.click(h.panelButton('Stronger'));
      h.click(h.panelButton('Shoot'));
    } else g.steer = 0.2;
    run(8);
  };
  /** Holding nothing, or shooting far too hard, until the shared panel is up. */
  const miss = (): void => {
    startSteering(h);
    for (let i = 0; i < 15; i += 1) h.click(h.panelButton('Stronger'));
    for (let i = 0; i < 5000 && h.panelButton('Try again')?.hidden !== false; i += 1) {
      if (i % 100 === 0) h.click(h.panelButton('Shoot'));
      h.update(50);
    }
    expect(h.panelButton('Try again')?.hidden).toBe(false);
  };
  const stages: [string, (g: Game) => void][] = [
    ['before the first input', () => {}],
    ['mid-play', some],
    [
      'with the hint open',
      (g) => {
        some(g);
        h.click(h.panelButton('Hint'));
      },
    ],
    ['with the Try again panel open', miss],
    [
      'after Try it easier',
      () => {
        miss();
        h.click(h.panelButton('Try it easier'));
        run(2);
      },
    ],
    ['after a win', () => playToWin(h)],
  ];

  const untouched = (g: Game) =>
    structuredClone({
      zone: g.zone,
      rest: [g.steer, g.clock, g.strength, g.announcedAt, g.wasInside, g.noteUntil, g.failed],
      dom: h.domSnapshot(),
      focus: (document as unknown as { activeElement?: FakeNode }).activeElement?.textContent,
      nodes: h.liveDomNodes(),
      window: h.windowListeners(),
      timers: h.timers.length,
      tweens: h.tweens.length,
      cues: h.cues,
    });

  const cases = [init05, push].flatMap((which) =>
    stages.map(([name, play]) => [which.spec.id, name, which, play] as const),
  );

  it.each(cases)('%s %s: paints as a fresh build of either mode', (_id, _name, which, play) => {
    const fresh = [false, true].map((hc) => {
      const one = open(hc, which);
      play(one.game);
      const got = one.snapshot();
      h.shutdown();
      h.restore();
      return got;
    });
    // Tachyon is one more picture, in ch07 only.
    expect(fresh[0]!.images).toHaveLength(which === push ? 6 : 5);
    expect(fresh[1]!.images).toHaveLength(0);

    for (const startedHigh of [false, true]) {
      const live = open(startedHigh, which);
      play(live.game);
      const before = untouched(live.game);
      for (const on of [!startedHigh, startedHigh]) {
        live.game.onHighContrastChange(on);
        expect(live.snapshot()).toEqual(fresh[on ? 1 : 0]);
        expect(untouched(live.game)).toEqual(before);
      }
      h.shutdown();
      h.restore();
    }
  });

  it.each(
    [init05, push].flatMap((which) =>
      [false, true].map((startedHigh) => [which.spec.id, startedHigh, which] as const),
    ),
  )('%s: a shutdown in high contrast leaves nothing, begun high %s', (_id, startedHigh, which) => {
    const live = open(startedHigh, which);
    some(live.game);
    if (!startedHigh) live.game.onHighContrastChange(true);
    h.shutdown();
    expect(live.images.size).toBe(0);
    expect(live.textures.size).toBe(0);
    // The one Graphics the game draws on is on the display list, which Phaser empties itself.
    // Every Graphics used to bake a picture is already gone.
    expect([...live.layers].map((l) => l.depth)).toEqual([-2]);
    expect(h.sceneListeners()).toBe(0);
  });

  it.each([
    ['ch05', init05],
    ['ch07', push],
  ])('%s: two restarts add no picture or texture, and shutdown removes all', (_n, which) => {
    const live = open(false, which);
    // Phaser empties the display list itself, so the one dynamic layer is left out here.
    const counts = (): number[] => [
      live.images.size,
      live.textures.size,
      [...live.layers].filter((l) => l.depth !== -2).length,
    ];
    const before = counts();
    const listeners: number[] = [];
    for (let i = 0; i < 2; i += 1) {
      run(3);
      h.shutdown();
      expect(live.images.size).toBe(0);
      expect(live.textures.size).toBe(0);
      h.create();
      expect(counts()).toEqual(before);
      listeners.push(h.sceneListeners());
    }
    expect(listeners[1]).toBe(listeners[0]);
    h.shutdown();
    expect(live.images.size).toBe(0);
    expect(live.textures.size).toBe(0);
  });

  it.each([
    ['ch05', init05],
    ['ch07', push],
  ])('%s: adds nothing however often it switches, and shutdown removes all', (_n, which) => {
    const live = open(false, which);
    playToWin(h);
    const counts = (): number[] => [
      live.images.size,
      live.textures.size,
      live.layers.size,
      h.liveDomNodes(),
      h.windowListeners(),
      h.sceneListeners(),
      h.timers.length,
      h.tweens.length,
    ];
    const before = counts();
    for (let i = 0; i < 8; i += 1) live.game.onHighContrastChange(i % 2 === 0);
    expect(counts()).toEqual(before);
    h.shutdown();
    expect(live.images.size).toBe(0);
    expect(live.textures.size).toBe(0);
    expect(h.liveDomNodes()).toBe(0);
    expect(h.windowListeners()).toBe(0);
    expect(h.sceneListeners()).toBe(0);
  });
});

describe('ZoneBandGame curved band, Tachyon and water cues (T-2047)', () => {
  const push = { ...init05, spec: { ...init05.spec, id: 'ch07.game' } } as MiniGameInit;
  type Zone = {
    position: number;
    velocity: number;
    config: { bandMin: number; bandMax: number };
  };
  type Inner = Scene & { zone: Zone; fire(pull: number): void };
  const inner = (): Inner => h.scene as unknown as Inner;

  /** Puts the planet at rest at `position`, then redraws with recorders. */
  function at(position: number, clock = 0): Record<Art | 'gfx', Call[]> {
    inner().zone = { ...inner().zone, velocity: 0 };
    return redraw(position, clock);
  }
  const tachyon = (position: number, clock = 0): { x: number; y: number; flip: unknown } => {
    const calls = at(position, clock).tachyon;
    const [x, y] = lastOf(calls, 'setPosition') as [number, number];
    return { x, y, flip: calls.filter((c) => c.m === 'setFlipX').at(-1)?.a[0] };
  };

  it.each([
    ['ch05', init05],
    ['ch07', push],
  ])('%s: the painted edges are the judged edges, also after "Try it easier"', (_n, which) => {
    const { layers } = layered(which);
    for (const difficulty of ['normal', 'gentle']) {
      (inner().miniInit as { difficulty: string }).difficulty = difficulty;
      inner().resetAttempt();
      const out = at(0.5);
      const bake = layers.filter((l) => l.some((c) => c.m === 'fillRect')).at(-1)!;
      // The rows either side of the planet's path.
      const rows = bake.filter((c) => c.m === 'fillRect' && Math.abs((c.a[1] as number) + 1) <= 1);
      const [x] = lastOf(out.band, 'setPosition') as [number];
      const left = x + Math.min(...rows.map((r) => r.a[0] as number));
      const right = x + Math.max(...rows.map((r) => (r.a[0] as number) + (r.a[2] as number)));
      const c = inner().zone.config;
      expect(left).toBeCloseTo(160 + 960 * c.bandMin, 6);
      expect(right).toBeCloseTo(160 + 960 * c.bandMax, 6);
      // And the rules change their mind just there.
      const judged = (px: number): boolean =>
        inBand(c as Parameters<typeof inBand>[0], (px - 160) / 960);
      expect([judged(left - 1), judged(left + 1)]).toEqual([false, true]);
      expect([judged(right - 1), judged(right + 1)]).toEqual([true, false]);
    }
  });

  it('keeps the plain straight edges in high contrast', () => {
    const { layers } = layered(init05, true);
    layers[0]!.length = 0;
    inner().draw();
    const { bandMin, bandMax } = inner().zone.config;
    for (const edge of [160 + 960 * bandMin, 160 + 960 * bandMax])
      expect(
        layers[0]!.filter((c) => c.m === 'lineBetween' && c.a[0] === edge && c.a[2] === edge),
      ).toHaveLength(1);
    expect(layers[0]!.some((c) => c.m === 'strokePoints')).toBe(false);
  });

  it('puts Tachyon beside Earth on the side he pushes from', () => {
    layered(push);
    const behind = tachyon(0.5);
    // At the start: on the star's side, clear of Earth, and it follows Earth.
    expect(behind.x).toBeLessThan(640 - 32);
    expect(behind.flip).toBe(false);
    expect(tachyon(0.7).x - behind.x).toBeCloseTo(960 * 0.2);
    // A push towards the star comes from the far side.
    inner().fire(-0.5);
    const beyond = tachyon(0.5);
    expect(beyond.x).toBeGreaterThan(640 + 32);
    expect(beyond.flip).toBe(true);
    // A push out into the cold comes from the star's side again.
    inner().fire(0.5);
    expect(tachyon(0.5)).toEqual(behind);
    inner().fire(-0.5);
    inner().resetAttempt();
    expect(tachyon(0.5)).toEqual(behind);
  });

  it('moves Tachyon from the play state and the clock, not from how often it draws', () => {
    layered(push);
    const first = tachyon(0.5, 1000);
    for (let i = 0; i < 20; i += 1) expect(tachyon(0.5, 1000)).toEqual(first);
    // Rolling fast, he falls a little further back.
    inner().zone = { ...inner().zone, velocity: 0.4 };
    const fast = redraw(0.5, 1000).tachyon;
    expect(lastOf(fast, 'setPosition')[0]).toBeLessThan(first.x);
    inner().onReducedMotionChange(true);
    expect(tachyon(0.5, 500).y).toBe(tachyon(0.5, 1500).y);
  });

  it('has no Tachyon in ch05, painted or plain', () => {
    for (const hc of [false, true]) {
      const { layers, images } = layered(init05, hc);
      if (!hc) expect(images).toHaveLength(5);
      expect((inner() as unknown as { art: object | null }).art ?? {}).not.toHaveProperty(
        'tachyon',
      );
      inner().draw();
      const yellow = layers
        .flat()
        .filter((c) => c.m === 'fillStyle' && c.a[0] === CAST_GLYPHS.tachyon.body);
      expect(yellow).toHaveLength(0);
      h.shutdown();
    }
    // In ch07 he is drawn plainly on the dynamic layer in high contrast.
    const { layers } = layered(push, true);
    inner().draw();
    expect(layers[0]!.some((c) => c.m === 'fillStyle' && c.a[0] === CAST_GLYPHS.tachyon.body)).toBe(
      true,
    );
  });

  it.each([
    ['ch05', init05, 28, 0.2, 'steam'],
    ['ch05', init05, 28, 0.82, 'ice'],
    ['ch07', push, 32, 0.45, 'steam'],
    ['ch07', push, 32, 0.96, 'ice'],
  ])("%s: cue case %# stays above the planet's face", (_n, which, radius, position, cue) => {
    layered(which);
    for (const clock of [0, 400, 800, 1200, 1599]) {
      const calls = at(position, clock).gfx;
      expect((inner() as unknown as { edgeCue: string }).edgeCue).toBe(cue);
      const lows: number[] = [];
      for (const { m, a } of calls) {
        const n = a as number[];
        if (m === 'fillCircle') lows.push(n[1]! + n[2]!);
        if (m === 'fillPoints') for (const p of a[0] as { y: number }[]) lows.push(p.y);
        if (m === 'lineBetween') lows.push(Math.max(n[1]!, n[3]!) + 1.6);
      }
      expect(lows.length).toBeGreaterThan(8);
      expect(Math.max(...lows)).toBeLessThanOrEqual(380 - radius);
      // Inside the height the picture is fitted to.
      expect(Math.min(...lows)).toBeGreaterThanOrEqual(290);
    }
  });

  /** Tachyon's middle, resting or rolling, after a push out (1) or towards the star (-1). */
  function pushing(
    position: number,
    way: 1 | -1,
    speed: number,
    clock: number,
    hc: boolean,
  ): { x: number; y: number; r: number } {
    const game = inner() as Inner & { pushWay: number };
    game.pushWay = way;
    game.zone = { ...game.zone, position, velocity: way * speed };
    game.clock = clock;
    if (!hc) {
      const rec = recorder();
      game.art!.tachyon.image = rec.gfx;
      game.draw();
      const [x, y] = lastOf(rec.calls, 'setPosition') as [number, number];
      // His dark outline included.
      return { x, y, r: 20.5 };
    }
    const rec = recorder();
    game.gfx = rec.gfx;
    game.draw();
    const body = rec.calls.findIndex(
      (c) => c.m === 'fillStyle' && c.a[0] === CAST_GLYPHS.tachyon.body && c.a[1] === 1,
    );
    const [x, y, r] = rec.calls.slice(body).find((c) => c.m === 'fillCircle')!.a as number[];
    return { x: x!, y: y!, r: r! + 1.25 };
  }

  it.each([false, true])(
    'keeps Tachyon off both judged points, resting and pushing, high contrast %s',
    (hc) => {
      for (const difficulty of ['normal', 'gentle'] as const) {
        layered({ ...push, difficulty }, hc);
        const { bandMin, bandMax } = inner().zone.config;
        for (const edge of [bandMin, bandMax])
          for (let off = -90; off <= 90; off += 3)
            for (const way of [1, -1] as const)
              for (const speed of [0, 0.6])
                for (const clock of [0, 550, 1650]) {
                  const t = pushing(edge + off / 960, way, speed, clock, hc);
                  // The whole of him stays below the side's line at the height it is judged.
                  expect(t.y - t.r).toBeGreaterThan(380 + 2);
                }
        h.shutdown();
      }
    },
  );

  it.each([false, true])('keeps Tachyon off the star and off Earth, high contrast %s', (hc) => {
    layered(push, hc);
    for (const scale of [1, 0.6]) {
      (inner() as unknown as { pictureScale: number }).pictureScale = scale;
      for (let position = 0; position <= 0.12; position += 0.004)
        for (const speed of [0, 0.02, 0.6])
          for (const clock of [0, 550, 1650]) {
            const t = pushing(position, 1, speed, clock, hc);
            expect(Math.hypot(t.x - 80, t.y - 380)).toBeGreaterThanOrEqual(66 * scale + t.r * scale);
            const toEarth = Math.hypot(t.x - (160 + 960 * position), t.y - 380);
            expect(toEarth).toBeGreaterThanOrEqual(32 * scale + t.r * scale);
          }
    }
  });

  it('outlines Tachyon in a dark ring', () => {
    const [ring] = filled((g) => paintTachyon(g), 'fillCircle');
    expect([ring!.c, ring!.alpha, ...ring!.a]).toEqual([0x10163a, 1, 0, 0, 20.5]);
  });

  it('draws a flat Tachyon and rings the planet in high contrast', () => {
    const { layers } = layered(push, true);
    layers[0]!.length = 0;
    inner().draw();
    // Inside or out of the band, no shading: each shape is a plain circle, line or box.
    inner().zone = { ...inner().zone, position: 0.8 };
    layers[0]!.length = 0;
    inner().draw();
    const calls = layers[0]!;
    expect(calls.filter((c) => c.m === 'fillPoints')).toHaveLength(0);
    expect(calls.filter((c) => c.m === 'fillStyle' && (c.a[1] as number) < 1)).toHaveLength(0);
    expect(calls.filter((c) => c.m === 'fillCircle').length).toBeLessThan(12);
    expect(
      calls.filter((c) => c.m === 'strokeCircle' && c.a[0] === 928 && c.a[1] === 380),
    ).toEqual([{ m: 'strokeCircle', a: [928, 380, 33.5] }]);
  });

  it('draws curls and six-armed flakes, not blobs and crosses', () => {
    layered(init05);
    // Three curls, each a brighter S on a faint wider one, thin at both ends.
    const hot = at(0.2).gfx;
    const wisps = hot
      .filter((c) => c.m === 'fillPoints')
      .map((c) => c.a[0] as { x: number; y: number }[]);
    expect(wisps).toHaveLength(6);
    for (const w of wisps) {
      const last = w.length / 2 - 1;
      const across = (i: number): number =>
        Math.hypot(w.at(-1 - i)!.x - w[i]!.x, w.at(-1 - i)!.y - w[i]!.y);
      expect(across(0)).toBeLessThan(across(4));
      expect(across(last)).toBeLessThan(across(4));
      // Taller than wide: a curl of steam, not a blob.
      expect(w[0]!.y - w[last]!.y).toBeGreaterThan(2 * across(4));
    }
    const cold = at(0.82).gfx;
    // Three flakes, each six arms with two twigs.
    expect(cold.filter((c) => c.m === 'lineBetween')).toHaveLength(3 * 6 * 3);
  });
});
