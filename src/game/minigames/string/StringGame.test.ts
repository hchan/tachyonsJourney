import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FakeDocument, FakeEmitter, FakeNode } from '../testing/sceneHarness';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());
vi.mock('../../../story/stringMemories', () => ({
  STRING_MEMORIES: { 'ch01-she-said-yes': { friend: 'Pip', line: 'We hummed together.' } },
}));

vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));
const { winSparkle } = await import('../winSparkle');
const { createSceneHarness } = await import('../testing/sceneHarness');
const { StringGame, stringY, BEAD_FRIENDS, TUG_PROMPT, TUG_LINES, TUG_SKIP_LABEL } =
  await import('./StringGame');
const { stringNoteId } = await import('../../../core/audio/stringNotes');
const { uiFont } = await import('../../../core/uiScale');
const { memoryBeads, beadCountText, beadText, beadLabel } = await import('./beads');
const { STRING_MAX_DURATION_MS, DRIFT_HOME_PER_SECOND } = await import('../../../core/stringPath');

const spec: MiniGameSpec = {
  id: 'ch12.game',
  family: 'follow-string',
  mission: 'Follow the string',
  howToPlay: 'Steer up and down',
  hint: 'Stay close',
};
const init = {
  chapterId: 'ch12-you-found-me',
  spec,
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
} as MiniGameInit;

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof StringGame>>> | undefined;
afterEach(() => {
  h?.restore();
  h = undefined;
  vi.mocked(winSparkle).mockClear();
});

/** The Skip button: its text lives in an aria-hidden span, so find it by aria-label. */
function skipButton(): FakeNode | undefined {
  const doc = (globalThis as unknown as { document: FakeDocument }).document;
  return doc.body.all().find((n) => n.tag === 'button' && n.attrs['aria-label'] === TUG_SKIP_LABEL);
}

function skipOpening(hh: NonNullable<typeof h>): void {
  (hh.scene.input.keyboard as unknown as { emit(e: string): void }).emit('keydown-S');
}

function run(hh: NonNullable<typeof h>, maxMs: number): void {
  for (let t = 0; t < maxMs && hh.results.length === 0; t += 50) hh.update(50);
}

/** Tachyon's radius on the string: how close his centre comes to an edge. */
const TACHYON = 30;
/** How far below the string he is drawn at rest: the top of his ring touches it. */
const HANG = 30;

interface Picture {
  key: string;
  x: number;
  y: number;
  scale: number;
}

/**
 * Records the pictures the game shows: each one's texture key and where it was last put. Call it
 * before create().
 */
function pictures(hh: { scene: unknown }) {
  const all: Picture[] = [];
  (hh.scene as { add: { image: unknown } }).add.image = (_x: number, _y: number, key: string) => {
    const one: Picture = { key, x: 0, y: 0, scale: 1 };
    all.push(one);
    const node = {
      setPosition(x: number, y: number) {
        Object.assign(one, { x, y });
        return node;
      },
      setScale(scale: number) {
        one.scale = scale;
        return node;
      },
      setDisplayOrigin: () => node,
      destroy: () => {
        const at = all.indexOf(one);
        if (at !== -1) all.splice(at, 1);
      },
    };
    return node;
  };
  const isTachyon = (p: Picture): boolean => p.key.endsWith(':string-tachyon');
  return {
    all,
    /** One for each bead, in bead order. */
    friends: (): Picture[] => all.filter((p) => !isTachyon(p)),
    tachyon: (): Picture => all.find(isTachyon)!,
  };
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

describe('StringGame', () => {
  it('always ends won with no attempt panel, even with steering held off the string', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    skipOpening(h);
    (h.scene.input.keyboard as unknown as { emit(e: string): void }).emit('keydown-DOWN');
    run(h, STRING_MAX_DURATION_MS + 2000);
    expect(h.results).toHaveLength(1);
    expect(h.results[0]?.outcome).toBe('won');
    expect(h.results[0]?.failedAttempts).toBe(0);
    expect(h.panelButton('Try again')).toBeUndefined();
  });

  it('shows each bead title as DOM text when reached', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    skipOpening(h);
    const msg = (): string =>
      (h?.scene as unknown as { msg: { textContent: string } }).msg.textContent;
    const titles = memoryBeads().map((b, i) => {
      const label = beadLabel(i);
      return label ? `${label}. ${b.friend ? b.title : beadText(b)}` : beadText(b);
    });
    const seen: string[] = [];
    for (let t = 0; t < STRING_MAX_DURATION_MS && h.results.length === 0; t += 50) {
      h.update(50);
      if (titles.includes(msg()) && seen[seen.length - 1] !== msg()) seen.push(msg());
    }
    expect(seen).toEqual(titles);
    expect(seen[0]).toBe('Pip, chapter 1. We hummed together.');
  });

  it('announces each bead label once per attempt, and again after resetAttempt', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    skipOpening(h);
    const sc = h.scene as unknown as { msg: { textContent: string }; resetAttempt(): void };
    const labels = memoryBeads()
      .map((_, i) => beadLabel(i))
      .filter((l): l is string => l !== null);
    expect(labels.length).toBeGreaterThan(0);
    const run = (): string[] => {
      const heard: string[] = [];
      let last = '';
      for (let t = 0; t < STRING_MAX_DURATION_MS && h!.results.length === 0; t += 50) {
        h!.update(50);
        const m = sc.msg.textContent;
        if (m !== last) heard.push(m);
        last = m;
      }
      return heard.filter((m) => labels.some((l) => m.startsWith(l)));
    };
    const first = run();
    expect(first).toHaveLength(labels.length);
    // A fresh scene replays the same announcements; resetAttempt clears the reached count.
    h.restore();
    h = createSceneHarness(StringGame, { init });
    h.create();
    skipOpening(h);
    const sc2 = h.scene as unknown as {
      msg: { textContent: string };
      resetAttempt(): void;
      reachedCount: number;
    };
    for (let t = 0; t < 4000; t += 50) h.update(50);
    expect(sc2.reachedCount).toBeGreaterThan(0);
    sc2.resetAttempt();
    expect(sc2.reachedCount).toBe(0);
    skipOpening(h);
    expect(sc2.reachedCount).toBe(0);
    for (let t = 0; t < 4000 && sc2.reachedCount === 0; t += 50) h.update(50);
    expect(labels.some((l) => sc2.msg.textContent.startsWith(l))).toBe(true);
  });

  it('shows the spec howToPlay line as static text, outside the live region', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    const how = h
      .domSnapshot()
      .split('\n')
      .filter((l) => l.endsWith('|' + spec.howToPlay));
    expect(how.length).toBeGreaterThan(0);
  });

  it('keeps exactly one aria-live region', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    const root = (
      h.scene as unknown as {
        msg: { parentElement: { querySelectorAll(s: string): ArrayLike<unknown> } };
      }
    ).msg.parentElement;
    expect(root.querySelectorAll('[aria-live]')).toHaveLength(1);
  });

  it('leaves no DOM, listeners or timers after shutdown, and restarts cleanly', () => {
    for (let i = 0; i < 3; i++) {
      h = createSceneHarness(StringGame, { init });
      h.create();
      skipOpening(h);
      h.update(100);
      h.shutdown();
      expect(h.liveDomNodes()).toBe(0);
      expect(h.windowListeners()).toBe(0);
      expect(h.sceneListeners()).toBe(0);
      h.restore();
    }
  });

  it('has no sway under reduced motion', () => {
    expect(stringY(300, 0, true)).toBe(stringY(900, 7000, true));
    expect(stringY(300, 0, false)).not.toBe(stringY(900, 7000, false));
  });
  it('does not destroy graphics twice when shutdown follows an external destroy, then DESTROY', () => {
    h = createSceneHarness(StringGame, { init });
    const fake = strictGraphics();
    const add = (h.scene as unknown as { add: { graphics: () => unknown } }).add;
    const bake = add.graphics;
    let made = 0;
    add.graphics = () => (made++ === 0 ? fake.gfx : bake());
    h.create();
    skipOpening(h);
    fake.destroy();
    expect(() => h!.shutdown()).not.toThrow();
    expect(() =>
      (h!.scene as unknown as { events: { emit(e: string): void } }).events.emit('destroy'),
    ).not.toThrow();
    expect(fake.destroyed()).toBe(1);
  });

  it('reads init.difficulty, including on retry (resetAttempt)', () => {
    const progressAfter = (difficulty: string): number => {
      const hh = createSceneHarness(StringGame, { init: { ...init, difficulty } as MiniGameInit });
      h = hh;
      hh.create();
      skipOpening(hh);
      (hh.scene.input.keyboard as unknown as { emit(e: string): void }).emit('keydown-UP');
      for (let i = 0; i < 100; i++) hh.update(50);
      const p = (hh.scene as unknown as { state: { progress: number } }).state.progress;
      hh.restore();
      h = undefined;
      return p;
    };
    expect(progressAfter('gentle')).toBeGreaterThan(progressAfter('normal'));

    // A copy: the difficulty is written to below, and `init` is shared by the whole file.
    h = createSceneHarness(StringGame, { init: { ...init } });
    h.create();
    skipOpening(h);
    const sc = h.scene as unknown as {
      miniInit: { difficulty: string };
      resetAttempt(): void;
      difficulty: string;
    };
    expect(sc.difficulty).toBe('normal');
    sc.miniInit.difficulty = 'gentle';
    sc.resetAttempt();
    expect(sc.difficulty).toBe('gentle');
  });

  it('shows a "n of total" DOM count that grows as beads are reached', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    skipOpening(h);
    const sc = h.scene as unknown as { count: { textContent: string } };
    const total = memoryBeads().length;
    expect(sc.count.textContent).toBe(`0 of ${total}`);
    expect(beadCountText(3, 5)).toBe('3 of 5');
    run(h, STRING_MAX_DURATION_MS + 2000);
    expect(sc.count.textContent).toBe(`${total} of ${total}`);
  });

  it('stops the sway live when reduced motion turns on mid-game', () => {
    h = createSceneHarness(StringGame, { init });
    const pics = pictures(h);
    h.create();
    skipOpening(h);
    h.update(1000);
    // With sway on, the friends do not share a line.
    expect(new Set(pics.friends().map((p) => p.y)).size).toBeGreaterThan(2);
    const sc = h.scene as unknown as {
      miniInit: { reducedMotion: boolean };
      onReducedMotionChange(on: boolean): void;
    };
    sc.miniInit = { ...sc.miniInit, reducedMotion: true };
    sc.onReducedMotionChange(true);
    // Redrawn at once, with no sway: every friend is on the middle line, or a full rise above it.
    for (const { y } of pics.friends()) expect([360, 322]).toContain(y);
    expect(pics.tachyon().y).toBe(360 + HANG);
  });

  it('emits string-note-i once when bead i is reached, nothing otherwise, and restarts at note 0', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    skipOpening(h);
    const hh = h;
    const key = hh.scene.input.keyboard as unknown as { emit(e: string): void };
    // Nothing is emitted by building the scene or by steering input; bead 0 sits at progress 0.
    key.emit('keydown-DOWN');
    key.emit('keyup-DOWN');
    key.emit('keydown-UP');
    expect(hh.cues).toEqual([]);
    key.emit('keyup-UP');
    // Between beads (a bead reached, the next one not yet) a step emits nothing more.
    hh.update(50);
    expect(hh.cues).toEqual(['string-note-0']);
    hh.update(50);
    expect(hh.cues).toEqual(['string-note-0']);
    // Reach a few more beads, retry mid-game: the next note is string-note-0 again.
    const sc = hh.scene as unknown as { resetAttempt(): void; state: { progress: number } };
    sc.state = { ...sc.state, progress: 0.5 };
    hh.update(50);
    expect(hh.cues.length).toBeGreaterThan(1);
    hh.cues.length = 0;
    sc.resetAttempt();
    expect(hh.cues).toEqual([]);
    skipOpening(hh);
    hh.update(50);
    expect(hh.cues).toEqual(['string-note-0']);

    // A full run plays each note once, in order (the win cue is a different id).
    sc.resetAttempt();
    skipOpening(hh);
    hh.cues.length = 0;
    run(hh, STRING_MAX_DURATION_MS + 2000);
    const notes = hh.cues.filter((c) => c.startsWith('string-note-'));
    expect(notes).toEqual(
      Array.from({ length: memoryBeads().length }, (_, i) => `string-note-${i}`),
    );
  });
});

describe('StringGame colour-only cues (docs/ACCESSIBILITY.md Gap 4)', () => {
  type P = { gfx: unknown; msg: { textContent: string }; count: { textContent: string } };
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

  it('gives a reached friend a white ring, more size and a rise, and says it in text', () => {
    h = createSceneHarness(StringGame, { init: { ...init, reducedMotion: true } as MiniGameInit });
    const pics = pictures(h);
    h.create();
    skipOpening(h);
    const s = h.scene as unknown as P;
    const rec = recorder();
    s.gfx = rec.gfx;
    const waiting = pics.friends()[1]!;
    const small = waiting.scale;
    h.update(16);
    const rings0 = rec.calls.filter((c) => c.m === 'strokeCircle').length;
    expect([waiting.y, waiting.scale]).toEqual([360, small]);
    const before = s.count.textContent;
    const msgBefore = s.msg.textContent;
    for (let i = 0; i < 400 && s.count.textContent === before; i += 1) h.update(50);
    expect(s.count.textContent).not.toBe(before);
    expect(s.msg.textContent).not.toBe(msgBefore);
    rec.calls.length = 0;
    h.update(16);
    const rings = rec.calls.filter((c) => c.m === 'strokeCircle');
    expect(rings.length).toBe(rings0 + 1);
    expect(waiting.scale).toBeGreaterThan(small);
    expect(waiting.y).toBeLessThan(360 - 30);
    // The ring is round the risen friend, not round the bead left on the string.
    expect(rings[1]?.a.slice(0, 2)).toEqual([waiting.x, waiting.y]);
    h.shutdown();
  });
});

describe('StringGame friends on the string', () => {
  const looks = [
    'girl-tachyon',
    'harry-and-helen',
    'garry',
    'garry-green',
    'garry-green',
    'garry-green',
    'earth',
    'molly',
    'scientist',
    'ingrid',
    'stars',
  ];

  it('shows a picture of the friend each memory names, and Tachyon in front', () => {
    h = createSceneHarness(StringGame, { init });
    const pics = pictures(h);
    h.create();
    expect(Object.keys(BEAD_FRIENDS)).toEqual(memoryBeads().map((b) => b.chapterId));
    expect(pics.friends().map((p) => p.key)).toEqual(looks.map((name) => `still::string-${name}`));
    expect(pics.all[pics.all.length - 1]).toBe(pics.tachyon());
    // Placed from the start, not left in the corner until the first frame.
    for (const p of pics.all) expect(p.x).toBeGreaterThanOrEqual(100);
  });

  it('shows the same pictures again after the scene restarts, with none left over', () => {
    h = createSceneHarness(StringGame, { init });
    const pics = pictures(h);
    for (let round = 0; round < 2; round += 1) {
      h.create();
      expect(pics.all).toHaveLength(looks.length + 1);
      h.shutdown();
      expect(pics.all).toHaveLength(0);
      expect(h.sceneListeners()).toBe(0);
    }
  });
});

