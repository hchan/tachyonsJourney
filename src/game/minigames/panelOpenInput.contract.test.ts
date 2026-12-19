import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
// winSparkle has its own tests, and the harness has no textures.
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * Panel-open contract for every scene in MINIGAME_SCENES: after a miss the attempt panel is open,
 * and clicking any other enabled overlay button (the game's own controls) must not count a second
 * miss, must not win and must not show Skip. The panel's own buttons and the Hint button are not
 * game input and are left alone.
 */

type SceneClass = new () => object;
interface Driven {
  missed(): void;
  failedAttempts: number;
}
type Harness = ReturnType<typeof createSceneHarness>;

/** Game id -> why it cannot be probed by clicking overlay buttons. Must stay exact. */
const EXEMPT: Readonly<Record<string, string>> = {};

/**
 * Game id -> why its panel could only be forced open by calling missed(): no button press or key
 * press reached a real miss. Must stay exact, so a new forced-only game is a conscious choice.
 */
const FORCED_ONLY: Readonly<Record<string, string>> = {
  'ch12.game': 'StringGame never calls missed(), so it has no real miss panel to open',
  'ch01.game': 'Dodge has no buttons and its real miss needs pointer play (see panelOpenPointer)',
  'ch11.game': 'Dodge has no buttons and its real miss needs pointer play (see panelOpenPointer)',
};

/** How each probed game's panel was opened: 'button', 'key', 'scripted' or 'forced'. */
const OPENED_BY: Record<string, 'button' | 'key' | 'scripted' | 'forced'> = {};

/** Game id -> its own wrong input, played on a fresh scene until its real miss opens the panel. */
const SCRIPTED_MISS: Readonly<Record<string, (h: Harness) => void>> = {
  // Some of both kinds that is not the target, checked twice (the first miss is a free hint).
  'ch09.game': (h) => {
    h.blur();
    h.press('m');
    h.press('e');
    h.press('Enter');
    h.press('Enter');
  },
  // Both hydrogens launched at once is the wrong timing; the second miss opens the panel.
  'ch02.game': (h) => {
    h.blur();
    for (let i = 0; i < 2; i++) {
      h.press('h');
      h.press('l');
      h.fireAllTimers();
      h.update(2000);
    }
  },
  // Steer away from the star: the planet leaves the band and the round fails.
  'ch05.game': (h) => {
    for (const fn of gameButtons()[1]?.listeners.pointerdown ?? []) fn();
    for (let i = 0; i < 400; i++) h.update(100);
  },
  // Fire at the weakest strength (it never reaches the band) until the shots run out.
  'ch07.game': (h) => {
    h.blur();
    for (let i = 0; i < 10; i++) h.press('ArrowLeft');
    for (let i = 0; i < 12; i++) {
      h.press('Enter');
      for (let j = 0; j < 100; j++) h.update(100);
      // Enter would press the panel's focused Try again button, so stop once the panel is up.
      if (h.panelButton('Try again')?.hidden === false) return;
    }
  },
  // Answer with each arrow in turn after the demo; only one is the linked spin, so a miss comes fast.
  'ch01.spin': (h) => {
    for (let i = 0; i < 40; i++) {
      h.fireAllTimers();
      h.blur();
      h.press(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'][i % 4] as string);
    }
  },
  // A wrong push is a miss that opens the panel: click each direction until it is up.
  'ch09.force': () => {
    for (const b of gameButtons().filter((n) => n.attrs['data-force-dir'] !== undefined))
      for (const fn of b.listeners.click ?? []) fn();
  },
  // Walk off the first ledge: every second fall is a miss.
  'ch03.game': walkOff,
  'ch08.game': walkOff,
  // Fill the layers in deck order (wrong: four fossils misplaced). The first miss is free and keeps
  // the stack, so lift the first fossil and put it back to be judged again.
  'ch08.fossils': (h) => {
    const layers = gameButtons().filter((b) => b.attrs['data-fossil-layer'] !== undefined);
    const cards = gameButtons().filter((b) => b.attrs['aria-label']?.startsWith('Fossil:'));
    const layer = (i: number) => layers.find((l) => l.attrs['data-fossil-layer'] === String(i));
    cards.forEach((card, i) => {
      h.click(card);
      h.click(layer(i));
    });
    h.click(layer(0));
    h.click(cards[0]);
    h.click(layer(0));
  },
};

/** Holds the left button down and lets time pass, so the player drops off and respawns. */
function walkOff(h: Harness): void {
  for (const fn of gameButtons()[0]?.listeners.pointerdown ?? []) fn();
  for (let i = 0; i < 600; i++) h.update(100);
}

function initFor(id: string): MiniGameInit {
  const spec: MiniGameSpec = {
    id,
    family: 'tap-sync',
    mission: 'm',
    howToPlay: 'h',
    hint: 'Shared hint',
  };
  return {
    chapterId: 'ch02-lost-and-alone',
    spec,
    difficulty: 'normal',
    reducedMotion: false,
    seed: 1,
  } as MiniGameInit;
}

type Node = ReturnType<Harness['panelButton']> & object;

/** True for the attempt panel's own buttons and the Hint button. */
function isChrome(n: Node): boolean {
  for (let p: Node | undefined = n; p; p = p.parent as Node | undefined) {
    if (p.attrs['data-attempt-panel'] !== undefined || p.attrs['data-hint-button'] !== undefined)
      return true;
  }
  return false;
}

/** True for a button the child could press right now. */
function enabled(n: Node): boolean {
  return !n.hidden && (n as unknown as { disabled?: boolean }).disabled !== true;
}

function gameButtons(): Node[] {
  const body = (globalThis as unknown as { document: { body: { all(): Node[] } } }).document.body;
  return body.all().filter((n) => n.tag === 'button' && !isChrome(n));
}

type Opening = 'forced' | 'natural' | 'scripted';

/**
 * Opens the panel on a fresh scene. 'forced' calls missed() directly. 'natural' presses the game's
 * own enabled buttons in turn until its own miss opens the panel, so any guard flag the game sets
 * on its own miss path is set too. Returns false when no natural miss could be reached.
 */
function openPanel(h: Harness, how: Opening, id: string): boolean {
  const driven = h.scene as unknown as Driven;
  if (how === 'forced') {
    driven.missed();
    return true;
  }
  if (how === 'scripted') {
    SCRIPTED_MISS[id]?.(h);
    return h.panelButton('Try again')?.hidden === false;
  }
  for (let i = 0; i < 80 && h.results.length === 0; i++) {
    if (h.panelButton('Try again')?.hidden === false) return true;
    const live = gameButtons().filter(enabled);
    const next = live[i % Math.max(live.length, 1)];
    if (next === undefined) return false;
    h.click(next);
  }
  return h.panelButton('Try again')?.hidden === false;
}

/** Returns every violation (empty = the panel blocks the game's own input) and the buttons clicked. */
function panelOpenViolations(
  Scene: SceneClass,
  id: string,
  how: Opening,
): { bad: string[]; clicked: number; opened: boolean } {
  const bad: string[] = [];
  let clicked = 0;
  const h = createSceneHarness(Scene, { init: initFor(id) });
  try {
    h.create();
    const driven = h.scene as unknown as Driven;
    const opened = openPanel(h, how, id);
    if (!opened) return { bad, clicked, opened };
    const misses = driven.failedAttempts;
    for (const b of gameButtons().filter(enabled)) {
      h.click(b);
      clicked += 1;
      const label = b.textContent === '' ? b.tag : b.textContent;
      if (driven.failedAttempts !== misses) bad.push(`"${label}" counted a second miss`);
      if (h.results.length > 0) bad.push(`"${label}" ended the game`);
      if (h.panelButton('Skip for now')?.hidden === false) bad.push(`"${label}" showed Skip`);
      if (bad.length > 0) break;
    }
    h.shutdown();
    return { bad, clicked, opened };
  } finally {
    h.restore();
  }
}

/**
 * Keyboard variant: opens the panel by pressing the game's own listened keys (after firing timers
 * so SpinPair's demo is over), then presses every listened key again. Games with no listened keys
 * return keys 0. A game whose keys cannot reach a miss falls back to a forced missed().
 */
function keyViolations(
  Scene: SceneClass,
  id: string,
): { bad: string[]; keys: number; opened: boolean; viaKeys: boolean } {
  const bad: string[] = [];
  const h = createSceneHarness(Scene, { init: initFor(id) });
  try {
    h.create();
    h.fireAllTimers();
    const driven = h.scene as unknown as Driven;
    const keys = h.listenedKeys();
    const panelUp = (): boolean => h.panelButton('Try again')?.hidden === false;
    if (keys.length === 0) return { bad, keys: 0, opened: false, viaKeys: false };
    // Single keys first, then every ordered pair (a toggle key then a check key opens Barcode).
    const tries = [...keys.map((k) => [k]), ...keys.flatMap((a) => keys.map((b) => [a, b]))];
    for (const t of tries) {
      if (panelUp() || h.results.length > 0) break;
      for (const k of t) {
        h.blur(); // a bare key, as pressed with nothing focused
        h.press(k);
      }
      h.update(16);
    }
    const viaKeys = panelUp();
    if (!panelUp()) driven.missed();
    const opened = panelUp();
    const misses = driven.failedAttempts;
    for (const k of keys) {
      h.blur();
      h.press(k);
      h.update(16);
      if (driven.failedAttempts !== misses) bad.push(`key "${k}" counted a second miss`);
      if (h.results.length > 0) bad.push(`key "${k}" ended the game`);
      if (h.panelButton('Skip for now')?.hidden === false) bad.push(`key "${k}" showed Skip`);
      if (bad.length > 0) break;
    }
    h.shutdown();
    return { bad, keys: keys.length, opened, viaKeys };
  } finally {
    h.restore();
  }
}

/** Deliberately broken: a key fails without checking the panel. */
class UnguardedKeyStub extends MiniGameScene {
  protected build(): void {
    this.input.keyboard?.on('keydown-SPACE', () => this.missed());
  }
  protected resetAttempt(): void {}
}

/** Deliberately broken: its button fails without checking the panel. */
class UnguardedStub extends MiniGameScene {
  protected build(): void {
    const b = this.mountOverlay(document.createElement('button'));
    b.textContent = 'Pick';
    b.addEventListener('click', () => this.missed());
  }
  protected resetAttempt(): void {}
}

/** Clean: ignores picks while the panel is open. */
class GuardedStub extends MiniGameScene {
  private open = false;
  protected build(): void {
    const b = this.mountOverlay(document.createElement('button'));
    b.textContent = 'Pick';
    b.addEventListener('click', () => {
      if (this.open) return;
      this.open = true;
      this.missed();
    });
  }
  protected resetAttempt(): void {
    this.open = false;
  }
}

describe('picks are ignored while the attempt panel is open', () => {
  it('the checker catches a game that takes picks behind the panel', () => {
    const r = panelOpenViolations(UnguardedStub as unknown as SceneClass, 'stub.open', 'forced');
    expect(r.clicked).toBe(1);
    expect(r.bad).toEqual(['"Pick" counted a second miss', '"Pick" showed Skip']);
  });

  it('a game that ignores picks behind the panel passes', () => {
    const r = panelOpenViolations(GuardedStub as unknown as SceneClass, 'stub.guard', 'natural');
    expect(r.opened).toBe(true);
    expect(r.bad).toEqual([]);
    expect(r.clicked).toBe(1);
  });

  it('the key checker catches a game whose key misses behind the panel', () => {
    const r = keyViolations(UnguardedKeyStub as unknown as SceneClass, 'stub.key');
    expect(r.keys).toBe(1);
    expect(r.opened).toBe(true);
    expect(r.bad).toEqual(['key " " counted a second miss', 'key " " showed Skip']);
  });

  const entries = Object.entries(MINIGAME_SCENES);
  it('maps something to check', () => expect(entries.length).toBeGreaterThan(0));

  for (const [id, key] of entries) {
    const reason = EXEMPT[id];
    if (reason !== undefined) {
      it(`${id} is exempt: ${reason}`, () => expect(reason.length).toBeGreaterThan(10));
      continue;
    }
    it(`${id} (${key}) takes no picks while its panel is open`, async () => {
      const load = LAZY_SCENE_LOADERS[key];
      if (load === undefined) throw new Error(`no loader for ${key}`);
      const Scene = (await load()) as unknown as SceneClass;
      // The game's own miss path sets its own guard flag, so prefer it; a game with no button route
      // to a miss (keyboard or pointer driven) falls back to a forced missed().
      const natural = panelOpenViolations(Scene, id, 'natural');
      const scripted = natural.opened ? natural : panelOpenViolations(Scene, id, 'scripted');
      const r =
        scripted.opened || natural.opened ? scripted : panelOpenViolations(Scene, id, 'forced');
      expect(r.bad).toEqual([]);
      // Keyboard games: press the game's own listened keys, not just its buttons.
      const k = keyViolations(Scene, id);
      expect(k.bad).toEqual([]);
      if (k.keys > 0) expect(k.opened).toBe(true);
      OPENED_BY[id] = natural.opened
        ? 'button'
        : scripted.opened
          ? 'scripted'
          : k.viaKeys
            ? 'key'
            : 'forced';
    });
  }

  it('the games that could only be forced open are exactly the recorded list', () => {
    const exempt = new Set(Object.keys(EXEMPT));
    const probed = entries.map(([id]) => id).filter((id) => !exempt.has(id));
    expect(Object.keys(OPENED_BY).sort()).toEqual([...probed].sort());
    const forced = Object.keys(OPENED_BY)
      .filter((id) => OPENED_BY[id] === 'forced')
      .sort();
    expect(forced).toEqual(Object.keys(FORCED_ONLY).sort());
    for (const reason of Object.values(FORCED_ONLY)) expect(reason.length).toBeGreaterThan(10);
  });

  it('the keyboard games the ticket names are really probed by key', async () => {
    const probed: Record<string, number> = {};
    for (const id of ['ch01.spin', 'ch06.game', 'ch04.barcode', 'ch10.game', 'ch10.redshift']) {
      const load = LAZY_SCENE_LOADERS[MINIGAME_SCENES[id] as keyof typeof LAZY_SCENE_LOADERS];
      if (load === undefined) throw new Error(`no loader for ${id}`);
      probed[id] = keyViolations((await load()) as unknown as SceneClass, id).keys;
    }
    console.info('listened keys per game', JSON.stringify(probed));
    expect(probed['ch01.spin']).toBeGreaterThan(0);
    expect(probed['ch06.game']).toBeGreaterThan(0);
    expect(probed['ch10.game']).toBeGreaterThan(0);
    expect(probed['ch10.redshift']).toBeGreaterThan(0);
  });
});
