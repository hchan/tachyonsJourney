import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';

vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));
vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());

const { createSceneHarness } = await import('./testing/sceneHarness');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { MISSION_CLEAR } = await import('./MiniGameScene');

/**
 * Intro contract (T-1603): a game on this list shows `spec.intro` as DOM text before the
 * how-to-play line, and adds no empty intro node when the spec has none. Later tickets add games.
 */
type SceneClass = new () => object;

interface IntroGame {
  readonly id: string;
  readonly family: MiniGameSpec['family'];
  readonly chapterId: MiniGameInit['chapterId'];
}

export const INTRO_GAMES: readonly IntroGame[] = [
  { id: 'ch09.force', family: 'force-push', chapterId: 'ch09-smartest-man' },
  { id: 'ch08.fossils', family: 'layer-sort', chapterId: 'ch08-dinosaurs-to-mammals' },
  { id: 'ch01.spin', family: 'spin-pair', chapterId: 'ch01-she-said-yes' },
  { id: 'ch01.game', family: 'dodge', chapterId: 'ch01-she-said-yes' },
  { id: 'ch11.game', family: 'dodge', chapterId: 'ch11-war-within-the-universe' },
  { id: 'ch02.game', family: 'tap-sync', chapterId: 'ch02-lost-and-alone' },
  { id: 'ch02.kitchen', family: 'merge-chain', chapterId: 'ch02-lost-and-alone' },
  { id: 'ch03.game', family: 'platformer', chapterId: 'ch03-birth-of-gamma-ray' },
  { id: 'ch08.game', family: 'platformer', chapterId: 'ch08-dinosaurs-to-mammals' },
  { id: 'ch04.barcode', family: 'line-match', chapterId: 'ch04-escape-into-the-vacuum' },
  { id: 'ch04.game', family: 'colour-pick', chapterId: 'ch04-escape-into-the-vacuum' },
  { id: 'ch05.game', family: 'zone-hold', chapterId: 'ch05-goldilocks-zone' },
  { id: 'ch06.game', family: 'timing-ring', chapterId: 'ch06-circle-of-life' },
  { id: 'ch07.game', family: 'zone-hold', chapterId: 'ch07-a-planet-called-earth' },
  { id: 'ch09.game', family: 'ratio-mixer', chapterId: 'ch09-smartest-man' },
  { id: 'ch10.game', family: 'redshift-sort', chapterId: 'ch10-the-runaway-galaxies' },
  { id: 'ch10.redshift', family: 'redshift-sort', chapterId: 'ch10-the-runaway-galaxies' },
  { id: 'ch12.game', family: 'follow-string', chapterId: 'ch12-you-found-me' },
];

const INTRO = 'Intro concept line for the contract test.';
const HOW = 'How to play line for the contract test.';

/** Snapshot lines are `tag|hidden-flag|attrs|className|text`. */
function lines(game: IntroGame, intro: string | undefined, Scene: SceneClass): string[] {
  const spec = {
    id: game.id,
    family: game.family,
    mission: 'm',
    howToPlay: HOW,
    hint: 'h',
  } as MiniGameSpec;
  const withIntro = intro === undefined ? spec : { ...spec, intro };
  const init = {
    chapterId: game.chapterId,
    spec: withIntro,
    difficulty: 'normal',
    reducedMotion: false,
    seed: 1,
  };
  const h = createSceneHarness(Scene, { init: init as MiniGameInit });
  try {
    h.create();
    const out = h.domSnapshot().split('\n');
    h.shutdown();
    return out;
  } finally {
    h.restore();
  }
}

interface StyledNode {
  readonly parent?: StyledNode;
  readonly children: StyledNode[];
  readonly attrs: Record<string, string>;
  readonly style: Record<string, string>;
  all(): StyledNode[];
}

/**
 * Walks from the intro node up to the overlay root. It is clear of the mission line when the
 * nearest styled block is bottom-anchored, sits at top:MISSION_CLEAR or lower, or pads its top by
 * MISSION_CLEAR. A block anchored at top:0 or inset:0 first means the intro paints under the
 * mission line.
 */
function introClearOfMission(game: IntroGame, Scene: SceneClass): boolean {
  let verdict: boolean | undefined;
  const spec = { id: game.id, family: game.family, mission: 'm', howToPlay: HOW, hint: 'h', intro: INTRO };
  const init = { chapterId: game.chapterId, spec, difficulty: 'normal', reducedMotion: false, seed: 1 };
  const h = createSceneHarness(Scene, { init: init as unknown as MiniGameInit });
  try {
    h.create();
    const body = (document as unknown as { body: StyledNode }).body;
    let node = body.all().find((n) => n.attrs['data-mini-intro'] !== undefined);
    if (node === undefined) throw new Error(`no intro node for ${game.id}`);
    for (; node !== undefined && verdict === undefined; node = node.parent) {
      const css = node.style['cssText'] ?? '';
      if (css.includes(`top:${MISSION_CLEAR}`) || css.includes(`padding-top:${MISSION_CLEAR}`))
        verdict = true;
      else if (/(^|;)\s*(top:\s*0(px)?|inset:\s*0(px)?)\s*(;|$)/.test(css)) verdict = false;
      else if (/(^|;)\s*bottom:/.test(css)) verdict = true;
    }
    // An absolutely placed intro must not share its spot with anything else in its container: a
    // sibling in normal flow, or at the same top, would paint under or over it.
    const intro = body.all().find((n) => n.attrs['data-mini-intro'] !== undefined);
    const introCss = intro?.style['cssText'] ?? '';
    if (verdict === true && introCss.includes('position:absolute')) {
      const top = /top:([^;]+)/.exec(introCss)?.[1];
      const clash = (intro?.parent?.children ?? []).some((sib) => {
        if (sib === intro) return false;
        const css = sib.style['cssText'] ?? '';
        return !css.includes('position:absolute') || (top !== undefined && css.includes(`top:${top}`));
      });
      if (clash) verdict = false;
    }
    h.shutdown();
  } finally {
    h.restore();
  }
  return verdict ?? false;
}

async function load(id: string): Promise<SceneClass> {
  const key = MINIGAME_SCENES[id];
  const loader = key === undefined ? undefined : LAZY_SCENE_LOADERS[key];
  if (loader === undefined) throw new Error(`no loader for ${id}`);
  return (await loader()) as unknown as SceneClass;
}

describe('mini-games show their intro line', () => {
  for (const game of INTRO_GAMES) {
    it(`${game.id} shows the intro as visible DOM text before howToPlay`, async () => {
      const out = lines(game, INTRO, await load(game.id));
      const at = out.findIndex((l) => l.endsWith('|' + INTRO) && l.split('|')[1] !== 'hidden');
      const how = out.findIndex((l) => l.endsWith('|' + HOW));
      expect(at).toBeGreaterThanOrEqual(0);
      expect(out[at]).toContain('data-mini-intro');
      expect(at).toBeLessThan(how);
    });

    it(`${game.id} keeps the intro clear of the mission line`, async () => {
      expect(introClearOfMission(game, await load(game.id))).toBe(true);
    });

    it(`${game.id} adds no empty intro node without an intro`, async () => {
      const out = lines(game, undefined, await load(game.id));
      expect(out.filter((l) => l.includes('data-mini-intro'))).toEqual([]);
      expect(out.filter((l) => /intro/.test(l.split('|')[2] ?? ''))).toEqual([]);
    });
  }
});