describe('StringGame opening tugs', () => {
  const emit = (hh: NonNullable<typeof h>, e: string): void =>
    (hh.scene.input.keyboard as unknown as { emit(e: string): void }).emit(e);
  const msg = (hh: NonNullable<typeof h>): string =>
    (hh.scene as unknown as { msg: { textContent: string } }).msg.textContent;
  const progress = (hh: NonNullable<typeof h>): number =>
    (hh.scene as unknown as { state: { progress: number } }).state.progress;

  it('two tugs emit two cues and two live lines, then the glide starts', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    expect(msg(h)).toBe(TUG_PROMPT);
    h.update(500);
    expect(progress(h)).toBe(0);
    emit(h, 'keydown-SPACE');
    expect(msg(h)).toBe(TUG_LINES[0]);
    h.update(500);
    expect(progress(h)).toBe(0);
    emit(h, 'keydown-ENTER');
    expect(msg(h)).toBe(TUG_LINES[1]);
    expect(h.cues).toEqual([stringNoteId(0), stringNoteId(1)]);
    emit(h, 'keydown-SPACE');
    expect(h.cues).toHaveLength(2);
    // The glide waits while the last line is read (T-1868).
    for (let t = 0; t < 6000; t += 100) h.update(100);
    expect(progress(h)).toBeGreaterThan(0);
    expect(h.tweens.length).toBeGreaterThan(0);
  });

  it('ignores taps once the opening is over', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    emit(h, 'keydown-SPACE');
    emit(h, 'keydown-ENTER');
    h.update(500);
    const cues = h.cues.length;
    const p = progress(h);
    const msg0 = msg(h);
    for (let i = 0; i < 3; i++) {
      emit(h, 'keydown-SPACE');
      emit(h, 'keydown-ENTER');
      (h.scene.input as unknown as { emit(e: string, ...a: unknown[]): void }).emit('pointerdown', {
        worldY: 100,
      });
    }
    expect(h.cues).toHaveLength(cues);
    expect(msg(h)).toBe(msg0);
    expect(h.results).toHaveLength(0);
    h.update(16);
    expect(progress(h)).toBeGreaterThanOrEqual(p);
  });

  it('keeps every line to 25 words or fewer', () => {
    for (const l of [TUG_PROMPT, ...TUG_LINES])
      expect(l.split(/\s+/).length).toBeLessThanOrEqual(25);
  });

  it('can be skipped with the key or the button, with no cues', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    emit(h, 'keydown-S');
    expect(msg(h)).toBe(spec.howToPlay);
    expect(h.cues).toEqual([]);
    h.update(500);
    expect(progress(h)).toBeGreaterThan(0);
    h.shutdown();
    h.restore();
    h = createSceneHarness(StringGame, { init });
    h.create();
    h.click(skipButton());
    expect(h.cues).toEqual([]);
    h.update(500);
    expect(progress(h)).toBeGreaterThan(0);
  });

  it('begins with the opening again on restart', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    emit(h, 'keydown-SPACE');
    emit(h, 'keydown-SPACE');
    (h.scene as unknown as { resetAttempt(): void }).resetAttempt();
    expect(msg(h)).toBe(TUG_PROMPT);
    h.update(500);
    expect(progress(h)).toBe(0);
    emit(h, 'keydown-SPACE');
    expect(h.cues).toHaveLength(3);
  });

  it('counts a repeated keydown once, and ignores keys aimed at the Skip button or a text field', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    const kb = h.scene.input.keyboard as unknown as { emit(e: string, ev?: unknown): void };
    kb.emit('keydown-SPACE', { repeat: false });
    kb.emit('keydown-SPACE', { repeat: true });
    kb.emit('keydown-SPACE', { repeat: true });
    expect(h.cues).toEqual([stringNoteId(0)]);
    kb.emit('keydown-SPACE', { target: { tagName: 'BUTTON' } });
    kb.emit('keydown-ENTER', { target: { tagName: 'INPUT' } });
    kb.emit('keydown-S', { target: { tagName: 'TEXTAREA' } });
    expect(h.cues).toEqual([stringNoteId(0)]);
    expect(msg(h)).toBe(TUG_LINES[0]);
    h.update(500);
    expect(progress(h)).toBe(0);
  });

  it('names the Skip key in aria-keyshortcuts, and keeps it after a restart', () => {
    for (let run = 0; run < 2; run++) {
      h = createSceneHarness(StringGame, { init });
      h.create();
      const btn = skipButton();
      expect(btn?.attrs['aria-keyshortcuts']).toBe('S');
      expect(btn?.attrs['aria-label']).toBe(TUG_SKIP_LABEL);
      const hidden = btn?.children.find((c) => c.attrs['aria-hidden'] === 'true');
      expect(hidden?.textContent).toBe(`S ${TUG_SKIP_LABEL}`);
      expect(btn?.textContent).toBe('');
      h.shutdown();
      h.restore();
    }
  });

  it('makes no tweens under reduced motion', () => {
    h = createSceneHarness(StringGame, { init: { ...init, reducedMotion: true } as MiniGameInit });
    h.create();
    emit(h, 'keydown-SPACE');
    emit(h, 'keydown-SPACE');
    expect(h.cues).toHaveLength(2);
    expect(h.tweens).toHaveLength(0);
  });

  it.each([false, true])('sparkles once on win (reduced motion %s)', (reduced) => {
    h = createSceneHarness(StringGame, {
      init: { ...init, reducedMotion: reduced } as MiniGameInit,
    });
    h.create();
    skipOpening(h);
    run(h, STRING_MAX_DURATION_MS + 2000);
    expect(h.results).toHaveLength(1);
    expect(winSparkle).toHaveBeenCalledTimes(1);
    expect(vi.mocked(winSparkle).mock.calls[0]?.[3]).toBe(reduced);
  });
});

describe('StringGame high contrast', () => {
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
    h = createSceneHarness(StringGame, { init });
    const doc = document as unknown as { documentElement: unknown };
    const before = doc.documentElement;
    doc.documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    try {
      (h.scene as unknown as { add: Record<string, unknown> }).add.graphics = () => proxy;
      h.create();
      // Past the tugs, so the first friend is reached.
      skipOpening(h);
      calls.length = 0;
      h.update(50);
      h.shutdown();
    } finally {
      doc.documentElement = before;
    }
    return calls;
  }

  it('draws a white opaque string, white friend rings and an opaque track when on', () => {
    const calls = frame(true);
    const lines = calls.filter((c) => c.m === 'lineStyle').map((c) => c.a as number[]);
    const thin = lines.find((a) => a[0] === 3 && a[1] === 0xffffff && a[2] === 1);
    expect(thin).toBeDefined();
    expect(lines.some((a) => a[1] === 0x88ddff && a[2] === 0.9)).toBe(false);
    // A reached friend: a 3 px white ring.
    const i = calls.findIndex((c) => c.m === 'strokeCircle');
    expect(calls[i - 1]?.a).toEqual([3, 0xffffff, 1]);
    // Track: no white opaque fill; a 2 px white alpha-1 outline is stroked instead.
    expect(calls.some((c) => c.m === 'fillStyle' && c.a[0] === 0xffffff && c.a[1] === 1)).toBe(
      false,
    );
    const s = calls.findIndex((c) => c.m === 'strokeRect');
    expect(s).toBeGreaterThan(0);
    const ls = calls[s - 1]?.a as number[];
    expect(ls[0]).toBeGreaterThanOrEqual(2);
    expect(ls.slice(1)).toEqual([0xffffff, 1]);
  });

  it('keeps today values when off', () => {
    const calls = frame(false);
    const lines = calls.filter((c) => c.m === 'lineStyle').map((c) => c.a);
    expect(lines).toContainEqual([10, 0x88ddff, 0.25]);
    expect(lines).toContainEqual([3, 0x88ddff, 0.9]);
    expect(calls.some((c) => c.m === 'fillStyle' && c.a[0] === 0xffffff && c.a[1] === 0.2)).toBe(
      true,
    );
    expect(calls.some((c) => c.m === 'strokeRect')).toBe(false);
  });
});

describe('StringGame high contrast switched mid-game', () => {
  type Call = { m: string; a: unknown[] };
  type S = {
    state: { progress: number; offset: number };
    elapsed: number;
    reachedCount: number;
    tugs: number;
    ended: boolean;
    hintOpen: boolean;
    msg: { textContent: string };
    count: { textContent: string };
    onHighContrastChange(on: boolean): void;
  };
  let restoreRoot = (): void => undefined;

  /** A built game whose graphics and pictures are recorded. */
  function start(hc: boolean) {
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
    h = createSceneHarness(StringGame, { init });
    const doc = document as unknown as { documentElement: unknown };
    const root = doc.documentElement;
    doc.documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    restoreRoot = () => {
      doc.documentElement = root;
    };
    (h.scene as unknown as { add: Record<string, unknown> }).add.graphics = () => proxy;
    const shown = pictures(h);
    h.create();
    const s = h.scene as unknown as S;
    /** What is on screen: the paint since the last clear, and where the pictures are. */
    const drawing = (): unknown => ({
      paint: calls.slice(calls.map((c) => c.m).lastIndexOf('clear')),
      pictures: shown.all.map((p) => ({ ...p })),
    });
    return { s, shown, calls, drawing };
  }

  function end(): void {
    h!.shutdown();
    restoreRoot();
    h!.restore();
    h = undefined;
  }

  function play(): void {
    skipOpening(h!);
    for (let i = 0; i < 300; i += 1) h!.update(50);
  }

  const PHASES = {
    'before the first input': () => undefined,
    'during the tugs': () => {
      (h!.scene.input.keyboard as unknown as { emit(e: string): void }).emit('keydown-SPACE');
      h!.update(50);
    },
    'mid-play': play,
    'with the hint open': () => {
      play();
      h!.click(h!.panelButton('Hint'));
      h!.update(50);
    },
    'after a win': () => {
      play();
      run(h!, STRING_MAX_DURATION_MS + 2000);
      expect(h!.results).toHaveLength(1);
    },
  };

  const progress = (s: S): string =>
    JSON.stringify([
      s.state,
      s.elapsed,
      s.reachedCount,
      s.tugs,
      s.ended,
      s.hintOpen,
      s.msg.textContent,
      s.count.textContent,
      h!.results,
      h!.cues,
    ]);

  function fresh(hc: boolean, phase: () => void): unknown {
    const game = start(hc);
    phase();
    const out = game.drawing();
    end();
    return out;
  }

  it.each(Object.entries(PHASES))('%s: repaints at once, both ways', (_name, phase) => {
    const plain = fresh(false, phase);
    const strong = fresh(true, phase);
    expect(strong).not.toEqual(plain);

    for (const startedHigh of [false, true]) {
      const { s, drawing } = start(startedHigh);
      phase();
      const before = progress(s);
      const focused = document.activeElement;
      s.onHighContrastChange(!startedHigh);
      expect(drawing()).toEqual(startedHigh ? plain : strong);
      s.onHighContrastChange(startedHigh);
      expect(drawing()).toEqual(startedHigh ? strong : plain);
      expect(progress(s)).toBe(before);
      expect(document.activeElement).toBe(focused);
      end();
    }
  });

  it('outlines the friends not reached yet in white, only in high contrast', () => {
    const { s, shown, calls } = start(false);
    play();
    const rings = (): { style: unknown[]; at: unknown[] }[] => {
      const paint = calls.slice(calls.map((c) => c.m).lastIndexOf('clear'));
      return paint.flatMap((c, i) =>
        c.m === 'strokeCircle' ? [{ style: paint[i - 1]!.a, at: c.a.slice(0, 2) }] : [],
      );
    };
    const friends = shown.friends();
    expect(s.reachedCount).toBeGreaterThan(0);
    expect(s.reachedCount).toBeLessThan(friends.length);
    expect(rings()).toHaveLength(s.reachedCount);

    s.onHighContrastChange(true);
    expect(rings()).toHaveLength(friends.length);
    expect(rings().slice(s.reachedCount)).toEqual(
      friends.slice(s.reachedCount).map((f) => ({ style: [2, 0xffffff, 1], at: [f.x, f.y] })),
    );
    end();
  });

  it('adds nothing however often it switches, and shutdown removes everything', () => {
    const { s, shown, calls } = start(false);
    PHASES['after a win']();
    let added = 0;
    const scene = h!.scene as unknown as { add: object };
    scene.add = new Proxy(scene.add, {
      get: (t, k) => {
        added += 1;
        return Reflect.get(t, k) as unknown;
      },
    });
    const counts = (): number[] => [
      shown.all.length,
      h!.liveDomNodes(),
      h!.windowListeners(),
      h!.sceneListeners(),
      h!.timers.length,
      h!.tweens.length,
    ];
    const before = counts();
    for (let i = 0; i < 8; i += 1) s.onHighContrastChange(i % 2 === 0);
    expect(counts()).toEqual(before);
    expect(added).toBe(0);
    h!.shutdown();
    expect(shown.all).toHaveLength(0);
    expect(h!.liveDomNodes()).toBe(0);
    expect(h!.windowListeners()).toBe(0);
    expect(h!.sceneListeners()).toBe(0);
    expect(h!.timers.every((t) => t.removed)).toBe(true);
    expect(h!.tweens.every((t) => t.removed)).toBe(true);
    // The graphics are gone: a late change paints nothing and does not throw.
    const painted = calls.length;
    s.onHighContrastChange(true);
    expect(calls).toHaveLength(painted);
    restoreRoot();
  });
});

describe('StringGame blur releases a pointer drag', () => {
  it('keeps the pointer unset when a pointermove follows a blur', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    const s = h.scene as unknown as {
      pointerY: number | null;
      input: { emit(e: string, ...a: unknown[]): void };
      game: { events: { emit(e: string): void } };
    };
    s.input.emit('pointerdown', { worldY: 100 });
    expect(s.pointerY).toBe(100);
    s.game.events.emit('blur');
    s.input.emit('pointermove', { worldY: 300 });
    expect(s.pointerY).toBeNull();
  });
});

describe('StringGame closing the hint', () => {
  it.each(['Close', 'Escape'])('after %s, Space tugs and the hint stays closed', (how) => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    h.click(h.panelButton('Hint'));
    if (how === 'Close') h.click(h.panelButton('Close'));
    else h.press('Escape');
    h.press(' ');
    expect((h.scene as unknown as { tugs: number }).tugs).toBe(1);
    expect(h.panelButton('Hint')?.attrs['aria-expanded']).toBe('false');
  });
});

describe('StringGame while the hint is open', () => {
  interface Inner {
    state: { progress: number; offset: number };
    elapsed: number;
    reachedCount: number;
    tugs: number;
    pointerY: number | null;
  }
  const inner = (): Inner => h!.scene as unknown as Inner;
  const kb = (): { emit(e: string): void } =>
    h!.scene.input.keyboard as unknown as { emit(e: string): void };

  it('ignores a tug by key or tap, and the skip by key or button', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    h.click(h.panelButton('Hint'));
    h.blur();
    h.press(' ');
    h.press('Enter');
    (h.scene.input as unknown as { emit(e: string, p: object): void }).emit('pointerdown', {
      worldY: 100,
    });
    kb().emit('keydown-S');
    h.click(skipButton());
    expect(inner().tugs).toBe(0);
    expect(h.cues).toEqual([]);
    expect(skipButton()?.hidden).toBe(false);

    h.click(h.panelButton('Close'));
    h.blur();
    h.press(' ');
    expect(inner().tugs).toBe(1);
    kb().emit('keydown-S');
    expect(skipButton()?.hidden).toBe(true);
  });

  it.each(['Close', 'Escape', 'Hint'])('holds the glide until %s ends the hint', (how) => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    skipOpening(h);
    for (let i = 0; i < 20; i += 1) h.update(50);
    inner().pointerY = 100;
    h.click(h.panelButton('Hint'));
    expect(inner().pointerY).toBeNull();
    const before = JSON.stringify([inner().state, inner().elapsed, inner().reachedCount]);
    for (let t = 0; t < STRING_MAX_DURATION_MS; t += 50) h.update(50);
    expect(JSON.stringify([inner().state, inner().elapsed, inner().reachedCount])).toBe(before);
    expect(h.results).toEqual([]);

    const elapsed = inner().elapsed;
    const progress = inner().state.progress;
    if (how === 'Escape') h.press('Escape');
    else h.click(h.panelButton(how));
    h.update(50);
    expect(inner().elapsed).toBe(elapsed + 50);
    expect(inner().state.progress).toBeGreaterThan(progress);
  });
});

