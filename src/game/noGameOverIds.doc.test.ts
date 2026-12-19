import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../story/types';
import type { SceneKey } from './scenes/keys';
import type { FakeNode, SceneHarness } from './minigames/testing/sceneHarness';

vi.mock('phaser', async () => (await import('./minigames/testing/sceneHarness')).phaserMock());
vi.mock('./minigames/winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./minigames/testing/sceneHarness');
const { MiniGameScene } = await import('./minigames/MiniGameScene');
const { MINIGAME_SCENES } = await import('./scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('./scenes/lazyScenes');

/**
 * Per-id check of docs/NO-GAME-OVER.md. Every id in MINIGAME_SCENES, after two misses, offers
 * Retry ("Try again"), Hint (the button before a miss, the hint text after) and Skip. The
 * "free first miss" list in docs/MINIGAMES.md (which NO-GAME-OVER.md points to) equals the ids
 * that really get a free first miss. The keyboard Skip path is skipKeyboard.contract.test.ts.
 */

type SceneClass = new () => object;
type H = SceneHarness<object>;

const MINIGAMES_DOC = readFileSync(new URL('../../docs/MINIGAMES.md', import.meta.url), 'utf8');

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

const shown = (b: FakeNode | undefined): boolean => b !== undefined && !b.hidden;
const hintShown = (h: H): boolean =>
  h
    .domSnapshot()
    .split('\n')
    .some((l) => l.endsWith('|Shared hint') && l.split('|')[1] !== 'hidden');

/** Every offer missing after two misses (empty = Retry, Hint and Skip are all offered). */
function missingOffers(Scene: SceneClass, id: string): string[] {
  const bad: string[] = [];
  const h = createSceneHarness(Scene, { init: initFor(id) }) as H;
  try {
    h.create();
    if (!shown(h.panelButton('Hint'))) bad.push('Hint button not offered before a miss');
    const driven = h.scene as unknown as { missed(): void };
    driven.missed();
    if (!shown(h.panelButton('Try again'))) bad.push('Retry not offered after one miss');
    if (shown(h.panelButton('Skip for now'))) bad.push('Skip offered after one miss');
    h.click(h.panelButton('Try again'));
    driven.missed();
    if (!shown(h.panelButton('Try again'))) bad.push('Retry not offered after two misses');
    if (!shown(h.panelButton('Skip for now'))) bad.push('Skip not offered after two misses');
    if (!hintShown(h)) bad.push('Hint not shown after two misses');
  } finally {
    h.shutdown();
    h.restore();
  }
  return bad;
}

/** Scene keys that the doc's "Free first miss" section lists as `: free.` */
function docFreeKeys(doc: string): string[] {
  const section = doc.split('## Free first miss')[1]?.split('\n## ')[0] ?? '';
  return [...section.matchAll(/^- `(minigame-[a-z]+)` .*?: free\./gm)].map((m) => m[1] as string);
}

const priv = <T>(h: H): T => h.scene as unknown as T;
const kb = (h: H): { emit(e: string): void } =>
  (h.scene as unknown as { input: { keyboard: { emit(e: string): void } } }).input.keyboard;

/** One miss for each class that can have a free first miss (as freeFirstMiss.contract.test.ts). */
const MISS: Readonly<Record<string, (h: H) => void>> = {
  PlatformerGame: (h) => {
    const p = priv<{ player: { y: number; grounded: boolean; platform: number } }>(h).player;
    p.y = -5000;
    p.grounded = false;
    p.platform = -1;
    h.update(16);
  },
  FusionGame: (h) => {
    const s = priv<{ tap(id: string): void }>(h);
    const before = h.timers.length;
    s.tap('harry');
    s.tap('helen');
    (h.timers[before]?.config as [number, () => void] | undefined)?.[1]();
  },
  TimingRingGame: (h) => priv<{ onTap(): void }>(h).onTap(),
  StarKitchenGame: (h) => {
    const s = priv<{ state: { tiles: string[] } }>(h);
    s.state = { ...s.state, tiles: s.state.tiles.map((_, i) => (i === 0 ? 'He3' : 'H')) };
    const body = (globalThis as unknown as { document: { body: FakeNode } }).document.body;
    const tiles = body.all().filter((n) => n.attrs['data-kitchen-tile'] !== undefined);
    h.click(tiles[0]);
    h.click(tiles[1]);
  },
  RatioMixerGame: (h) => {
    const mix = priv<{ mix: { matter: number; energy: number } }>(h).mix;
    if (mix.matter === 0) kb(h).emit('keydown-M');
    if (mix.energy === 0) kb(h).emit('keydown-E');
    kb(h).emit('keydown-ENTER');
  },
  RedshiftGame: (h) => kb(h).emit('keydown-ENTER'),
  ForceGame: (h) => {
    const answer = priv<{ question: { answer: string } }>(h).question.answer;
    const wrong = (['up', 'down'] as const).find((d) => d !== answer);
    const body = (globalThis as unknown as { document: { body: FakeNode } }).document.body;
    h.click(body.all().find((n) => n.attrs['data-force-dir'] === wrong));
  },
  FossilLayersGame: (h) => {
    const s = priv<{ deck: { mya: number; id: string }[]; stack: string[]; judge(): void }>(h);
    s.stack = [...s.deck].sort((a, b) => a.mya - b.mya).map((f) => f.id);
    s.judge();
  },
};

/** Whether the first miss in a fresh scene is free: no fail cue, then the second one counts. */
async function reallyFree(key: SceneKey): Promise<boolean> {
  const load = LAZY_SCENE_LOADERS[key];
  if (load === undefined) throw new Error(`no loader for ${key}`);
  const Scene = (await load()) as unknown as SceneClass;
  const miss = MISS[Scene.name];
  if (miss === undefined) return false;
  const id = Object.entries(MINIGAME_SCENES).find(([, k]) => k === key)?.[0] as string;
  const h = createSceneHarness(Scene, { init: initFor(id) }) as H;
  try {
    h.create();
    const fails = (): number => h.cues.filter((c) => c === 'fail').length;
    miss(h);
    const first = fails();
    miss(h);
    return first === 0 && fails() === 1;
  } finally {
    h.shutdown();
    h.restore();
  }
}

/** Deliberately broken: never offers Retry or Skip. */
class NoOffersStub extends MiniGameScene {
  protected build(): void {}
  protected resetAttempt(): void {}
  missed(): void {}
}

describe('every mini-game id offers Retry, Hint and Skip', () => {
  it('the checker catches a scene that offers nothing after a miss', () => {
    const bad = missingOffers(NoOffersStub as unknown as SceneClass, 'stub.none');
    expect(bad).toContain('Retry not offered after one miss');
    expect(bad).toContain('Skip not offered after two misses');
  });

  const entries = Object.entries(MINIGAME_SCENES);
  it('maps something to check', () => expect(entries.length).toBeGreaterThan(0));

  for (const [id, key] of entries) {
    it(`${id} (${key})`, async () => {
      const load = LAZY_SCENE_LOADERS[key];
      if (load === undefined) throw new Error(`no loader for ${key}`);
      const Scene = (await load()) as unknown as SceneClass;
      expect(missingOffers(Scene, id)).toEqual([]);
    });
  }
});

describe('the doc free-first-miss list equals the ids that really get one', () => {
  it('the doc parser reads a planted extra free line', () => {
    const planted = `## Free first miss\n\n- \`minigame-dodge\` (Dodge): free. Planted.\n- \`minigame-string\` (String): none.\n`;
    expect(docFreeKeys(planted)).toEqual(['minigame-dodge']);
  });

  it('the doc names at least one free game', () =>
    expect(docFreeKeys(MINIGAMES_DOC)).not.toEqual([]));

  it('ids with a free first miss match the doc, id by id', async () => {
    const docKeys = new Set(docFreeKeys(MINIGAMES_DOC));
    const keys = [...new Set(Object.values(MINIGAME_SCENES))];
    const real = new Set<string>();
    for (const k of keys) if (await reallyFree(k)) real.add(k);
    const idsFor = (set: Set<string>): string[] =>
      Object.entries(MINIGAME_SCENES)
        .filter(([, k]) => set.has(k))
        .map(([id]) => id)
        .sort();
    expect(idsFor(docKeys)).toEqual(idsFor(real));
  });
});
