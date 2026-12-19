import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
// winSparkle has its own tests, and the harness has no textures.
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');
const { button } = await import('./attemptPanel');

/**
 * Held-key contract for every scene in MINIGAME_SCENES. In a fresh scene, one press of a key and
 * one press plus 5 auto-repeats must leave the same screen text, the same reports and the same
 * sound cues. Run with the focused control as built and with nothing focused.
 *
 * Rule: confirm, fire and answer keys (Enter, Space, launch, number picks) act once per press and
 * ignore `e.repeat`. Movement and step keys may keep acting while held; each is on ALLOWED_HELD
 * with a reason, per game, and is skipped for that game only.
 */

type SceneClass = new () => object;

/** Every key any mini-game binds, as KeyboardEvent.key values. */
const KEYS = [
  'Enter',
  ' ',
  'Escape',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'a',
  'd',
  'w',
  's',
  'h',
  'l',
  'm',
  'n',
  'e',
  'r',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
];

const DOC = join(__dirname, '..', '..', '..', 'docs', 'KEYBOARD.md');

/** KeyboardEvent.key values named in the Keys column of the Mini-games table of docs/KEYBOARD.md. */
function docKeys(doc: string): string[] {
  const start = doc.indexOf('## Mini-games');
  const next = doc.indexOf('\n## ', start + 1);
  const section = start < 0 ? '' : doc.slice(start, next < 0 ? undefined : next);
  const out = new Set<string>();
  for (const line of section.split('\n')) {
    if (!line.startsWith('|')) continue;
    const cell = line.split('|')[2]?.trim() ?? '';
    if (cell === 'Keys' || /^-+$/.test(cell)) continue;
    for (const raw of cell.split(/[;,]|\bor\b/)) {
      const t = raw
        .replace(/\bon a focused .*$/, '')
        .replace(/\barrows?\b/i, '')
        .trim();
      if (t === '') continue;
      if (/^keys$/i.test(t)) ARROWS.forEach((k) => out.add(k));
      else if (t === 'Space') out.add(' ');
      else if (/^(Up|Down|Left|Right)$/.test(t)) out.add('Arrow' + t);
      else out.add(t.length === 1 ? t.toLowerCase() : t);
    }
  }
  return [...out];
}

const ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

/** A held key allowed to keep acting. `focusedOnly`: only while a step button has focus. */
type Allowed = string | { reason: string; focusedOnly: true };
const reasonOf = (a: Allowed): string => (typeof a === 'string' ? a : a.reason);

/** Per scene class: held keys that are allowed to keep acting, with the reason. */
const ALLOWED_HELD: Readonly<Record<string, Readonly<Record<string, Allowed>>>> = {
  DodgeGame: Object.fromEntries(ARROWS.map((k) => [k, 'steering: the ship moves while held'])),
  StringGame: {
    ArrowUp: 'steering: the string bends while held',
    ArrowDown: 'steering: the string bends while held',
  },
  PlatformerGame: {
    ArrowLeft: 'movement: walks while held',
    ArrowRight: 'movement: walks while held',
    a: 'movement: walks while held',
    d: 'movement: walks while held',
    ' ': 'jump stays holdable (main-session decision): a held jump key may jump again',
    ArrowUp: 'jump stays holdable (main-session decision)',
    w: 'jump stays holdable (main-session decision)',
  },
  ZoneBandGame: {
    ArrowLeft: 'steering (hold mode) and strength step (push mode) act while held',
    ArrowRight: 'steering (hold mode) and strength step (push mode) act while held',
    ArrowUp: 'strength step (push mode) acts while held',
    ArrowDown: 'strength step (push mode) acts while held',
    Enter: {
      reason: 'hold mode: Enter on a focused steer button steers while held',
      focusedOnly: true,
    },
    ' ': {
      reason: 'hold mode: Space on a focused steer button steers while held',
      focusedOnly: true,
    },
  },
  RatioMixerGame: {
    m: 'amount step: matter up, one step per key event',
    n: 'amount step: matter down, one step per key event',
    e: 'amount step: energy up, one step per key event',
    r: 'amount step: energy down, one step per key event',
    Enter: {
      reason: 'amount step: Enter on a focused + or - button steps again per key event',
      focusedOnly: true,
    },
  },
  FossilLayersGame: Object.fromEntries(ARROWS.map((k) => [k, 'cursor move: focus steps along'])),
  StarKitchenGame: Object.fromEntries(ARROWS.map((k) => [k, 'cursor move: focus steps along'])),
  ForceGame: Object.fromEntries(ARROWS.map((k) => [k, 'cursor move: focus steps along'])),
  RedshiftGame: {
    ArrowLeft: 'cursor move: the selection steps along',
    ArrowRight: 'cursor move: the selection steps along',
  },
};