describe('StringGame text block over the stars and the string (T-1810)', () => {
  const rootNode = (): FakeNode => {
    const doc = (globalThis as unknown as { document: FakeDocument }).document;
    return doc.body.all().find((n) => n.attrs['data-string-ui'] !== undefined) as FakeNode;
  };

  it('has a backing that alone keeps white text at 4.5:1 over a white star', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    const css = rootNode().style['cssText'] ?? '';
    const m = /background:rgba\((\d+),(\d+),(\d+),([\d.]+)\)/.exec(css);
    expect(m).not.toBeNull();
    const [r, g, b, a] = m!.slice(1).map(Number) as [number, number, number, number];
    const linear = (c: number): number =>
      c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4;
    const [lr, lg, lb] = [r, g, b].map((c) => linear(c * a + 255 * (1 - a))) as [
      number,
      number,
      number,
    ];
    const behind = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
    expect(1.05 / (behind + 0.05)).toBeGreaterThanOrEqual(4.5);
    // Taps and drags still reach the canvas.
    expect(css).toContain('pointer-events:none');
  });

  /** A game on a fake 1280x720 overlay whose text block and mission line have real positions. */
  function laidOut() {
    let resized = (): void => {};
    const disconnect = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(fn: () => void) {
          resized = fn;
        }
        observe(): void {}
        disconnect = disconnect;
      },
    );
    const hh = createSceneHarness(StringGame, { init });
    h = hh;
    const pics = pictures(hh);
    hh.create();
    const root = rootNode();
    const overlay = root.parent as FakeNode;
    const mission = overlay.all().find((n) => n.attrs['data-mission'] !== undefined) as FakeNode;
    Object.assign(mission, { offsetTop: 96, offsetHeight: 40 });
    return {
      /** The friends' heights, in bead order. */
      get beads(): number[] {
        return pics.friends().map((p) => p.y);
      },
      /** Tachyon's height. */
      get balls(): number[] {
        return [pics.tachyon().y];
      },
      disconnect,
      /** The text block now starts `top` px down an overlay `height` px tall. */
      layOut(top: number, height = 720): void {
        Object.assign(overlay, { clientWidth: 1280, clientHeight: height });
        Object.assign(root, { offsetTop: top, offsetWidth: 1000 });
        resized();
      },
    };
  }
  afterEach(() => vi.unstubAllGlobals());

  it('leaves the string where it was when the block is below it', () => {
    const game = laidOut();
    game.layOut(483);
    expect(game.balls).toEqual([stringY(100, 0, false) + HANG]);
    expect(game.beads[0]).toBe(stringY(100, 0, false));
  });

  it('draws the string and beads between the mission line and a tall block', () => {
    const game = laidOut();
    skipOpening(h!);
    game.layOut(246);
    for (let t = 0; t < 3000; t += 100) {
      h!.update(100);
      expect(Math.max(...game.beads) + 15).toBeLessThan(246);
      expect(Math.min(...game.beads) - 15).toBeGreaterThan(136);
    }
  });

  it('gives up the sway before it gives up the room', () => {
    const game = laidOut();
    skipOpening(h!);
    game.layOut(178);
    h!.update(100);
    expect(Math.max(...game.beads) + 11).toBeLessThan(178);
    expect(Math.max(...game.beads) - Math.min(...game.beads)).toBeLessThan(20);
  });

  it('keeps every friend, ring and all, between the mission line and a tall block', () => {
    const game = laidOut();
    skipOpening(h!);
    game.layOut(246);
    const circles: number[][] = [];
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              if (m === 'strokeCircle') circles.push(a as number[]);
              return proxy;
            },
    });
    const s = h!.scene as unknown as { gfx: unknown; onHighContrastChange(on: boolean): void };
    s.gfx = proxy;
    s.onHighContrastChange(true);
    for (let t = 0; t < 3000; t += 100) h!.update(100);
    expect(circles.length).toBeGreaterThan(0);
    for (const [, y, r] of circles) {
      expect(y! - r!).toBeGreaterThan(136);
      expect(y! + r!).toBeLessThan(246);
    }
  });

  it('keeps Tachyon on screen when steered up from a raised string', () => {
    const game = laidOut();
    skipOpening(h!);
    game.layOut(246);
    (h!.scene.input.keyboard as unknown as { emit(e: string): void }).emit('keydown-UP');
    for (let t = 0; t < 3000; t += 100) h!.update(100);
    expect(game.balls[0]).toBeGreaterThanOrEqual(TACHYON);
  });

  it('does not bob as the message changes length, and settles again after a resize', () => {
    const game = laidOut();
    game.layOut(246);
    const raised = game.beads[0];
    game.layOut(300);
    expect(game.beads[0]).toBe(raised);
    game.layOut(600, 900);
    expect(game.beads[0]).toBe(stringY(100, 0, false));
  });

  it('stops watching the text block on shutdown', () => {
    const game = laidOut();
    h!.shutdown();
    expect(game.disconnect).toHaveBeenCalledTimes(1);
  });

  const holdDown = (): void =>
    (h!.scene.input.keyboard as unknown as { emit(e: string): void }).emit('keydown-DOWN');

  it.each([483, 246])(
    'keeps Tachyon above a block starting at %s px with Down held, and still wins (T-1820)',
    (top) => {
      const game = laidOut();
      skipOpening(h!);
      game.layOut(top);
      holdDown();
      for (let t = 0; t < 8000; t += 100) {
        h!.update(100);
        expect(game.balls[0]! + TACHYON).toBeLessThanOrEqual(top + 1e-6);
      }
      // Steered all the way down: resting on the block, not stuck on the string.
      expect(game.balls[0]).toBeCloseTo(top - TACHYON);
      // The judged point, which keys and pointer move, keeps its own limit however big he is drawn.
      const s = h!.scene as unknown as {
        tachyonX(): number;
        stringAt(x: number): number;
        steerRange(up: boolean): number;
      };
      const judged = s.stringAt(s.tachyonX()) + s.steerRange(false);
      expect(judged).toBeCloseTo(top - 19);
      run(h!, STRING_MAX_DURATION_MS);
      expect(h!.results).toHaveLength(1);
      const sc = h!.scene as unknown as { count: { textContent: string } };
      expect(sc.count.textContent).toBe(beadCountText(memoryBeads().length, memoryBeads().length));
    },
  );

  it('steers as far down as before when the block is well below (T-1820)', () => {
    const game = laidOut();
    skipOpening(h!);
    game.layOut(700);
    holdDown();
    for (let t = 0; t < 2000; t += 100) h!.update(100);
    const sc = h!.scene as unknown as { elapsed: number; state: { progress: number } };
    const onString = stringY(100 + 1080 * sc.state.progress, sc.elapsed, false);
    expect(game.balls[0]! - onString).toBeCloseTo(220);
  });

  it('moves the downward limit when the text block changes (T-1820)', () => {
    const game = laidOut();
    skipOpening(h!);
    game.layOut(483);
    holdDown();
    for (let t = 0; t < 2000; t += 100) h!.update(100);
    expect(game.balls[0]).toBeCloseTo(483 - TACHYON);
    // A longer message makes the block taller.
    game.layOut(420);
    expect(game.balls[0]).toBeCloseTo(420 - TACHYON);
    // Text size or window changed: the old, higher top is forgotten (600 of 900 is 480 game px).
    game.layOut(600, 900);
    expect(game.balls[0]).toBeCloseTo(480 - TACHYON);
  });

  const press = (e: string): void =>
    (h!.scene.input.keyboard as unknown as { emit(e: string): void }).emit(e);
  const glideDown = (): void => {
    holdDown();
    for (let t = 0; t < 2000; t += 100) h!.update(100);
  };

  it('gives Tachyon the Skip button room after the tugs, without moving the string (T-1844)', () => {
    const game = laidOut();
    // During the tugs the block also holds the Skip button.
    game.layOut(420);
    const string = [...game.beads];
    press('keydown-SPACE');
    press('keydown-SPACE');
    game.layOut(483);
    expect(game.beads).toEqual(string);
    glideDown();
    expect(game.balls[0]).toBeCloseTo(483 - TACHYON);
    // A longer message raises the limit, and a shorter one does not drop it again: no bobbing.
    game.layOut(450);
    expect(game.balls[0]).toBeCloseTo(450 - TACHYON);
    game.layOut(483);
    expect(game.balls[0]).toBeCloseTo(450 - TACHYON);
  });

  it('measures the downward limit afresh after a restart (T-1844)', () => {
    const game = laidOut();
    const restart = (): void => (h!.scene as unknown as { resetAttempt(): void }).resetAttempt();
    game.layOut(420);
    skipOpening(h!);
    game.layOut(450);
    restart();
    game.layOut(420);
    skipOpening(h!);
    game.layOut(483);
    glideDown();
    expect(game.balls[0]).toBeCloseTo(483 - TACHYON);
  });
});

describe('StringGame text at large Text size (T-1822)', () => {
  const find = (attr: string): FakeNode | undefined => {
    const doc = (globalThis as unknown as { document: FakeDocument }).document;
    return doc.body.all().find((n) => n.attrs[attr] !== undefined);
  };
  afterEach(() => vi.unstubAllGlobals());

  /** A game whose Text size can change while the text block is being watched. */
  function sized(first: string) {
    let size = first;
    let resized = (): void => {};
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(fn: () => void) {
          resized = fn;
        }
        observe(): void {}
        disconnect(): void {}
      },
    );
    const hh = createSceneHarness(StringGame, { init });
    h = hh;
    const doc = document as unknown as { documentElement: unknown };
    doc.documentElement = {
      getAttribute: (k: string) => (k === 'data-text-size' ? size : null),
    };
    hh.create();
    resized();
    return {
      setSize(next: string): void {
        size = next;
        resized();
      },
    };
  }
  const mission = `Mission: ${spec.mission}`;

  it.each(['large', 'huge', 'max'])(
    'backs the mission words at %s text, and only the words',
    (size) => {
      sized(size);
      const line = find('data-mission') as FakeNode;
      const words = find('data-mission-words') as FakeNode;
      expect(words.parent).toBe(line);
      expect(words.textContent).toBe(mission);
      expect(words.style['cssText']).toMatch(/background:rgba\(20,30,60,0\.75\)/);
      // Each wrapped line gets its own backing; the line box itself (measured) is left alone.
      expect(words.style['cssText']).toContain('box-decoration-break:clone');
      expect(words.style['cssText']).not.toMatch(/display:(block|inline-block)/);
      expect(line.style['cssText']).not.toContain('background');
      // Said once: the words moved into the span, they were not copied.
      expect(h!.screenText().split(mission)).toHaveLength(2);
    },
  );

  it('leaves the mission line untouched at normal text', () => {
    sized('normal');
    const line = find('data-mission') as FakeNode;
    expect(line.textContent).toBe(mission);
    expect(line.children).toHaveLength(0);
  });

  it('follows a Text size change in play, with one span', () => {
    const game = sized('normal');
    game.setSize('max');
    game.setSize('normal');
    const words = find('data-mission-words') as FakeNode;
    expect(words.style['cssText']).toBe('');
    game.setSize('max');
    expect(words.style['cssText']).toContain('background');
    expect((find('data-mission') as FakeNode).children).toHaveLength(1);
  });

  it('gives the skip label the text block font, so it follows Text size', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    const css = skipButton()?.style['cssText'] ?? '';
    expect(css).toContain('font:inherit');
    expect(css).toContain('min-height:44px');
    expect(css).toContain('min-width:44px');
    expect(find('data-string-ui')?.style['cssText']).toContain('var(--ui-scale,1)');
  });
});

describe('StringGame text block on a short screen (T-1821)', () => {
  afterEach(() => vi.unstubAllGlobals());

  const find = (attr: string): FakeNode => {
    const doc = (globalThis as unknown as { document: FakeDocument }).document;
    return doc.body.all().find((n) => n.attrs[attr] !== undefined) as FakeNode;
  };
  const px = (css: string | undefined, fallback: number): number =>
    css ? Number.parseFloat(css) : fallback;

  /**
   * A game with a fake layout: a `height` px overlay, a mission line ending at 132 px, a Privacy
   * link from 308 px on a 360 px screen, and a text block whose height follows its styles.
   * `link` is where the Privacy link is; `column` is where the message's lines end on the right,
   * without and with the box capped (`bar`: the width its scrollbar then takes).
   */
  function shortScreen(height = 360, content = 300, missionEnd = 132) {
    const game = { content, scroll: 0 };
    const link = { left: 549, top: height - 52, height: 44 };
    const privacy = { getBoundingClientRect: () => ({ ...link }) };
    const column = { open: 632, capped: 632, bar: 0 };
    const hh = createSceneHarness(StringGame, { init });
    h = hh;
    const pics = pictures(hh);

    /** Gives the nodes of the current run their measurements. */
    const measure = (): { root: FakeNode; box: FakeNode } => {
      const root = find('data-string-ui');
      const box = find('data-string-text');
      const overlay = root.parent as FakeNode;
      const skip = skipButton() as FakeNode;
      const boxHeight = (): number => {
        const cap = /max-height:(\d+)px/.exec(box.style['cssText'] ?? '');
        return cap ? Math.min(game.content, Number(cap[1])) : game.content;
      };
      const rootHeight = (): number =>
        4 + boxHeight() + (skip.hidden ? 0 : 50) + px(root.style['paddingBottom'], 4);
      Object.defineProperties(overlay, {
        clientWidth: { configurable: true, get: () => 640 },
        clientHeight: { configurable: true, get: () => height },
      });
      Object.defineProperties(box, {
        offsetHeight: { configurable: true, get: boxHeight },
        scrollHeight: { configurable: true, get: () => game.content },
        scrollTop: {
          configurable: true,
          get: () => game.scroll,
          set: (v: number) => {
            game.scroll = v;
          },
        },
      });
      Object.defineProperties(root, {
        offsetHeight: { configurable: true, get: rootHeight },
        offsetWidth: { configurable: true, get: () => 640 },
        offsetTop: { configurable: true, get: () => height - 8 - rootHeight() },
      });
      Object.assign(root, {
        getBoundingClientRect: () => ({ left: 0, right: 640, top: 0, bottom: height - 8 }),
      });
      Object.assign(box, {
        removeAttribute: (name: string) => {
          delete box.attrs[name];
        },
      });
      Object.assign(find('data-mission'), { offsetTop: missionEnd - 60, offsetHeight: 60 });
      const capped = (): boolean => (box.style['cssText'] ?? '').includes('max-height');
      Object.defineProperties(box, {
        offsetWidth: { configurable: true, get: () => 624 },
        clientWidth: { configurable: true, get: () => 624 - (capped() ? column.bar : 0) },
      });
      const msg = root.all().find((n) => n.attrs['aria-live'] === 'polite') as FakeNode;
      Object.assign(msg, {
        getBoundingClientRect: () => ({ right: capped() ? column.capped : column.open }),
      });
      return { root, box };
    };

    // Before create(), which starts watching the link.
    Object.assign(document, {
      getElementById: (id: string) => (id === 'privacy-link' ? privacy : null),
    });
    hh.create();
    const scale = (hh.scene.game as unknown as { scale: FakeEmitter }).scale;
    return {
      game,
      link,
      privacy,
      column,
      get balls(): number[] {
        return [pics.tachyon().y];
      },
      get beads(): number[] {
        return pics.friends().map((p) => p.y);
      },
      scale,
      measure,
      resize: () => scale.emit('resize'),
      /** Where the block starts, in overlay px. */
      blockTop: (): number =>
        (find('data-string-ui') as unknown as { offsetTop: number }).offsetTop,
      msg: (): FakeNode =>
        find('data-string-ui')
          .all()
          .find((n) => n.attrs['aria-live'] === 'polite') as FakeNode,
    };
  }
  const keyboard = (): FakeEmitter => h!.scene.input.keyboard as unknown as FakeEmitter;

  it('keeps the Skip button outside the box that can scroll', () => {
    h = createSceneHarness(StringGame, { init });
    h.create();
    const root = find('data-string-ui');
    const box = find('data-string-text');
    expect(box.parent).toBe(root);
    for (const attr of ['data-string-count', 'data-string-howto', 'aria-live'])
      expect(find(attr).parent).toBe(box);
    expect(skipButton()?.parent).toBe(root);
  });

  it('changes nothing when the block fits', () => {
    const s = shortScreen(720, 250);
    // A wide screen: the link is beside the block, not over it.
    s.link.left = 1200;
    const { root, box } = s.measure();
    s.resize();
    expect(box.style['cssText'] ?? '').toBe('');
    expect(box.attrs['tabindex']).toBeUndefined();
    expect(root.style['paddingBottom'] ?? '4px').toBe('4px');
    expect(s.msg().style['order'] ?? '').toBe('');
  });

  it('caps a tall block under the mission line, and names it for the keyboard', () => {
    const s = shortScreen();
    const { box } = s.measure();
    s.resize();
    // Room for the string and its beads between the mission line (132) and the block.
    expect(s.blockTop()).toBeGreaterThanOrEqual(132 + (17 + 20) / 2);
    const string = (132 * 2 + 17) / 2;
    expect(string).toBeLessThan(s.blockTop());
    for (const y of s.beads) {
      expect(y - 15).toBeGreaterThan(132 * 2);
      expect(y + 15).toBeLessThan(s.blockTop() * 2);
    }
    const css = box.style['cssText'] ?? '';
    expect(css).toContain('overflow-y:auto');
    expect(css).toContain('pointer-events:auto');
    expect(box.attrs).toMatchObject({
      tabindex: '0',
      role: 'group',
      'aria-label': 'Instructions and messages',
    });
    // The newest message is shown first.
    expect(s.msg().style['order']).toBe('-2');
    expect(find('data-string-count').style['order']).toBe('-1');
  });

  // Measured in the build before the friends grew: the window's height, where the mission line
  // ends and where a capped text block then starts, all in CSS px.
  it.each([
    ['640x360, largest text', 360, 132, 163],
    ['480x270', 270, 51, 74],
  ])('starts a capped block no lower for the bigger friends (%s)', (_, height, mission, top) => {
    const s = shortScreen(height, 300, mission);
    s.measure();
    s.resize();
    expect(s.blockTop()).toBe(top);
    skipOpening(h!);
    s.resize();
    expect(s.blockTop()).toBeLessThanOrEqual(top);
  });

  it('scrolls back to each new message, and otherwise leaves the scroll alone', () => {
    const s = shortScreen();
    s.measure();
    s.resize();
    s.game.scroll = 40;
    s.resize();
    expect(s.game.scroll).toBe(40);
    h!.press(' ');
    expect(s.msg().textContent).toBe(TUG_LINES[0]);
    expect(s.game.scroll).toBe(0);
  });

  it('ends the box above the Privacy link once the Skip button has gone', () => {
    const s = shortScreen();
    const { root } = s.measure();
    s.resize();
    // The button under the box already holds the text clear of the link.
    expect(root.style['paddingBottom'] ?? '4px').toBe('4px');
    skipOpening(h!);
    const pad = px(root.style['paddingBottom'], 4);
    expect(360 - 8 - pad).toBeLessThanOrEqual(308);
    expect(s.blockTop()).toBeGreaterThanOrEqual(132 + (17 + 20) / 2);
  });

  it('ends a block that fits above the Privacy link too, without capping it (T-1851)', () => {
    const s = shortScreen(360, 100);
    const { root, box } = s.measure();
    s.resize();
    skipOpening(h!);
    expect(360 - 8 - px(root.style['paddingBottom'], 4)).toBeLessThanOrEqual(308);
    expect(box.style['cssText'] ?? '').toBe('');
    expect(box.attrs['tabindex']).toBeUndefined();
  });

  it('measures the Privacy link, and gives the room back when it moves away (T-1851)', () => {
    const s = shortScreen(360, 100);
    const { root } = s.measure();
    skipOpening(h!);
    s.resize();
    const pad = px(root.style['paddingBottom'], 4);
    // A taller link: the block ends that much higher.
    s.link.top -= 20;
    s.resize();
    expect(px(root.style['paddingBottom'], 4)).toBe(pad + 20);
    s.link.height = 0;
    s.resize();
    expect(root.style['paddingBottom']).toBe('4px');
  });

  it('leaves the block alone when its lines end left of the link (T-1851)', () => {
    const s = shortScreen(360, 100);
    // The block is wider than the lines in it, and only the block reaches the link.
    s.column.open = 540;
    const { root } = s.measure();
    skipOpening(h!);
    s.resize();
    expect(root.style['paddingBottom'] ?? '4px').toBe('4px');
    // The lines are measured in the same column capped or not: not shrunk to fit their words.
    expect(s.msg().style['cssText']).toMatch(/(^|;)width:100%;/);
  });

  it('caps a block that only the link makes too tall, and stays capped (T-1851)', () => {
    const s = shortScreen(360, 170);
    // A scrollbar narrows the capped lines to just left of the link.
    Object.assign(s.column, { open: 555, capped: 545, bar: 15 });
    const { root, box } = s.measure();
    skipOpening(h!);
    const seen = new Set<string>();
    for (let i = 0; i < 4; i += 1) {
      s.resize();
      seen.add(`${root.style['paddingBottom']} ${box.style['cssText']}`);
    }
    expect([...seen]).toHaveLength(1);
    expect(box.style['cssText']).toContain('max-height');
    expect(360 - 8 - px(root.style['paddingBottom'], 4)).toBeLessThanOrEqual(308);
  });

  it('leaves the arrows, Space and Enter to the focused box, and S still skips', () => {
    const s = shortScreen();
    const { box } = s.measure();
    s.resize();
    box.focus();
    h!.press(' ');
    h!.press('Enter');
    expect(s.msg().textContent).toBe(TUG_PROMPT);
    const sc = h!.scene as unknown as { keys: { up: boolean; down: boolean } };
    keyboard().emit('keydown-DOWN', { target: box });
    keyboard().emit('keydown-UP', { target: box });
    expect(sc.keys).toEqual({ up: false, down: false });
    keyboard().emit('keydown-DOWN', { target: find('data-string-ui') });
    expect(sc.keys.down).toBe(true);
    h!.press('s');
    expect(skipButton()?.hidden).toBe(true);
    // A tap on the playfield gives the keys back to the game.
    box.focus();
    (h!.scene.input as unknown as FakeEmitter).emit('pointerdown', { worldY: 100 });
    expect(document.activeElement).toBe(find('data-string-ui'));
  });

  it('drops the cap and the tab stop when the text fits again, but not under focus', () => {
    const s = shortScreen();
    const { root, box } = s.measure();
    s.resize();
    skipOpening(h!);
    box.focus();
    s.game.content = 100;
    s.resize();
    expect(box.style['cssText']).toBe('');
    // Uncapped, but the words still end above the Privacy link (T-1851).
    expect(root.style['paddingBottom']).toBe('48px');
    expect(box.attrs['tabindex']).toBe('0');
    root.focus();
    s.resize();
    expect(box.attrs['tabindex']).toBeUndefined();
    expect(box.attrs['aria-label']).toBeUndefined();
  });

  it('refits one frame after a resize, and stops watching on every restart', () => {
    const frames = new Map<number, () => void>();
    let next = 0;
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      frames.set((next += 1), fn);
      return next;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => void frames.delete(id));
    const disconnected: boolean[] = [];
    const watched: unknown[][] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        private readonly run = watched.push([]) - 1;
        observe(el: unknown): void {
          watched[this.run]!.push(el);
        }
        disconnect(): void {
          disconnected[this.run] = true;
        }
      },
    );
    const s = shortScreen();
    const listening = s.scale.listenerCount('resize');
    for (let round = 0; round < 3; round += 1) {
      const { root, box } = s.measure();
      // The text itself too: a new Text size changes it while the capped block keeps its height.
      expect(watched[round]).toEqual(
        expect.arrayContaining([root, root.parent, s.msg(), s.privacy]),
      );
      expect(s.scale.listenerCount('resize')).toBe(listening);
      frames.clear();
      s.resize();
      s.resize();
      expect(frames.size).toBe(1);
      expect(box.style['cssText'] ?? '').not.toContain('max-height');
      [...frames.values()][0]!();
      expect(box.style['cssText']).toContain('max-height');
      frames.clear();
      s.resize();
      h!.shutdown();
      expect(frames.size).toBe(0);
      expect(disconnected[round]).toBe(true);
      expect(s.scale.listenerCount('resize')).toBe(0);
      if (round < 2) h!.create();
    }
  });
});

