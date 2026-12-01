import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { FAILS_BEFORE_SKIP, skipOffered } from '../core/contracts';
import { loadSave, type StorageLike } from '../core/save';
import { CHAPTERS } from '../story/chapters/index';
import {
  CANONICAL_ENDING,
  type MiniGameInit,
  type MiniGameResult,
  type MiniGameSpec,
} from '../story/types';
import {
  Director,
  type DirectorMiniGameData,
  type EndingSceneData,
  type SceneRunner,
  type StepSceneData,
} from './Director';
import { SceneKey } from './scenes/keys';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));
const { MiniGameFlow } = await import('./minigames/MiniGameScene');

function memoryStorage(failWrites = false): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      if (failWrites) throw new Error('quota exceeded');
      map.set(k, v);
    },
    removeItem: (k) => void map.delete(k),
  };
}

interface Started {
  readonly key: SceneKey;
  readonly data?: object;
}

function fakeRunner() {
  const started: Started[] = [];
  const runner: SceneRunner = {
    start: (key, data) => void started.push({ key, data }),
    stop: () => undefined,
  };
  const last = (): Started => {
    const s = started[started.length - 1];
    if (s === undefined) throw new Error('no scene started');
    return s;
  };
  return { runner, started, last };
}

/** Worst child: every mini-game is failed twice (through the real flow), then skipped. */
function playStep(r: ReturnType<typeof fakeRunner>): void {
  const { key, data } = r.last();
  if (key === SceneKey.Ending || key === SceneKey.Title) throw new Error(`cannot play ${key}`);
  const d = data as Partial<DirectorMiniGameData & StepSceneData>;
  if (d.onFinish !== undefined) {
    const flow = new MiniGameFlow(d.init as MiniGameInit, d.onFinish);
    for (let i = 0; i < FAILS_BEFORE_SKIP; i++) flow.fail();
    if (!flow.skip()) throw new Error('no skip offered after 2 fails');
  } else {
    d.onDone?.();
  }
}

function walkToEnding(r: ReturnType<typeof fakeRunner>, limit: number): number {
  let plays = 0;
  while (r.last().key !== SceneKey.Ending) {
    if (plays++ > limit) throw new Error('never reached the ending');
    playStep(r);
  }
  return plays;
}

const playable = CHAPTERS.filter((c) => c.steps.length > 0);
const totalSteps = playable.reduce((n, c) => n + c.steps.length, 0);

function position(s: Started): string {
  const d = s.data as Partial<StepSceneData & DirectorMiniGameData>;
  return `${d.chapter?.id ?? s.key}#${d.stepIndex ?? '-'}`;
}

describe('1. type level', () => {
  it('a mini-game outcome is only won or skipped', () => {
    expectTypeOf<MiniGameResult['outcome']>().toEqualTypeOf<'won' | 'skipped'>();
  });
});

describe('2. mini-game contract', () => {
  const spec: MiniGameSpec = {
    id: 'demo',
    family: 'tap-sync',
    mission: 'm',
    howToPlay: 'h',
    hint: 'hint',
  };
  const init = {
    chapterId: 'ch02-lost-and-alone',
    spec,
    difficulty: 'normal',
    reducedMotion: false,
    seed: 1,
  } as MiniGameInit;

  it('never reports on a fail, offers skip after 2, finishes once', () => {
    const results: MiniGameResult[] = [];
    const flow = new MiniGameFlow(init, (r) => results.push(r));
    flow.fail();
    expect(results).toHaveLength(0);
    expect(flow.skip()).toBe(false);
    expect(skipOffered(1)).toBe(false);
    flow.fail();
    expect(results).toHaveLength(0);
    expect(flow.skipAvailable).toBe(true);
    expect(flow.skip()).toBe(true);
    expect(flow.skip()).toBe(false);
    expect(flow.win()).toBe(false);
    expect(results).toHaveLength(1);
    expect(results[0]?.outcome).toBe('skipped');
  });
});

describe('3. whole game, worst child', () => {
  it('reaches the Ending with no loops', () => {
    const r = fakeRunner();
    const director = new Director(CHAPTERS, r.runner, memoryStorage());
    director.begin();
    expect(walkToEnding(r, totalSteps + 5)).toBe(totalSteps);
    expect((r.last().data as EndingSceneData).ending).toBe(CANONICAL_ENDING);
    const counts = new Map<string, number>();
    for (const s of r.started) counts.set(position(s), (counts.get(position(s)) ?? 0) + 1);
    for (const n of counts.values()) expect(n).toBeLessThanOrEqual(1);
  });
});

describe('4. leaving is safe', () => {
  it('exitToTitle then begin restarts the same step (every step, plus a seeded pick)', () => {
    let seed = 12345;
    const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648);
    const picks = [rand() % totalSteps, ...Array.from({ length: totalSteps }, (_, i) => i)];
    for (const n of picks) {
      const r = fakeRunner();
      const director = new Director(CHAPTERS, r.runner, memoryStorage());
      director.begin();
      for (let i = 0; i < n; i++) playStep(r);
      const before = position(r.last());
      director.exitToTitle();
      expect(r.last().key).toBe(SceneKey.Title);
      director.begin();
      expect(position(r.last())).toBe(before);
    }
  });

  it('eraseSave keeps settings, then newGame starts chapter 1 step 0', () => {
    const storage = memoryStorage();
    const r = fakeRunner();
    const director = new Director(CHAPTERS, r.runner, storage);
    director.begin();
    director.updateSettings({ reducedMotion: true });
    for (let i = 0; i < Math.min(3, totalSteps); i++) playStep(r);
    expect(director.eraseSave()).toBe(true);
    expect(director.state.settings.reducedMotion).toBe(true);
    expect(loadSave(storage).settings.reducedMotion).toBe(true);
    director.newGame();
    expect(position(r.last())).toBe(`${playable[0]?.id}#0`);
  });
});

describe('5. storage failure', () => {
  it('a storage whose setItem throws still reaches the ending', () => {
    const r = fakeRunner();
    const director = new Director(CHAPTERS, r.runner, memoryStorage(true));
    director.begin();
    expect(() => walkToEnding(r, totalSteps + 5)).not.toThrow();
    expect(r.last().key).toBe(SceneKey.Ending);
    expect(director.eraseSave()).toBe(false);
  });
});

describe('6. text scan', () => {
  function sources(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = join(dir, e.name);
      if (e.isDirectory()) return sources(p);
      return /\.(ts|tsx|js|json|css|html)$/.test(e.name) && !/\.test\.ts$/.test(e.name) ? [p] : [];
    });
  }

  it('no player-facing losing words under src/', () => {
    const banned = [/game over/i, /you lose/i, /you lost/i, /try again later/i, /outcome:\s*'lost'/i];
    const hits: string[] = [];
    for (const file of sources(join(process.cwd(), 'src'))) {
      // Comments that promise "no game over" are the rule itself, not a violation.
      const text = readFileSync(file, 'utf8').replace(/no game over/gi, '');
      for (const re of banned) if (re.test(text)) hits.push(`${file}: ${re}`);
    }
    expect(hits).toEqual([]);
  });
});