/**
 * Scene classes known to fail, with the filed ticket. The check runs inverted: it must STILL find
 * an offender, so the entry cannot go stale. When the ticket lands this test turns red; delete the
 * entry then. Keep this tiny.
 */
const KNOWN_GAPS: Readonly<Record<string, string>> = {};

function initFor(id: string): MiniGameInit {
  const spec: MiniGameSpec = {
    id,
    family: 'tap-sync',
    mission: 'm',
    howToPlay: 'h',
    hint: 'A hint',
  };
  return {
    chapterId: 'ch02-lost-and-alone',
    spec,
    difficulty: 'normal',
    reducedMotion: false,
    seed: 1,
  } as MiniGameInit;
}

/** Fields the harness injects or Phaser owns: never game state. */
const NOT_STATE = new Set(['game', 'events', 'registry', 'add', 'input', 'time', 'tweens', 'sys']);

/**
 * The scene's own plain fields (counts, flags, picked ids), so a repeat that changes state the
 * screen does not show (a canvas-only game) still counts. Fields that do not serialise are skipped.
 */
function stateOf(scene: object): string {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(scene)) {
    if (NOT_STATE.has(k) || typeof v === 'function') continue;
    try {
      out[k] = JSON.stringify(v) ?? 'undefined';
    } catch {
      // circular (a DOM node or a game object): the DOM snapshot covers what shows
    }
  }
  return JSON.stringify(out);
}

interface Snapshot {
  state: string;
  text: string;
  results: string;
  finish: string;
  cues: string;
}

/**
 * Game time to run before the press. A timed game (Timing ring) only counts a tap as a hit near
 * a moment, and a miss shuts later taps out, so a press at 0 alone could not tell a repeat apart.
 */
const WARMUPS_MS = [0, 1500];

/** A fresh scene, `warmMs` of game time, one press of `key` plus `repeats` auto-repeats, then a few frames. */
function run(
  Scene: SceneClass,
  id: string,
  key: string,
  repeats: number,
  blur: boolean,
  warmMs: number,
  afterMiss: boolean,
): Snapshot {
  const h = createSceneHarness(Scene, { init: initFor(id), browserButtons: true });
  try {
    h.create();
    // The attempt panel (Hint, Try again, Skip) is on screen with focus on a panel button.
    if (afterMiss) (h.scene as unknown as { missed(): void }).missed();
    for (let t = 0; t < warmMs; t += 100) h.update(100);
    if (blur) h.blur();
    h.press(key, repeats);
    for (let i = 0; i < 5; i++) h.update(16);
    return {
      state: stateOf(h.scene as object),
      text: h.domSnapshot(),
      results: JSON.stringify(h.results),
      finish: JSON.stringify(h.finishEvents),
      cues: h.cues.join(','),
    };
  } finally {
    h.shutdown();
    h.restore();
  }
}

/** Keys (and focus modes) whose held press differs from a single press. */
function offenders(Scene: SceneClass, id: string, allowed: Readonly<Record<string, Allowed>>) {
  const bad: string[] = [];
  for (const key of KEYS) {
    const a = allowed[key];
    if (typeof a === 'string') continue;
    for (const blur of [false, true]) {
      if (a !== undefined && !blur) continue;
      for (const warmMs of WARMUPS_MS)
        for (const afterMiss of [false, true]) {
          const once = run(Scene, id, key, 0, blur, warmMs, afterMiss);
          const held = run(Scene, id, key, 5, blur, warmMs, afterMiss);
          if (JSON.stringify(once) !== JSON.stringify(held))
            bad.push(
              `${JSON.stringify(key)}${blur ? ' (nothing focused)' : ''} after ${warmMs} ms${afterMiss ? ' and a miss' : ''}`,
            );
        }
    }
  }
  return bad;
}