describe('StringGame string end clear of the Hint button (T-1850)', () => {
  afterEach(() => vi.unstubAllGlobals());

  const find = (attr: string): FakeNode => {
    const doc = (globalThis as unknown as { document: FakeDocument }).document;
    return doc.body.all().find((n) => n.attrs[attr] !== undefined) as FakeNode;
  };
  interface Layout {
    /** Overlay size in CSS px (16:9, so one scale to game px). */
    width: number;
    height: number;
    mission: { offsetTop: number; offsetHeight: number };
    blockTop: number;
    hint: { offsetLeft: number; offsetTop: number; offsetWidth: number; offsetHeight: number };
  }
  /** Measured in a browser at 640x360, largest text: the button reaches down to the raised string. */
  const SHORT: Layout = {
    width: 640,
    height: 360,
    mission: { offsetTop: 72, offsetHeight: 60 },
    blockTop: 163,
    hint: { offsetLeft: 523, offsetTop: 82, offsetWidth: 101, offsetHeight: 66 },
  };
  /** Measured at 1280x720, normal text: the button is well above the string. */
  const ROOMY: Layout = {
    width: 1280,
    height: 720,
    mission: { offsetTop: 48, offsetHeight: 21 },
    blockTop: 479,
    hint: { offsetLeft: 1200, offsetTop: 52, offsetWidth: 72, offsetHeight: 44 },
  };

  function game() {
    const drawn = {
      line: [] as number[],
      get beads(): number[] {
        return pics.friends().map((p) => p.x);
      },
      get ball(): number {
        return pics.tachyon().x;
      },
    };
    const gfx: unknown = new Proxy(() => gfx, {
      get: (_t, key) => {
        if (key === 'then') return undefined;
        if (key === 'scene') return {};
        return (...a: number[]) => {
          if (key === 'clear') drawn.line.length = 0;
          if (key === 'moveTo' || key === 'lineTo') drawn.line.push(a[0] as number);
          return gfx;
        };
      },
    });
    const watched: unknown[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(el: unknown): void {
          watched.push(el);
        }
        disconnect(): void {
          watched.length = 0;
        }
      },
    );
    const hh = createSceneHarness(StringGame, { init });
    h = hh;
    (hh.scene as unknown as { add: { graphics: () => unknown } }).add.graphics = () => gfx;
    const pics = pictures(hh);
    hh.create();
    const scale = (hh.scene.game as unknown as { scale: FakeEmitter }).scale;
    return {
      drawn,
      watched,
      scale,
      /** Gives the nodes of the current run this layout, then sends the scale manager's resize. */
      layOut(l: Layout): void {
        const root = find('data-string-ui');
        Object.assign(root.parent as FakeNode, { clientWidth: l.width, clientHeight: l.height });
        Object.assign(root, { offsetTop: l.blockTop, offsetWidth: l.width, offsetHeight: 100 });
        Object.assign(find('data-mission'), l.mission);
        Object.assign(find('data-hint-button'), l.hint);
        scale.emit('resize');
      },
      /** The furthest right any part of the string is drawn: its line, or a bead's ring. */
      end: (): number => Math.max(...drawn.line, ...drawn.beads.map((x) => x + 17)),
      lastBead: (): number => drawn.beads[drawn.beads.length - 1]!,
    };
  }
  const hintLeft = (l: Layout): number => (l.hint.offsetLeft * 720) / l.height;

  it('ends the string and its last bead left of a Hint button that reaches down to it', () => {
    const g = game();
    g.layOut(SHORT);
    expect(g.end()).toBeLessThan(hintLeft(SHORT));
    expect(Math.max(...g.drawn.line)).toBe(g.lastBead());
    // Measured, not fixed: a wider button moves the end further in.
    const before = g.lastBead();
    g.layOut({ ...SHORT, hint: { ...SHORT.hint, offsetLeft: 500, offsetWidth: 124 } });
    expect(g.lastBead()).toBe(before - 46);
  });

  it('keeps the whole length under a button that is above the string', () => {
    const g = game();
    g.layOut(ROOMY);
    expect(g.lastBead()).toBe(1180);
    expect(Math.max(...g.drawn.line)).toBe(1180);
    expect(g.drawn.line).toHaveLength(110);
  });

  it('glides to the last bead of the shortened string and wins', () => {
    const g = game();
    skipOpening(h!);
    g.layOut(SHORT);
    const end = g.lastBead();
    run(h!, STRING_MAX_DURATION_MS);
    expect(h!.results).toHaveLength(1);
    expect(h!.results[0]?.outcome).toBe('won');
    expect(g.drawn.ball).toBe(end);
    expect((h!.scene as unknown as { reachedCount: number }).reachedCount).toBe(
      memoryBeads().length,
    );
    // The button hides on a win: the string does not spring back out.
    g.layOut({ ...SHORT, hint: { offsetLeft: 0, offsetTop: 0, offsetWidth: 0, offsetHeight: 0 } });
    expect(g.lastBead()).toBe(end);
  });

  it('does not move the end as the block shrinks in play, and measures again after a resize', () => {
    const g = game();
    g.layOut(SHORT);
    const end = g.lastBead();
    g.layOut({ ...SHORT, blockTop: 300 });
    expect(g.lastBead()).toBe(end);
    g.layOut(ROOMY);
    expect(g.lastBead()).toBe(1180);
  });

  it('starts at full length and watches the button again on each of two restarts', () => {
    const g = game();
    const listening = g.scale.listenerCount('resize');
    for (let round = 0; round < 3; round += 1) {
      h!.update(16);
      expect(g.lastBead()).toBe(1180);
      expect(g.watched).toContain(find('data-hint-button'));
      expect(g.scale.listenerCount('resize')).toBe(listening);
      g.layOut(SHORT);
      expect(g.lastBead()).toBeLessThan(hintLeft(SHORT));
      h!.shutdown();
      expect(g.watched).toHaveLength(0);
      expect(g.scale.listenerCount('resize')).toBe(0);
      if (round < 2) h!.create();
    }
  });
});

describe('StringGame clear of the Menu button and a Hint on either side (T-1853)', () => {
  afterEach(() => vi.unstubAllGlobals());

  const find = (attr: string): FakeNode => {
    const doc = (globalThis as unknown as { document: FakeDocument }).document;
    return doc.body.all().find((n) => n.attrs[attr] !== undefined) as FakeNode;
  };
  interface Box {
    offsetLeft: number;
    offsetTop: number;
    offsetWidth: number;
    offsetHeight: number;
  }
  const NONE: Box = { offsetLeft: 0, offsetTop: 0, offsetWidth: 0, offsetHeight: 0 };
  interface Layout {
    width: number;
    height: number;
    mission: { offsetTop: number; offsetHeight: number };
    hint: Box;
    menu: Box;
  }
  /** 640x360, largest text, with Hint in the top-left corner, level with Menu (T-1841). */
  const CORNERS: Layout = {
    width: 640,
    height: 360,
    mission: { offsetTop: 72, offsetHeight: 60 },
    hint: { offsetLeft: 8, offsetTop: 8, offsetWidth: 101, offsetHeight: 66 },
    menu: { offsetLeft: 530, offsetTop: 8, offsetWidth: 102, offsetHeight: 66 },
  };
  /** 1280x720, largest text: Menu reaches past the progress bar's right end. */
  const WIDE: Layout = {
    width: 1280,
    height: 720,
    mission: { offsetTop: 96, offsetHeight: 40 },
    hint: { offsetLeft: 1168, offsetTop: 104, offsetWidth: 104, offsetHeight: 66 },
    menu: { offsetLeft: 1168, offsetTop: 8, offsetWidth: 104, offsetHeight: 66 },
  };

  function game() {
    const drawn = {
      line: [] as number[],
      bar: [0, 0, 0],
      get beads(): number[] {
        return pics.friends().map((p) => p.x);
      },
      get ball(): number {
        return pics.tachyon().x;
      },
    };
    let colour = 0;
    const gfx: unknown = new Proxy(() => gfx, {
      get: (_t, key) => {
        if (key === 'then') return undefined;
        if (key === 'scene') return {};
        return (...a: number[]) => {
          if (key === 'clear') drawn.line.length = 0;
          if (key === 'moveTo' || key === 'lineTo') drawn.line.push(a[0] as number);
          if (key === 'fillStyle') colour = a[0] as number;
          // The progress bar's track, then its fill: keep the track's ends and the fill's width.
          if (key === 'fillRect' && a[1] === 16) {
            if (colour === 0x66ffcc) drawn.bar[2] = a[2] as number;
            else drawn.bar.splice(0, 2, a[0] as number, (a[0] as number) + (a[2] as number));
          }
          return gfx;
        };
      },
    });
    const watched: unknown[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(el: unknown): void {
          watched.push(el);
        }
        disconnect(): void {
          watched.length = 0;
        }
      },
    );
    const menu: Box = { ...NONE };
    const hh = createSceneHarness(StringGame, { init });
    h = hh;
    // The shell's Menu button, outside the game's overlay.
    Object.assign(document, {
      querySelector: (s: string) => (s === '.ui-root > [aria-haspopup="dialog"]' ? menu : null),
    });
    (hh.scene as unknown as { add: { graphics: () => unknown } }).add.graphics = () => gfx;
    const pics = pictures(hh);
    hh.create();
    const scale = (hh.scene.game as unknown as { scale: FakeEmitter }).scale;
    return {
      drawn,
      watched,
      menu,
      scale,
      layOut(l: Layout, blockTop = l.height * 0.66): void {
        const root = find('data-string-ui');
        Object.assign(root.parent as FakeNode, { clientWidth: l.width, clientHeight: l.height });
        Object.assign(root, { offsetTop: blockTop, offsetWidth: l.width, offsetHeight: 100 });
        Object.assign(find('data-mission'), l.mission);
        Object.assign(find('data-hint-button'), l.hint);
        Object.assign(menu, l.menu);
        scale.emit('resize');
      },
      firstBead: (): number => drawn.beads[0]!,
      lastBead: (): number => drawn.beads[drawn.beads.length - 1]!,
    };
  }
  const px = (l: Layout, v: number): number => (v * 720) / l.height;
  const right = (l: Layout, b: Box): number => px(l, b.offsetLeft + b.offsetWidth);

  /** The same, but with Hint low enough to reach down to the string. */
  const LOW_LEFT: Layout = { ...CORNERS, hint: { ...CORNERS.hint, offsetTop: 82 } };

  it('keeps a sensible string length with Hint on the left', () => {
    const g = game();
    g.layOut(LOW_LEFT, 163);
    expect(g.lastBead() - g.firstBead()).toBeGreaterThanOrEqual(900);
    expect(g.lastBead()).toBe(1180);
    // Level with Menu, both are above the string: it keeps its whole length.
    g.layOut({ ...CORNERS, width: 641 }, 163);
    expect([g.firstBead(), g.lastBead()]).toEqual([100, 1180]);
  });

  it('starts the string right of a Hint button on the left that reaches down to it', () => {
    const g = game();
    const low = LOW_LEFT;
    skipOpening(h!);
    g.layOut(low, 163);
    expect(g.firstBead() - 17).toBeGreaterThan(right(low, low.hint));
    expect(Math.min(...g.drawn.line)).toBe(g.firstBead());
    expect(g.lastBead()).toBe(1180);
    const start = g.firstBead();
    h!.update(16);
    expect(g.drawn.ball).toBeGreaterThanOrEqual(start);
    // The button hides on a win: the string does not spring back.
    run(h!, STRING_MAX_DURATION_MS);
    expect(h!.results).toHaveLength(1);
    expect(g.drawn.ball).toBe(1180);
    g.layOut({ ...low, hint: NONE }, 163);
    expect(g.firstBead()).toBe(start);
  });

  it('ends the progress bar left of a Menu button that reaches over it', () => {
    const g = game();
    skipOpening(h!);
    g.layOut(WIDE);
    expect(g.drawn.bar[0]).toBe(100);
    expect(g.drawn.bar[1]).toBeLessThan(WIDE.menu.offsetLeft);
    // Measured, not fixed: a wider button moves the end further in.
    const before = g.drawn.bar[1]!;
    g.layOut({ ...WIDE, menu: { ...WIDE.menu, offsetLeft: 1148, offsetWidth: 124 } });
    expect(g.drawn.bar[1]).toBe(before - 20);
    // The fill covers the shortened bar exactly at the end of the string.
    run(h!, STRING_MAX_DURATION_MS);
    expect(g.drawn.bar[2]).toBe(g.drawn.bar[1]! - g.drawn.bar[0]!);
  });

  it('starts the progress bar right of a Hint button level with Menu', () => {
    const g = game();
    g.layOut(CORNERS);
    expect(g.drawn.bar[0]).toBeGreaterThan(right(CORNERS, CORNERS.hint));
    expect(g.drawn.bar[1]).toBeLessThan(px(CORNERS, CORNERS.menu.offsetLeft));
  });

  it('keeps the whole bar when the buttons are clear of it', () => {
    const g = game();
    g.layOut({
      ...WIDE,
      hint: { offsetLeft: 1200, offsetTop: 52, offsetWidth: 72, offsetHeight: 44 },
      menu: { offsetLeft: 1212, offsetTop: 8, offsetWidth: 60, offsetHeight: 44 },
    });
    expect(g.drawn.bar.slice(0, 2)).toEqual([100, 1180]);
  });

  it('never lets the text block start above either button', () => {
    const g = game();
    const root = find('data-string-ui');
    const box = find('data-string-text');
    // A tall block that follows its cap, under a Menu button reaching below the mission line.
    const boxHeight = (): number =>
      Number(/max-height:(\d+)px/.exec(box.style['cssText'] ?? '')?.[1] ?? 600);
    Object.defineProperties(box, {
      offsetHeight: { configurable: true, get: boxHeight },
      scrollHeight: { configurable: true, get: () => 600 },
    });
    g.layOut({ ...WIDE, menu: { ...WIDE.menu, offsetHeight: 292 } });
    Object.defineProperties(root, {
      offsetHeight: { configurable: true, get: () => boxHeight() + 8 },
    });
    g.scale.emit('resize');
    expect(720 - 8 - (boxHeight() + 8)).toBeGreaterThanOrEqual(8 + 292);
  });

  it('watches Menu, and measures afresh on each of two restarts', () => {
    const g = game();
    const listening = g.scale.listenerCount('resize');
    for (let round = 0; round < 3; round += 1) {
      h!.update(16);
      expect(g.drawn.bar.slice(0, 2)).toEqual([100, 1180]);
      expect([g.firstBead(), g.lastBead()]).toEqual([100, 1180]);
      expect(g.watched).toContain(g.menu);
      expect(g.scale.listenerCount('resize')).toBe(listening);
      g.layOut(LOW_LEFT, 163);
      expect(g.drawn.bar[1]).toBeLessThan(1180);
      expect(g.firstBead()).toBeGreaterThan(100);
      h!.shutdown();
      expect(g.watched).toHaveLength(0);
      expect(g.scale.listenerCount('resize')).toBe(0);
      Object.assign(g.menu, NONE);
      if (round < 2) h!.create();
    }
  });
});

describe('StringGame keeps the last tug line up long enough to read (T-1868)', () => {
  /** 14 words at about 170 a minute, a comfortable pace at ages 9 to 13. */
  const READ_MS = 5000;
  interface Inner {
    msg: { textContent: string };
    state: { progress: number; offset: number };
    reachedCount: number;
    resetAttempt(): void;
  }
  const inner = (): Inner => h!.scene as unknown as Inner;
  const emit = (e: string): void =>
    (h!.scene.input.keyboard as unknown as { emit(e: string): void }).emit(e);
  const tugTwice = (): void => {
    emit('keydown-SPACE');
    emit('keydown-SPACE');
  };
  const pass = (ms: number): void => {
    for (let t = 0; t < ms; t += 50) h!.update(50);
  };
  const lines = (): string[] =>
    memoryBeads().map((b, i) => {
      const label = beadLabel(i);
      return label ? `${label}. ${b.friend ? b.title : beadText(b)}` : beadText(b);
    });
  const start = (reducedMotion = false): void => {
    h = createSceneHarness(StringGame, { init: { ...init, reducedMotion } as MiniGameInit });
    h.create();
  };

  it.each([false, true])(
    'holds the line and the glide, then says the first bead (reduced motion %s)',
    (reduced) => {
      start(reduced);
      tugTwice();
      pass(READ_MS - 50);
      expect(inner().msg.textContent).toBe(TUG_LINES[1]);
      expect(inner().state.progress).toBe(0);
      // The first bead is at the start: it lights and sounds, and only its line waits.
      expect(inner().reachedCount).toBe(1);
      expect(h!.cues).toEqual([stringNoteId(0), stringNoteId(1), stringNoteId(0)]);
      pass(50);
      expect(inner().msg.textContent).toBe(lines()[0]);
      pass(50);
      expect(inner().state.progress).toBeGreaterThan(0);
    },
  );

  it('then announces every bead in order and wins, and the first line lasts as long as before', () => {
    start();
    tugTwice();
    const titles = lines();
    const heard: { line: string; ms: number }[] = [];
    for (let t = 0; t < STRING_MAX_DURATION_MS + READ_MS && h!.results.length === 0; t += 50) {
      h!.update(50);
      const line = inner().msg.textContent;
      if (heard[heard.length - 1]?.line !== line) heard.push({ line, ms: t });
    }
    expect(heard.map((x) => x.line)).toEqual([TUG_LINES[1], ...titles]);
    // Bead 0 is not cut short by bead 1: both get the same time on the string.
    expect(heard[2]!.ms - heard[1]!.ms).toBeGreaterThanOrEqual(heard[3]!.ms - heard[2]!.ms - 50);
    expect(h!.results[0]?.outcome).toBe('won');
  });

  it('lets Tachyon be steered during the hold without gliding', () => {
    start();
    tugTwice();
    emit('keydown-DOWN');
    pass(1000);
    expect(inner().state.offset).toBeLessThan(0);
    expect(inner().state.progress).toBe(0);
  });

  it('waits while the hint is open', () => {
    start();
    tugTwice();
    pass(1000);
    h!.click(h!.panelButton('Hint'));
    pass(READ_MS * 2);
    expect(inner().msg.textContent).toBe(TUG_LINES[1]);
    expect(inner().state.progress).toBe(0);
    h!.click(h!.panelButton('Close'));
    pass(READ_MS - 1050);
    expect(inner().msg.textContent).toBe(TUG_LINES[1]);
    pass(50);
    expect(inner().msg.textContent).toBe(lines()[0]);
  });

  it.each(['key', 'button'])('does not hold after skipping by %s', (how) => {
    start();
    emit('keydown-SPACE');
    if (how === 'key') emit('keydown-S');
    else h!.click(skipButton());
    pass(100);
    expect(inner().msg.textContent).toBe(lines()[0]);
    expect(inner().state.progress).toBeGreaterThan(0);
  });

  it('forgets a hold on restart, and when the child quits, twice over', () => {
    start();
    for (let round = 0; round < 2; round += 1) {
      tugTwice();
      pass(1000);
      inner().resetAttempt();
      pass(READ_MS * 2);
      expect(inner().msg.textContent).toBe(TUG_PROMPT);
      tugTwice();
      pass(1000);
      h!.shutdown();
      expect(h!.liveDomNodes()).toBe(0);
      expect(h!.sceneListeners()).toBe(0);
      h!.create();
      expect(inner().msg.textContent).toBe(TUG_PROMPT);
      emit('keydown-S');
      pass(100);
      expect(inner().state.progress).toBeGreaterThan(0);
      inner().resetAttempt();
    }
  });
});

describe('StringGame room for Keep going at the win (T-1870)', () => {
  afterEach(() => vi.unstubAllGlobals());

  const find = (attr: string): FakeNode | undefined => {
    const doc = (globalThis as unknown as { document: FakeDocument }).document;
    return doc.body.all().find((n) => n.attrs[attr] !== undefined);
  };
  interface Box {
    offsetLeft: number;
    offsetTop: number;
    offsetWidth: number;
    offsetHeight: number;
  }
  const NONE: Box = { offsetLeft: 0, offsetTop: 0, offsetWidth: 0, offsetHeight: 0 };
  /** CSS px, measured in a browser at the largest text. */
  interface Layout {
    width: number;
    height: number;
    blockTop: number;
    mission: { offsetTop: number; offsetHeight: number };
    hint: Box;
    keep: Box;
    menu: Box;
  }
  /** The mission line's side padding: the most Keep going and its focus ring can reach in. */
  const SIDE = 128;
  const MID: Layout = {
    width: 1024,
    height: 576,
    blockTop: 195,
    mission: { offsetTop: 84, offsetHeight: 25 },
    hint: { offsetLeft: 918, offsetTop: 86, offsetWidth: 90, offsetHeight: 70 },
    keep: { offsetLeft: 901, offsetTop: 86, offsetWidth: 107, offsetHeight: 70 },
    menu: { offsetLeft: 928, offsetTop: 16, offsetWidth: 80, offsetHeight: 70 },
  };
  const LARGE: Layout = {
    width: 1280,
    height: 720,
    blockTop: 250,
    mission: { offsetTop: 96, offsetHeight: 40 },
    hint: { offsetLeft: 1164, offsetTop: 104, offsetWidth: 100, offsetHeight: 88 },
    keep: { offsetLeft: 1157, offsetTop: 104, offsetWidth: 107, offsetHeight: 88 },
    menu: { offsetLeft: 1168, offsetTop: 16, offsetWidth: 96, offsetHeight: 88 },
  };
  /** A small window: Hint and Keep going sit top left (T-1841), over the progress bar's height. */
  const SMALL: Layout = {
    width: 640,
    height: 360,
    blockTop: 163,
    mission: { offsetTop: 72, offsetHeight: 60 },
    hint: { offsetLeft: 16, offsetTop: 16, offsetWidth: 87, offsetHeight: 66 },
    keep: { offsetLeft: 16, offsetTop: 16, offsetWidth: 107, offsetHeight: 66 },
    menu: { offsetLeft: 548, offsetTop: 16, offsetWidth: 76, offsetHeight: 66 },
  };
  /** The page's focus ring reaches this far out of a button. */
  const RING = 5;

  function game() {
    const drawn = {
      barStart: 0,
      get beads(): number[] {
        return pics.friends().map((p) => p.x);
      },
      get ball(): number {
        return pics.tachyon().x;
      },
    };
    const gfx: unknown = new Proxy(() => gfx, {
      get: (_t, key) => {
        if (key === 'then') return undefined;
        if (key === 'scene') return {};
        return (...a: number[]) => {
          if (key === 'fillRect' && a[1] === 16) drawn.barStart = a[0] as number;
          return gfx;
        };
      },
    });
    vi.stubGlobal('getComputedStyle', () => ({ fontSize: '32px', paddingLeft: `${SIDE}px` }));
    const menu: Box = { ...NONE };
    const hh = createSceneHarness(StringGame, { init, holdWin: true });
    h = hh;
    Object.assign(document, {
      querySelector: (s: string) => (s === '.ui-root > [aria-haspopup="dialog"]' ? menu : null),
    });
    (hh.scene as unknown as { add: { graphics: () => unknown } }).add.graphics = () => gfx;
    const pics = pictures(hh);
    hh.create();
    const scale = (hh.scene.game as unknown as { scale: FakeEmitter }).scale;
    return {
      drawn,
      /** Lays out whichever of Hint and Keep going is up, as the browser would, then resizes. */
      layOut(l: Layout): void {
        const root = find('data-string-ui')!;
        Object.assign(root.parent as FakeNode, { clientWidth: l.width, clientHeight: l.height });
        Object.assign(root, { offsetTop: l.blockTop, offsetWidth: l.width, offsetHeight: 100 });
        Object.assign(find('data-mission')!, l.mission);
        const keep = find('data-keep-going');
        Object.assign(find('data-hint-button')!, keep ? NONE : l.hint);
        if (keep) Object.assign(keep, l.keep);
        Object.assign(menu, l.menu);
        scale.emit('resize');
      },
      /** Skips the tugs and glides until Keep going is up. */
      winByPlaying(): void {
        skipOpening(hh);
        for (let t = 0; t < STRING_MAX_DURATION_MS && !find('data-keep-going'); t += 50)
          hh.update(50);
        expect(find('data-keep-going')).toBeDefined();
      },
      lastBead: (): number => drawn.beads[drawn.beads.length - 1]!,
    };
  }
  const px = (l: Layout, v: number): number => (v * 720) / l.height;
  /** Game x of the left edge of Keep going's ring at the top right. */
  const ringLeft = (l: Layout): number => px(l, l.keep.offsetLeft - RING);
  /** A reached bead's ring is 17 game px; Tachyon's ball is smaller. */
  const BEAD = 17;

  it.each([
    ['1024x768', MID],
    ['1280x720', LARGE],
  ])('keeps room from the start for Keep going and its ring at %s', (_name, l) => {
    const g = game();
    g.layOut(l);
    expect(g.lastBead() + BEAD).toBeLessThan(ringLeft(l));
    const end = g.lastBead();
    g.winByPlaying();
    g.layOut(l);
    // No jump at the win, and Tachyon rests on the last bead, clear of the button.
    expect(g.lastBead()).toBe(end);
    expect(g.drawn.ball).toBe(end);
  });

  it('starts the progress bar right of the ring of Keep going at the top left', () => {
    const g = game();
    g.layOut(SMALL);
    const ringRight = px(SMALL, SMALL.keep.offsetLeft + SMALL.keep.offsetWidth + RING);
    expect(g.drawn.barStart).toBeGreaterThan(ringRight);
    const start = g.drawn.barStart;
    g.winByPlaying();
    g.layOut(SMALL);
    expect(g.drawn.barStart).toBe(start);
    expect(g.lastBead()).toBe(1180);
  });

  it('still clears Keep going when the window changes after the win', () => {
    const g = game();
    g.layOut(LARGE);
    g.winByPlaying();
    g.layOut(MID);
    expect(g.lastBead() + BEAD).toBeLessThan(ringLeft(MID));
    expect(g.drawn.ball).toBe(g.lastBead());
    g.layOut(SMALL);
    expect(g.drawn.barStart).toBeGreaterThan(
      px(SMALL, SMALL.keep.offsetLeft + SMALL.keep.offsetWidth + RING),
    );
  });

  it('measures the room again on each of two restarts', () => {
    const g = game();
    const ends: number[] = [];
    for (let round = 0; round < 3; round += 1) {
      h!.update(16);
      expect(g.lastBead()).toBe(1180);
      g.layOut(LARGE);
      expect(g.lastBead() + BEAD).toBeLessThan(ringLeft(LARGE));
      ends.push(g.lastBead());
      g.winByPlaying();
      h!.shutdown();
      expect(h!.liveDomNodes()).toBe(0);
      if (round < 2) h!.create();
    }
    expect(new Set(ends).size).toBe(1);
  });
});