/** Scene classes whose own code acts on Space (a tap, jump, tug or steer). */
const SPACE_GAMES = ['TimingRingGame', 'PlatformerGame', 'StringGame', 'ZoneBandGame'];

/** Deliberately broken: a confirm key answers on every auto-repeat. */
class BrokenStub extends MiniGameScene {
  private n = 0;
  protected build(): void {
    this.input.keyboard?.on('keydown-ENTER', () => {
      this.n += 1;
      const p = document.createElement('p');
      p.textContent = `answered ${this.n}`;
      document.body.append(p);
    });
  }
  protected resetAttempt(): void {}
}

describe('a held confirm key counts once in every mini-game', () => {
  it('the checker catches a stub that answers on every repeat', () => {
    expect(offenders(BrokenStub as unknown as SceneClass, 'stub.game', {})).toContain(
      '"Enter" after 0 ms',
    );
  });

  // A repeated click is invisible once a panel closes, so the panel button is counted directly.
  for (const key of ['Enter', ' ']) {
    it(`an attempt panel button clicks once for a held ${JSON.stringify(key)}`, () => {
      const h = createSceneHarness(BrokenStub as unknown as SceneClass, { init: initFor('x') });
      try {
        let clicks = 0;
        const b = button(document, 'Try again', () => (clicks += 1));
        (b as unknown as { focus(): void }).focus();
        h.press(key, 5);
        expect(clicks).toBe(1);
      } finally {
        h.restore();
      }
    });
  }

  it('KEYS covers every key in the Mini-games table of docs/KEYBOARD.md', () => {
    const doc = readFileSync(DOC, 'utf8');
    expect(docKeys(doc).filter((k) => !KEYS.includes(k))).toEqual([]);
  });

  it('the doc reader finds keys and catches a missing one', () => {
    expect(docKeys(readFileSync(DOC, 'utf8'))).toEqual(
      expect.arrayContaining(['Escape', ' ', 'ArrowLeft', 'h', '4']),
    );
    expect(
      docKeys('## Mini-games\n\n| a | Keys | b |\n| - | - | - |\n| x | Left or F | y |'),
    ).toEqual(['ArrowLeft', 'f']);
  });

  it('every allow-list entry names a real key and carries a reason', () => {
    for (const keys of Object.values(ALLOWED_HELD))
      for (const [k, reason] of Object.entries(keys)) {
        expect(KEYS).toContain(k);
        expect(reasonOf(reason).length).toBeGreaterThan(10);
      }
  });

  // A browser clicks a focused button on Space release, so in a game where Space acts (tap, jump, tug,
  // steer) Space after Try again must not land on Hint. Games that do not bind Space leave it to buttons.
  for (const [id, key] of Object.entries(MINIGAME_SCENES)) {
    it(`${id} (${key}) keeps the hint closed when Space is pressed after Try again`, async () => {
      const load = LAZY_SCENE_LOADERS[key];
      if (load === undefined) throw new Error(`no loader for ${key}`);
      const Scene = (await load()) as unknown as SceneClass;
      if (!SPACE_GAMES.includes(Scene.name)) return;
      const h = createSceneHarness(Scene, { init: initFor(id), browserButtons: true });
      try {
        h.create();
        (h.scene as unknown as { missed(): void }).missed();
        h.click(h.panelButton('Try again'));
        h.press(' ');
        for (let i = 0; i < 5; i++) h.update(16);
        const shown = h
          .domSnapshot()
          .split('\n')
          .some((l) => l.endsWith('|A hint') && l.split('|')[1] !== 'hidden');
        expect(shown).toBe(false);
      } finally {
        h.shutdown();
        h.restore();
      }
    });
  }

  for (const [id, key] of Object.entries(MINIGAME_SCENES)) {
    it(`${id} (${key}) ignores held confirm, fire and answer keys`, async () => {
      const load = LAZY_SCENE_LOADERS[key];
      if (load === undefined) throw new Error(`no loader for ${key}`);
      const Scene = (await load()) as unknown as SceneClass;
      const bad = offenders(Scene, id, ALLOWED_HELD[Scene.name] ?? {});
      if (KNOWN_GAPS[Scene.name] === undefined) expect(bad).toEqual([]);
      else expect(bad, `${KNOWN_GAPS[Scene.name]} (fixed? delete the entry)`).not.toEqual([]);
    });
  }
});