describe('StringGame second tug highlight under reduced motion (T-1885)', () => {
  /** TUG_READ_MS: how long the last tug line holds the glide. */
  const READ_MS = 5000;
  type Call = { m: string; a: unknown[] };
  let calls: Call[] = [];
  const inner = (): { state: { progress: number }; resetAttempt(): void } =>
    h!.scene as unknown as { state: { progress: number }; resetAttempt(): void };
  const emit = (e: string): void =>
    (h!.scene.input.keyboard as unknown as { emit(e: string): void }).emit(e);
  const tug = (): void => emit('keydown-SPACE');
  const start = (reducedMotion = true): void => {
    calls = [];
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              calls.push({ m: String(m), a });
              return proxy;
            },
    });
    h = createSceneHarness(StringGame, { init: { ...init, reducedMotion } as MiniGameInit });
    (h.scene as unknown as { add: Record<string, unknown> }).add.graphics = () => proxy;
    h.create();
  };
  /** Whether the latest drawn frame has the wide white string. */
  const lit = (): boolean =>
    calls
      .slice(calls.map((c) => c.m).lastIndexOf('clear'))
      .some((c) => c.m === 'lineStyle' && c.a[0] === 7 && c.a[1] === 0xffffff);
  /** Passes `ms` and says whether each frame was lit. */
  const frames = (ms: number): boolean[] => {
    const seen: boolean[] = [];
    for (let t = 0; t < ms; t += 50) {
      h!.update(50);
      seen.push(lit());
    }
    return seen;
  };

  it('lights the string at the second tug and keeps it lit until the glide starts', () => {
    start();
    tug();
    tug();
    expect(lit()).toBe(true);
    // Steady for the whole hold: no frame goes dark, so nothing flashes.
    expect(frames(READ_MS - 50)).not.toContain(false);
    expect(inner().state.progress).toBe(0);
    expect(frames(50)).toEqual([false]);
    expect(frames(500)).not.toContain(true);
    expect(inner().state.progress).toBeGreaterThan(0);
  });

  it('does not light the hold when motion is on', () => {
    start(false);
    tug();
    tug();
    expect(lit()).toBe(false);
    expect(frames(READ_MS + 500)).not.toContain(true);
  });

  it.each([
    ['key', 0],
    ['key', 1],
    ['button', 0],
    ['button', 1],
  ])('lights nothing after skipping by %s with %i tugs done', (how, done) => {
    start();
    for (let i = 0; i < done; i += 1) tug();
    if (how === 'key') emit('keydown-S');
    else h!.click(skipButton());
    expect(frames(500)).not.toContain(true);
    expect(inner().state.progress).toBeGreaterThan(0);
  });

  it('puts the light out on restart and shutdown during the hold, twice over', () => {
    start();
    for (let round = 0; round < 2; round += 1) {
      tug();
      tug();
      expect(frames(1000)).not.toContain(false);
      inner().resetAttempt();
      expect(frames(500)).not.toContain(true);
      tug();
      tug();
      expect(frames(1000)).not.toContain(false);
      h!.shutdown();
      expect(h!.sceneListeners()).toBe(0);
      calls = [];
      h!.create();
      expect(frames(500)).not.toContain(true);
    }
  });
});

describe('StringGame friend sizes', () => {
  type Call = { m: string; a: unknown[] };

  /** What one painting call covers: left, top, right, bottom and how far from (0, 0). */
  function covered({ m, a }: Call): number[][] {
    const [x, y, w, t] = a as number[];
    const box = (cx: number, cy: number, rx: number, ry: number): number[] => [
      cx - rx,
      cy - ry,
      cx + rx,
      cy + ry,
      Math.hypot(cx, cy) + Math.max(rx, ry),
    ];
    if (m === 'fillCircle' || m === 'strokeCircle') return [box(x!, y!, w!, w!)];
    if (m === 'fillEllipse') {
      // Its furthest point from (0, 0), taken round the outline: a flat ellipse is not a circle.
      const rim = Array.from({ length: 64 }, (_, i) => (i * Math.PI) / 32).map((a) =>
        Math.hypot(x! + (w! / 2) * Math.cos(a), y! + (t! / 2) * Math.sin(a)),
      );
      return [[x! - w! / 2, y! - t! / 2, x! + w! / 2, y! + t! / 2, Math.max(...rim)]];
    }
    if (m === 'fillPoints')
      return (a[0] as { x: number; y: number }[]).map((p) => box(p.x, p.y, 0, 0));
    return [];
  }

  /** A small window, in CSS px: its height, where the mission line ends and the text starts. */
  type Screen = { height: number; missionEnd: number; blockTop: number };
  const SMALL_WINDOWS: [string, Screen][] = [
    ['480x270', { height: 270, missionEnd: 49, blockTop: 150 }],
    ['640x360, largest text, no room to rise', { height: 360, missionEnd: 132, blockTop: 205 }],
  ];

  /** The text block, of which the game styles the padding. */
  function textBlock(): FakeNode {
    const doc = (globalThis as unknown as { document: FakeDocument }).document;
    return doc.body.all().find((n) => n.attrs['data-string-ui'] !== undefined) as FakeNode;
  }

  /** Gives the overlay, the mission line and the text block their places, then lays out again. */
  function layOut(hh: NonNullable<typeof h>, at: Screen): void {
    const doc = (globalThis as unknown as { document: FakeDocument }).document;
    const root = doc.body.all().find((n) => n.attrs['data-string-ui'] !== undefined) as FakeNode;
    const overlay = root.parent as FakeNode;
    const mission = overlay.all().find((n) => n.attrs['data-mission'] !== undefined) as FakeNode;
    const width = (at.height * 16) / 9;
    Object.assign(overlay, { clientWidth: width, clientHeight: at.height });
    Object.assign(mission, { offsetTop: at.missionEnd - 20, offsetHeight: 20 });
    // The block stands 8 px off the bottom: less top padding than its 4 px starts it lower.
    const top = (): number => at.blockTop + 4 - Number.parseFloat(root.style['paddingTop'] ?? '4');
    Object.defineProperties(root, {
      offsetTop: { configurable: true, get: top },
      offsetHeight: { configurable: true, get: () => at.height - 8 - top() },
    });
    const box = root.all().find((n) => n.attrs['data-string-text'] !== undefined) as FakeNode;
    const text = at.height - 16 - at.blockTop;
    Object.assign(box, { offsetHeight: text, scrollHeight: text });
    Object.assign(root, { offsetWidth: width * 0.9 });
    (hh.scene.game as unknown as { scale: FakeEmitter }).scale.emit('resize');
  }

  /** A built game; in high contrast every friend has a circle round it. */
  function built(highContrast: boolean, screen?: Screen, reducedMotion = false) {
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
    h = createSceneHarness(StringGame, { init: { ...init, reducedMotion } as MiniGameInit });
    (h.scene as unknown as { add: Record<string, unknown> }).add.graphics = () => proxy;
    const shown = pictures(h);
    h.create();
    const s = h.scene as unknown as { onHighContrastChange(on: boolean): void };
    s.onHighContrastChange(highContrast);
    if (screen) layOut(h, screen);

    /** The size of each baked picture, by texture key. */
    const baked = new Map<
      string,
      { width: number; height: number; reach: number; colours: unknown[] }
    >();
    let from = 0;
    calls.forEach((call, i) => {
      if (call.m !== 'generateTexture') return;
      const segment = calls.slice(from, i);
      from = i + 1;
      const k = (segment.find((c) => c.m === 'scaleCanvas')?.a[0] as number | undefined) ?? 1;
      const all = segment.flatMap(covered);
      const least = (n: number): number => Math.min(...all.map((b) => b[n]!));
      const most = (n: number): number => Math.max(...all.map((b) => b[n]!));
      baked.set(call.a[0] as string, {
        width: k * (most(2) - least(0)),
        height: k * (most(3) - least(1)),
        reach: k * most(4),
        colours: segment.filter((c) => c.m === 'fillStyle').map((c) => c.a[0]),
      });
    });

    /** Each friend as drawn now: its picture and the circle round it. */
    const friends = () => {
      const paint = calls.slice(calls.map((c) => c.m).lastIndexOf('clear'));
      const circles = paint.flatMap((c, i) =>
        c.m === 'strokeCircle' ? [{ line: paint[i - 1]!.a[0] as number, a: c.a as number[] }] : [],
      );
      return shown.friends().map((p, i) => {
        const art = baked.get(p.key)!;
        const circle = circles[i];
        return {
          name: p.key.slice('still::string-'.length),
          x: p.x,
          y: p.y,
          width: art.width * p.scale,
          height: art.height * p.scale,
          reach: art.reach * p.scale,
          circle: circle && {
            x: circle.a[0]!,
            y: circle.a[1]!,
            r: circle.a[2]!,
            line: circle.line,
          },
        };
      });
    };
    /** The lit beads as drawn now. */
    const beads = () => {
      const paint = calls.slice(calls.map((c) => c.m).lastIndexOf('clear'));
      return paint.flatMap((c, i) => {
        const [x, y, r] = c.a as number[];
        const lit = c.m === 'fillCircle' && paint[i - 1]!.a[0] === 0xffee88;
        return lit ? [{ x: x!, y: y!, r: r! }] : [];
      });
    };
    /** Tachyon as drawn now; `reach` is his drawn radius. */
    const tachyon = () => {
      const p = shown.tachyon();
      const art = baked.get(p.key)!;
      return {
        x: p.x,
        y: p.y,
        width: art.width * p.scale,
        height: art.height * p.scale,
        reach: art.reach * p.scale,
        colours: art.colours,
      };
    };
    return { friends, beads, tachyon };
  }

  /** Runs a game to its end, looking at every step. */
  function watch(look: () => void): void {
    skipOpening(h!);
    for (let t = 0; t < STRING_MAX_DURATION_MS + 2000 && h!.results.length === 0; t += 100) {
      h!.update(100);
      look();
    }
    expect(h!.results).toHaveLength(1);
  }

  /** Width and height of each picture at full size before the friends grew (px). */
  const BEFORE: Record<string, [number, number]> = {
    'girl-tachyon': [38, 38],
    'harry-and-helen': [45, 26],
    garry: [38, 38],
    'garry-green': [38, 38],
    earth: [38, 38],
    molly: [41.7, 39.7],
    scientist: [38, 38],
    ingrid: [38, 38],
    stars: [37, 33.4],
  };

  it('draws them at least 1.4 times as large, waiting and reached', () => {
    const game = built(false);
    skipOpening(h!);
    h!.update(50);
    const [reached, ...waiting] = game.friends();
    const least = (f: { name: string; width: number; height: number }, was: number): void => {
      const [width, height] = BEFORE[f.name]!;
      expect(f.width, f.name).toBeGreaterThanOrEqual(1.4 * width * was);
      expect(f.height, f.name).toBeGreaterThanOrEqual(1.4 * height * was);
    };
    least(reached!, 1);
    // A waiting friend was drawn at 13 of the 19 px its picture was painted at.
    for (const f of waiting) least(f, 13 / 19);
    run(h!, STRING_MAX_DURATION_MS + 2000);
    for (const f of game.friends()) least(f, 1);
  });

  it('keeps every circle clear of its picture and of the other friends, all the way', () => {
    const game = built(true);
    skipOpening(h!);
    for (let t = 0; t < STRING_MAX_DURATION_MS + 2000 && h!.results.length === 0; t += 100) {
      h!.update(100);
      const friends = game.friends();
      friends.forEach((f, i) => {
        const c = f.circle!;
        // The picture's furthest point stays inside the line of the circle.
        expect(f.reach, f.name).toBeLessThanOrEqual(c.r - c.line / 2 + 0.5);
        for (const other of friends.slice(i + 1)) {
          const o = other.circle!;
          expect(Math.hypot(c.x - o.x, c.y - o.y), `${f.name}/${other.name}`).toBeGreaterThan(
            c.r + o.r + (c.line + o.line) / 2,
          );
        }
      });
    }
    expect(h!.results).toHaveLength(1);
  });

  it('draws Tachyon at least as large as a friend, with a pale rim', () => {
    const game = built(false);
    skipOpening(h!);
    run(h!, STRING_MAX_DURATION_MS + 2000);
    const tachyon = game.tachyon();
    expect(tachyon.colours).toContain(0xfff6dc);
    for (const f of game.friends()) {
      expect(tachyon.width, f.name).toBeGreaterThanOrEqual(f.height);
      expect(tachyon.height, f.name).toBeGreaterThanOrEqual(f.height);
    }
  });

  it('keeps Tachyon off every reached ring as he follows the string (1280x720)', () => {
    const game = built(false);
    watch(() => {
      const tachyon = game.tachyon();
      for (const { circle, name } of game.friends()) {
        if (!circle) continue;
        const gap = Math.hypot(tachyon.x - circle.x, tachyon.y - circle.y);
        expect(gap, name).toBeGreaterThanOrEqual(tachyon.reach + circle.r + circle.line / 2 - 0.5);
      }
    });
  });

  it.each(SMALL_WINDOWS)(
    'shows a reached friend by a wide ring, a dark gap and a lit bead (%s)',
    (_name, screen) => {
      const game = built(false, screen);
      const css = screen.height / 720;
      watch(() => {
        const rings = game.friends().filter((f) => f.circle);
        const beads = game.beads();
        expect(beads).toHaveLength(rings.length);
        rings.forEach((f, i) => {
          const c = f.circle!;
          expect(c.line * css, f.name).toBeGreaterThanOrEqual(2 - 1e-9);
          expect((c.r - c.line / 2 - f.reach) * css, f.name).toBeGreaterThanOrEqual(1.25);
          expect(beads[i]!.r * css, f.name).toBeGreaterThanOrEqual(3 - 1e-9);
          // Off the picture: on the string it left, or on the ring itself.
          expect(Math.hypot(beads[i]!.x - f.x, beads[i]!.y - f.y), f.name).toBeGreaterThan(
            f.reach + beads[i]!.r,
          );
        });
      });
    },
  );

  it.each(
    SMALL_WINDOWS.flatMap(([name, screen]): [string, boolean, Screen][] => [
      [name, false, screen],
      [name, true, screen],
    ]),
  )('keeps the friends off each other (%s, high contrast %s)', (_name, highContrast, screen) => {
    const game = built(highContrast, screen);
    watch(() => {
      const circles = game.friends().flatMap((f) => (f.circle ? [{ ...f.circle, f }] : []));
      circles.forEach((c, i) => {
        for (const o of circles.slice(i + 1)) {
          expect(Math.hypot(c.x - o.x, c.y - o.y), `${c.f.name}/${o.f.name}`).toBeGreaterThan(
            c.r + o.r + (c.line + o.line) / 2,
          );
        }
      });
    });
  });

  /** Real windows: canvas height, end of the mission line and top of the text, in CSS px. */
  const REAL: [string, Screen][] = [
    ['1280x720', { height: 720, missionEnd: 69, blockTop: 554 }],
    ['1280x720, largest text', { height: 720, missionEnd: 136, blockTop: 250 }],
    ['640x360', { height: 360, missionEnd: 51, blockTop: 186 }],
    ['640x360, largest text', { height: 360, missionEnd: 132, blockTop: 163 }],
    ['480x270', { height: 270, missionEnd: 51, blockTop: 68 }],
  ];

  /** A still string (reduced motion) after the tugs, drawn once. */
  function still(screen: Screen) {
    const game = built(false, screen, true);
    skipOpening(h!);
    // In a browser the Skip button going is a resize of what is watched.
    (h!.scene.game as unknown as { scale: FakeEmitter }).scale.emit('resize');
    h!.update(50);
    const s = h!.scene as unknown as {
      state: { offset: number; progress: number };
      input: { emit(e: string, p?: { worldY: number }): void };
      keyboard: unknown;
    };
    const keys = h!.scene.input.keyboard as unknown as { emit(e: string): void };
    /** Long enough to drift all the way home from full steering, and one step over. */
    const wait = (): void => {
      for (let t = 0; t <= 1000 / DRIFT_HOME_PER_SECOND; t += 100) h!.update(100);
    };
    /** In game px: one CSS px, the block's top, and the string itself (the last friend's). */
    const css = screen.height / 720;
    const floor = (textBlock() as unknown as { offsetTop: number }).offsetTop / css;
    const string = game.friends().at(-1)!.y;
    return { game, s, keys, wait, css, floor, string };
  }

  it.each(REAL)('lets the pointer rest on the drawn Tachyon (%s)', (_, screen) => {
    const { game, s } = still(screen);
    const advance = (): number => {
      const from = s.state.progress;
      for (let t = 0; t < 500; t += 50) h!.update(50);
      return s.state.progress - from;
    };
    const alone = advance();
    expect(alone).toBeGreaterThan(0);
    const { x, y } = game.tachyon();
    s.input.emit('pointerdown', { worldX: x, worldY: y } as { worldY: number });
    expect(advance()).toBeCloseTo(alone, 10);
    expect(s.state.offset).toBe(0);
    expect(game.tachyon().y).toBe(y);
  });

  it.each(REAL)('visibly moves his picture for Down and Up (%s)', (_, screen) => {
    const { game, keys, wait, css, floor } = still(screen);
    const rest = game.tachyon().y;
    for (const [key, sign] of [
      ['DOWN', 1],
      ['UP', -1],
    ] as const) {
      keys.emit(`keydown-${key}`);
      wait();
      const { y, reach } = game.tachyon();
      expect((y - rest) * sign * css, key).toBeGreaterThanOrEqual(5 - 1e-9);
      expect(y + reach, key).toBeLessThanOrEqual(floor + 1e-9);
      expect(y - reach, key).toBeGreaterThanOrEqual(-1e-9);
      keys.emit(`keyup-${key}`);
      wait();
      expect(game.tachyon().y).toBeCloseTo(rest);
    }
  });

  it.each(REAL)('visibly moves his picture for a drag down and up (%s)', (_, screen) => {
    const { game, s, wait, css } = still(screen);
    const rest = game.tachyon().y;
    s.input.emit('pointerdown', { worldY: rest });
    s.input.emit('pointermove', { worldY: rest + 100 });
    wait();
    expect((game.tachyon().y - rest) * css).toBeGreaterThanOrEqual(5 - 1e-9);
    s.input.emit('pointermove', { worldY: rest - 100 });
    wait();
    expect((rest - game.tachyon().y) * css).toBeGreaterThanOrEqual(5 - 1e-9);
  });

  it.each(REAL.filter(([name]) => name === '1280x720' || name === '640x360'))(
    'rests with the top of his ring touching the string (%s)',
    (_, screen) => {
      const { game, string } = still(screen);
      expect(game.tachyon().y - TACHYON).toBeCloseTo(string);
    },
  );

  it.each(REAL)('rests on the string, clear of the text block (%s)', (_, screen) => {
    const { game, floor, string, css } = still(screen);
    const { y, reach } = game.tachyon();
    expect(Math.abs(y - string)).toBeLessThanOrEqual(reach);
    expect(y + reach).toBeLessThanOrEqual(floor + 1e-9);
    // Every friend still waiting is under the mission line.
    for (const f of game.friends().slice(1))
      expect(f.y - f.reach, f.name).toBeGreaterThanOrEqual(screen.missionEnd / css - 0.5);
  });

  it.each(REAL)('rests clear of the mission line (%s)', (_, screen) => {
    const { game, css } = still(screen);
    const { y, reach, height } = game.tachyon();
    expect(y - reach).toBeGreaterThanOrEqual(screen.missionEnd / css - 1e-9);
    // Smaller where he must be, but never smaller than the friends still waiting.
    for (const f of game.friends().slice(1))
      expect(height, f.name).toBeGreaterThanOrEqual(f.height);
  });

  it.each([
    ...REAL,
    ['480x270, largest text', { height: 270, missionEnd: 192, blockTop: 217 }] as [string, Screen],
  ])('stays off the mission line when steered fully up (%s) (T-2089)', (name, screen) => {
    for (const how of ['Up', 'a far drag']) {
      const { game, s, keys, wait, css, string } = still(screen);
      const rest = game.tachyon().y;
      if (how === 'Up') keys.emit('keydown-UP');
      else s.input.emit('pointerdown', { worldY: -500 });
      wait();
      const { y, reach } = game.tachyon();
      // Still a move that can be seen.
      expect((rest - y) * css, how).toBeGreaterThanOrEqual(5 - 1e-9);
      expect(y - reach, how).toBeGreaterThanOrEqual(-1e-9);
      // His radius is rounded to a thousandth of a game px.
      expect(y - reach, how).toBeGreaterThanOrEqual(screen.missionEnd / css - 0.001);
      // Where the line is not in the way he goes as far as before.
      if (name === '1280x720') expect(string - y, how).toBeCloseTo(220);
      leave();
    }
  });

  it.each(REAL)(
    'starts the text backing lower only where he would else cover the mission words (%s) (T-2096)',
    (name, screen) => {
      // Not while the tugs are on: he cannot be steered then.
      built(false, screen);
      expect(textBlock().style['paddingTop']).toBeUndefined();
      leave();
      const { game } = still(screen);
      const trimmed = name === '480x270' ? '0px' : undefined;
      expect(textBlock().style['paddingTop']).toBe(trimmed);
      // A second pass gives the same layout: the padding taken off does not come back.
      const rest = game.tachyon().y;
      (h!.scene.game as unknown as { scale: FakeEmitter }).scale.emit('resize');
      h!.update(50);
      expect(textBlock().style['paddingTop']).toBe(trimmed);
      expect(game.tachyon().y).toBe(rest);
    },
  );

  it('gives the text backing its padding back in a window with room (T-2096)', () => {
    still({ height: 270, missionEnd: 51, blockTop: 68 });
    expect(textBlock().style['paddingTop']).toBe('0px');
    layOut(h!, { height: 360, missionEnd: 51, blockTop: 186 });
    expect(textBlock().style['paddingTop']).toBe('4px');
  });

  it.each(REAL)('does not steer for a pointer held on the string (%s)', (_, screen) => {
    const { game, s, css } = still(screen);
    const scene = s as unknown as { stringAt(x: number): number; tachyonX(): number };
    const advance = (): number => {
      const from = s.state.progress;
      for (let t = 0; t < 500; t += 50) h!.update(50);
      return s.state.progress - from;
    };
    const alone = advance();
    const rest = game.tachyon().y;
    // A few CSS px either side of the string under him, and anywhere between it and him.
    for (const off of [0, -4 / css, 4 / css, null]) {
      const string = scene.stringAt(scene.tachyonX());
      const at = off === null ? (string + game.tachyon().y) / 2 : string + off;
      s.input.emit('pointerdown', { worldY: at });
      expect(advance(), `${at}`).toBeCloseTo(alone, 10);
      expect(s.state.offset, `${at}`).toBe(0);
      expect(game.tachyon().y, `${at}`).toBe(rest);
      s.input.emit('pointerup');
    }
  });

  it.each(REAL)('comes straight home for a pointer put back on the string (%s)', (_, screen) => {
    const { s, keys } = still(screen);
    const scene = s as unknown as { stringAt(x: number): number; tachyonX(): number };
    keys.emit('keydown-UP');
    for (let t = 0; t < 1000; t += 50) h!.update(50);
    keys.emit('keyup-UP');
    expect(s.state.offset).toBe(1);
    const string = (): { worldY: number } => ({ worldY: scene.stringAt(scene.tachyonX()) });
    s.input.emit('pointerdown', string());
    const offsets: number[] = [];
    for (let t = 0; t < 1000; t += 50) {
      s.input.emit('pointermove', string());
      h!.update(50);
      offsets.push(s.state.offset);
    }
    // Steering speed, not the slow drift home (either difficulty), and never past rest.
    expect(offsets[9]).toBeLessThan(0.3);
    expect(offsets.every((v, i) => v >= 0 && v <= (offsets[i - 1] ?? 1))).toBe(true);
    expect(s.state.offset).toBe(0);
  });

  /** His height in each of `n` frames of `dt` ms. */
  const heights = (game: ReturnType<typeof built>, n: number, dt: number): number[] =>
    Array.from({ length: n }, () => {
      h!.update(dt);
      return game.tachyon().y;
    });
  const spread = (v: number[]): number => Math.max(...v) - Math.min(...v);
  /** Frame lengths (ms) at 30, 60 and 120 frames a second. */
  const RATES = [1000 / 30, 1000 / 60, 1000 / 120];
  /** Longer than update() allows one step to be. */
  const LONG_FRAME = 250;

  /** Ends a game, so that the next one starts from a fresh string. */
  const leave = (): void => {
    h!.shutdown();
    h!.restore();
    h = undefined;
  };

  it.each(REAL)('holds still under a pointer held away from the string (%s)', (_, screen) => {
    // Above and below, from just outside the string's zone to past anywhere he can go.
    for (const off of [-300, -100, -45, -20, 50, 70, 120, 300]) {
      for (const dt of RATES) {
        const at = `${off} at ${dt.toFixed(1)} ms`;
        const { game, s, string } = still(screen);
        const rest = game.tachyon().y;
        const ptr = string + off;
        // Which way the pointer is from him. In a tight window it can already be on him.
        const toward = Math.abs(ptr - rest) > 12 ? Math.sign(ptr - rest) : 0;
        s.input.emit('pointerdown', { worldY: ptr });
        const way = [rest, ...heights(game, 1, LONG_FRAME), ...heights(game, 2000 / dt, dt)];
        // Straight there: never back the way he came.
        way.slice(1).forEach((y, i) => expect((y - way[i]!) * toward, at).toBeGreaterThan(-1e-6));
        const there = way.at(-1)!;
        if (toward) expect((there - rest) * toward, at).toBeGreaterThan(0);
        else expect(there, at).toBe(rest);
        const held = [there, ...heights(game, 60, dt), ...heights(game, 1, LONG_FRAME)];
        expect(spread(held), at).toBeLessThan(1e-6);
        s.input.emit('pointerup');
        heights(game, 40, 100);
        expect(game.tachyon().y, at).toBeCloseTo(rest);
        leave();
      }
    }
  });

  it.each(REAL.filter(([name]) => name === '1280x720' || name === '640x360'))(
    'stays where he is for a pointer put on him away from the string (%s)',
    (_, screen) => {
      const { game, s, keys, css } = still(screen);
      keys.emit('keydown-UP');
      heights(game, 20, 50);
      keys.emit('keyup-UP');
      const y = game.tachyon().y;
      // Just off his middle, either way, inside the dead zone.
      for (const off of [0, -2 / css, 2 / css]) {
        s.input.emit('pointerdown', { worldY: y + off });
        for (const now of heights(game, 60, 1000 / 60)) expect(now, `${off}`).toBeCloseTo(y, 6);
        s.input.emit('pointerup');
      }
    },
  );

  it.each([-100, 100])('holds still while the string sways under him (pointer %i)', (off) => {
    for (const dt of RATES) {
      const game = built(false, REAL[0]![1]);
      skipOpening(h!);
      h!.update(50);
      const s = h!.scene as unknown as {
        input: { emit(e: string, p: { worldY: number }): void };
        stringAt(x: number): number;
        tachyonX(): number;
      };
      const string = (): number => s.stringAt(s.tachyonX());
      const start = string();
      const ptr = start + off;
      s.input.emit('pointerdown', { worldY: ptr });
      heights(game, 1500 / dt, dt);
      const held = [...heights(game, 5000 / dt, dt), ...heights(game, 1, LONG_FRAME)];
      // The string has moved on, and he has not gone with it.
      expect(Math.abs(string() - start)).toBeGreaterThan(20);
      expect(spread(held), `${dt}`).toBeLessThan(1.5);
      expect(Math.abs(held.at(-1)! - ptr), `${dt}`).toBeLessThan(13);
      leave();
    }
  });

  /** A game on a swaying string, after the tugs, with the scene's insides. */
  function swaying() {
    const game = built(false, REAL[0]![1]);
    skipOpening(h!);
    h!.update(50);
    const s = h!.scene as unknown as {
      midY: number;
      state: { offset: number };
      input: { emit(e: string, p?: { worldY: number }): void };
      stringAt(x: number): number;
      tachyonX(): number;
    };
    return { game, s };
  }

  it.each([-45, -30, -20, 75])(
    'holds still under a still pointer the swaying string comes near (%i from its middle) (T-2089)',
    (off) => {
      // Frames at 60 a second, held from three points of the sway.
      for (const wait of [0, 3000, 7000]) {
        const { game, s } = swaying();
        for (let t = 0; t < wait; t += 50) h!.update(50);
        const ptr = s.midY + off;
        s.input.emit('pointerdown', { worldY: ptr });
        // Time for the string to pass by once.
        heights(game, 720, 1000 / 60);
        const strings: number[] = [];
        const held = Array.from({ length: 900 }, () => {
          h!.update(1000 / 60);
          strings.push(s.stringAt(s.tachyonX()));
          return game.tachyon().y;
        });
        expect(spread(strings), `${wait}`).toBeGreaterThan(60);
        expect(spread(held), `${wait}`).toBeLessThan(1.5);
        leave();
      }
    },
  );

  it('comes home when a pointer held away is dragged slowly back to the string (T-2089)', () => {
    const { s } = swaying();
    s.input.emit('pointerdown', { worldY: s.stringAt(s.tachyonX()) - 200 });
    for (let t = 0; t < 1000; t += 50) h!.update(50);
    expect(s.state.offset).toBeGreaterThan(0.5);
    // One game px a frame, as a real drag does, then held on the string.
    for (let off = -200; off <= 0; off += 1) {
      s.input.emit('pointermove', { worldY: s.stringAt(s.tachyonX()) + off });
      h!.update(1000 / 60);
    }
    for (let t = 0; t < 1000; t += 50) {
      s.input.emit('pointermove', { worldY: s.stringAt(s.tachyonX()) });
      h!.update(50);
    }
    expect(s.state.offset).toBe(0);
  });

  it('comes home for a pointer put back where it was once held away, if home since (T-2089)', () => {
    const { s } = swaying();
    const mid = s.midY;
    let string = mid;
    vi.spyOn(s, 'stringAt').mockImplementation(() => string);
    const at = (event: string, worldY: number): void => {
      s.input.emit(event, { worldY });
      h!.update(50);
    };
    at('pointerdown', mid - 200);
    for (let t = 0; t < 1000; t += 50) h!.update(50);
    // Just out of reach of the string, then within reach.
    at('pointermove', mid - 13);
    at('pointermove', mid - 10);
    expect(s.state.offset).toBeGreaterThan(0.5);
    // The string sways up: the first of those places is now 7 px from it.
    string = mid - 20;
    for (let t = 0; t < 2000; t += 50) at('pointermove', mid - 13);
    expect(s.state.offset).toBe(0);
  });

  it('forgets the pointer it held him under on a retry and on two restarts (T-2089)', () => {
    const { s } = swaying();
    const inner = s as unknown as {
      heldY: number | null;
      awayY: number | null;
      resetAttempt(): void;
    };
    const restart = (): void => {
      h!.shutdown();
      h!.create();
    };
    for (const again of [() => inner.resetAttempt(), restart, restart]) {
      skipOpening(h!);
      s.input.emit('pointerdown', { worldY: 0 });
      h!.update(50);
      expect(inner.heldY).not.toBeNull();
      expect(inner.awayY).not.toBeNull();
      // By the fields: the next press clears both, so play cannot show a leftover.
      again();
      expect(inner.heldY).toBeNull();
      expect(inner.awayY).toBeNull();
    }
  });
});

describe('StringGame at 480x270 with the largest text (T-2081)', () => {
  const px = (css: string | undefined, fallback: number): number =>
    css ? Number.parseFloat(css) : fallback;

  /**
   * A game with a fake layout, measured in the build before the change (CSS px): the mission line
   * wraps to four lines and ends at 192, the Privacy link is at 389,218 and the block's text is
   * 402 high. The block's height and place follow its styles. `at` is the window.
   */
  function tiny() {
    const at = { width: 480, height: 270, missionEnd: 192, linkLeft: 389, wrapped: false };
    const hh = createSceneHarness(StringGame, { init });
    h = hh;
    const pics = pictures(hh);
    return wire(hh, at, pics);
  }

  /** Gives the overlay and what is in it, as created, their places; then lays out again. */
  function wire(
    hh: NonNullable<typeof h>,
    at: { width: number; height: number; missionEnd: number; linkLeft: number; wrapped: boolean },
    pics: ReturnType<typeof pictures>,
  ) {
    const linkRect = () => ({ left: at.linkLeft, top: at.height - 52, height: 44 });
    Object.assign(document, {
      getElementById: (id: string) =>
        id === 'privacy-link' ? { getBoundingClientRect: linkRect } : null,
    });
    if (!skipButton()) hh.create();
    const doc = (globalThis as unknown as { document: FakeDocument }).document;
    const find = (attr: string): FakeNode =>
      doc.body.all().find((n) => n.attrs[attr] !== undefined) as FakeNode;
    const root = find('data-string-ui');
    const box = find('data-string-text');
    const skip = skipButton() as FakeNode;
    const overlay = root.parent as FakeNode;
    const row = (): boolean => root.style['display'] === 'flex';
    const boxHeight = (): number => {
      const cap = /max-height:(\d+)px/.exec(box.style['cssText'] ?? '');
      return cap ? Math.min(402, Number(cap[1])) : 402;
    };
    const rootHeight = (): number =>
      px(root.style['paddingTop'], 4) +
      px(root.style['paddingBottom'], 4) +
      (row() ? Math.max(boxHeight(), skip.hidden ? 0 : 44) : boxHeight() + (skip.hidden ? 0 : 50));
    const bottom = (): number => px(root.style['bottom'], 8);
    const top = (): number => at.height - bottom() - rootHeight();
    const right = (): number => at.width - px(root.style['right'], 0);
    const get = (read: () => number) => ({ configurable: true, get: read });
    Object.defineProperties(overlay, {
      clientWidth: get(() => at.width),
      clientHeight: get(() => at.height),
    });
    Object.defineProperties(box, {
      offsetHeight: get(boxHeight),
      scrollHeight: get(() => 402),
      offsetWidth: get(() => 0),
      clientWidth: get(() => 0),
    });
    Object.defineProperties(root, {
      offsetHeight: get(rootHeight),
      offsetWidth: get(() => right() - px(root.style['left'], 0)),
      offsetTop: get(top),
    });
    // As in a browser: a label that may wrap does so in the narrow block under the text, never beside it.
    const oneLine = (): boolean => (skip.style['cssText'] ?? '').includes('white-space:nowrap');
    Object.defineProperties(skip, {
      offsetHeight: get(() => (skip.hidden ? 0 : at.wrapped && !oneLine() && !row() ? 80 : 44)),
    });
    Object.assign(root, {
      getBoundingClientRect: () => ({
        left: 0,
        right: right(),
        top: top(),
        bottom: at.height - bottom(),
      }),
    });
    const mission = find('data-mission');
    Object.defineProperties(mission, {
      offsetTop: get(() => at.missionEnd - 120),
      offsetHeight: get(() => 120),
    });
    const resize = (): void => {
      (hh.scene.game as unknown as { scale: FakeEmitter }).scale.emit('resize');
    };
    resize();
    return { hh, at, root, box, skip, pics, resize, top, right, bottom, boxHeight };
  }

  /** The friends on the string and Tachyon, between the mission line and the block. */
  function expectVisible(s: ReturnType<typeof tiny>): void {
    const cssPx = s.at.height / 720;
    const missionEnd = s.at.missionEnd / cssPx;
    const blockTop = s.top() / cssPx;
    // The mission line can be read: the block starts below it.
    expect(blockTop).toBeGreaterThan(missionEnd);
    const him = s.pics.tachyon();
    const r = 30 * him.scale;
    expect(r).toBeGreaterThanOrEqual(20);
    expect(him.y - r).toBeGreaterThanOrEqual(missionEnd);
    expect(him.y + r).toBeLessThanOrEqual(blockTop);
    for (const f of s.pics.friends()) {
      expect(f.y - 27 * f.scale).toBeGreaterThanOrEqual(missionEnd);
      expect(f.y + 27 * f.scale).toBeLessThanOrEqual(blockTop);
    }
  }

  it('keeps the string, the friends and Tachyon between the mission line and the block', () => {
    const s = tiny();
    expectVisible(s);
    // Skip sits beside the text, not under it, and both stay left of the Privacy link.
    expect(s.skip.hidden).toBe(false);
    expect(s.root.style['display']).toBe('flex');
    expect(s.right()).toBeLessThanOrEqual(389);
    expect(s.boxHeight()).toBeGreaterThanOrEqual(44);
    expect(s.box.style['cssText']).toContain('overflow-y:auto');
    expect(s.box.attrs['tabindex']).toBe('0');
    skipOpening(s.hh);
    s.resize();
    expectVisible(s);
    expect(s.right()).toBeLessThanOrEqual(389);
    expect(s.boxHeight()).toBeGreaterThanOrEqual(44);
  });

  it('lays the block out as before once the window has room', () => {
    const s = tiny();
    Object.assign(s.at, { width: 640, height: 360, missionEnd: 132, linkLeft: 549 });
    s.resize();
    expect(s.right()).toBe(640);
    expect(s.bottom()).toBe(8);
    expect(s.root.style['display']).toBe('');
    expect(s.root.style['paddingTop']).toBe('4px');
    expect(s.root.style['paddingBottom']).toBe('4px');
    expect(s.root.style['left']).toBe('0px');
    expect(s.skip.style['margin']).toBe('6px auto 0');
    expect(s.box.style['cssText']).toContain('max-height');
    expect(s.box.style['cssText']).not.toContain('flex:1');
    // As measured in the build before the change.
    expect(s.top()).toBe(163);
  });

  const caption = (skip: FakeNode): string | undefined =>
    skip.children.find((c) => c.attrs['aria-hidden'] === 'true')?.textContent;
  const layout = (s: ReturnType<typeof tiny>): string =>
    JSON.stringify([s.root.style, s.box.style, s.skip.style, caption(s.skip)]);

  it('shows only "S Skip" while the button sits beside the text, and the full label after', () => {
    const s = tiny();
    expect(caption(s.skip)).toBe('S Skip');
    expect(s.skip.attrs['aria-label']).toBe(TUG_SKIP_LABEL);
    expect(s.skip.attrs['aria-keyshortcuts']).toBe('S');
    expect(s.skip.style['cssText']).toContain('min-height:44px');
    expect(s.skip.style['cssText']).toContain('min-width:44px');
    Object.assign(s.at, { width: 640, height: 360, missionEnd: 132, linkLeft: 549 });
    s.resize();
    expect(caption(s.skip)).toBe(`S ${TUG_SKIP_LABEL}`);
    expect(s.root.style['flexWrap']).toBe('');
  });

  it('never squeezes the text box to nothing: Skip drops below it instead', () => {
    const s = tiny();
    expect(s.box.style['cssText']).toContain('min-width:min(5em,100%)');
    expect(s.root.style['flexWrap']).toBe('wrap');
    expect(s.root.style['justifyContent']).toBe('center');
    expect(s.box.style['cssText']).toContain('scrollbar-width:thin');
  });

  it('gives the same layout on a second pass, even where Skip could wrap', () => {
    const s = tiny();
    // Room for a one-line Skip under the text, but not for a two-line one.
    Object.assign(s.at, { missionEnd: 128, wrapped: true });
    s.resize();
    const first = layout(s);
    s.resize();
    expect(layout(s)).toBe(first);
    s.resize();
    expect(layout(s)).toBe(first);
  });

  /** Too low for the text with Skip under it, but not for the text alone. */
  function squeezedForSkip() {
    const s = tiny();
    s.at.missionEnd = 149;
    s.resize();
    expect(s.root.style['display']).toBe('flex');
    return s;
  }

  it('keeps the side-by-side layout and the string where they are when Skip goes (T-2089)', () => {
    const s = squeezedForSkip();
    const where = () => {
      const scene = s.hh.scene as unknown as { midY: number; sway: number };
      return [scene.midY, scene.sway, s.top(), s.right(), s.bottom()];
    };
    const before = where();
    skipOpening(s.hh);
    expect(s.skip.hidden).toBe(true);
    for (let i = 0; i < 2; i += 1) {
      s.resize();
      expect(s.root.style['display']).toBe('flex');
      expect(where()).toEqual(before);
    }
  });

  it('measures the squeeze afresh when the font changes (T-2089)', () => {
    let fontSize = '33px';
    vi.stubGlobal('getComputedStyle', () => ({ fontSize, paddingLeft: '0px' }));
    try {
      const s = squeezedForSkip();
      skipOpening(s.hh);
      s.resize();
      expect(s.root.style['display']).toBe('flex');
      fontSize = '22px';
      s.resize();
      expect(s.root.style['display']).toBe('');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('leaves the side-by-side layout when the window changes after Skip has gone, if there is room', () => {
    const s = squeezedForSkip();
    skipOpening(s.hh);
    expect(s.skip.hidden).toBe(true);
    s.at.height = 272;
    s.resize();
    expect(s.root.style['display']).toBe('');
    expect(s.root.style['flexWrap']).toBe('');
    expect(s.root.style['left']).toBe('0px');
    expect(s.root.style['width']).not.toBe('auto');
    expect(s.skip.style['margin']).toBe('6px auto 0');
    expect(s.box.style['cssText']).not.toContain('flex:1');
    expect(caption(s.skip)).toBe(`S ${TUG_SKIP_LABEL}`);
  });

  it('measures the squeeze afresh after a retry (T-2089)', () => {
    const s = squeezedForSkip();
    skipOpening(s.hh);
    // Room again at the same size and font: with Skip gone the squeeze stays.
    s.at.missionEnd = 100;
    s.resize();
    expect(s.root.style['display']).toBe('flex');
    (s.hh.scene as unknown as { resetAttempt(): void }).resetAttempt();
    expect(s.root.style['display']).toBe('');
    skipOpening(s.hh);
    s.resize();
    expect(s.root.style['display']).toBe('');
  });

  it('carries no squeeze into either of two restarts (T-2089)', () => {
    let s = squeezedForSkip();
    for (let i = 0; i < 2; i += 1) {
      skipOpening(s.hh);
      s.hh.shutdown();
      s.hh.create();
      expect(skipButton()?.parent?.style['display']).toBeUndefined();
      // By the field too: the new nodes have no size yet, so a leftover would not show.
      expect((s.hh.scene as unknown as { squeezedFor: string }).squeezedFor).toBe('');
      s = wire(s.hh, s.at, s.pics);
      expect(s.root.style['display']).toBe('flex');
    }
  });

  it('starts clean after a retry or a restart while squeezed', () => {
    const s = tiny();
    const scene = s.hh.scene as unknown as { resetAttempt(): void };
    const first = layout(s);
    skipOpening(s.hh);
    scene.resetAttempt();
    expect(s.skip.hidden).toBe(false);
    expect(caption(s.skip)).toBe('S Skip');
    expect(layout(s)).toBe(first);
    s.hh.shutdown();
    s.hh.create();
    const skip = skipButton() as FakeNode;
    expect(skip).not.toBe(s.skip);
    expect(caption(skip)).toBe(`S ${TUG_SKIP_LABEL}`);
    expect(skip.parent?.style['display']).toBeUndefined();
    // The new nodes get their places too, and a resize squeezes them as the first ones were.
    const fresh = wire(s.hh, s.at, s.pics);
    expect(fresh.skip).toBe(skip);
    expect(fresh.root.style['display']).toBe('flex');
    expect(layout(fresh)).toBe(first);
    expectVisible(fresh);
  });

  /** The string game's own place for the shared sound caption ('' while it has none). */
  const captionRule = (): string =>
    (globalThis as unknown as { document: FakeDocument }).document.body
      .all()
      .find((n) => n.attrs['data-string-caption'] !== undefined)?.textContent ?? '';

  it('keeps the sound caption between the friends and above the mission words (T-2098)', () => {
    tiny();
    const rule = captionRule();
    // Only at the largest text: elsewhere the mission words start higher than at 72.
    expect(rule.startsWith('html[data-text-size="max"] .ui-root > .sound-caption{')).toBe(true);
    // The caption sets its own place inline, so every part of the rule has to win over that.
    const parts = rule.slice(rule.indexOf('{') + 1, rule.indexOf('}')).split(';');
    for (const part of parts) expect(part).toMatch(/ !important$/);
    const value = (name: string): string =>
      parts.find((part) => part.startsWith(`${name}:`))?.slice(name.length + 1) ?? '';
    const pxIn = (name: string): number => Number(/(\d+)px/.exec(value(name))?.[1]);
    expect(value('white-space')).toContain('normal');
    expect(value('box-sizing')).toContain('border-box');
    // Measured in the build, in CSS px: the faces' inner edges are at 151.7 and 328.3, the
    // progress bar ends at 9 and the mission words start at 72.
    expect(pxIn('max-width')).toBeLessThanOrEqual(328 - 152);
    // Its foot sits at `end`, above the words: it is moved up by its own height, `most` at most,
    // so that a caption too long for two lines runs down instead of off the screen.
    const end = pxIn('top');
    expect(end).toBeLessThan(72);
    expect(value('transform')).toMatch(/^translate\(-50%,max\(-100%,-\d+px\)\) /);
    const most = pxIn('transform');
    expect(end - most).toBeGreaterThan(9);
    // Never larger than the caption's own size, and still easy to read.
    expect(value('font-size')).toContain(uiFont(1));
    expect(pxIn('font-size')).toBeGreaterThanOrEqual(18);
    const [padY] = value('padding')
      .split(' ')
      .map((v) => Number.parseFloat(v));
    const twoLines = 2 * 1.2 * pxIn('font-size') + 2 * (padY as number);
    expect(twoLines).toBeLessThanOrEqual(most);
  });

  /** The rule for a tall stage: the caption `top` CSS px down, nothing else about it changed. */
  const captionAt = (top: number): string => `.ui-root > .sound-caption{top:${top}px !important}`;

  /** A window `width` wide, at 16:9, whose mission line leaves the block room or not. */
  const window16by9 = (s: ReturnType<typeof tiny>, width: number, missionEnd: number): void => {
    Object.assign(s.at, {
      width,
      height: Math.round((width * 9) / 16),
      missionEnd,
      linkLeft: width - 91,
    });
    s.resize();
  };

  it('has the caption rule wherever the faces are beside it, squeezed or not (T-2098)', () => {
    const s = tiny();
    const rule = captionRule();
    expect(rule).not.toBe('');
    expect(s.root.style['display']).toBe('flex');
    // A mission line in fewer lines leaves room for the block, but the faces have not moved.
    window16by9(s, 480, 112);
    expect(s.root.style['display']).toBe('');
    expect(captionRule()).toBe(rule);
    // In the build the faces are 225, 249 and 269 CSS px apart in these windows, and the
    // longest caption is 272 wide.
    for (const width of [533, 560, 600]) {
      window16by9(s, width, 132);
      expect(captionRule()).toBe(rule);
    }
    // 286 apart and more: the caption keeps its own size and place.
    window16by9(s, 640, 132);
    expect(captionRule()).toBe('');
    // At 1280 it keeps its size, but not its place: the progress bar is under it (T-2105).
    window16by9(s, 1280, 132);
    expect(captionRule()).toBe(captionAt(136));
    window16by9(s, 480, 192);
    expect(captionRule()).toBe(rule);
  });

  it('writes the caption rule only when it changes, and drops it at shutdown (T-2098)', () => {
    let s = tiny();
    const rule = captionRule();
    const style = (): FakeNode[] =>
      (globalThis as unknown as { document: FakeDocument }).document.body
        .all()
        .filter((n) => n.attrs['data-string-caption'] !== undefined);
    const writes: string[] = [];
    let text = rule;
    Object.defineProperty(style()[0], 'textContent', {
      configurable: true,
      get: () => text,
      set: (next: string) => {
        text = next;
        writes.push(next);
      },
    });
    s.resize();
    skipOpening(s.hh);
    s.resize();
    expect(writes).toEqual([]);
    window16by9(s, 640, 132);
    s.resize();
    window16by9(s, 480, 192);
    s.resize();
    expect(writes).toEqual(['', rule]);
    for (let i = 0; i < 2; i += 1) {
      s.hh.shutdown();
      expect(style()).toHaveLength(0);
      s.hh.create();
      expect(captionRule()).toBe('');
      s = wire(s.hh, s.at, s.pics);
      expect(captionRule()).toBe(rule);
    }
  });

  /** A 16:9 window `width` wide whose mission line runs from `top` to `end` (CSS px). */
  const missionAt = (s: ReturnType<typeof tiny>, width: number, top: number, end: number): void => {
    const mission = (globalThis as unknown as { document: FakeDocument }).document.body
      .all()
      .find((n) => n.attrs['data-mission'] !== undefined) as FakeNode;
    Object.defineProperties(mission, {
      offsetTop: { configurable: true, get: () => top },
      offsetHeight: { configurable: true, get: () => end - top },
    });
    window16by9(s, width, end);
  };

  it('moves the sound caption under the mission line where the bar reaches it (T-2105)', () => {
    const s = tiny();
    // The bar ends 24 px down at 1280x720, under a caption that starts 12 px down, and a line
    // of it does not fit between the bar and the mission line at 48.
    missionAt(s, 1280, 48, 69);
    expect(captionRule()).toBe(captionAt(73));
    // It follows the mission line, and whole px keep it clear of a line that ends on a fraction.
    missionAt(s, 1920, 72, 101.5);
    expect(captionRule()).toBe(captionAt(106));
    missionAt(s, 800, 36, 51);
    expect(captionRule()).toBe(captionAt(55));
    // At 640x360 the bar ends where the caption starts: its own place, as before.
    missionAt(s, 640, 36, 51);
    expect(captionRule()).toBe('');
  });

  it('puts the caption just under the bar at large text, if a line fits there (T-2105)', () => {
    const s = tiny();
    const page = (globalThis as unknown as { document: { documentElement?: unknown } }).document;
    const was = page.documentElement;
    let rem = 32;
    page.documentElement = { getAttribute: () => 'max' };
    vi.stubGlobal('getComputedStyle', () => ({ fontSize: `${rem}px`, paddingLeft: '0px' }));
    try {
      // At the largest text the caption starts 24 px down, where the bar ends at 1280x720.
      missionAt(s, 1280, 96, 136);
      expect(captionRule()).toBe('');
      // At 1920x1080 the bar ends at 36, and a line of 74 px fits above the mission line at 144.
      missionAt(s, 1920, 144, 205);
      expect(captionRule()).toBe(captionAt(40));
      // At "huge" text a line of 41 px fits under the bar at 28, above the mission line at 72.
      rem = 24;
      missionAt(s, 1280, 72, 102);
      expect(captionRule()).toBe(captionAt(28));
      // At "large" text there are 32 px between the two, and a line of 34 does not fit.
      rem = 20;
      missionAt(s, 1280, 60, 85);
      expect(captionRule()).toBe(captionAt(89));
    } finally {
      page.documentElement = was;
      vi.unstubAllGlobals();
    }
  });
});
